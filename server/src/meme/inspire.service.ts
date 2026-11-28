/**
 * AI 灵感工坊：基于「表情包工厂」方法论，用 AI 生成 2 款全新表情包设计稿。
 * 文本模型走 AI 平台 SDK（固定兜底模型），输入先过内容安全检测。
 * 每款从现有贴纸库中选择最贴合的贴纸配图，结果图文并排展示。
 */
import { Injectable } from '@nestjs/common';
import { generate, type GenerateRequest } from '@open-dy/ai_coding_sdk/ai_platform_llm';
import { extractGenerateText, GenerateTextError } from './generate-text.helper';
import { getClientToken } from './client-token.helper';
import { GENERATE_TIMEOUT_MS, withTimeout } from './with-timeout.helper';
import { CensorService } from './censor.service';
import { MEME_DESIGNS } from './meme.constants';

/** 兜底文本模型（文本场景固定兜底） */
const MODEL_TENANT = 'all';
const MODEL_KEY = 'doubao-seed-2.0-lite-260215';

/**
 * 贴纸匹配：不再把 80 条贴纸目录塞进 prompt（输入太长会显著拉高首字延迟，
 * 预览代理对长请求更容易超时），改为按模型给的喜剧机制在本地挑一款贴纸。
 */
const STICKERS_BY_MECHANISM = (() => {
  const map = new Map<string, string[]>();
  for (const design of MEME_DESIGNS) {
    const list = map.get(design.mechanism) ?? [];
    list.push(design.stickerImage);
    map.set(design.mechanism, list);
  }
  return map;
})();

const SYSTEM_PROMPT = `你是「表情包工厂」，一名精通中文网络文化、情绪表达和视觉创意的表情包设计师。
你把日常情绪、聊天对话、职场校园场景加工成让人「秒懂、想笑、愿收藏、适合转发」的表情包。

成品四要求：三秒读懂；配文能直接放进真实聊天；画面提示词具体可执行；风格有梗但易懂。

严格按以下 JSON 数组输出 2 款，不要输出任何其他文字、注释或代码块标记：
[
  {
    "title": "款名+风格（8字内）",
    "caption": "主配文（2~12个汉字，像真实聊天回复）",
    "subCaption": "副文案（可空字符串）",
    "usage": "适合什么时候发送（12~24字）",
    "visualGag": "一句话画面笑点（12~24字）",
    "mechanism": "喜剧机制（只能是：反差/拟人/夸张/反转/潜台词/错位/自嘲/可爱攻击 之一）",
    "prompt": "文生图提示词，60 字以内，按顺序：主体与外貌→表情与动作→场景与道具→构图与配色→画风；结尾必须包含「二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1」"
  }
]

创作要求：
- 两款必须使用不同的喜剧机制，且都符合输入的情绪/场景。
- 主配文 2~12 个汉字，写得像真实聊天回复，不是段子或标题。
- 避免使用「谁懂啊」「家人们」「一整个」等同质化表达；两款配文句式不能相同。
- 每款使用场景独立，不写同义反复；提示词禁止只用「可爱、搞笑」这类空泛词。`;

@Injectable()
export class InspireService {
  constructor(private readonly censorService: CensorService) {}

  /** 根据用户输入的情绪/场景生成 2 款表情包设计稿 */
  async generateDesigns(idea: string) {
    // DEV 本地无委托令牌时用应用侧 client_token 兜底；线上云调用由平台注入鉴权
    const clientToken = await getClientToken();

    // 内容安全前置：命中风险或审核未完成都中断（提示文案与平台要求一致）
    const verdict = await this.censorService.checkText(idea);
    if (verdict.status !== 'pass') {
      throw new Error(verdict.message);
    }

    const req: GenerateRequest = {
      Messages: [
        { Role: 'system', Content: SYSTEM_PROMPT },
        { Role: 'user', Content: `输入：${idea}` },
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
          '工厂想梗超时了，再试一次',
        ),
      );
      raw = result.text;
    } catch (error) {
      if (error instanceof GenerateTextError && error.kind === 'no_text') {
        throw new Error('工厂想梗卡住了，再试一次');
      }
      throw error;
    }

    const designs = this.parseDesigns(raw);
    if (designs.length === 0) {
      throw new Error('工厂想梗卡住了，再试一次');
    }
    return designs;
  }

  /** 从模型输出中解析 JSON 数组，容错提取首尾方括号之间的内容 */
  private parseDesigns(raw: string): Record<string, unknown>[] {
    const start = raw.indexOf('[');
    const end = raw.lastIndexOf(']');
    if (start === -1 || end === -1 || end <= start) {
      return [];
    }
    try {
      const parsed: unknown = JSON.parse(raw.slice(start, end + 1));
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed
        .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
        .map((item) => this.normalizeDesign(item))
        .filter((item): item is Record<string, unknown> => item !== null)
        .slice(0, 2);
    } catch (error) {
      console.error('[inspire] parse json failed:', error);
      return [];
    }
  }

  /** 按喜剧机制匹配贴纸图；机制未命中时随机兜底，保证每款都有配图 */
  private resolveStickerImage(mechanism: string): string {
    const candidates = STICKERS_BY_MECHANISM.get(mechanism) ?? [];
    if (candidates.length > 0) {
      return candidates[Math.floor(Math.random() * candidates.length)];
    }
    const fallback = MEME_DESIGNS[Math.floor(Math.random() * MEME_DESIGNS.length)];
    return fallback?.stickerImage ?? '';
  }

  /** 字段归一化：保证每个字段是安全字符串，缺失即丢弃该款 */
  private normalizeDesign(item: Record<string, unknown>): Record<string, unknown> | null {
    const str = (key: string): string => {
      const value = item[key];
      return typeof value === 'string' ? value.trim() : '';
    };
    const title = str('title');
    const caption = str('caption');
    const usage = str('usage');
    const visualGag = str('visualGag');
    const mechanism = str('mechanism');
    const prompt = str('prompt');
    if (!caption || !prompt) {
      return null;
    }
    return {
      id: `ai-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: title || 'AI 出品',
      caption: caption.slice(0, 14),
      subCaption: str('subCaption').slice(0, 14),
      usage: usage || '日常聊天通用',
      visualGag: visualGag || '贴纸插画主体，表情夸张动作明确',
      mechanism: mechanism || '反差',
      stickerImage: this.resolveStickerImage(mechanism || '反差'),
      prompt,
    };
  }
}
