import { useCallback, useState } from 'react'
import Taro, { useLoad } from '@tarojs/taro'
import { Image, Text, Video, View } from '@tarojs/components'
import { CustomNavSpace } from '@/components/custom-nav-space'
import { usePrivacyGate } from '@/hooks/use-privacy-gate'
import { PetCompanion } from '@/components/pet-companion'
import { Network } from '@/network'
import { MOOD_LABELS, type AnimatedMeme } from '@/lib/types'
import { saveVideoFileToAlbum, showAlbumFailure } from '@/lib/album'
import { saveLastBaked, getFavAnimatedIds, saveFavAnimatedIds } from '@/lib/meme-store'
import { eventBus } from '@/lib/event-bus'

import './index.css'

/** 动图专区情绪筛选项（与卡片情绪一致） */
const MOOD_FILTERS: Array<{ id: string; label: string }> = [
  { id: '全部', label: '全部' },
  { id: 'breakdown', label: '崩溃' },
  { id: 'chill', label: '摆烂' },
  { id: 'wronged', label: '委屈' },
  { id: 'broke', label: '没钱' },
  { id: 'lucky', label: '暴富' },
  { id: 'happy', label: '开心' },
]

export default function Dynamic() {
  /** 隐私授权弹层：剪贴板/相册等隐私接口需要用户同意时挂起并弹层 */
  const privacyGate = usePrivacyGate()
  const [animatedMemes, setAnimatedMemes] = useState<AnimatedMeme[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [activeMoodId, setActiveMoodId] = useState('全部')
  /** 当前激活播放的动图 id：限制同屏只自动播放一张，其余显示封面帧轻量加载 */
  const [playingId, setPlayingId] = useState('')
  /** 已收藏动图 id 集合（本地存储） */
  const [favIds, setFavIds] = useState<Set<string>>(new Set())
  /** 正在保存的动图 id（下载+写相册中） */
  const [savingId, setSavingId] = useState('')

  const loadAnimated = useCallback((moodId: string) => {
    setLoading(true)
    setLoadError(false)
    const url =
      moodId && moodId !== '全部' ? `/api/meme/animated?moodId=${moodId}` : '/api/meme/animated'
    void Network.request<{ success: boolean; data?: { animatedMemes?: AnimatedMeme[] } }>({
      url,
      method: 'GET',
    })
      .then((res) => {
        const body = res?.data as { data?: { animatedMemes?: AnimatedMeme[] } } | null
        const list = body?.data?.animatedMemes ?? []
        setAnimatedMemes(list)
        if (list.length > 0) {
          setLoadError(false)
          setPlayingId((prev) => (list.some((item) => item.id === prev) ? prev : list[0].id))
        } else {
          setLoadError(true)
        }
      })
      .catch((error) => {
        console.error('[dynamic] animated load failed', error)
        setLoadError(true)
      })
      .finally(() => {
        setLoading(false)
      })
  }, [])

  useLoad((options) => {
    const moodId = typeof options?.moodId === 'string' && options.moodId ? options.moodId : '全部'
    setActiveMoodId(moodId)
    setFavIds(new Set(getFavAnimatedIds()))
    loadAnimated(moodId)
  })

  /** 收藏/取消收藏动图（本地存储） */
  const handleToggleFav = useCallback((meme: AnimatedMeme) => {
    setFavIds((prev) => {
      const next = new Set(prev)
      if (next.has(meme.id)) {
        next.delete(meme.id)
      } else {
        next.add(meme.id)
      }
      saveFavAnimatedIds(Array.from(next))
      return next
    })
  }, [])

  /** 保存动图到设备相册：先下载临时文件，再写相册，失败按原因给指引 */
  const handleSaveVideo = useCallback(
    (meme: AnimatedMeme) => {
      if (savingId) {
        return
      }
      setSavingId(meme.id)
      Network.downloadFile({
        url: meme.videoUrl,
        success: (res) => {
          if (!res.tempFilePath) {
            setSavingId('')
            showAlbumFailure({ ok: false, reason: 'download' })
            return
          }
          void saveVideoFileToAlbum(res.tempFilePath).then((result) => {
            setSavingId('')
            if (result.ok) {
              void Taro.showToast({ title: '动图已保存到相册', icon: 'success', duration: 1500 })
              return
            }
            showAlbumFailure(result)
          })
        },
        fail: (error) => {
          setSavingId('')
          console.error('[dynamic] download video failed', error)
          showAlbumFailure({ ok: false, reason: 'download' })
        },
      })
    },
    [savingId],
  )

  const handlePickMood = useCallback(
    (moodId: string) => {
      setActiveMoodId(moodId)
      setPlayingId('')
      loadAnimated(moodId)
    },
    [loadAnimated],
  )

  /** 二次创作：携带动图基底贴纸进 DIY 工坊（进入即选风格加工），并通知噜噜感知 */
  const handleRemix = useCallback((meme: AnimatedMeme) => {
    saveLastBaked({
      id: meme.id,
      moodLabel: MOOD_LABELS[meme.moodId] ?? '动态表情',
      title: meme.title,
      caption: meme.caption,
      stickerImage: meme.stickerImage,
      mechanism: '动态改编',
    })
    eventBus.emit('meme:mood', { moodLabel: meme.caption })
    void Taro.navigateTo({
      url: `/pages/diy/index?baseImage=${encodeURIComponent(meme.stickerImage)}&baseTitle=${encodeURIComponent(
        meme.title,
      )}&remix=1`,
    })
  }, [])

  return (
    <View className="dynamic-page flex min-h-screen flex-col">
      <CustomNavSpace />

      <View className="px-4 pb-2 pt-4">
        <Text className="block text-lg font-semibold leading-8 text-[#161823]">动态表情包</Text>
        <Text className="mt-1 block text-sm font-normal leading-5 text-[#6B6F76]">
          会动的表情才好斗图 · 挑一张直接开工改编
        </Text>
      </View>

      <View className="flex flex-col gap-3 px-4 pb-8 pt-2">
        {/* 情绪筛选 */}
        <View className="flex flex-wrap gap-2">
          {MOOD_FILTERS.map((mood) => (
            <View
              key={mood.id}
              className={`rounded-full px-3 py-1.5 ${
                activeMoodId === mood.id ? 'bg-[#FF8A3D]' : 'bg-white'
              }`}
              aria-role="button"
              aria-label={`动图筛选${mood.label}`}
              onClick={() => handlePickMood(mood.id)}
            >
              <Text className={`text-xs ${activeMoodId === mood.id ? 'font-medium text-white' : 'text-[#6B6F76]'}`}>
                {mood.label}
              </Text>
            </View>
          ))}
        </View>

        {loading ? (
          <View className="flex flex-col items-center gap-2 rounded-xl bg-white py-10">
            <Text className="text-3xl">🎞️</Text>
            <Text className="text-sm text-[#9A9FA6]">动图上架中…</Text>
          </View>
        ) : null}

        {loadError && !loading ? (
          <View className="flex flex-col items-center gap-2 rounded-xl bg-white py-10">
            <Text className="text-3xl">🌀</Text>
            <Text className="text-sm text-[#9A9FA6]">动图加载失败了，点这里重试</Text>
            <View className="mt-1 rounded-lg bg-[#FF8A3D] px-4 py-2" onClick={() => loadAnimated(activeMoodId)}>
              <Text className="text-sm font-medium text-white">重新加载</Text>
            </View>
          </View>
        ) : null}

        {/* 动图卡片列表 */}
        {!loading && !loadError
          ? animatedMemes.map((meme) => (
              <View key={meme.id} className="flex flex-col gap-2 rounded-xl bg-white p-3">
                <View className="flex items-center gap-2">
                  <Text className="truncate text-xs font-medium text-[#E86A2C]">{meme.title}</Text>
                  <View className="shrink-0 rounded-full bg-[#FAC93E]/30 px-2 py-0.5">
                    <Text className="text-xs font-medium text-[#B8860B]">动态</Text>
                  </View>
                  <View className="flex-1" />
                  <Text className="shrink-0 text-xs text-[#9A9FA6]">{MOOD_LABELS[meme.moodId] ?? ''}</Text>
                </View>
                <View className="relative overflow-hidden rounded-lg bg-[#F4EDE2]">
                  {playingId === meme.id ? (
                    <Video
                      id={`gif-video-${meme.id}`}
                      className="gif-video"
                      src={meme.videoUrl}
                      poster={meme.coverImage}
                      autoplay
                      muted
                      showFullscreenBtn={false}
                      showPlayBtn={false}
                      objectFit="cover"
                      onEnded={() => {
                        // 短循环：播完立即从头再播（无 loop 属性，卡片场景用事件续播）
                        setPlayingId('')
                        setTimeout(() => setPlayingId(meme.id), 40)
                      }}
                      onError={(event) => {
                        console.error('[dynamic] video play error', meme.id, event?.detail)
                        setPlayingId('')
                      }}
                    />
                  ) : (
                    <View
                      className="gif-cover flex items-center justify-center"
                      aria-role="button"
                      aria-label={`播放${meme.title}`}
                      onClick={() => setPlayingId(meme.id)}
                    >
                      <Image className="gif-cover-img" src={meme.coverImage} mode="aspectFit" />
                      <View className="gif-play-badge">
                        <Text className="text-xs font-semibold leading-4 text-white">▶ 点我播放</Text>
                      </View>
                    </View>
                  )}
                  <View className="gif-caption-strip">
                    <Text className="block text-center text-sm font-semibold leading-4.5 text-[#FFF3E2]">
                      「{meme.caption}」
                    </Text>
                  </View>
                </View>
                <Text className="text-xs leading-4 text-[#6B6F76]">动态创意：{meme.motionGag}</Text>
                <View className="flex gap-2">
                  <View
                    className="flex flex-1 items-center justify-center rounded-lg bg-[#FF8A3D] py-2"
                    aria-role="button"
                    aria-label={`二次创作${meme.title}`}
                    onClick={() => handleRemix(meme)}
                  >
                    <Text className="text-sm font-semibold text-white">🎨 二次创作</Text>
                  </View>
                  <View
                    className="flex items-center justify-center rounded-lg border border-[#E86A2C] px-3 py-2"
                    aria-role="button"
                    aria-label={`保存${meme.title}`}
                    onClick={() => handleSaveVideo(meme)}
                  >
                    <Text className="text-sm font-medium text-[#E86A2C]">
                      {savingId === meme.id ? '保存中…' : '⬇ 保存'}
                    </Text>
                  </View>
                  <View
                    className={`flex items-center justify-center rounded-lg border px-3 py-2 ${
                      favIds.has(meme.id) ? 'border-[#FAC93E] bg-[#FAC93E]/15' : 'border-[#C9C1B4]'
                    }`}
                    aria-role="button"
                    aria-label={`收藏${meme.title}`}
                    onClick={() => handleToggleFav(meme)}
                  >
                    <Text
                      className={`text-sm font-medium ${
                        favIds.has(meme.id) ? 'text-[#B8860B]' : 'text-[#9A9FA6]'
                      }`}
                    >
                      {favIds.has(meme.id) ? '★ 已收藏' : '☆ 收藏'}
                    </Text>
                  </View>
                  <View
                    className="flex items-center justify-center rounded-lg border border-[#E86A2C] px-3 py-2"
                    aria-role="button"
                    aria-label={`切播${meme.title}`}
                    onClick={() => setPlayingId(meme.id)}
                  >
                    <Text className="text-sm font-medium text-[#E86A2C]">播放</Text>
                  </View>
                </View>
              </View>
            ))
          : null}
      </View>

      {privacyGate}

      <PetCompanion pageKey="dynamic" />
    </View>
  )
}
