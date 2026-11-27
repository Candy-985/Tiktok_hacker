/**
 * 表情包工厂本地存储工具：最近一次出炉记录、收藏的设计稿。
 * 跨页面共享走本地缓存 + eventBus 通知，不依赖云数据库。
 */
import Taro from '@tarojs/taro'

export interface BakedDesign {
  id: string
  moodLabel: string
  title: string
  caption: string
  stickerImage: string
  mechanism: string
}

export interface LatestInspire {
  idea: string
  count: number
}

const BAKED_KEY = 'meme-factory:last-baked'
const INSPIRE_KEY = 'meme-factory:last-inspire'
const FAVORITE_KEY = 'meme-factory:favorites'

function readJson<T>(key: string): T | null {
  try {
    const raw = Taro.getStorageSync(key)
    if (!raw) return null
    return JSON.parse(raw as string) as T
  } catch (error) {
    console.warn('[meme-store] read failed', key, error)
    return null
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    Taro.setStorageSync(key, JSON.stringify(value))
  } catch (error) {
    console.warn('[meme-store] write failed', key, error)
  }
}

/** 记录最近一次出炉（来自卡内或落地页设计稿库） */
export function saveLastBaked(design: BakedDesign): void {
  writeJson(BAKED_KEY, design)
}

export function getLastBaked(): BakedDesign | null {
  return readJson<BakedDesign>(BAKED_KEY)
}

/** 记录最近一次 AI 灵感工坊生成 */
export function saveLastInspire(inspire: LatestInspire): void {
  writeJson(INSPIRE_KEY, inspire)
}

export function getLastInspire(): LatestInspire | null {
  return readJson<LatestInspire>(INSPIRE_KEY)
}

/** 收藏设计稿（按设计稿 id 去重） */
export function saveFavorite(id: string): void {
  const list = readJson<string[]>(FAVORITE_KEY) ?? []
  if (!list.includes(id)) {
    list.push(id)
    writeJson(FAVORITE_KEY, list)
  }
}

export function getFavorites(): string[] {
  return readJson<string[]>(FAVORITE_KEY) ?? []
}

/** 批量写入收藏（收藏/取消收藏用，覆盖式） */
export function saveFavorites(list: string[]): void {
  writeJson(FAVORITE_KEY, list)
}

/** 扭蛋图鉴收藏（按设计稿 id 去重，跨天累积） */
const GACHA_KEY = 'meme-factory:gacha-collection'

export function saveGachaCollect(id: string): void {
  const list = readJson<string[]>(GACHA_KEY) ?? []
  if (!list.includes(id)) {
    list.push(id)
    writeJson(GACHA_KEY, list)
  }
}

export function getGachaCollection(): string[] {
  return readJson<string[]>(GACHA_KEY) ?? []
}

/** 动图收藏（与设计稿收藏分开存储，按动图 id 去重） */
const FAV_GIF_KEY = 'meme-factory:fav-animated'

export function getFavAnimatedIds(): string[] {
  return readJson<string[]>(FAV_GIF_KEY) ?? []
}

export function saveFavAnimatedIds(ids: string[]): void {
  writeJson(FAV_GIF_KEY, ids)
}

/** 热门表情收藏（按热门素材 id 去重，热门专区用） */
const FAV_HOT_KEY = 'meme-factory:fav-hot'

export function getFavHotIds(): string[] {
  return readJson<string[]>(FAV_HOT_KEY) ?? []
}

export function saveFavHotIds(ids: string[]): void {
  writeJson(FAV_HOT_KEY, ids)
}

/** AI 灵感工坊收藏（存完整设计稿对象，按 id 去重，上限 20 条先进先出） */
const FAV_INSPIRE_KEY = 'meme-factory:fav-inspire'

export interface StoredInspireDesign {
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

export function getFavInspireDesigns(): StoredInspireDesign[] {
  return readJson<StoredInspireDesign[]>(FAV_INSPIRE_KEY) ?? []
}

export function saveFavInspireDesigns(list: StoredInspireDesign[]): void {
  writeJson(FAV_INSPIRE_KEY, list)
}
