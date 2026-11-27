import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback, useEffect, useState } from 'react'
import { CustomNavSpace } from '@/components/custom-nav-space'
import { usePrivacyGate } from '@/hooks/use-privacy-gate'
import { ManualCopySheet } from '@/components/manual-copy-sheet'
import { PetCompanion } from '@/components/pet-companion'
import { Textarea } from '@open-dy/vibecoding-sdk-taro/ui/textarea'
import { Network } from '@/network'
import { copyTextDetailed, describeCopyFailure } from '@/lib/clipboard'
import { saveFileToAlbum, showAlbumFailure } from '@/lib/album'
import { saveLastInspire, getFavInspireDesigns, saveFavInspireDesigns } from '@/lib/meme-store'
import type { InspireDesign } from '@/lib/types'

import './index.css'

const EXAMPLES = ['周一上班', '被对象已读不回', '月底钱包空空', '朋友又炫新手机']

/** 灵感骰子弹药库：16 组生活场景随机掷 3 条（本地随机，不依赖 AI） */
const DICE_AMMO = [
  '周一早八睁不开眼',
  '领导半夜发消息',
  '减肥第三天破功',
  '外卖迟迟不到',
  '室友凌晨开黑大喊',
  '通勤地铁被挤成照片',
  '刚洗的车就下雨',
  '考试周通宵复习',
  '网购卖家发错货',
  '健身卡办了没去过',
  '朋友圈都在晒旅行',
  '理发师听不懂人话',
  '奶茶三分糖还齁甜',
  '手机电量只剩 1%',
  '周末被工作群轰炸',
  '抢票手速输了机器人',
]

/** 骰子掷 3 条不重复灵感 */
function rollDiceIdeas(): string[] {
  const pool = [...DICE_AMMO]
  const picked: string[] = []
  while (picked.length < 3 && pool.length > 0) {
    const index = Math.floor(Math.random() * pool.length)
    picked.push(pool[index])
    pool.splice(index, 1)
  }
  return picked
}

