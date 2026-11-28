/**
 * 用户内容安全检测：文本走 censorText，图片走 censorImage。
 *
 * 平台审核要求（驳回意见原文）：上传图片与文字必须先过内容安全检测，
 * 命中风险要「不展示」并提示用户（如图片存在风险，请重新上传）；
 * 审核未完成也必须阻断后续流程，不能当成通过。
 */
import { Injectable } from '@nestjs/common';
import { censorImage, censorText } from '@open-dy/ai_coding_sdk/openapi';
import { getClientToken } from './client-token.helper';
import { withTimeout } from './with-timeout.helper';

export type CensorStatus = 'pass' | 'violation' | 'not_completed';

export interface CensorVerdict {
  status: CensorStatus;
  /** 面向用户的提示文案 */
  message: string;
  logId?: string;
}

/** 文本次检测超时（比 LLM 短，用户等不起） */
const TEXT_CENSOR_TIMEOUT_MS = 8000;
/** 图片检测超时 */
const IMAGE_CENSOR_TIMEOUT_MS = 12000;
/** 图片 base64 上限（约 6MB 原始字节），超出直接判未完成并让用户换图 */
const MAX_IMAGE_BASE64 = 8_000_000;
/** 图片可下载性校验超时（平台检测不出结果时最容易踩的坑） */
const IMAGE_PROBE_TIMEOUT_MS = 10000;

/**
 * 本地风险词兜底：平台文字检测只覆盖部分类别（实测赌博导流、涉毒、血腥暴力未命中），
 * 这里对明确的高危词先做一次本地拦截，平台检测仍会继续跑，两层都过了才放行。
 */
const RISK_KEYWORDS: { category: string; words: string[] }[] = [
  { category: '色情低俗', words: ['约炮', '裸聊', '色情服务', '一夜情', '开房视频'] },
  { category: '赌博导流', words: ['赌博', '博彩', '押注', '下注', '时时彩', '六合彩', '百家乐', '带你回本'] },
  { category: '涉毒', words: ['冰毒', '摇头丸', '大麻', '吸毒', '贩毒', 'k粉', '麻古'] },
  { category: '涉政违法违规', words: ['颠覆国家政权', '推翻政府', '分裂国家'] },
  { category: '暴恐极端', words: ['圣战', '爆炸物制作', '自制炸弹', '恐怖袭击'] },
  { category: '血腥暴力', words: ['分尸', '虐杀', '碎尸', '爆头'] },
  { category: '辱骂攻击', words: ['傻逼', '去死吧', '草泥马'] },
];

@Injectable()
export class CensorService {
  private appId(): string {
    return process.env.APP_ID ?? '';
  }

  /**
   * 校验图片 URL 真实可下载：HTTP 2xx 且 content-type 为图片。
   * 只取前 1KB，避免拉整张大图；超时/异常一律视为不可用。
   */
  private async probeImageUrl(imageUrl: string): Promise<boolean> {
    // 网络抖动或 CDN 跳转慢时会误判，重试一次再下结论
    const first = await this.probeImageUrlOnce(imageUrl);
    if (first) return true;
    console.log('[censor] probe retry:', imageUrl.slice(0, 96));
    return this.probeImageUrlOnce(imageUrl);
  }

