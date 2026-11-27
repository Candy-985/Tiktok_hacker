/** 斗图军师：把对方的话丢进来，AI 从款式库选出斗图三连 */
import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback, useState } from 'react'
import { CustomNavSpace } from '@/components/custom-nav-space'
import { usePrivacyGate } from '@/hooks/use-privacy-gate'
import { ManualCopySheet } from '@/components/manual-copy-sheet'
import { PetCompanion } from '@/components/pet-companion'
import { Textarea } from '@open-dy/vibecoding-sdk-taro/ui/textarea'
import { Network } from '@/network'
import { copyTextDetailed, describeCopyFailure } from '@/lib/clipboard'
import { saveFileToAlbum } from '@/lib/album'
import type { MemeDesign } from '@/lib/types'

import './index.css'

const QUICK_SCENES = ['你怎么才回我', '在吗在吗', '发个红包呗', '帮我砍一刀']

interface BattleMove {
  id: string
  caption: string
  tactic: string
}

interface MoveView extends BattleMove {
  design: MemeDesign
}

export default function Battle() {
  /** 隐私授权弹层：剪贴板/相册等隐私接口需要用户同意时挂起并弹层 */
  const privacyGate = usePrivacyGate()
  const [message, setMessage] = useState('')
  const [moves, setMoves] = useState<MoveView[]>([])
  const [thinking, setThinking] = useState(false)
  const [errorText, setErrorText] = useState('')
  const [copied, setCopied] = useState(false)
  /** 复制通道不可用时的手动复制面板内容 */
  const [manualCopy, setManualCopy] = useState<{ title: string; hint: string; text: string } | null>(
    null,
  )
  /** 保存弹窗：当前保存的招式（图 + 配文）与保存结果 */
  const [savingMove, setSavingMove] = useState<MoveView | null>(null)
  const [savingState, setSavingState] = useState<'idle' | 'saving' | 'success' | 'fail'>('idle')

  const requestBattle = useCallback((text: string): Promise<MoveView[]> => {
    return Network.request<{
      success: boolean
      data?: { moves?: BattleMove[] }
      error?: string
    }>({
      url: '/api/meme/battle',
      method: 'POST',
      data: { message: text },
      header: { 'content-type': 'application/json' },
      timeout: 60000,
    }).then(async (res) => {
      const body = res?.data as
        | { success?: boolean; data?: { moves?: BattleMove[] }; error?: string }
        | null
      const rawMoves = body?.success ? body.data?.moves ?? [] : []
      if (rawMoves.length === 0) {
        throw new Error(body?.error ?? '军师推演卡住了，再试一次')
      }
      // 补齐每步贴纸与款名：优先从全量库取
      const designRes = await Network.request<{
        success: boolean
        data?: { designs?: MemeDesign[] }
      }>({ url: '/api/meme/designs', method: 'GET' })
      const designBody = designRes?.data as { data?: { designs?: MemeDesign[] } } | null
      const all = designBody?.data?.designs ?? []
      const views: MoveView[] = []
      rawMoves.forEach((move) => {
        const design = all.find((item) => item.id === move.id)
        if (design) {
          views.push({ ...move, design })
        }
      })
      if (views.length === 0) {
        throw new Error('军师没找到趁手的款式，再试一次')
      }
      return views
    })
  }, [])

  const handleBattle = useCallback(() => {
    const trimmed = message.trim()
    if (!trimmed) {
      setErrorText('先把对方的话丢进来，军师才能出招')
      return
    }
    if (trimmed.length > 60) {
      setErrorText('话太长啦，控制在 60 字以内')
      return
    }
    setErrorText('')
    setThinking(true)
    // AI 生成偶发慢/失败：自动重试一次（接口无写操作，幂等可重发）
    requestBattle(trimmed)
      .catch((error) => {
        console.warn('[battle] first attempt failed, retrying', error?.message ?? error)
        return requestBattle(trimmed)
      })
      .then((views) => {
        setMoves(views)
        setCopied(false)
      })
      .catch((error) => {
        console.error('[battle] request failed', error)
        setErrorText(
          error instanceof Error && error.message ? error.message : '军师推演卡住了，再试一次',
        )
      })
      .finally(() => {
        setThinking(false)
      })
  }, [message, requestBattle])

  const handleCopyMoves = useCallback(async () => {
    if (moves.length === 0) {
      return
    }
    const text = moves
      .map((move, index) => `${index + 1}. ${move.caption}`)
      .join('\n')
    const result = await copyTextDetailed(text)
    if (result.ok) {
      setCopied(true)
      setTimeout(() => {
        setCopied(false)
      }, 1500)
      return
    }
    // 自动复制通道不可用（常见于隐私协议未声明剪贴板）：直接把文本摊开供长按复制
    setManualCopy({
      title: '手动复制斗图三连',
      hint: describeCopyFailure(result.reason),
      text,
    })
  }, [moves])

  /** 打开某招的保存弹窗 */
  const handleOpenSave = useCallback((move: MoveView) => {
    setSavingMove(move)
    setSavingState('idle')
  }, [])

  /** 关闭保存弹窗 */
  const handleCloseSave = useCallback(() => {
    setSavingMove(null)
    setSavingState('idle')
  }, [])

  /** 保存当前招式贴纸到相册 */
  const handleSaveMove = useCallback(() => {
    const move = savingMove
    if (!move || savingState === 'saving') {
      return
    }
    setSavingState('saving')
    const runtime = Taro as typeof Taro & {
      downloadFile?: (options: {
        url: string
        success: (res: { statusCode?: number; tempFilePath?: string }) => void
        fail: (error: unknown) => void
      }) => void
    }
    if (typeof runtime.downloadFile !== 'function') {
      console.error('[battle] downloadFile unavailable')
      setSavingState('fail')
      return
    }
    runtime.downloadFile({
      url: move.design.stickerImage,
      success: (res) => {
        if (res?.statusCode === 200 && res.tempFilePath) {
          void saveFileToAlbum(res.tempFilePath).then((result) => {
            if (result.ok) {
              console.log('[battle] save move sticker success', move.id)
              setSavingState('success')
              return
            }
            console.error('[battle] save move sticker failed', result.reason, result.errMsg)
            setSavingState('fail')
          })
          return
        }
        console.error('[battle] download move sticker bad status', res?.statusCode)
        setSavingState('fail')
      },
      fail: (error) => {
        console.error('[battle] download move sticker failed', error)
        setSavingState('fail')
      },
    })
  }, [savingMove, savingState])

  return (
    <View className="battle-page flex min-h-screen flex-col">
      <CustomNavSpace />

      <View className="px-4 pb-2 pt-4">
        <Text className="block text-lg font-semibold leading-8 text-[#161823]">斗图军师</Text>
        <Text className="mt-1 block text-sm font-normal leading-5 text-[#6B6F76]">
          把对方的话丢进来，军师帮你选图反击
        </Text>
      </View>

      <View className="flex flex-col gap-3 px-4 pb-8 pt-2">
        <View className="flex flex-col gap-2 rounded-xl bg-white p-4">
          <Textarea
            value={message}
            maxlength={60}
            placeholder="对方说：你怎么才回我消息"
            className="min-h-16 rounded-lg bg-[#FFF7EE] p-2"
            onInput={(event) => {
              setMessage(event.detail.value.slice(0, 60))
              setErrorText('')
            }}
          />
          <View className="flex flex-wrap gap-2">
            {QUICK_SCENES.map((scene) => (
              <View
                key={scene}
                className="rounded-full bg-[#FFF7EE] px-3 py-1"
                onClick={() => {
                  setMessage(scene)
                  setErrorText('')
                }}
              >
                <Text className="text-xs text-[#6B6F76]">{scene}</Text>
              </View>
            ))}
          </View>
          {errorText ? <Text className="text-xs text-[#E86A2C]">{errorText}</Text> : null}
          <View
            className={`mt-1 flex items-center justify-center rounded-lg py-2.5 ${
              thinking ? 'bg-[#F4C9A8]' : 'bg-[#E86A2C]'
            }`}
            onClick={() => {
              if (!thinking) {
                handleBattle()
              }
            }}
          >
            <Text className="text-sm font-medium text-white">
              {thinking ? '军师推演中…' : '军师出招'}
            </Text>
          </View>
        </View>

        {thinking ? (
          <View className="flex flex-col items-center gap-1 rounded-xl bg-white py-8">
            <Text className="text-sm text-[#6B6F76]">军师盯着聊天记录推演中…</Text>
          </View>
        ) : null}

        {!thinking && moves.length > 0 ? (
          <View className="flex flex-col gap-2">
            {moves.map((move, index) => (
              <View
                key={`${move.id}-${index}`}
                className="flex flex-col gap-2 rounded-xl bg-white p-4"
              >
                <View className="flex items-center gap-2">
                  <View className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FAC93E]/30">
                    <Text className="text-xs font-bold text-[#B8860B]">{index + 1}</Text>
                  </View>
                  <Text className="truncate text-xs font-medium text-[#E86A2C]">
                    {move.design.title}
                  </Text>
                  <View className="shrink-0 rounded-full bg-[#FAC93E]/20 px-2 py-0.5">
                    <Text className="text-xs font-medium text-[#B8860B]">
                      {move.design.sceneTag}
                    </Text>
                  </View>
                </View>
                <View className="flex items-center gap-3">
                  <View className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#F4EDE2]">
                    <Image
                      src={move.design.stickerImage}
                      mode="aspectFill"
                      className="h-full w-full"
                    />
                  </View>
                  <View className="flex min-w-0 flex-1 flex-col gap-1">
                    <Text className="text-base font-semibold leading-6 text-[#161823]">
                      {move.caption}
                    </Text>
                    <Text className="text-xs leading-4 text-[#6B6F76]">{move.tactic}</Text>
                  </View>
                  <View
                    className="flex shrink-0 items-center justify-center rounded-lg border border-[#E86A2C] px-2.5 py-1.5"
                    aria-role="button"
                    aria-label={`保存${move.design.title}`}
                    onClick={() => handleOpenSave(move)}
                  >
                    <Text className="text-xs font-medium text-[#E86A2C]">💾 保存</Text>
                  </View>
                </View>
              </View>
            ))}
            <View className="flex gap-2 pt-1">
              <View
                className={`flex flex-1 items-center justify-center rounded-lg py-2.5 ${
                  copied ? 'bg-[#F4C9A8]' : 'bg-[#E86A2C]'
                }`}
                onClick={() => {
                  void handleCopyMoves()
                }}
              >
                <Text className="text-sm font-medium text-white">
                  {copied ? '已复制' : '复制三连文案'}
                </Text>
              </View>
              <View
                className="flex flex-1 items-center justify-center rounded-lg border border-[#E86A2C] bg-white py-2.5"
                onClick={() => {
                  if (moves.length > 0) {
                    handleBattle()
                  }
                }}
              >
                <Text className="text-sm font-medium text-[#E86A2C]">换一批出招</Text>
              </View>
            </View>
          </View>
        ) : null}

        {!thinking && moves.length === 0 && !errorText ? (
          <View className="flex items-center justify-center rounded-xl bg-white py-6">
            <Text className="text-xs text-[#9A9FA6]">
              出招基于工厂款式库，仅供斗图娱乐参考
            </Text>
          </View>
        ) : null}
      </View>

      {/* 表情包保存弹窗 */}
      {savingMove ? (
        <View className="battle-save-mask" onClick={handleCloseSave}>
          <View className="battle-save-modal" onClick={(event) => event.stopPropagation()}>
            <View className="flex items-center justify-between">
              <Text className="text-base font-semibold text-[#161823]">保存这张表情包</Text>
              <Text className="text-sm text-[#9A9FA6]" onClick={handleCloseSave}>
                ✕
              </Text>
            </View>
            <View className="mt-3 flex items-center gap-3">
              <View className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-[#F4EDE2]">
                <Image
                  src={savingMove.design.stickerImage}
                  mode="aspectFill"
                  className="h-full w-full"
                />
              </View>
              <View className="flex min-w-0 flex-1 flex-col gap-1">
                <Text className="truncate text-xs font-medium text-[#E86A2C]">
                  {savingMove.design.title}
                </Text>
                <Text className="text-sm font-semibold leading-5 text-[#161823]">
                  「{savingMove.caption}」
                </Text>
              </View>
            </View>
            {savingState === 'success' ? (
              <Text className="mt-3 block text-sm text-[#34A853]">
                🎉 已保存到相册，快去发给朋友吧！
              </Text>
            ) : savingState === 'fail' ? (
              <Text className="mt-3 block text-sm text-[#E86A2C]">
                保存没成功，请检查相册权限后重试
              </Text>
            ) : null}
            <View className="mt-4 flex w-full flex-col gap-2">
              {savingState === 'idle' || savingState === 'fail' ? (
                <View
                  className={`flex items-center justify-center rounded-lg py-2.5 ${
                    savingState === 'idle' ? 'bg-[#E86A2C]' : 'border border-[#E86A2C]'
                  }`}
                  aria-role="button"
                  aria-label="保存到相册"
                  onClick={handleSaveMove}
                >
                  <Text
                    className={`text-sm font-medium ${
                      savingState === 'idle' ? 'text-white' : 'text-[#E86A2C]'
                    }`}
                  >
                    {savingState === 'idle' ? '保存到相册' : '再试一次'}
                  </Text>
                </View>
              ) : null}
              <View
                className="flex items-center justify-center rounded-lg border border-[#E86A2C] py-2.5"
                onClick={handleCloseSave}
              >
                <Text className="text-sm font-medium text-[#E86A2C]">
                  {savingState === 'success' ? '好耶！' : '先不保存'}
                </Text>
              </View>
            </View>
          </View>
        </View>
      ) : null}

      {manualCopy ? (
        <ManualCopySheet
          title={manualCopy.title}
          hint={manualCopy.hint}
          text={manualCopy.text}
          onClose={() => setManualCopy(null)}
        />
      ) : null}
      {privacyGate}
      <PetCompanion pageKey="battle" />
    </View>
  )
}