export default function Inspire() {
  /** 隐私授权弹层：剪贴板/相册等隐私接口需要用户同意时挂起并弹层 */
  const privacyGate = usePrivacyGate()
  const [idea, setIdea] = useState('')
  const [designs, setDesigns] = useState<InspireDesign[]>([])
  const [generating, setGenerating] = useState(false)
  const [errorText, setErrorText] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  /** 复制通道不可用时的手动复制面板内容 */
  const [manualCopy, setManualCopy] = useState<{ title: string; hint: string; text: string } | null>(
    null,
  )
  const [generated, setGenerated] = useState(false)
  /** 骰子掷出的 3 条灵感 */
  const [diceIdeas, setDiceIdeas] = useState<string[]>([])
  /** 骰子抖动动效 */
  const [diceRolling, setDiceRolling] = useState(false)
  /** 已收藏的 AI 设计稿（本地存储完整对象） */
  const [aiFavs, setAiFavs] = useState<InspireDesign[]>([])
  /** 正在保存配图的卡片 id */
  const [savingStickerId, setSavingStickerId] = useState('')
  /** 当前展示视图：生成结果 / 我的收藏 */
  const [view, setView] = useState<'result' | 'fav'>('result')

  useEffect(() => {
    setAiFavs(getFavInspireDesigns() as unknown as InspireDesign[])
  }, [])

  /** 保存配图到设备相册：先下载临时文件，再写相册，失败按原因给指引 */
  const handleSaveSticker = useCallback((design: InspireDesign) => {
    if (!design.stickerImage || savingStickerId) {
      return
    }
    setSavingStickerId(design.id)
    Network.downloadFile({
      url: design.stickerImage,
      success: (res) => {
        if (!res.tempFilePath) {
          setSavingStickerId('')
          showAlbumFailure({ ok: false, reason: 'download' })
          return
        }
        void saveFileToAlbum(res.tempFilePath).then((result) => {
          setSavingStickerId('')
          if (result.ok) {
            void Taro.showToast({ title: '配图已保存到相册', icon: 'success', duration: 1500 })
            return
          }
          showAlbumFailure(result)
        })
      },
      fail: (error) => {
        setSavingStickerId('')
        console.error('[inspire] download sticker failed', error)
        showAlbumFailure({ ok: false, reason: 'download' })
      },
    })
  }, [savingStickerId])

  /** 收藏/取消收藏 AI 设计稿（本地存储，上限 20 条先进先出） */
  const handleToggleFav = useCallback((design: InspireDesign) => {
    setAiFavs((prev) => {
      const exists = prev.find((item) => item.id === design.id)
      let next: InspireDesign[]
      if (exists) {
        next = prev.filter((item) => item.id !== design.id)
      } else {
        next = [design, ...prev].slice(0, 20)
      }
      saveFavInspireDesigns(next)
      void Taro.showToast({
        title: exists ? '已取消收藏' : '已收进我的收藏',
        icon: 'none',
        duration: 1200,
      })
      return next
    })
  }, [])

  const requestInspire = useCallback((text: string): Promise<InspireDesign[]> => {
    return Network.request<{
      success: boolean
      data?: { designs?: InspireDesign[] }
      error?: string
    }>({
      url: '/api/meme/inspire',
      method: 'POST',
      data: { idea: text },
      header: { 'content-type': 'application/json' },
      timeout: 60000,
    }).then((res) => {
      const body =
        res?.data as
          | { success?: boolean; data?: { designs?: InspireDesign[] }; error?: string }
          | null
      if (body?.success && body.data?.designs && body.data.designs.length > 0) {
        return body.data.designs
      }
      throw new Error(body?.error ?? '工厂加工失败，再试一次')
    })
  }, [])

  const handleGenerate = useCallback(() => {
    const trimmed = idea.trim()
    if (!trimmed) {
      setErrorText('先说一句你的情绪或场景，工厂才能开工')
      return
    }
    if (trimmed.length > 50) {
      setErrorText('一句话太长啦，控制在 50 字以内')
      return
    }
    setErrorText('')
    setGenerating(true)
    // AI 生成偶发慢/失败：自动重试一次（接口无写操作，幂等可重发）
    requestInspire(trimmed)
      .catch((error) => {
        console.warn('[inspire] first attempt failed, retrying', error?.message ?? error)
        return requestInspire(trimmed)
      })
      .then((designs) => {
        setDesigns(designs)
        setGenerated(true)
        saveLastInspire({ idea: trimmed, count: designs.length })
      })
      .catch((error) => {
        console.error('[inspire] request failed', error)
        setErrorText(
          error instanceof Error && error.message ? error.message : '工厂加工失败，再试一次',
        )
        setDesigns([])
      })
      .finally(() => {
        setGenerating(false)
      })
  }, [idea, requestInspire])

  const handleCopy = useCallback(async (design: InspireDesign, content: string, label: string) => {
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

  /** 掷灵感骰子：本地随机 3 条，600ms 抖动动效后展示 */
  const handleRollDice = useCallback(() => {
    if (diceRolling) {
      return
    }
    setDiceRolling(true)
    setTimeout(() => {
      setDiceIdeas(rollDiceIdeas())
      setDiceRolling(false)
    }, 600)
  }, [diceRolling])

  /** 用掷出的灵感直接开工 */
  const handleUseDiceIdea = useCallback((text: string) => {
    setIdea(text)
    setErrorText('')
  }, [])

  return (
    <View className="inspire-page flex min-h-screen flex-col">
      <CustomNavSpace />

      <View className="px-4 pb-2 pt-4">
        <Text className="block text-lg font-semibold leading-8 text-[#161823]">AI 灵感工坊</Text>
        <Text className="mt-1 block text-sm font-normal leading-5 text-[#6B6F76]">
          说一句话，工厂帮你写两款新梗
        </Text>
      </View>

      <View className="flex flex-col gap-3 px-4 pb-8 pt-2">
        <View className="flex flex-col gap-2 rounded-xl bg-white p-4">
          <Textarea
            value={idea}
            maxlength={50}
            placeholder="说说你的情绪或场景，比如：周一上班"
            className="min-h-16 rounded-lg bg-[#FFF7EE] p-2"
            onInput={(event) => {
              setIdea(event.detail.value.slice(0, 50))
              setErrorText('')
            }}
          />
          <View className="flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <View
                key={example}
                className="rounded-full bg-[#FFF7EE] px-3 py-1"
                onClick={() => setIdea(example)}
              >
                <Text className="text-xs text-[#6B6F76]">{example}</Text>
              </View>
            ))}
            <View
              className={`rounded-full border border-[#E86A2C] bg-white px-3 py-1 ${
                diceRolling ? 'dice-shaking' : ''
              }`}
              onClick={handleRollDice}
            >
              <Text className="text-xs font-medium text-[#E86A2C]">🎲 掷个灵感骰子</Text>
            </View>
          </View>
          {/* 骰子掷出结果：点选直接填入输入框 */}
          {diceIdeas.length > 0 ? (
            <View className="flex flex-col gap-1.5 rounded-lg bg-[#FFF7EE] p-2.5">
              <Text className="text-xs text-[#9A9FA6]">骰子掷出 3 个灵感，点一个开工：</Text>
              {diceIdeas.map((text) => (
                <View
                  key={text}
                  className="flex items-center justify-between rounded-lg bg-white px-3 py-1.5"
                  onClick={() => handleUseDiceIdea(text)}
                >
                  <Text className="flex-1 truncate text-sm text-[#161823]">{text}</Text>
                  <Text className="ml-2 shrink-0 text-xs font-medium text-[#E86A2C]">用这个</Text>
                </View>
              ))}
            </View>
          ) : null}
          {errorText ? (
            <Text className="text-xs text-[#E86A2C]">{errorText}</Text>
          ) : null}
          <View
            className={`mt-1 flex items-center justify-center rounded-lg py-2.5 ${
              generating ? 'bg-[#F4C9A8]' : 'bg-[#E86A2C]'
            }`}
            onClick={() => {
              if (!generating) {
                handleGenerate()
              }
            }}
          >
            <Text className="text-sm font-medium text-white">
              {generating ? '工厂加工中…' : '开工'}
            </Text>
          </View>
        </View>

        {generating ? (
          <View className="flex flex-col items-center gap-1 rounded-xl bg-white py-8">
            <Text className="text-sm text-[#6B6F76]">工厂加工中，正在写梗…</Text>
          </View>
        ) : null}

        {!generating && designs.length > 0 ? (
          <View className="flex items-center gap-2">
            <View
              className={`flex-1 rounded-lg py-2 text-center ${view === 'result' ? 'bg-[#E86A2C]' : 'bg-white'}`}
              onClick={() => setView('result')}
            >
              <Text
                className={`text-sm font-medium ${view === 'result' ? 'text-white' : 'text-[#9A9FA6]'}`}
              >
                生成结果
              </Text>
            </View>
            <View
              className={`flex-1 rounded-lg py-2 text-center ${view === 'fav' ? 'bg-[#E86A2C]' : 'bg-white'}`}
              onClick={() => setView('fav')}
            >
              <Text
                className={`text-sm font-medium ${view === 'fav' ? 'text-white' : 'text-[#9A9FA6]'}`}
              >
                我的收藏（{aiFavs.length}）
              </Text>
            </View>
          </View>
        ) : null}

        {view === 'fav' && aiFavs.length === 0 ? (
          <View className="flex flex-col items-center gap-1 rounded-xl bg-white py-8">
            <Text className="text-sm text-[#9A9FA6]">
              还没收藏 AI 设计稿，点卡片上的「☆ 收藏」攒起来
            </Text>
          </View>
        ) : null}

        {!generating && (view === 'fav' ? aiFavs : designs).length > 0
          ? (view === 'fav' ? aiFavs : designs).map((design) => (
              <View key={design.id} className="flex flex-col gap-2 rounded-xl bg-white p-4">
                <View className="flex items-start gap-3">
                  {design.stickerImage ? (
                    <View className="inspire-sticker-thumb h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-[#F4EDE2]">
                      <Image
                        src={design.stickerImage}
                        mode="aspectFit"
                        className="h-full w-full"
                        onError={() =>
                          console.warn('[inspire] sticker image failed', design.id)
                        }
                      />
                    </View>
                  ) : null}
                  <View className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <View className="flex items-center gap-2">
                      <Text className="min-w-0 flex-1 truncate text-xs font-medium text-[#E86A2C]">
                        {design.title}
                      </Text>
                      <View className="shrink-0 rounded-full bg-[#FAC93E]/20 px-2 py-0.5">
                        <Text className="text-xs font-medium text-[#B8860B]">
                          {design.mechanism}
                        </Text>
                      </View>
                    </View>
                    <Text className="text-xl font-semibold leading-6 text-[#161823]">
                      「{design.caption}」
                    </Text>
                    {design.subCaption ? (
                      <Text className="text-sm text-[#6B6F76]">{design.subCaption}</Text>
                    ) : null}
                    <Text className="text-xs leading-4 text-[#6B6F76]">
                      用在：{design.usage}
                    </Text>
                  </View>
                </View>
                <Text className="text-xs leading-4 text-[#9A9FA6]">画面：{design.visualGag}</Text>
                <View className="rounded-lg bg-[#FFF7EE] p-2">
                  <Text className="text-xs leading-4 text-[#6B6F76]" selectable>
                    {design.prompt}
                  </Text>
                </View>
                {/* 操作按钮分两行排布：卡内宽 319px 放不下四个按钮一行（会挤压截断文字），
                    复制类一行、保存/收藏类一行，按钮不收缩不截断 */}
                <View className="mt-1 flex flex-col gap-2">
                  <View className="flex flex-wrap gap-2">
                    <View
                      className="flex shrink-0 items-center justify-center rounded-lg bg-[#E86A2C] px-3 py-1.5"
                      onClick={() => void handleCopy(design, design.caption, 'caption')}
                    >
                      <Text className="text-xs font-medium text-white">
                        {copiedId === `${design.id}-caption` ? '已复制' : '复制配文'}
                      </Text>
                    </View>
                    <View
                      className="flex shrink-0 items-center justify-center rounded-lg border border-[#E86A2C] px-3 py-1.5"
                      onClick={() => void handleCopy(design, design.prompt, 'prompt')}
                    >
                      <Text className="text-xs font-medium text-[#E86A2C]">
                        {copiedId === `${design.id}-prompt` ? '已复制' : '复制提示词'}
                      </Text>
                    </View>
                  </View>
                  {design.stickerImage ? (
                    <View className="flex flex-wrap gap-2">
                      <View
                        className="flex shrink-0 items-center justify-center rounded-lg border border-[#E86A2C] px-3 py-1.5"
                        onClick={() => handleSaveSticker(design)}
                      >
                        <Text className="text-xs font-medium text-[#E86A2C]">
                          {savingStickerId === design.id ? '保存中…' : '⬇ 保存配图'}
                        </Text>
                      </View>
                      <View
                        className={`flex shrink-0 items-center justify-center rounded-lg border px-3 py-1.5 ${
                          aiFavs.some((item) => item.id === design.id)
                            ? 'border-[#FAC93E] bg-[#FAC93E]/15'
                            : 'border-[#C9C1B4]'
                        }`}
                        onClick={() => handleToggleFav(design)}
                      >
                        <Text
                          className={`text-xs font-medium ${
                            aiFavs.some((item) => item.id === design.id)
                              ? 'text-[#B8860B]'
                              : 'text-[#9A9FA6]'
                          }`}
                        >
                          {aiFavs.some((item) => item.id === design.id) ? '★ 已收藏' : '☆ 收藏'}
                        </Text>
                      </View>
                    </View>
                  ) : (
                    <View className="flex flex-wrap gap-2">
                      <View
                        className={`flex shrink-0 items-center justify-center rounded-lg border px-3 py-1.5 ${
                          aiFavs.some((item) => item.id === design.id)
                            ? 'border-[#FAC93E] bg-[#FAC93E]/15'
                            : 'border-[#C9C1B4]'
                        }`}
                        onClick={() => handleToggleFav(design)}
                      >
                        <Text
                          className={`text-xs font-medium ${
                            aiFavs.some((item) => item.id === design.id)
                              ? 'text-[#B8860B]'
                              : 'text-[#9A9FA6]'
                          }`}
                        >
                          {aiFavs.some((item) => item.id === design.id) ? '★ 已收藏' : '☆ 收藏'}
                        </Text>
                      </View>
                    </View>
                  )}
                </View>
              </View>
            ))
          : null}

        {!generating && generated && designs.length === 0 ? (
          <View className="flex flex-col items-center gap-2 rounded-xl bg-white py-8">
            <Text className="text-sm text-[#6B6F76]">这批没出好款，换个说法再开工</Text>
            <View
              className="mt-1 rounded-lg bg-[#E86A2C] px-4 py-1.5"
              onClick={handleGenerate}
            >
              <Text className="text-sm font-medium text-white">再来一批</Text>
            </View>
          </View>
        ) : null}

        {!generating && !generated ? (
          <View className="flex flex-col items-center gap-1 rounded-xl bg-white py-6">
            <Text className="text-xs text-[#9A9FA6]">生成结果仅供灵感参考，可直接复制提示词去绘图</Text>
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
      <PetCompanion pageKey="inspire" />
    </View>
  )
}