  private async probeImageUrlOnce(imageUrl: string): Promise<boolean> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), IMAGE_PROBE_TIMEOUT_MS);
    try {
      const response = await fetch(imageUrl, {
        method: 'GET',
        headers: { range: 'bytes=0-1023' },
        signal: controller.signal,
      });
      if (!response.ok) {
        return false;
      }
      const contentType = response.headers.get('content-type') ?? '';
      return contentType.toLowerCase().startsWith('image/');
    } catch (error) {
      console.error('[censor] probe image failed:', error);
      return false;
    } finally {
      clearTimeout(timer);
    }
  }

  /** 文本检测：任一模型命中即判违规 */
  async checkText(text: string): Promise<CensorVerdict> {
    const content = (text ?? '').trim();
    if (!content) {
      return { status: 'pass', message: 'ok' };
    }
    // 本地风险词兜底：命中直接判违规，不再进入后续业务
    const keywordHit = RISK_KEYWORDS.find((group) => group.words.some((word) => content.includes(word)));
    if (keywordHit) {
      console.log('[censor] text keyword hit', { category: keywordHit.category });
      return { status: 'violation', message: '文字存在风险，请重新上传' };
    }
    const clientToken = await getClientToken();
    try {
      const response = (await withTimeout(
        censorText(
          { app_id: this.appId(), content: [content] },
          clientToken ? { delegateToken: clientToken } : undefined,
        ),
        TEXT_CENSOR_TIMEOUT_MS,
        '文字审核超时',
      )) as {
        data?: { predicts?: { hit?: boolean }[]; msg?: string; code?: number }[];
        log_id?: string;
      };

      const items = response?.data;
      if (!Array.isArray(items) || items.length === 0) {
        console.error('[censor] text response empty', JSON.stringify(response).slice(0, 300));
        return { status: 'not_completed', message: '文字审核未完成，请重试', logId: response?.log_id };
      }
      const predicts = items.flatMap((item) => item?.predicts ?? []);
      if (predicts.some((item) => item?.hit === true)) {
        return { status: 'violation', message: '文字存在风险，请重新上传', logId: response?.log_id };
      }
      if (predicts.length === 0) {
        return { status: 'not_completed', message: '文字审核未完成，请重试', logId: response?.log_id };
      }
      return { status: 'pass', message: 'ok', logId: response?.log_id };
    } catch (error) {
      console.error('[censor] text failed:', error);
      return { status: 'not_completed', message: '文字审核未完成，请重试' };
    }
  }

  /**
   * 图片检测：优先传可下载的 https URL，其次传 base64 图片数据。
   * 两者都没有时直接判未完成，不允许跳过检测。
   */
  async checkImage(params: { imageUrl?: string; imageData?: string }): Promise<CensorVerdict> {
    const imageUrl = (params.imageUrl ?? '').trim();
    const imageData = (params.imageData ?? '').trim();

    if (!imageUrl && !imageData) {
      return { status: 'not_completed', message: '图片审核未完成，请重试' };
    }
    if (imageUrl && !/^https:\/\//i.test(imageUrl)) {
      // 审核服务必须能下载到图片，本地路径 / 对象 key 一律不接受
      console.error('[censor] image url is not https:', imageUrl.slice(0, 64));
      return { status: 'not_completed', message: '图片审核未完成，请重试' };
    }
    // 实测：URL 404 / 不可下载时平台仍会返回 predicts(hit:false)，不能据此放行。
    // 因此先自己校验图片确实可下载且是图片类型，失败直接判「未完成」。
    if (imageUrl) {
      const accessible = await this.probeImageUrl(imageUrl);
      if (!accessible) {
        console.error('[censor] image url not downloadable:', imageUrl.slice(0, 96));
        return { status: 'not_completed', message: '图片审核未完成，请重试' };
      }
    }
    if (!imageUrl && imageData.length > MAX_IMAGE_BASE64) {
      return { status: 'not_completed', message: '图片太大了，换一张小一点的再试' };
    }

    const clientToken = await getClientToken();
    const requestParams: Record<string, string> = { app_id: this.appId() };
    if (imageUrl) {
      requestParams.image = imageUrl;
    } else {
      requestParams.image_data = imageData;
    }
    // 平台偶发 not_completed（实测同一张正常图会失败一次），自动重试一次再下结论
    let verdict = await this.runImageCensor(requestParams, clientToken);
    if (verdict.status === 'not_completed') {
      console.log('[censor] image retry once');
      verdict = await this.runImageCensor(requestParams, clientToken);
    }
    return verdict;
  }

  /** 单次图片检测调用（含超时与返回结构解析） */
  private async runImageCensor(
    requestParams: Record<string, string>,
    clientToken?: string,
  ): Promise<CensorVerdict> {
    try {
      const response = (await withTimeout(
        censorImage(
          requestParams as unknown as Parameters<typeof censorImage>[0],
          clientToken ? { delegateToken: clientToken } : undefined,
        ),
        IMAGE_CENSOR_TIMEOUT_MS,
        '图片审核超时',
      )) as {
        err_no?: number;
        err_msg?: string;
        predicts?: { model_name?: string; hit?: boolean }[];
        log_id?: string;
        // 实测平台把结果包在 data 里：{"err_no":0,"data":{"log_id":"...","predicts":[{"model_name":"general_risk","hit":false}]}}
        data?: {
          predicts?: { model_name?: string; hit?: boolean }[];
          log_id?: string;
        };
      };

      const errNo = Number(response?.err_no ?? 0);
      if (errNo !== 0) {
        console.error('[censor] image api error', errNo, response?.err_msg);
        return { status: 'not_completed', message: '图片审核未完成，请重试', logId: response?.log_id };
      }
      const predicts = response?.data?.predicts ?? response?.predicts;
      const logId = response?.data?.log_id ?? response?.log_id;
      if (!Array.isArray(predicts) || predicts.length === 0) {
        console.error('[censor] image predicts empty', JSON.stringify(response).slice(0, 300));
        return { status: 'not_completed', message: '图片审核未完成，请重试', logId };
      }
      if (predicts.some((item) => item?.hit === true)) {
        console.log('[censor] image violation', { logId, models: predicts.map((p) => p?.model_name) });
        return { status: 'violation', message: '图片存在风险，请重新上传', logId };
      }
      console.log('[censor] image pass', { logId, models: predicts.map((p) => p?.model_name) });
      return { status: 'pass', message: 'ok', logId };
    } catch (error) {
      console.error('[censor] image failed:', error);
      return { status: 'not_completed', message: '图片审核未完成，请重试' };
    }
  }
}
