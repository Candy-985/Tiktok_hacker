/** DIY 工坊共享类型与风格/特效/文字配方（预览与 Canvas 合成共用同一参数） */
import type { DecorSticker } from '@/lib/types'

/** 风格配方：预览（CSS）与合成（Canvas）共用同一参数 */
export interface StyleRecipe {
  id: string
  label: string
  /** 预览 CSS filter */
  cssFilter: string
  /** 预览圆角（px，相对 300px 预览卡） */
  previewRadius: number
  /** 合成时外描边宽度（1080 画布 px） */
  canvasBorder: number
  /** 合成时描边颜色 */
  borderColor: string
  /** 合成时是否做灰度处理 */
  grayscale: boolean
  /** 合成时照片区域内缩（留白边距比例） */
  insetRatio: number
  /** 合成时画布底色 */
  bgColor: string
  /** 合成时描边是否加发光（shadowBlur） */
  borderGlow?: { blur: number; color: string }
  /** 合成时照片区域圆角是否加大（奶油柔和风格） */
  photoSoftRound?: boolean
}

export const STYLE_RECIPES: StyleRecipe[] = [
  {
    id: 'sticker',
    label: '贴纸描边',
    cssFilter: 'saturate(1.1)',
    previewRadius: 16,
    canvasBorder: 28,
    borderColor: '#FFFFFF',
    grayscale: false,
    insetRatio: 0,
    bgColor: '#FFFFFF',
  },
  {
    id: 'film',
    label: '复古胶片',
    cssFilter: 'sepia(0.35) contrast(1.08) saturate(0.92)',
    previewRadius: 8,
    canvasBorder: 18,
    borderColor: '#F5EBDD',
    grayscale: false,
    insetRatio: 0.06,
    bgColor: '#F5EBDD',
  },
  {
    id: 'comic',
    label: '黑白漫画',
    cssFilter: 'grayscale(1) contrast(1.25)',
    previewRadius: 0,
    canvasBorder: 24,
    borderColor: '#161823',
    grayscale: true,
    insetRatio: 0,
    bgColor: '#FFFFFF',
  },
  {
    id: 'cream',
    label: '奶油柔和',
    cssFilter: 'sepia(0.12) brightness(1.06) saturate(1.05)',
    previewRadius: 28,
    canvasBorder: 0,
    borderColor: '#FFF7EE',
    grayscale: false,
    insetRatio: 0.1,
    bgColor: '#FFF7EE',
    photoSoftRound: true,
  },
  {
    id: 'watercolor',
    label: '水彩晕染',
    cssFilter: 'saturate(1.15) brightness(1.1) blur(0.4px)',
    previewRadius: 20,
    canvasBorder: 14,
    borderColor: 'rgba(244, 210, 180, 0.8)',
    grayscale: false,
    insetRatio: 0.04,
    bgColor: '#FDF3E7',
  },
  {
    id: 'neon',
    label: '霓虹夜色',
    cssFilter: 'saturate(1.5) contrast(1.2) brightness(0.9)',
    previewRadius: 10,
    canvasBorder: 22,
    borderColor: '#2BD9C8',
    grayscale: false,
    insetRatio: 0.03,
    bgColor: '#101828',
    borderGlow: { blur: 18, color: '#2BD9C8' },
  },
  {
    id: 'lava',
    label: '熔岩烈焰',
    cssFilter: 'saturate(1.4) contrast(1.15) hue-rotate(-12deg)',
    previewRadius: 6,
    canvasBorder: 26,
    borderColor: '#FF5A2C',
    grayscale: false,
    insetRatio: 0.03,
    bgColor: '#2B1408',
    borderGlow: { blur: 14, color: '#FF5A2C' },
  },
  {
    id: 'peach',
    label: '蜜桃汽水',
    cssFilter: 'saturate(1.2) brightness(1.08) hue-rotate(-8deg)',
    previewRadius: 24,
    canvasBorder: 18,
    borderColor: '#FFD3DE',
    grayscale: false,
    insetRatio: 0.06,
    bgColor: '#FFF0F4',
    photoSoftRound: true,
  },
]

/** 特效配方：预览（DOM 叠加）与合成（Canvas 绘制）共用参数 */
export interface EffectSpec {
  id: string
  label: string
  /** 星点/粒子固定坐标（比例 0~1，固定种子稳定） */
  stars?: { x: number; y: number; r: number; alpha: number }[]
  /** 彩虹渐变色带（横向 5 色块） */
  rainbow?: boolean
  /** 噪点 + 扫描线（老电视） */
  tvNoise?: boolean
  /** 椭圆聚光 + 四角暗角 */
  spotlight?: boolean
  /** 波纹光斑 */
  ripple?: boolean
}

