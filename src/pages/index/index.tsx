import { View, Text, Image } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useCallback, useRef, useState } from 'react'
import { CustomNavSpace } from '@/components/custom-nav-space'
import { PetCompanion } from '@/components/pet-companion'
import { Network } from '@/network'
import { pickDailyDesign } from '@/lib/daily-design'
import { getLastBaked, saveLastBaked, type BakedDesign } from '@/lib/meme-store'
import { eventBus } from '@/lib/event-bus'
import { playRadio, pauseRadio, radioState } from '@/lib/radio'
import type { AnimatedMeme, MemeDesign } from '@/lib/types'

import './index.css'

const SCENE_TAGS = ['开心', '感谢', '收到', '拒绝', '道歉', '催促', '崩溃', '摆烂', '阴阳', '震惊', '宠溺', '好奇']

export default function Index() {
  const [lastBaked, setLastBaked] = useState<BakedDesign | null>(null)
  const lastBakedRef = useRef<BakedDesign | null>(null)
  const [featured, setFeatured] = useState<MemeDesign[]>([])
  /** 动图专区首屏预览（封面帧横滑，点击进专区播放） */
  const [animatedTeaser, setAnimatedTeaser] = useState<AnimatedMeme[]>([])
  const [loadError, setLoadError] = useState(false)
  /** 工厂电台开关（跨页面共享播放状态） */
  const [radioOn, setRadioOn] = useState(radioState.playing)

  const loadFeatured = useCallback(() => {
    void Network.request<{ success: boolean; data?: { designs?: MemeDesign[] } }>({
      url: '/api/meme/featured',
      method: 'GET',
    })
      .then((res) => {
        const body = res?.data as { data?: { designs?: MemeDesign[] } } | null
        const designs = body?.data?.designs ?? []
        if (designs.length > 0) {
          setFeatured(designs)
          setLoadError(false)
        } else {
          setLoadError(true)
        }
      })
      .catch((error) => {
        console.error('[index] featured load failed', error)
        setLoadError(true)
      })
  }, [])

  /** 动图专区首屏预览：取前 4 款封面帧横滑展示 */
  const loadAnimatedTeaser = useCallback(() => {
    void Network.request<{ success: boolean; data?: { animatedMemes?: AnimatedMeme[] } }>({
      url: '/api/meme/animated',
      method: 'GET',
    })
      .then((res) => {
        const body = res?.data as { data?: { animatedMemes?: AnimatedMeme[] } } | null
        const list = body?.data?.animatedMemes ?? []
        setAnimatedTeaser(list.slice(0, 4))
      })
      .catch((error) => {
        console.error('[index] animated teaser load failed', error)
      })
  }, [])

  useDidShow(() => {
    const current = getLastBaked()
    const prev = lastBakedRef.current
    setLastBaked(current)
    setRadioOn(radioState.playing)
    loadFeatured()
    loadAnimatedTeaser()
    // 回到首页时若有新出炉款，通知噜噜联动反馈
    if (current && current.id !== prev?.id) {
      eventBus.emit('meme:baked', { moodId: current.moodLabel })
    }
    lastBakedRef.current = current
  })

  const gotoDesigns = useCallback(() => {
    void Taro.navigateTo({ url: '/pages/designs/index' })
  }, [])

  const gotoInspire = useCallback(() => {
    void Taro.navigateTo({ url: '/pages/inspire/index' })
  }, [])

  const gotoDiy = useCallback(() => {
    void Taro.navigateTo({ url: '/pages/diy/index' })
  }, [])

  const gotoBattle = useCallback(() => {
    void Taro.navigateTo({ url: '/pages/battle/index' })
  }, [])

  const gotoGacha = useCallback(() => {
    void Taro.navigateTo({ url: '/pages/gacha/index' })
  }, [])

  const gotoGachaDaily = useCallback(() => {
    void Taro.navigateTo({ url: '/pages/gacha/index' })
  }, [])

  const gotoDynamic = useCallback(() => {
    void Taro.navigateTo({ url: '/pages/dynamic/index' })
  }, [])

  const gotoHot = useCallback(() => {
    void Taro.navigateTo({ url: '/pages/hot/index' })
  }, [])

  const toggleRadio = useCallback(() => {
    if (radioOn) {
      pauseRadio()
      setRadioOn(false)
    } else {
      playRadio()
      setRadioOn(true)
    }
  }, [radioOn])

  const dailyDesign = pickDailyDesign(featured.length > 0 ? featured : [])
  const dailyFromFeatured = featured.find((item) => item.id === dailyDesign?.id) ?? null

  return (
    <View className="index-page flex flex-col">
      <CustomNavSpace />

      <View className="px-4 pb-2 pt-4">
        <View className="flex items-center justify-between">
          <Text className="block text-lg font-semibold leading-8 text-[#161823]">表情包工厂</Text>
          <View
            className={`flex items-center gap-1 rounded-full border border-[#F3E8D9] px-3 py-1.5 ${
              radioOn ? 'bg-[#E86A2C]' : 'bg-white'
            }`}
            aria-role="button"
            aria-label="工厂电台"
            onClick={toggleRadio}
          >
            <Text className={`text-xs ${radioOn ? 'text-white' : 'text-[#E86A2C]'}`}>
              {radioOn ? '♪ 电台播放中' : '♪ 工厂电台'}
            </Text>
          </View>
        </View>
        <Text className="mt-1 block text-sm font-normal leading-5 text-[#6B6F76]">
          选情绪出炉表情包，自拍也能做同款
        </Text>
      </View>

      <View className="flex flex-col gap-3 px-4 pb-8 pt-3">
        {lastBaked ? (
          <View className="flex items-center gap-3 rounded-2xl border border-[#F3E8D9] bg-white p-3">
            <View className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[#F4EDE2]">
              <Image src={lastBaked.stickerImage} mode="aspectFill" className="h-full w-full" />
            </View>
            <View className="flex min-w-0 flex-1 flex-col">
              <Text className="text-xs font-medium text-[#E86A2C]">刚出炉的那款</Text>
              <Text className="mt-0.5 truncate text-sm font-medium text-[#161823]">
                {lastBaked.caption}
              </Text>
            </View>
            <Text className="text-xs text-[#9A9FA6]">{lastBaked.moodLabel}</Text>
          </View>
        ) : null}

        {dailyFromFeatured ? (
          <View
            className="banner-daily relative flex items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-[#FCE9B8] to-[#FAC93E]/60 p-3"
            onClick={gotoGachaDaily}
          >
            <View className="banner-daily-shine" />
            <View className="h-14 w-14 shrink-0 overflow-hidden rounded-lg">
              <Image
                src={dailyFromFeatured.stickerImage}
                mode="aspectFit"
                className="h-full w-full"
              />
            </View>
            <View className="flex min-w-0 flex-1 flex-col">
              <View className="flex items-center gap-1.5">
                <View className="rounded-full bg-[#E86A2C] px-1.5 py-0.5">
                  <Text className="text-xs font-medium text-white">今日限定</Text>
                </View>
                <Text className="truncate text-xs text-[#6B6F76]">
                  {dailyFromFeatured.title.split('｜')[0]}
                </Text>
              </View>
              <Text className="mt-0.5 truncate text-sm font-semibold text-[#161823]">
                {dailyFromFeatured.caption}
              </Text>
            </View>
            <Text className="shrink-0 text-xs font-medium text-[#E86A2C]">去收 →</Text>
          </View>
        ) : null}

        <View className="flex flex-col gap-2 rounded-2xl border border-[#F3E8D9] bg-white p-4">
          <View className="flex items-center justify-between">
            <Text className="text-base font-semibold text-[#161823]">今日主打</Text>
            <Text className="text-xs text-[#9A9FA6]" onClick={gotoDesigns}>
              全部款式 →
            </Text>
          </View>
          {loadError ? (
            <View className="flex items-center justify-center py-4">
              <Text className="text-xs text-[#9A9FA6]">主打款加载失败，点右侧重试</Text>
              <Text className="ml-2 text-xs font-medium text-[#E86A2C]" onClick={loadFeatured}>
                重试
              </Text>
            </View>
          ) : (
            <View className="flex gap-2 overflow-x-auto pt-1">
              {featured.map((design) => (
                <View
                  key={design.id}
                  className="flex w-24 shrink-0 flex-col items-center gap-1 rounded-lg bg-[#FFF7EE] p-2"
                  onClick={gotoDesigns}
                >
                  <Image
                    src={design.stickerImage}
                    mode="aspectFill"
                    className="h-20 w-20 rounded-lg"
                  />
                  <Text className="w-full truncate text-center text-xs font-medium text-[#161823]">
                    {design.caption}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* 热门表情包醒目入口：渐变底 + 呼吸光效（任务 4） */}
        <View className="hot-entry-card" onClick={gotoHot}>
          <View className="hot-entry-glow" />
          <View className="flex items-center gap-3">
            <View className="hot-entry-icon flex h-10 w-10 items-center justify-center rounded-xl">
              <Text className="text-xl">🔥</Text>
            </View>
            <View className="flex min-w-0 flex-1 flex-col">
              <View className="flex items-center gap-2">
                <Text className="text-base font-bold text-white">热门表情包</Text>
                <View className="rounded-full bg-white/25 px-2 py-0.5">
                  <Text className="text-xs font-bold tracking-wider text-white">HOT</Text>
                </View>
              </View>
              <Text className="mt-0.5 text-xs text-white/85">
                网络热梗 · 噜噜 拉布布 奶龙 袋鼠 大肥鱼
              </Text>
            </View>
            <View className="hot-entry-cta rounded-full px-3 py-1.5">
              <Text className="text-xs font-bold text-white">去围观 →</Text>
            </View>
          </View>
          <View className="mt-2.5 flex gap-1.5 overflow-hidden">
            {['🦫', '👾', '🐲', '🐷', '🦘', '🐟', '🐱', '🐶'].map((emoji) => (
              <View key={emoji} className="hot-entry-chip flex h-6 w-6 items-center justify-center rounded-md bg-white/20">
                <Text className="text-xs">{emoji}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* 自拍表情工坊：渐变描边流光特效突出（任务 5） */}
        <View className="diy-entry-card" onClick={gotoDiy}>
          <View className="diy-entry-shine" />
          <View className="flex items-center gap-3">
            <View className="diy-entry-icon flex h-10 w-10 items-center justify-center rounded-xl">
              <Text className="text-xl">🤳</Text>
            </View>
            <View className="flex min-w-0 flex-1 flex-col">
              <View className="flex items-center gap-1.5">
                <Text className="text-sm font-semibold text-[#161823]">自拍表情工坊</Text>
                <View className="diy-entry-badge rounded-full px-1.5 py-0.5">
                  <Text className="text-xs font-bold text-white">人气爆款</Text>
                </View>
              </View>
              <Text className="text-xs text-[#9A9FA6]">拍照上传 · 多种风格 · DIY 生成</Text>
            </View>
            <Text className="text-sm font-medium text-[#E86A2C]">开工 →</Text>
          </View>
          <View className="flex gap-2 pt-1">
            {['贴纸描边', '复古胶片', '黑白漫画', '奶油柔和'].map((style) => (
              <View key={style} className="rounded-full bg-[#FFF7EE] px-2 py-0.5">
                <Text className="text-xs text-[#E86A2C]">{style}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className="flex gap-3">
          <View
            className="flex flex-1 flex-col gap-2 rounded-2xl border border-[#F3E8D9] bg-white p-4"
            onClick={gotoDesigns}
          >
            <View className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#FFF3D6] to-[#FFE7B3]">
              <Text className="text-xl">🎨</Text>
            </View>
            <Text className="text-sm font-semibold text-[#161823]">表情包设计稿库</Text>
            <Text className="text-xs text-[#9A9FA6]">全量款式 · 复制配文与提示词</Text>
            <Text className="mt-1 text-sm font-medium text-[#E86A2C]">去逛 →</Text>
          </View>
          <View
            className="flex flex-1 flex-col gap-2 rounded-2xl border border-[#F3E8D9] bg-white p-4"
            onClick={gotoInspire}
          >
            <View className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#F0E6FF] to-[#E2D4FF]">
              <Text className="text-xl">✨</Text>
            </View>
            <Text className="text-sm font-semibold text-[#161823]">AI 灵感工坊</Text>
            <Text className="text-xs text-[#9A9FA6]">一句话 · 生成新设计稿</Text>
            <Text className="mt-1 text-sm font-medium text-[#E86A2C]">开工 →</Text>
          </View>
        </View>

        <View className="flex gap-3">
          <View
            className="flex flex-1 flex-col gap-2 rounded-2xl border border-[#F3E8D9] bg-white p-4"
            onClick={gotoBattle}
          >
            <View className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#DFF0FF] to-[#C4E4FF]">
              <Text className="text-xl">⚔️</Text>
            </View>
            <Text className="text-sm font-semibold text-[#161823]">斗图军师</Text>
            <Text className="text-xs text-[#9A9FA6]">AI 选图 · 斗图三连反击</Text>
            <Text className="mt-1 text-sm font-medium text-[#E86A2C]">出招 →</Text>
          </View>
          <View
            className="flex flex-1 flex-col gap-2 rounded-2xl border border-[#F3E8D9] bg-white p-4"
            onClick={gotoGacha}
          >
            <View className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#DFF5EC] to-[#C2ECD8]">
              <Text className="text-xl">🎰</Text>
            </View>
            <Text className="text-sm font-semibold text-[#161823]">盲盒扭蛋机</Text>
            <Text className="text-xs text-[#9A9FA6]">随机缝合 · 收集本地图鉴</Text>
            <Text className="mt-1 text-sm font-medium text-[#E86A2C]">去扭 →</Text>
          </View>
        </View>

        <View
          className="flex flex-col gap-2 rounded-2xl border border-[#F3E8D9] bg-white p-4"
          aria-role="button"
          aria-label="动态表情包专区"
          onClick={gotoDynamic}
        >
          <View className="flex items-center gap-3">
            <View className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#FFE9D4] to-[#FFD6AE]">
              <Text className="text-xl">🎞️</Text>
            </View>
            <View className="flex min-w-0 flex-1 flex-col">
              <Text className="text-sm font-semibold text-[#161823]">动态表情包</Text>
              <Text className="text-xs text-[#9A9FA6]">工厂动态上新 · 会动的才好斗图</Text>
            </View>
            <Text className="text-sm font-medium text-[#E86A2C]">去逛 →</Text>
          </View>
          {animatedTeaser ? (
            <View className="flex gap-2 overflow-x-auto pt-1">
              {animatedTeaser.map((meme) => (
                <View key={meme.id} className="relative h-20 w-20 shrink-0">
                  <Image src={meme.coverImage} mode="aspectFill" className="h-full w-full rounded-lg" />
                  <View className="absolute bottom-0 left-0 right-0 rounded-b-lg bg-black/45 py-0.5">
                    <Text className="text-center text-xs text-white">▶ 动态</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        <View className="flex flex-col gap-2 rounded-2xl border border-[#F3E8D9] bg-white p-4">
          <Text className="text-base font-semibold text-[#161823]">按聊天场景找</Text>
          <View className="flex flex-wrap gap-2 pt-1">
            {SCENE_TAGS.map((tag) => (
              <View
                key={tag}
                className="rounded-full border border-[#F3E8D9] bg-[#FFF7EE] px-3 py-1"
                onClick={() => {
                  void Taro.navigateTo({
                    url: `/pages/designs/index?scene=${encodeURIComponent(tag)}`,
                  })
                }}
              >
                <Text className="text-xs text-[#6B6F76]">{tag}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <PetCompanion pageKey="home" />
    </View>
  )
}
