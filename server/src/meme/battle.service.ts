/**
 * 斗图军师：把对方聊天话术丢进来，AI 从工厂款式库选出 3 款斗图三连。
 * 返回每步的贴纸款 + 配文 + 一句话战术解说；校验 id 必须在库内。
 * 文本模型走 AI 平台 SDK（固定兜底模型），输入先过内容安全检测。
 */
import { Injectable } from '@nestjs/common';
import { generate, type GenerateRequest } from '@open-dy/ai_coding_sdk/ai_platform_llm';
import { extractGenerateText, GenerateTextError } from './generate-text.helper';
import { getClientToken } from './client-token.helper';
import { GENERATE_TIMEOUT_MS, withTimeout } from './with-timeout.helper';
import { CensorService } from './censor.service';
import { MEME_DESIGNS, SCENE_TAGS, type MemeDesign } from './meme.constants';

/** 兜底文本模型（文本场景固定兜底） */
const MODEL_TENANT = 'all';
const MODEL_KEY = 'doubao-seed-2.0-lite-260215';

/** 出招步数固定 3 步 */
const MOVE_COUNT = 3;

export interface BattleMove {
  id: string;
  caption: string;
  tactic: string;
}

const SYSTEM_PROMPT = `你是「斗图军师」，表情包工厂里的斗图战术专家。用户把对方在聊天里说的话丢给你，你从工厂款式库中选出 3 款表情包，按 1/2/3 的出招顺序排成「斗图三连」，帮用户在这场聊天对局里占上风。

款式库按场景组织：${SCENE_TAGS.join('/')}。每款有款名、配文（像真实聊天回复）、使用场景。

出招原则：
- 三连讲究节奏：第 1 招稳住场面（接住对方的话茬）、第 2 招放大情绪（把对方架起来）、第 3 招终结收尾（一句话收对局）。
- 三款尽量来自不同场景分类，配文语气错开（不能三张都是同一种情绪浓度）。
- 战术解说一句话说清「为什么这一步发这张、想营造什么效果」，30 字以内，口语化。

严格按以下 JSON 数组格式输出 3 项，不要输出任何其他文字、注释或代码块标记：
[
  { "id": "款式库中的id", "tactic": "战术解说" }
]`;

@Injectable()
export class BattleService {
  constructor(private readonly censorService: CensorService) {}

  /** 斗图军师出招：根据对方话术从款式库选出 3 款三连 */
  async pickMoves(message: string): Promise<BattleMove[]> {
    // DEV 本地无委托令牌时用应用侧 client_token 兜底；线上云调用由平台注入鉴权
    const clientToken = await getClientToken();

    // 内容安全前置：命中风险或审核未完成都中断（提示文案与平台要求一致）
    const verdict = await this.censorService.checkText(message);
    if (verdict.status !== 'pass') {
      throw new Error(verdict.message);
    }

    const catalog = this.buildCatalog();
    const req: GenerateRequest = {
      Messages: [
        { Role: 'system', Content: SYSTEM_PROMPT },
        {
          Role: 'user',
          Content: `对方说：${message}\n\n可选用款式库（id｜场景｜款名｜配文）：\n${catalog}`,
        },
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
          '军师推演超时了，再试一次',
        ),
      );
      raw = result.text;
    } catch (error) {
      if (error instanceof GenerateTextError && error.kind === 'no_text') {
        throw new Error('军师推演卡住了，再试一次');
      }
      throw error;
    }

    const moves = this.parseMoves(raw);
    if (moves.length > 0) {
      return moves;
    }
    // AI 输出不合法时兜底：按场景关键词匹配选款，保证功能可用
    return this.fallbackMoves(message);
  }

  /**
   * 构建给模型的款式清单文本（id｜场景｜款名｜配文）。
   * 只给每个聊天场景挑 2 款代表款：80 条全量塞进 prompt 会显著拉高首字延迟，
   * 预览代理对长请求更容易超时；模型只需要看到「有哪些风格可选」。
   */
  private buildCatalog(): string {
    const picked = new Map<string, number>();
    const lines: string[] = [];
    for (const design of MEME_DESIGNS) {
      const used = picked.get(design.sceneTag) ?? 0;
      if (used >= 2) {
        continue;
      }
      picked.set(design.sceneTag, used + 1);
      lines.push(`${design.id}｜${design.sceneTag}｜${design.title}｜${design.caption}`);
    }
    return lines.join('\n');
  }

  /** 从模型输出中解析 JSON 数组并校验 id 在库内 */
  private parseMoves(raw: string): BattleMove[] {
    const start = raw.indexOf('[');
    const end = raw.lastIndexOf(']');
    if (start === -1 || end === -1 || end <= start) {
      return [];
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw.slice(start, end + 1));
    } catch {
      return [];
    }
    if (!Array.isArray(parsed)) {
      return [];
    }
    const moves: BattleMove[] = [];
    for (const item of parsed) {
      if (typeof item !== 'object' || item === null) {
        continue;
      }
      const record = item as Record<string, unknown>;
      const id = typeof record.id === 'string' ? record.id.trim() : '';
      const tactic = typeof record.tactic === 'string' ? record.tactic.trim().slice(0, 40) : '';
      const design = MEME_DESIGNS.find((entry) => entry.id === id);
      if (!design || !tactic) {
        continue;
      }
      // 同一款不重复出招
      if (moves.some((move) => move.id === design.id)) {
        continue;
      }
      moves.push({ id: design.id, caption: design.caption, tactic });
      if (moves.length >= MOVE_COUNT) {
        break;
      }
    }
    return moves;
  }

  /** 兜底出招：按场景关键词匹配，不足 3 款时从全库补齐 */
  private fallbackMoves(message: string): BattleMove[] {
    const matched = MEME_DESIGNS.filter((design) => message.includes(design.sceneTag));
    const pool = matched.length >= MOVE_COUNT ? matched : MEME_DESIGNS;
    const picked: MemeDesign[] = [];
    for (let index = 0; picked.length < MOVE_COUNT && index < pool.length; index += 1) {
      picked.push(pool[index]);
    }
    if (picked.length === 0) {
      throw new Error('军师推演卡住了，再试一次');
    }
    const tactics = ['先稳住场面，接住对方的话茬', '放大情绪，把对方架起来', '一句话终结，收下这局'];
    return picked.map((design, index) => ({
      id: design.id,
      caption: design.caption,
      tactic: tactics[index % tactics.length],
    }));
  }
}
