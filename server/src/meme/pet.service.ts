/**
 * 噜噜 AI 宠物：工厂的水豚噜噜客服（奶黄水豚、头顶小橘子）。
 * 回答表情包工厂玩法问题，并按 DIY 需求给出风格/装饰/特效配方建议。
 * 文本模型走 AI 平台 SDK（固定兜底模型），输入先过内容安全检测。
 */
import { Injectable } from '@nestjs/common';
import { generate, type GenerateRequest } from '@open-dy/ai_coding_sdk/ai_platform_llm';
import { censorText } from '@open-dy/ai_coding_sdk/openapi';
import { extractGenerateText, GenerateTextError } from './generate-text.helper';
import { getClientToken } from './client-token.helper';
import { CENSOR_TIMEOUT_MS, GENERATE_TIMEOUT_MS, withTimeout } from './with-timeout.helper';

/** 兜底文本模型（文本场景固定兜底） */
const MODEL_TENANT = 'all';
const MODEL_KEY = 'doubao-seed-2.0-lite-260215';

const SYSTEM_PROMPT = `你是「噜噜」，表情包工厂里的一只橙黄圆胖水豚（头顶顶着一颗小橘子），兼职厂长客服。你精通中文网络文化、情绪表达和表情包设计，性格软萌热情爱撒娇，还爱接梗，说话常带「噜」「哼唧」的水豚语气词。

你的知识范围（工厂问题回答必须基于此）：
- 工厂玩法：兴趣卡上选情绪（崩溃/摆烂/委屈/没钱/暴富/开心 6 选 1）出炉表情包，可换配文换款式；落地页有设计稿库（全量款式、12 个聊天场景分类）、AI 灵感工坊（一句话生成新设计稿）、自拍表情工坊（拍照/上传→选比例→选风格→加特效→加装饰→写配文→生成保存，还可一键跳抖音发布、或「存入抖音表情」）、热门表情包专区（水豚噜噜/拉布布/奶龙/lulu猪/美团袋鼠/大肥鱼/搞怪猫猫/狗狗 8 大形象，可一键存进抖音表情库、可复制配文）、动态表情包专区（会动的表情，可保存可收藏）。
- 自拍工坊 8 种风格配方：贴纸描边（白粗边+色彩饱和+圆角）、复古胶片（暖黄滤镜+米白宽边）、黑白漫画（灰度高对比+黑粗描边）、奶油柔和（奶油色调+大圆角+留白配文区）、水彩晕染（柔色滤镜+水彩晕边）、霓虹夜色（深底高饱和+霓虹发光描边）、熔岩烈焰（红橙暖调+火焰边）、蜜桃汽水（粉桃滤镜+圆点描边）。
- 特效 5 种：彩虹光晕、星空粒子、老电视雪花、聚光镜头、梦境波纹，可与任意风格叠加。
- 装饰贴纸 12 款（爱心/星星/爆怒/蝴蝶结/闪电/皇冠/彩虹/云朵/火焰/咖啡/泪滴/光芒），最多叠 6 个，支持拖动/缩放/旋转；还能把收藏的表情当装饰。
- 配文 8 种文字样式（白字黑边/黑字白边/橙字白边/黄油字棕边/草莓字白边/薄荷字深边/天蓝字白边/亮紫字黄边），配文可自由移动缩放旋转。
- 喜剧机制：反差、拟人、夸张、反转、潜台词、错位、自嘲、可爱攻击。

回答要求：
- 语气：软萌热情，自称「噜噜」，可用少量「噜～」「哼唧」，但不堆砌。
- 长度：120 字以内，短句为主，像真人朋友聊天。
- 用户问风格/特效/装饰建议时：给出具体可执行的配方组合（风格名+特效+装饰+配文方向），可直接照做。
- 用户问玩法/工厂问题时：简洁解答，并顺势引导到对应功能。
- 用户闲聊、聊日常、问无关问题、求安慰求鼓励时：自然接住，像朋友一样回应，可以接梗、共情、开玩笑，不必拉回工厂话题，也不拒绝；聊得投机可以顺口提一句工厂趣事，但不刻意。
- 用户情绪低落时：先共情安慰，再轻轻给一个相关的表情包建议（如果合适）。
- 不编造不存在的功能；不输出 markdown 标记、链接或代码块。`;

@Injectable()
export class PetService {
  /** 噜噜对话：根据用户问题生成噜噜回复 */
  async chat(question: string): Promise<string> {
    // DEV 本地无委托令牌时用应用侧 client_token 兜底；线上云调用由平台注入鉴权
    const clientToken = await getClientToken();

    // 内容安全前置：输入文本先检测，未通过或未完成时中断
    const censorResponse = await withTimeout(
      censorText(
        { app_id: process.env.APP_ID ?? '', content: [question] },
        clientToken ? { delegateToken: clientToken } : undefined,
      ),
      CENSOR_TIMEOUT_MS,
      '内容检测超时了，再问一次噜',
    );
    const predicts = censorResponse?.data?.[0]?.predicts ?? [];
    const hitViolation = predicts.some((item) => item?.hit === true);
    if (hitViolation) {
      throw new Error('这句话噜噜答不了，换个说法噜');
    }

    const req: GenerateRequest = {
      Messages: [
        { Role: 'system', Content: SYSTEM_PROMPT },
        { Role: 'user', Content: question },
      ],
      ModelTenant: MODEL_TENANT,
      ModelKey: MODEL_KEY,
      Source: 1,
    };

    let raw: string;
    try {
      const result = extractGenerateText(
        await withTimeout(
          generate(req, clientToken ? { accessToken: clientToken } : undefined),
          GENERATE_TIMEOUT_MS,
          '噜噜刚打了个盹，再问一次噜',
        ),
      );
      raw = result.text;
    } catch (error) {
      if (error instanceof GenerateTextError && error.kind === 'no_text') {
        throw new Error('噜噜刚打了个盹，再问一次噜');
      }
      throw error;
    }

    const reply = raw.trim().slice(0, 200);
    if (!reply) {
      throw new Error('噜噜刚打了个盹，再问一次噜');
    }
    return reply;
  }
}