/** 星空粒子固定坐标（20 点，种子固定，预览与合成一致） */
const STAR_SEED_POINTS: { x: number; y: number; r: number; alpha: number }[] = [
  { x: 0.08, y: 0.12, r: 0.012, alpha: 0.9 },
  { x: 0.18, y: 0.32, r: 0.008, alpha: 0.7 },
  { x: 0.28, y: 0.08, r: 0.014, alpha: 0.85 },
  { x: 0.36, y: 0.45, r: 0.009, alpha: 0.6 },
  { x: 0.44, y: 0.18, r: 0.011, alpha: 0.8 },
  { x: 0.52, y: 0.62, r: 0.007, alpha: 0.65 },
  { x: 0.6, y: 0.1, r: 0.013, alpha: 0.9 },
  { x: 0.66, y: 0.38, r: 0.008, alpha: 0.7 },
  { x: 0.74, y: 0.55, r: 0.01, alpha: 0.75 },
  { x: 0.82, y: 0.14, r: 0.012, alpha: 0.85 },
  { x: 0.9, y: 0.42, r: 0.009, alpha: 0.7 },
  { x: 0.94, y: 0.72, r: 0.007, alpha: 0.6 },
  { x: 0.12, y: 0.68, r: 0.01, alpha: 0.75 },
  { x: 0.22, y: 0.85, r: 0.008, alpha: 0.65 },
  { x: 0.32, y: 0.92, r: 0.011, alpha: 0.8 },
  { x: 0.48, y: 0.82, r: 0.009, alpha: 0.7 },
  { x: 0.58, y: 0.92, r: 0.007, alpha: 0.6 },
  { x: 0.7, y: 0.78, r: 0.012, alpha: 0.85 },
  { x: 0.86, y: 0.88, r: 0.008, alpha: 0.7 },
  { x: 0.04, y: 0.5, r: 0.006, alpha: 0.55 },
]

export const EFFECT_SPECS: EffectSpec[] = [
  { id: 'none', label: '无特效' },
  { id: 'rainbow', label: '彩虹光晕', rainbow: true },
  { id: 'starry', label: '星空粒子', stars: STAR_SEED_POINTS },
  { id: 'tv', label: '老电视雪花', tvNoise: true },
  { id: 'spotlight', label: '聚光镜头', spotlight: true },
  { id: 'ripple', label: '梦境波纹', ripple: true },
]

/** 图片比例档位（宽/高），auto = 自动按原图比例 */
export interface RatioOption {
  id: string
  label: string
  w: number
  h: number
  auto: boolean
}

export const RATIO_OPTIONS: RatioOption[] = [
  { id: 'ratio-1-1', label: '1:1', w: 1, h: 1, auto: false },
  { id: 'ratio-4-3', label: '4:3', w: 4, h: 3, auto: false },
  { id: 'ratio-16-9', label: '16:9', w: 16, h: 9, auto: false },
  { id: 'ratio-3-4', label: '3:4', w: 3, h: 4, auto: false },
  { id: 'ratio-9-16', label: '9:16', w: 9, h: 16, auto: false },
  { id: 'ratio-auto', label: '自动', w: 0, h: 0, auto: true },
]

/** 常用比例判定容差（宽高比与标准值差值小于该值视为匹配） */
export const RATIO_TOLERANCE = 0.04

/** 常用比例宽高比数值（用于自动档判定） */
export const COMMON_RATIOS: { label: string; value: number }[] = [
  { label: '1:1', value: 1 },
  { label: '4:3', value: 4 / 3 },
  { label: '16:9', value: 16 / 9 },
  { label: '3:4', value: 3 / 4 },
  { label: '9:16', value: 9 / 16 },
]

export interface DiyAssets {
  decorStickers: DecorSticker[]
  samplePhoto: string
}

/** 已放置素材的自由变换参数（位置为 0~1 画面比例，scale 0.4~2.6，rotate -180~180） */
export interface PlacedTransform {
  /** 中心点 X（画面宽比例） */
  x: number
  /** 中心点 Y（画面高比例） */
  y: number
  scale: number
  rotate: number
}

/** 素材变换边界（手势操作共用） */
export const TRANSFORM_SCALE_MIN = 0.4
export const TRANSFORM_SCALE_MAX = 2.6
export const TRANSFORM_ROTATE_LIMIT = 180

/** 素材可放置上限 */
export const MAX_DECOR_COUNT = 6

export const TEXT_STYLES = [
  { id: 'white-black', label: '白字黑边', color: '#FFFFFF', stroke: '#000000' },
  { id: 'black-white', label: '黑字白边', color: '#161823', stroke: '#FFFFFF' },
  { id: 'orange-white', label: '橙字白边', color: '#E86A2C', stroke: '#FFFFFF' },
  { id: 'butter-brown', label: '黄油字棕边', color: '#FAC93E', stroke: '#714D28' },
  { id: 'berry-white', label: '草莓字白边', color: '#FF6B9D', stroke: '#FFFFFF' },
  { id: 'mint-deep', label: '薄荷字深边', color: '#4ED4A8', stroke: '#0E3D2E' },
  { id: 'sky-white', label: '天蓝字白边', color: '#4EA8FF', stroke: '#FFFFFF' },
  { id: 'violet-yellow', label: '亮紫字黄边', color: '#A855F7', stroke: '#FAC93E' },
] as const

export type TextStyleId = (typeof TEXT_STYLES)[number]['id']

/** 配文默认落位（画面底部居中） */
export const CAPTION_DEFAULT_TRANSFORM: PlacedTransform = {
  x: 0.5,
  y: 0.88,
  scale: 1,
  rotate: 0,
}
