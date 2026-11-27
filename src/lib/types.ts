/** 落地页共享业务类型：与服务端 meme 模块保持一致 */

export interface MoodDefinition {
  id: string
  label: string
  hint: string
}

export interface MemeDesign {
  id: string
  moodId: string
  sceneTag: string
  title: string
  caption: string
  subCaption?: string
  usage: string
  visualGag: string
  mechanism: string
  stickerImage: string
  prompt: string
}

export interface InspireDesign {
  id: string
  title: string
  caption: string
  subCaption?: string
  usage: string
  visualGag: string
  mechanism: string
  stickerImage: string
  prompt: string
}

export interface DecorSticker {
  id: string
  label: string
  image: string
}

/** 动态表情包（工厂 AI 生成短循环动图）：video + 封面帧 + 二次创作基底 */
export interface AnimatedMeme {
  id: string
  moodId: string
  title: string
  caption: string
  usage: string
  videoUrl: string
  coverImage: string
  stickerImage: string
  motionGag: string
}

/** 情绪 id → 标签（卡页/动图专区共用） */
export const MOOD_LABELS: Record<string, string> = {
  breakdown: '崩溃',
  chill: '摆烂',
  wronged: '委屈',
  broke: '没钱',
  lucky: '暴富',
  happy: '开心',
}

/** 热门表情包（网络热梗风潮玩贴纸，按形象分类） */
export interface HotMeme {
  id: string
  category: string
  stickerImage: string
  caption: string
  vibe: string
}
