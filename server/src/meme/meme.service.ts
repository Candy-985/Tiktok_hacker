import { Injectable } from '@nestjs/common';
import {
  ANIMATED_MEMES,
  DECOR_STICKERS,
  DIY_SAMPLE_PHOTO,
  HOT_CATEGORIES,
  HOT_MEMES,
  MEME_DESIGNS,
  MOODS,
  NEGATIVE_PROMPT,
  SCENE_TAGS,
  type AnimatedMeme,
  type DecorSticker,
  type HotMeme,
  type MemeDesign,
  type MoodDefinition,
} from './meme.constants';

/** 表情包设计稿查询服务：为卡片数据与落地页设计稿库提供同一份数据源 */
@Injectable()
export class MemeService {
  /** 全部情绪维度 */
  getMoods(): MoodDefinition[] {
    return MOODS;
  }

  /** 全量设计稿（落地页设计稿库使用） */
  getDesigns(): MemeDesign[] {
    return MEME_DESIGNS;
  }

  /** 按聊天场景筛选设计稿 */
  getDesignsByScene(sceneTag: string): MemeDesign[] {
    if (!sceneTag || sceneTag === '全部') {
      return MEME_DESIGNS;
    }
    return MEME_DESIGNS.filter((design) => design.sceneTag === sceneTag);
  }

  /** 按情绪维度取款式池（卡内出炉使用） */
  getDesignsByMood(moodId: string): MemeDesign[] {
    return MEME_DESIGNS.filter((design) => design.moodId === moodId);
  }

  /** 单款设计稿 */
  getDesignById(id: string): MemeDesign | undefined {
    return MEME_DESIGNS.find((design) => design.id === id);
  }

  /** 首页今日主打（取每个场景第一款，最多 3 款） */
  getFeaturedDesigns(): MemeDesign[] {
    const seen = new Set<string>();
    const featured: MemeDesign[] = [];
    for (const design of MEME_DESIGNS) {
      if (!seen.has(design.sceneTag)) {
        seen.add(design.sceneTag);
        featured.push(design);
      }
      if (featured.length >= 3) {
        break;
      }
    }
    return featured;
  }

  /** 聊天场景标签（含全部，落地页筛选用） */
  getSceneTags(): string[] {
    return ['全部', ...SCENE_TAGS];
  }

  /** 通用负面提示词 */
  getNegativePrompt(): string {
    return NEGATIVE_PROMPT;
  }

  /** DIY 工坊装饰贴纸 */
  getDecorStickers(): DecorSticker[] {
    return DECOR_STICKERS;
  }

  /** DIY 工坊示例照片 */
  getDiySamplePhoto(): string {
    return DIY_SAMPLE_PHOTO;
  }

  /** 表情商店精选动态表情包（全量动图合集） */
  getAnimatedMemes(): AnimatedMeme[] {
    return ANIMATED_MEMES;
  }

  /** 按情绪筛动态表情包 */
  getAnimatedMemesByMood(moodId: string): AnimatedMeme[] {
    if (!moodId || moodId === '全部') {
      return ANIMATED_MEMES;
    }
    return ANIMATED_MEMES.filter((item) => item.moodId === moodId);
  }

  /** 单款动态表情包（二次创作进 DIY 用） */
  getAnimatedMemeById(id: string): AnimatedMeme | undefined {
    return ANIMATED_MEMES.find((item) => item.id === id);
  }

  /** 热门表情包全量（分类展示用） */
  getHotMemes(): HotMeme[] {
    return HOT_MEMES;
  }

  /** 热门表情包分类 */
  getHotCategories(): string[] {
    return ['全部', ...HOT_CATEGORIES];
  }

  /** 按形象分类筛选热门表情包 */
  getHotMemesByCategory(category: string): HotMeme[] {
    if (!category || category === '全部') {
      return HOT_MEMES;
    }
    return HOT_MEMES.filter((item) => item.category === category);
  }
}
