import { View, Text, Image } from '@tarojs/components'
import Taro, { useDidShow, useLoad } from '@tarojs/taro'
import { useCallback, useEffect, useState } from 'react'
import { CustomNavSpace } from '@/components/custom-nav-space'
import { usePrivacyGate } from '@/hooks/use-privacy-gate'
import { ManualCopySheet } from '@/components/manual-copy-sheet'
import { PetCompanion } from '@/components/pet-companion'
import { Network } from '@/network'
import { copyTextDetailed, describeCopyFailure } from '@/lib/clipboard'
import { getFavorites, saveFavorites, saveLastBaked } from '@/lib/meme-store'
import { eventBus } from '@/lib/event-bus'
import { MOOD_LABELS, type MemeDesign } from '@/lib/types'

import './index.css'

export default function Designs() {
  /** 隐私授权弹层：剪贴板/相册等隐私接口需要用户同意时挂起并弹层 */
  const privacyGate = usePrivacyGate()
  const [designs, setDesigns] = useState<MemeDesign[]>([])
  const [sceneTags, setSceneTags] = useState<string[]>(['全部'])
  const [activeScene, setActiveScene] = useState('全部')
  const [negativePrompt] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  /** 复制通道不可用时的手动复制面板内容 */
  const [manualCopy, setManualCopy] = useState<{ title: string; hint: string; text: string } | null>(
    null,
  )
  /** 从图鉴/今日限定跳入时展开的目标款 */
  const [focusId, setFocusId] = useState('')
  /** 筛选维度：场景 / 情绪 / 收藏 */
  const [dimension, setDimension] = useState<'scene' | 'mood' | 'fav'>('scene')
  const [activeMood, setActiveMood] = useState('全部')
  /** 全量款式（情绪/收藏维度本地过滤） */
  const [allDesigns, setAllDesigns] = useState<MemeDesign[]>([])
  /** 已收藏款 id 集合（本地存储） */
  const [favSet, setFavSet] = useState<Set<string>>(new Set())

  /** 路由参数解码兜底：navigateTo 携带的 query 可能以编码态到达，还原成裸中文 */
  const decodeSceneParam = useCallback((value: string): string => {
    if (!value || !/%[0-9A-Fa-f]{2}/.test(value)) {
      return value
    }
    try {
      const decoded = decodeURIComponent(value)
      return decoded || value
    } catch (error) {
      console.error('[designs] scene decode failed', error)
      return value
    }
  }, [])

  const loadDesigns = useCallback((scene: string) => {
    setLoading(true)
    // query 直接传裸中文：编码由请求传输层统一处理，避免重复编码导致服务端匹配不到场景
    const url =
      scene && scene !== '全部'
        ? `/api/meme/designs?scene=${scene}`
        : '/api/meme/designs'
    void Network.request<{ success: boolean; data?: { designs?: MemeDesign[]; sceneTags?: string[] } }>(
      {
        url,
        method: 'GET',
      },
    )
      .then((res) => {
        const body =
          res?.data as { data?: { designs?: MemeDesign[]; sceneTags?: string[] } } | null
        const list = body?.data?.designs ?? []
        const tags = body?.data?.sceneTags ?? ['全部']
        if (list.length > 0) {
          setDesigns(list)
          setSceneTags(tags)
          setLoadError(false)
          // 全量库只在「全部」时缓存（情绪/收藏维度本地过滤用）
          if (!scene || scene === '全部') {
            setAllDesigns(list)
          }
        } else {
          setDesigns([])
          setLoadError(true)
        }
      })
      .catch((error) => {
        console.error('[designs] load failed', error)
        setDesigns([])
        setLoadError(true)
      })
      .finally(() => {
        setLoading(false)
      })
  }, [])

  useLoad((options) => {
    const rawScene = typeof options?.scene === 'string' ? options.scene : ''
    const scene = decodeSceneParam(rawScene)
    const focus = typeof options?.focus === 'string' ? options.focus : ''
    if (focus) {
      setFocusId(focus)
    }
    if (scene) {
      setActiveScene(scene)
      loadDesigns(scene)
    } else {
      loadDesigns('全部')
    }
  })

  useDidShow(() => {
    if (!loading && designs.length === 0 && !loadError) {
      loadDesigns(activeScene)
    }
    setFavSet(new Set(getFavorites()))
  })

  const handlePickScene = useCallback((scene: string) => {
    setActiveScene(scene)
    setExpandedId(null)
    setDimension('scene')
    loadDesigns(scene)
  }, [loadDesigns])

  /** 切换情绪维度：全量本地过滤（崩溃/摆烂/委屈/没钱/暴富/开心），并联动噜噜情绪反馈 */
  const handlePickMood = useCallback(
    (moodLabel: string) => {
      setActiveMood(moodLabel)
      setExpandedId(null)
      if (moodLabel !== '全部') {
        eventBus.emit('meme:mood', { moodLabel })
      }
      const applyFilter = (list: MemeDesign[]) => {
        // 「全部」= 全量库；具体情绪按 moodId 过滤
        setDesigns(
          moodLabel === '全部'
            ? list
            : list.filter((item) => MOOD_LABELS[item.moodId] === moodLabel),
        )
      }
      if (allDesigns.length === 0) {
        // 全量未就绪：先拉一次全量再过滤
        void Network.request<{ success: boolean; data?: { designs?: MemeDesign[] } }>({
          url: '/api/meme/designs',
          method: 'GET',
        }).then((res) => {
          const body = res?.data as { data?: { designs?: MemeDesign[] } } | null
          const list = body?.data?.designs ?? []
          setAllDesigns(list)
          setLoadError(list.length === 0)
          applyFilter(list)
        })
        return
      }
      applyFilter(allDesigns)
    },
    [allDesigns],
  )

  /** 切换收藏维度：显示已收藏款 */
  const handlePickFav = useCallback(() => {
    setExpandedId(null)
    const ids = new Set(getFavorites())
    setFavSet(ids)
    if (allDesigns.length === 0) {
      void Network.request<{ success: boolean; data?: { designs?: MemeDesign[] } }>({
        url: '/api/meme/designs',
        method: 'GET',
      }).then((res) => {
        const body = res?.data as { data?: { designs?: MemeDesign[] } } | null
        const list = body?.data?.designs ?? []
        setAllDesigns(list)
        setLoadError(false)
        setDesigns(list.filter((item) => ids.has(item.id)))
      })
      return
    }
    setDesigns(allDesigns.filter((item) => ids.has(item.id)))
  }, [allDesigns])

  /** 收藏 / 取消收藏一款 */
  const handleToggleFavorite = useCallback((id: string) => {
    const current = new Set(getFavorites())
    if (current.has(id)) {
      current.delete(id)
    } else {
      current.add(id)
    }
    saveFavorites([...current])
    setFavSet(current)
  }, [])

  // 图鉴/今日限定跳入：列表就绪后自动展开目标款的提示词区
  useEffect(() => {
    if (focusId && designs.length > 0) {
      if (designs.some((item) => item.id === focusId)) {
        setExpandedId(focusId)
      }
      setFocusId('')
    }
  }, [designs, focusId])

  const handleCopy = useCallback(async (design: MemeDesign, content: string, label: string) => {
    const result = await copyTextDetailed(content)
    if (result.ok) {
      setCopiedId(`${design.id}-${label}`)
      setTimeout(() => {
        setCopiedId(null)
      }, 1500)
      return
    }
    // 自动复制通道不可用（常见于隐私协议未声明剪贴板）：直接把文本摊开供长按复制
    setManualCopy({
      title: label === 'prompt' ? '手动复制提示词' : '手动复制配文',
      hint: describeCopyFailure(result.reason),
      text: content,
    })
  }, [])

  const handleTogglePrompt = useCallback((id: string) => {
    setExpandedId((prev) => (prev === id ? null : id))
  }, [])

  const handleMarkBaked = useCallback((design: MemeDesign) => {
    saveLastBaked({
      id: design.id,
      moodLabel: design.sceneTag,
      title: design.title,
      caption: design.caption,
      stickerImage: design.stickerImage,
      mechanism: design.mechanism,
    })
  }, [])

  return (
    <View className="designs-page flex min-h-screen flex-col">
      <CustomNavSpace />

      <View className="px-4 pb-2 pt-4">
        <View className="flex items-baseline justify-between">
          <Text className="block text-lg font-semibold leading-8 text-[#161823]">表情包设计稿库</Text>
          {/* 计数跟随当前展示列表：场景/情绪筛选与收藏维度下都反映实际展示的款式数 */}
          <Text className="text-xs text-[#9A9FA6]">共 {designs.length} 款</Text>
        </View>
        <Text className="mt-1 block text-sm font-normal leading-5 text-[#6B6F76]">
          每款都能复制配文和文生图提示词
        </Text>
      </View>

      {/* 维度切换：按场景 / 按情绪 / 我的收藏 */}
      <View className="flex gap-2 px-4 pb-1 pt-1">
        {(
          [
            ['scene', '按场景'],
            ['mood', '按情绪'],
            ['fav', '我的收藏'],
          ] as const
        ).map(([key, label]) => (
          <View
            key={key}
            className={`shrink-0 rounded-full px-3 py-1.5 ${
              dimension === key ? 'bg-[#E86A2C]' : 'bg-white'
            }`}
            onClick={() => {
              setDimension(key)
              if (key === 'scene') {
                handlePickScene('全部')
              } else if (key === 'mood') {
                handlePickMood('全部')
                setActiveMood('全部')
              } else {
                handlePickFav()
              }
            }}
          >
            <Text className={`text-xs ${dimension === key ? 'text-white' : 'text-[#6B6F76]'}`}>
              {label}
            </Text>
          </View>
        ))}
      </View>

      {/* 情绪维度：6 情绪胶囊（全部 + 6） */}
      {dimension === 'mood' ? (
        <View className="flex flex-wrap gap-2 px-4 py-1">
          {['全部', '崩溃', '摆烂', '委屈', '没钱', '暴富', '开心'].map((mood) => (
            <View
              key={mood}
              className={`rounded-full px-3 py-1 ${
                activeMood === mood ? 'bg-[#E86A2C]' : 'bg-white'
              }`}
              onClick={() => {
                handlePickMood(mood)
              }}
            >
              <Text className={`text-xs ${activeMood === mood ? 'text-white' : 'text-[#6B6F76]'}`}>
                {mood}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {/* 场景维度：场景标签栏 */}
      {dimension === 'scene' ? (
        <View className="flex gap-2 overflow-x-auto px-4 py-2">
          {sceneTags.map((tag) => (
            <View
              key={tag}
              className={`shrink-0 rounded-full px-3 py-1 ${
                activeScene === tag ? 'bg-[#E86A2C]' : 'bg-white'
              }`}
              onClick={() => handlePickScene(tag)}
            >
              <Text className={`text-xs ${activeScene === tag ? 'text-white' : 'text-[#6B6F76]'}`}>
                {tag}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {/* 悬浮球安全区：噜噜悬浮球常驻右下（高约 72px 含角标），列表底部预留滚动余量，
          让最后一两张卡的操作行（收藏/复制/二次创作）能滚出悬浮球与反馈气泡的固定覆盖带 */}
      <View className="flex flex-col gap-3 px-4 pb-56 pt-2">
        {loading ? (
          <View className="flex items-center justify-center rounded-xl bg-white py-10">
            <Text className="text-sm text-[#9A9FA6]">设计稿装车中…</Text>
          </View>
        ) : null}

        {!loading && loadError ? (
          <View className="flex flex-col items-center gap-2 rounded-xl bg-white py-10">
            <Text className="text-sm text-[#6B6F76]">设计稿没装上车，再试一次</Text>
            <View
              className="mt-1 rounded-lg bg-[#E86A2C] px-4 py-1.5"
              onClick={() => loadDesigns(activeScene)}
            >
              <Text className="text-sm font-medium text-white">重新加载</Text>
            </View>
          </View>
        ) : null}

        {!loading && !loadError
          ? designs.map((design) => (
              <View
                key={design.id}
                className="flex gap-3 rounded-xl bg-white p-3"
                onClick={() => handleMarkBaked(design)}
              >
                <View className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-[#F4EDE2]">
                  <Image src={design.stickerImage} mode="aspectFill" className="h-full w-full" />
                </View>
                <View className="flex min-w-0 flex-1 flex-col">
                  <View className="flex items-center gap-2">
                    <Text className="truncate text-xs font-medium text-[#E86A2C]">
                      {design.title}
                    </Text>
                    <View className="shrink-0 rounded-full bg-[#FAC93E]/20 px-2 py-0.5">
                      <Text className="text-xs font-medium text-[#B8860B]">
                        {design.mechanism}
                      </Text>
                    </View>
                    <View className="flex-1" />
                    <View
                      className={`shrink-0 rounded-full px-2 py-0.5 ${
                        favSet.has(design.id) ? 'bg-[#FAC93E]/30' : 'bg-[#F4EDE2]'
                      }`}
                      onClick={(e) => {
                        e.stopPropagation()
                        handleToggleFavorite(design.id)
                      }}
                    >
                      <Text
                        className={`text-xs font-medium ${
                          favSet.has(design.id) ? 'text-[#B8860B]' : 'text-[#9A9FA6]'
                        }`}
                      >
                        {favSet.has(design.id) ? '★ 已收藏' : '☆ 收藏'}
                      </Text>
                    </View>
                  </View>
                  <Text className="mt-1 text-xl font-semibold leading-6 text-[#161823]">
                    「{design.caption}」
                  </Text>
                  <Text className="mt-1 text-xs leading-4 text-[#6B6F76]">
                    用在：{design.usage}
                  </Text>
                  <View className="mt-2 flex gap-2">
                    <View
                      className="flex items-center justify-center rounded-lg bg-[#E86A2C] px-3 py-1.5"
                      onClick={(e) => {
                        e.stopPropagation()
                        void handleCopy(design, design.caption, 'caption')
                      }}
                    >                      <Text className="text-xs font-medium text-white">
                        {copiedId === `${design.id}-caption` ? '已复制' : '复制配文'}
                      </Text>
                    </View>
                    <View
                      className="flex items-center justify-center rounded-lg border border-[#E86A2C] px-3 py-1.5"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleTogglePrompt(design.id)
                      }}
                    >
                      <Text className="text-xs font-medium text-[#E86A2C]">
                        {expandedId === design.id ? '收起提示词' : '文生图提示词'}
                      </Text>
                    </View>
                    <View
                      className="flex items-center justify-center rounded-lg bg-[#FAC93E] px-3 py-1.5"
                      aria-role="button"
                      aria-label={`二次创作${design.title}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        void Taro.navigateTo({
                          url: `/pages/diy/index?baseImage=${encodeURIComponent(
                            design.stickerImage,
                          )}&remix=1`,
                        })
                      }}
                    >
                      <Text className="text-xs font-medium text-[#714D28]">🎨 二次创作</Text>
                    </View>
                  </View>
                  {expandedId === design.id ? (
                    <View className="mt-2 rounded-lg bg-[#FFF7EE] p-2">
                      <Text className="text-xs leading-4 text-[#6B6F76]" selectable>
                        {design.prompt}
                      </Text>
                      <View
                        className="mt-1.5 flex w-fit items-center rounded-lg bg-[#161823] px-3 py-1"
                        onClick={(e) => {
                          e.stopPropagation()
                          void handleCopy(design, design.prompt, 'prompt')
                        }}
                      >
                        <Text className="text-xs font-medium text-white">
                          {copiedId === `${design.id}-prompt` ? '已复制' : '复制提示词'}
                        </Text>
                      </View>
                    </View>
                  ) : null}
                </View>
              </View>
            ))
          : null}

        {!loading && !loadError && designs.length === 0 ? (
          <View className="flex items-center justify-center rounded-xl bg-white py-10">
            <Text className="text-sm text-[#9A9FA6]">
              {dimension === 'fav'
                ? '还没有收藏，去逛逛点「☆ 收藏」攒起来'
                : '这个场景还没新款，去 AI 工坊定制一个'}
            </Text>
          </View>
        ) : null}
      </View>

      {negativePrompt ? null : null}
      {manualCopy ? (
        <ManualCopySheet
          title={manualCopy.title}
          hint={manualCopy.hint}
          text={manualCopy.text}
          onClose={() => setManualCopy(null)}
        />
      ) : null}
      {privacyGate}
      <PetCompanion pageKey="designs" />
    </View>
  )
}
