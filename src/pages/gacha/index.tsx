/** 盲盒扭蛋机：随机缝合怪表情包 + 本地图鉴收集 */
import { View, Text, Image } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useCallback, useState } from 'react'
import { CustomNavSpace } from '@/components/custom-nav-space'
import { PetCompanion } from '@/components/pet-companion'
import { Network } from '@/network'
import { pickDailyDesign } from '@/lib/daily-design'
import { getGachaCollection, saveGachaCollect } from '@/lib/meme-store'
import type { MemeDesign } from '@/lib/types'

import './index.css'

/** 稀有度映射：机制 → 等级 */
const RARITY_BY_MECHANISM: Record<string, string> = {
  反转: '传说',
  可爱攻击: '传说',
  反差: '稀有',
  错位: '稀有',
}

function rarityOf(mechanism: string): string {
  return RARITY_BY_MECHANISM[mechanism] ?? '普通'
}

interface GachaResult {
  /** 缝合款唯一键：贴纸id×配文id */
  key: string
  sticker: MemeDesign
  caption: string
  rarity: string
  /** 今日限定款时为 true */
  isDaily: boolean
  /** 配文来自的款式（图鉴收录以贴纸款为准） */
}

export default function Gacha() {
  const [allDesigns, setAllDesigns] = useState<MemeDesign[]>([])
  const [result, setResult] = useState<GachaResult | null>(null)
  const [shaking, setShaking] = useState(false)
  const [collected, setCollected] = useState<string[]>([])
  const [showCatalog, setShowCatalog] = useState(false)
  const [loadError, setLoadError] = useState(false)

  const loadDesigns = useCallback((): Promise<MemeDesign[]> => {
    return Network.request<{ success: boolean; data?: { designs?: MemeDesign[] } }>({
      url: '/api/meme/designs',
      method: 'GET',
    }).then((res) => {
      const body = res?.data as { data?: { designs?: MemeDesign[] } } | null
      const designs = (body?.data?.designs ?? []).filter((item) => item.stickerImage)
      if (designs.length === 0) {
        throw new Error('款式库加载失败')
      }
      setAllDesigns(designs)
      setLoadError(false)
      return designs
    })
  }, [])

  useDidShow(() => {
    setCollected(getGachaCollection())
    loadDesigns().catch((error) => {
      console.error('[gacha] designs load failed', error)
      setLoadError(true)
    })
  })

  const dailyDesign = pickDailyDesign(allDesigns)
  const collectedSet = new Set(collected)

  const rollOnce = useCallback((designs: MemeDesign[]): GachaResult => {
    const sticker = designs[Math.floor(Math.random() * designs.length)]
    // 配文从其他款嫁接；若与贴纸原配文相同则顺延，保证缝合感
    let captionSource = designs[Math.floor(Math.random() * designs.length)]
    let guard = 0
    while (captionSource.caption === sticker.caption && guard < 8) {
      captionSource = designs[Math.floor(Math.random() * designs.length)]
      guard += 1
    }
    const caption = captionSource.caption === sticker.caption ? sticker.caption : captionSource.caption
    return {
      key: `${sticker.id}x${captionSource.id}`,
      sticker,
      caption,
      rarity: rarityOf(sticker.mechanism),
      isDaily: false,
    }
  }, [])

  const handleRoll = useCallback(() => {
    if (allDesigns.length === 0 || shaking) {
      return
    }
    setShaking(true)
    // 扭蛋动效 600ms 后出结果
    setTimeout(() => {
      setResult(rollOnce(allDesigns))
      setShaking(false)
    }, 600)
  }, [allDesigns, rollOnce, shaking])

  const handleRollDaily = useCallback(() => {
    if (!dailyDesign || shaking) {
      return
    }
    setResult({
      key: `daily-${dailyDesign.id}`,
      sticker: dailyDesign,
      caption: dailyDesign.caption,
      rarity: rarityOf(dailyDesign.mechanism),
      isDaily: true,
    })
  }, [dailyDesign, shaking])

  const handleCollect = useCallback(() => {
    if (!result) {
      return
    }
    saveGachaCollect(result.sticker.id)
    setCollected(getGachaCollection())
  }, [result])

  const gotoDesigns = useCallback(
    (designId: string) => {
      void Taro.navigateTo({ url: `/pages/designs/index?focus=${designId}` })
    },
    [],
  )

  const collectCount = collected.length
  const totalCount = allDesigns.length
  const alreadyCollected = result ? collectedSet.has(result.sticker.id) : false

  return (
    <View className="gacha-page flex min-h-screen flex-col">
      <CustomNavSpace />

      <View className="px-4 pb-2 pt-4">
        <View className="flex items-baseline justify-between">
          <Text className="text-lg font-semibold leading-8 text-[#161823]">盲盒扭蛋机</Text>
          <Text className="text-xs text-[#9A9FA6]">
            已收集 {collectCount}/{totalCount}
          </Text>
        </View>
        <Text className="mt-1 block text-sm font-normal leading-5 text-[#6B6F76]">
          随机缝合怪表情包，扭一次出一个
        </Text>
      </View>

      <View className="flex flex-col gap-3 px-4 pb-8 pt-2">
        {/* 扭蛋台 */}
        <View className="flex flex-col items-center gap-3 rounded-xl bg-white p-6">
          <View className={`gacha-ball ${shaking ? 'is-shaking' : ''}`}>
            <View className="gacha-ball-highlight" />
            <Text className="text-4xl font-bold text-[#E86A2C]">?</Text>
          </View>
          <View className="flex w-full flex-col gap-2">
            <View
              className={`flex items-center justify-center rounded-lg py-2.5 ${
                shaking || allDesigns.length === 0 ? 'bg-[#F4C9A8]' : 'bg-[#E86A2C]'
              }`}
              onClick={handleRoll}
            >
              <Text className="text-sm font-medium text-white">
                {allDesigns.length === 0 ? '工厂开机中…' : shaking ? '扭蛋滚动中…' : '免费扭一发'}
              </Text>
            </View>
            {dailyDesign ? (
              <View
                className="flex items-center justify-center rounded-lg border border-[#E86A2C] bg-white py-2.5"
                onClick={handleRollDaily}
              >
                <Text className="text-sm font-medium text-[#E86A2C]">扭今日限定</Text>
              </View>
            ) : null}
          </View>
          {loadError ? (
            <Text className="text-xs text-[#E86A2C]">款式库加载失败，请稍后再试</Text>
          ) : null}
        </View>

        {/* 结果卡 */}
        {result ? (
          <View key={result.key} className="gacha-result-pop flex flex-col gap-3 rounded-xl bg-white p-4">
            <View className="flex items-center justify-between">
              <Text className="text-sm font-semibold text-[#161823]">
                {result.sticker.title.split('｜')[0]} × 缝合配文
              </Text>
              <View
                className={`rounded-full px-2 py-0.5 ${
                  result.rarity === '传说'
                    ? 'bg-[#FAC93E]/40'
                    : result.rarity === '稀有'
                      ? 'bg-[#FAC93E]/20'
                      : 'bg-[#F4EDE2]'
                }`}
              >
                <Text className="text-xs font-medium text-[#B8860B]">{result.rarity}</Text>
              </View>
            </View>
            {result.isDaily ? (
              <View className="self-start rounded-full bg-[#FAC93E]/30 px-2 py-0.5">
                <Text className="text-xs font-medium text-[#B8860B]">今日限定</Text>
              </View>
            ) : null}
            <View className="flex items-center gap-3">
              <View className="h-28 w-28 shrink-0 overflow-hidden rounded-lg bg-[#F4EDE2]">
                <Image
                  src={result.sticker.stickerImage}
                  mode="aspectFill"
                  className="h-full w-full"
                />
              </View>
              <View className="flex min-w-0 flex-1 flex-col gap-1">
                <Text className="text-xl font-semibold leading-7 text-[#161823]">
                  {result.caption}
                </Text>
                <Text className="text-xs leading-4 text-[#9A9FA6]">
                  {result.isDaily
                    ? '今天工厂主推这一款，全平台同步上新'
                    : '缝合出新品，配文和贴纸撞出了新笑点'}
                </Text>
              </View>
            </View>
            <View className="flex gap-2 pt-1">
              <View
                className={`flex flex-1 items-center justify-center rounded-lg py-2.5 ${
                  alreadyCollected ? 'bg-[#F4EDE2]' : 'bg-[#E86A2C]'
                }`}
                onClick={() => {
                  if (!alreadyCollected) {
                    handleCollect()
                  }
                }}
              >
                <Text
                  className={`text-sm font-medium ${alreadyCollected ? 'text-[#9A9FA6]' : 'text-white'}`}
                >
                  {alreadyCollected ? '已收进图鉴' : '收进图鉴'}
                </Text>
              </View>
              <View
                className="flex flex-1 items-center justify-center rounded-lg border border-[#E86A2C] bg-white py-2.5"
                onClick={handleRoll}
              >
                <Text className="text-sm font-medium text-[#E86A2C]">再扭一发</Text>
              </View>
            </View>
          </View>
        ) : null}

        {/* 图鉴面板 */}
        {totalCount > 0 ? (
          <View className="flex flex-col gap-3 rounded-xl bg-white p-4">
            <View className="flex items-center justify-between">
              <Text className="text-base font-semibold text-[#161823]">我的图鉴</Text>
              <Text
                className="text-xs font-medium text-[#E86A2C]"
                onClick={() => {
                  setShowCatalog((prev) => !prev)
                }}
              >
                {showCatalog ? '收起' : '展开我的图鉴'}
              </Text>
            </View>
            <View className="h-1.5 w-full overflow-hidden rounded-full bg-[#F4EDE2]">
              <View
                className="h-full rounded-full bg-[#E86A2C]"
                style={{ width: `${totalCount > 0 ? Math.round((collectCount / totalCount) * 100) : 0}%` }}
              />
            </View>
            <Text className="text-xs text-[#9A9FA6]">
              收集进度 {collectCount}/{totalCount}，每天一款今日限定，跨天累积
            </Text>
            {showCatalog ? (
              <View className="grid grid-cols-4 gap-2 pt-1">
                {allDesigns.map((design) => {
                  const owned = collectedSet.has(design.id)
                  return (
                    <View
                      key={design.id}
                      className="flex flex-col items-center gap-1"
                      onClick={() => {
                        if (owned) {
                          gotoDesigns(design.id)
                        }
                      }}
                    >
                      <View
                        className={`aspect-square w-full overflow-hidden rounded-lg ${
                          owned ? 'bg-[#F4EDE2]' : 'bg-[#F4EDE2]/60'
                        }`}
                      >
                        {owned ? (
                          <Image
                            src={design.stickerImage}
                            mode="aspectFill"
                            className="h-full w-full"
                          />
                        ) : (
                          <View className="flex h-full w-full items-center justify-center">
                            <Text className="text-lg font-bold text-[#C9C1B4]">?</Text>
                          </View>
                        )}
                      </View>
                      <Text
                        className={`w-full truncate text-center text-xs ${
                          owned ? 'text-[#161823]' : 'text-[#C9C1B4]'
                        }`}
                      >
                        {owned ? design.caption : '未收集'}
                      </Text>
                    </View>
                  )
                })}
              </View>
            ) : null}
          </View>
        ) : null}
      </View>

      <PetCompanion pageKey="gacha" />
    </View>
  )
}
