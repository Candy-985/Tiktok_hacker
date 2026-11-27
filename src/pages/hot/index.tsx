import { useCallback, useEffect, useState } from 'react'
import Taro from '@tarojs/taro'
import { Image, Text, View } from '@tarojs/components'
import { CustomNavSpace } from '@/components/custom-nav-space'
import { usePrivacyGate } from '@/hooks/use-privacy-gate'
import { ManualCopySheet } from '@/components/manual-copy-sheet'
import { PetCompanion } from '@/components/pet-companion'
import { Network } from '@/network'
import { copyTextDetailed, describeCopyFailure } from '@/lib/clipboard'
import { saveToEmojiPackage, describeEmojiPackageResult } from '@/lib/emoji-package'
import { getFavHotIds, saveFavHotIds } from '@/lib/meme-store'
import { eventBus } from '@/lib/event-bus'
import type { HotMeme } from '@/lib/types'

import './index.css'

export default function Hot() {
  /** 隐私授权弹层：剪贴板/相册等隐私接口需要用户同意时挂起并弹层 */
  const privacyGate = usePrivacyGate()
  const [hotMemes, setHotMemes] = useState<HotMeme[]>([])
  const [categories, setCategories] = useState<string[]>(['全部'])
  const [activeCategory, setActiveCategory] = useState('全部')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  /** 已收藏热门素材 id 集合（本地存储） */
  const [favIds, setFavIds] = useState<Set<string>>(new Set())
  /** 正在保存配图的素材 id */
  const [savingId, setSavingId] = useState('')
  /** 复制成功提示的素材 id */
  const [copiedId, setCopiedId] = useState<string | null>(null)
  /** 复制通道不可用时的手动复制面板内容 */
  const [manualCopy, setManualCopy] = useState<{ title: string; hint: string; text: string } | null>(
    null,
  )

  useEffect(() => {
    setFavIds(new Set(getFavHotIds()))
  }, [])

  const loadHot = useCallback((category: string) => {
    setLoading(true)
    setLoadError(false)
    const url =
      category && category !== '全部'
        ? `/api/meme/hot?category=${category}`
        : '/api/meme/hot'
    void Network.request<{ success: boolean; data?: { hotMemes?: HotMeme[]; categories?: string[] } }>(
      {
        url,
        method: 'GET',
      },
    )
      .then((res) => {
        const body =
          res?.data as { data?: { hotMemes?: HotMeme[]; categories?: string[] } } | null
        const list = body?.data?.hotMemes ?? []
        const tags = body?.data?.categories ?? ['全部']
        setHotMemes(list)
        setCategories(tags)
        if (list.length === 0) {
          setLoadError(true)
        }
      })
      .catch((error) => {
        console.error('[hot] load failed', error)
        setLoadError(true)
      })
      .finally(() => {
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    loadHot(activeCategory)
  }, [loadHot, activeCategory])

  const handlePickCategory = useCallback((category: string) => {
    setActiveCategory(category)
  }, [])

  /** 一键存入抖音表情库：下载原图 → 直连表情 API（平台开放即走）/ 存相册 → 复制配文，按结果给指引 */
  const handleSave = useCallback(
    (meme: HotMeme) => {
      if (savingId) {
        return
      }
      setSavingId(meme.id)
      void saveToEmojiPackage({ imageUrl: meme.stickerImage, caption: meme.caption })
        .then((result) => {
          setSavingId('')
          if (result.ok) {
            void Taro.showToast({
              title: describeEmojiPackageResult(result),
              icon: 'none',
              duration: 2200,
            })
            return
          }
          if (result.reason === 'download') {
            void Taro.showToast({ title: '贴纸下载失败，稍后再试', icon: 'none', duration: 1500 })
            return
          }
          void Taro.showModal({
            title: '这次没存成功',
            content: describeEmojiPackageResult(result),
            confirmText: '知道了',
            showCancel: false,
          })
        })
        .catch((error) => {
          setSavingId('')
          console.error('[hot] save emoji failed', error)
          void Taro.showToast({ title: '这次没存成功，再点一次试试', icon: 'none', duration: 1500 })
        })
    },
    [savingId],
  )

  /** 收藏/取消收藏热门素材（本地存储） */
  const handleToggleFav = useCallback((meme: HotMeme) => {
    setFavIds((prev) => {
      const next = new Set(prev)
      if (next.has(meme.id)) {
        next.delete(meme.id)
      } else {
        next.add(meme.id)
      }
      saveFavHotIds(Array.from(next))
      return next
    })
  }, [])

  /** 复制配文（斗图场景高频：保存图 + 复制字一起带走） */
  const handleCopy = useCallback(async (meme: HotMeme) => {
    const result = await copyTextDetailed(meme.caption)
    if (result.ok) {
      setCopiedId(meme.id)
      setTimeout(() => {
        setCopiedId(null)
      }, 1500)
      return
    }
    // 自动复制通道不可用（常见于隐私协议未声明剪贴板）：直接把文本摊开供长按复制
    setManualCopy({
      title: '手动复制配文',
      hint: describeCopyFailure(result.reason),
      text: meme.caption,
    })
  }, [])

  return (
    <View className="hot-page flex min-h-screen flex-col">
      <CustomNavSpace />

      {/* 页头：渐变标题横幅 + 梗图形象徽标行 */}
      <View className="hot-hero px-4 pb-3 pt-4">
        <View className="flex items-center gap-2">
          <Text className="hot-hero-title text-xl font-bold leading-8">🔥 热门表情包</Text>
          <View className="hot-trend-badge rounded-full px-2 py-0.5">
            <Text className="text-xs font-bold tracking-wider text-white">HOT</Text>
          </View>
        </View>
        <Text className="mt-1 block text-xs leading-5 text-[#8a7a66]">
          网络热梗实时上新 · 一键存进抖音表情库 · 配文直接复制去斗图
        </Text>
        <View className="mt-2.5 flex gap-1.5 overflow-hidden">
          {['🦫', '👾', '🐲', '🐷', '🦘', '🐟', '🐱', '🐶'].map((emoji) => (
            <View
              key={emoji}
              className="hot-hero-chip flex h-7 w-7 items-center justify-center rounded-full"
            >
              <Text className="text-sm">{emoji}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* 分类胶囊：横向滚动，选中态橙渐变 */}
      <View className="hot-cat-bar px-4 pb-3">
        <View className="flex flex-nowrap gap-2 overflow-x-auto pb-1">
          {categories.map((category) => (
            <View
              key={category}
              className={`hot-cat-pill flex flex-shrink-0 items-center rounded-full px-3.5 py-1.5 ${
                activeCategory === category ? 'is-active' : ''
              }`}
              onClick={() => handlePickCategory(category)}
            >
              <Text className={`text-xs font-medium ${
                activeCategory === category ? 'text-white' : 'text-[#6B6F76]'
              }`}>
                {category}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View className="flex flex-col gap-3 px-4 pb-8">
        {loading ? (
          <View className="flex items-center justify-center rounded-xl bg-white py-10">
            <Text className="text-sm text-[#9A9FA6]">热梗装车中…</Text>
          </View>
        ) : null}

        {!loading && loadError ? (
          <View className="flex flex-col items-center gap-2 rounded-xl bg-white py-10">
            <Text className="text-sm text-[#6B6F76]">热梗没装上车，再试一次</Text>
            <View
              className="mt-1 rounded-lg bg-[#E86A2C] px-4 py-1.5"
              onClick={() => loadHot(activeCategory)}
            >
              <Text className="text-sm font-medium text-white">重新加载</Text>
            </View>
          </View>
        ) : null}

        {!loading && !loadError && hotMemes.length > 0 ? (
          <View className="hot-grid">
            {hotMemes.map((meme) => (
              <View key={meme.id} className="hot-card flex flex-col rounded-xl bg-white p-3">
                <View className="hot-sticker-box relative overflow-hidden rounded-lg bg-[#F4EDE2]">
                  <Image
                    className="hot-sticker-img"
                    src={meme.stickerImage}
                    mode="aspectFit"
                    onClick={() => handleSave(meme)}
                    onError={() => console.warn('[hot] sticker image failed', meme.id)}
                  />
                  <View className="hot-caption-chip">
                    <Text className="hot-caption-text text-xs" selectable>
                      「{meme.caption}」
                    </Text>
                  </View>
                </View>
                <Text className="mt-2 w-full text-xs leading-4 text-[#8a7a66]">❝ {meme.vibe}</Text>
                {/* 操作按钮两行排布：半宽卡内放不下三个按钮一行（「复制配文」会被挤压换行），
                    保存/收藏一行、复制配文独占一行，文字不再截断 */}
                <View className="mt-2 flex gap-1.5">
                  <View
                    className="hot-action-btn flex flex-1 items-center justify-center rounded-lg bg-[#E86A2C] py-1.5"
                    onClick={() => handleSave(meme)}
                  >
                    <Text className="text-xs font-medium text-white">
                      {savingId === meme.id ? '存表情中…' : '⬇ 存表情'}
                    </Text>
                  </View>
                  <View
                    className={`hot-action-btn flex shrink-0 items-center justify-center rounded-lg border px-2.5 py-1.5 ${
                      favIds.has(meme.id)
                        ? 'border-[#FAC93E] bg-[#FAC93E]/15'
                        : 'border-[#C9C1B4]'
                    }`}
                    onClick={() => handleToggleFav(meme)}
                  >
                    <Text
                      className={`text-xs font-medium ${
                        favIds.has(meme.id) ? 'text-[#B8860B]' : 'text-[#9A9FA6]'
                      }`}
                    >
                      {favIds.has(meme.id) ? '★' : '☆'}
                    </Text>
                  </View>
                </View>
                <View className="mt-1.5 flex gap-1.5">
                  <View
                    className="hot-action-btn flex flex-1 items-center justify-center rounded-lg border border-[#E86A2C] py-1.5"
                    onClick={() => void handleCopy(meme)}
                  >
                    <Text className="text-xs font-medium text-[#E86A2C]">
                      {copiedId === meme.id ? '已复制' : '复制配文'}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      {manualCopy ? (
        <ManualCopySheet
          title={manualCopy.title}
          hint={manualCopy.hint}
          text={manualCopy.text}
          onClose={() => setManualCopy(null)}
        />
      ) : null}
      {privacyGate}
      <PetCompanion pageKey="hot" />
    </View>
  )
}
