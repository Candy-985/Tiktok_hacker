/** 噜噜 AI 宠物：工厂的水豚噜噜客服，可询问风格/特效建议与工厂玩法；
 *  悬浮球可在屏幕内随意拖动；收到出炉/情绪事件时弹出联动反馈气泡 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { View, Text, Image, ScrollView } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { Textarea } from '@open-dy/vibecoding-sdk-taro/ui/textarea'
import { Network } from '@/network'
import { eventBus } from '@/lib/event-bus'

import './pet-companion.css'

/** 噜噜头像：水豚噜噜原型基准正面大脸（光洁无鼻脸型、头顶小橘子、大呆萌圆眼；CDN 独立资源，圆形裁切后即悬浮球头像） */
const PET_AVATAR =
  'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/imagex-q75/53f381e48bc0.png'

/** 情绪 id → 噜噜联动反馈文案 */
const MOOD_REACTION_BY_ID: Record<string, string> = {
  breakdown: '噜?! 这批很破防，噜噜懂你的崩溃',
  chill: '噜噜～摆烂款出炉，躺就完事了',
  wronged: '哼唧…委屈巴巴的，噜噜想抱抱你',
  broke: '噜…没钱款收到，下月发薪就有救了',
  lucky: '噜哈！暴富款，噜噜先蹭点财气',
  happy: '嘿嘿，这批出炉的很有精神噜！',
}

/** 情绪/场景中文标签 → 情绪 id（兼容情绪筛选与出炉事件） */
const MOOD_LABEL_TO_ID: Record<string, string> = {
  崩溃: 'breakdown',
  摆烂: 'chill',
  委屈: 'wronged',
  没钱: 'broke',
  暴富: 'lucky',
  开心: 'happy',
}

/** 统一解析情绪 key（id 或中文标签）→ 反馈文案 */
function reactionFor(moodKey?: string): string {
  if (!moodKey) return MOOD_REACTION_BY_ID.happy
  const id = MOOD_LABEL_TO_ID[moodKey] ?? moodKey
  return MOOD_REACTION_BY_ID[id] ?? MOOD_REACTION_BY_ID.happy
}

/** 默认悬浮球位置（右下，避开操作条） */
const DEFAULT_FAB_POS = { x: -1, y: -1 }

/** 开场白与快捷指令按页面差异化（噜噜知道你在哪个车间） */
const PAGE_PERSONAS: Record<
  string,
  { greeting: string; quickAsks: string[] }
> = {
  home: {
    greeting:
      '噜噜～本噜在。想给自拍配个风格？还是问问工厂怎么玩？直接说，噜噜都懂，闲聊也行噜。',
    quickAsks: ['给我配文灵感', '黑白漫画怎么调', '随便聊两句'],
  },
  designs: {
    greeting: '噜噜～这里是设计稿库，款式随便抄。想按场景找配文？或者跟噜噜扯两句也行。',
    quickAsks: ['拒绝人怎么回', '道歉配文推荐', '今天心情不太好'],
  },
  inspire: {
    greeting: '噜噜～灵感工坊开工了。卡壳的话掷个骰子，或者直接让噜噜帮你想梗、聊聊日常。',
    quickAsks: ['帮我出一个社死梗', '灵感骰子是什么', '讲个冷笑话'],
  },
  diy: {
    greeting: '噜噜～自拍工坊？选完照片叫噜噜，风格、装饰、特效配方噜噜全都有，也能陪你闲聊。',
    quickAsks: ['贴纸描边怎么调', '装饰贴纸怎么搭', '哪个风格最出片'],
  },
  battle: {
    greeting: '噜噜～要开斗了？把对方的话丢进来，噜噜帮你排兵布阵，三连直接带走。',
    quickAsks: ['斗图三连怎么用', '对方阴阳怪气怎么破', '帮我选反击款'],
  },
  gacha: {
    greeting: '噜噜～扭蛋机每天出货。想集齐图鉴的话，今天限定款别忘了收～',
    quickAsks: ['今日限定是什么', '稀有度怎么分', '图鉴收集攻略'],
  },
  dynamic: {
    greeting: '噜噜～动图专区到了，会动的表情才好斗图。想改编哪张？挑一张点「二次创作」就行～',
    quickAsks: ['动图怎么改编', '哪个动图最出圈', '随便聊两句'],
  },
  hot: {
    greeting: '噜噜～热门表情包专区！噜噜、拉布布、奶龙、袋鼠都在这，看中哪张一键存进抖音表情库，配文也帮你复制好～',
    quickAsks: ['哪个形象最火', '热梗怎么保存', '随便聊两句'],
  },
}

const DEFAULT_PERSONA = PAGE_PERSONAS.home

/** 页面 key → persona */
export type PetPageKey = keyof typeof PAGE_PERSONAS | 'home'

interface PetMessage {
  id: string
  role: 'user' | 'pet'
  text: string
}

let msgSeq = 0
function nextMessageId(): string {
  msgSeq += 1
  return `pet-msg-${Date.now()}-${msgSeq}`
}

/** 噜噜 AI 宠物：工厂的水豚噜噜客服（按页面感知开场白与快捷指令） */
/** 页面 key → 悬浮球初始离底高度：避开各页底部按钮列/标签区/卡片操作行（列表页球体落在两行卡片操作带之间）；
 * 球体 48px + 标签贴右缘，滚动中球会扫过卡片属悬浮球通例（可拖走），初始视口与静止态不压操作行；支持拖动到任意位置 */
const PAGE_FAB_BOTTOM: Record<string, number> = {
  home: 320,
  designs: 260,
  diy: 320,
  battle: 320,
  gacha: 320,
  inspire: 320,
  dynamic: 320,
  // 热门专区两列网格卡片约 190px 高、操作行在 y≈440-500 / 620-680：
  // 球落在两带之间（y≈534-582）只盖图片区，初始视口不挡任何保存/收藏按钮
  hot: 230,
}

export function PetCompanion({ pageKey = 'home' }: { pageKey?: PetPageKey }) {
  const persona = PAGE_PERSONAS[pageKey] ?? DEFAULT_PERSONA
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<PetMessage[]>([
    { id: nextMessageId(), role: 'pet', text: persona.greeting },
  ])
  const [question, setQuestion] = useState('')
  const [thinking, setThinking] = useState(false)
  const [errorText, setErrorText] = useState('')
  const [scrollAnchor, setScrollAnchor] = useState('')
  /** 悬浮球位置（绝对 px）；初始 -1 表示用 CSS 默认定位 */
  const [fabPos, setFabPos] = useState<{ x: number; y: number }>(DEFAULT_FAB_POS)
  /** 情绪联动反馈：文案与显隐分离（DOM 常驻，仅切显隐类，避免控件枚举漂移） */
  const [reaction, setReaction] = useState('')
  const [reactionActive, setReactionActive] = useState(false)
  const reactionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const dragRef = useRef<{
    startX: number
    startY: number
    baseX: number
    baseY: number
    moved: boolean
    screenWidth: number
    screenHeight: number
  } | null>(null)

  const handleToggle = useCallback(() => {
    setOpen((prev) => !prev)
  }, [])

  const scrollToBottom = useCallback(() => {
    setScrollAnchor('')
    setTimeout(() => {
      setScrollAnchor('pet-scroll-end')
    }, 80)
  }, [])

  const handleSend = useCallback(
    (rawText?: string) => {
      const text = (rawText ?? question).trim()
      if (!text || thinking) {
        return
      }
      if (text.length > 100) {
        setErrorText('问题太长啦，控制在 100 字以内')
        return
      }
      setErrorText('')
      const userMsg: PetMessage = { id: nextMessageId(), role: 'user', text }
      setMessages((prev) => [...prev, userMsg])
      setQuestion('')
      setThinking(true)
      scrollToBottom()

      void Network.request<{
        success: boolean
        data?: { reply?: string }
        error?: string
      }>({
        url: '/api/meme/pet/chat',
        method: 'POST',
        data: { question: text },
        header: { 'content-type': 'application/json' },
        timeout: 60000,
      })
        .then((res) => {
          const body =
            res?.data as { success?: boolean; data?: { reply?: string }; error?: string } | null
          if (body?.success && body.data?.reply) {
            const replyMsg: PetMessage = {
              id: nextMessageId(),
              role: 'pet',
              text: body.data.reply,
            }
            setMessages((prev) => [...prev, replyMsg])
            scrollToBottom()
          } else {
            setErrorText(body?.error ?? '噜噜走神了，再问一次噜')
          }
        })
        .catch((error) => {
          console.error('[pet] request failed', error)
          setErrorText('噜噜走神了，再问一次噜')
        })
        .finally(() => {
          setThinking(false)
        })
    },
    [question, scrollToBottom, thinking],
  )

  const handleQuickAsk = useCallback(
    (ask: string) => {
      handleSend(ask)
    },
    [handleSend],
  )

  /** 悬浮球拖动：记录起点，移动时计算偏移并夹在屏幕内 */
  const handleFabTouchStart = useCallback((event) => {
    const touch = event?.touches?.[0]
    if (!touch) return
    const systemInfo = (() => {
      try {
        return Taro.getSystemInfoSync()
      } catch {
        return { windowWidth: 375, windowHeight: 667 }
      }
    })()
    dragRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      baseX: fabPos.x < 0 ? systemInfo.windowWidth - 48 - 12 : fabPos.x,
      baseY: fabPos.y < 0 ? systemInfo.windowHeight - 48 - (PAGE_FAB_BOTTOM[pageKey] ?? 320) : fabPos.y,
      moved: false,
      screenWidth: systemInfo.windowWidth,
      screenHeight: systemInfo.windowHeight,
    }
  }, [fabPos, pageKey])

  const handleFabTouchMove = useCallback((event) => {
    const drag = dragRef.current
    if (!drag) return
    const touch = event?.touches?.[0]
    if (!touch) return
    const dx = touch.clientX - drag.startX
    const dy = touch.clientY - drag.startY
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      drag.moved = true
    }
    const nextX = Math.max(8, Math.min(drag.screenWidth - 64, drag.baseX + dx))
    const nextY = Math.max(60, Math.min(drag.screenHeight - 80, drag.baseY + dy))
    setFabPos({ x: nextX, y: nextY })
    event.stopPropagation?.()
  }, [])

  const handleFabTouchEnd = useCallback(() => {
    const drag = dragRef.current
    dragRef.current = null
    // 未明显移动视为点击：展开/收起面板
    if (drag && !drag.moved) {
      setOpen((prev) => !prev)
    }
  }, [])

  /** 情绪联动：监听出炉/情绪事件，弹出对应反馈气泡（文案保留，仅切显隐） */
  useEffect(() => {
    const showReaction = (moodKey?: string) => {
      const text = reactionFor(moodKey)
      setReaction(text)
      setReactionActive(true)
      if (reactionTimerRef.current) {
        clearTimeout(reactionTimerRef.current)
      }
      reactionTimerRef.current = setTimeout(() => {
        setReactionActive(false)
      }, 2600)
    }
    const offBaked = eventBus.on('meme:baked', (payload?: { moodId?: string; moodLabel?: string }) => {
      showReaction(payload?.moodId ?? payload?.moodLabel)
    })
    const offMood = eventBus.on('meme:mood', (payload?: { moodLabel?: string }) => {
      showReaction(payload?.moodLabel)
    })
    return () => {
      offBaked()
      offMood()
      if (reactionTimerRef.current) {
        clearTimeout(reactionTimerRef.current)
      }
    }
  }, [])

  const fabStyle =
    fabPos.x < 0 || fabPos.y < 0
      ? { bottom: `${PAGE_FAB_BOTTOM[pageKey] ?? 320}px` }
      : { left: `${fabPos.x}px`, top: `${fabPos.y}px`, right: 'auto', bottom: 'auto' }

  return (
    <View className="pet-companion">
      {/* 悬浮球（可拖动） */}
      <View
        className="pet-fab"
        style={fabStyle}
        onTouchStart={handleFabTouchStart}
        onTouchMove={handleFabTouchMove}
        onTouchEnd={handleFabTouchEnd}
      >
        <Image src={PET_AVATAR} mode="aspectFill" className="pet-fab-avatar" />
        <View className="pet-fab-badge">
          <Text className="text-xs leading-3.5 text-white">噜噜</Text>
        </View>
        {reaction ? (
          <View
            className={`pet-fab-reaction ${reactionActive ? 'is-active' : ''}`}
            onClick={() => {
              // 点气泡同样打开对话面板（气泡与球同属噜噜入口）
              handleToggle()
            }}
          >
            <Text className="text-xs leading-4 text-[#714d28]">{reaction}</Text>
          </View>
        ) : null}
      </View>

      {/* 对话面板 */}
      {open ? (
        <View className="pet-panel">
          <View className="pet-panel-header">
            <View className="pet-panel-title-wrap">
              <Image src={PET_AVATAR} mode="aspectFill" className="pet-panel-avatar" />
              <View className="pet-panel-title">
                <Text className="text-sm font-semibold leading-5 text-[#161823]">噜噜</Text>
                <Text className="text-xs leading-3.5 text-[#9A9FA6]">
                  工厂客服噜噜 · 风格特效都能问，也能闲聊
                </Text>
              </View>
            </View>
            <View className="pet-panel-close" onClick={handleToggle}>
              <Text className="text-xs leading-4 text-[#6B6F76]">收起</Text>
            </View>
          </View>

          <ScrollView
            id="pet-scroll"
            scrollY
            className="pet-panel-messages"
            scrollIntoView={scrollAnchor}
          >
            {messages.map((msg) => (
              <View
                key={msg.id}
                id={`anchor-${msg.id}`}
                className={`pet-msg-row ${msg.role === 'user' ? 'is-user' : 'is-pet'}`}
              >
                {msg.role === 'pet' ? (
                  <Image src={PET_AVATAR} mode="aspectFill" className="pet-msg-avatar" />
                ) : null}
                <View className={`pet-bubble ${msg.role === 'user' ? 'is-user' : 'is-pet'}`}>
                  <Text
                    className={`text-sm leading-5 ${
                      msg.role === 'user' ? 'text-white' : 'text-[#161823]'
                    }`}
                  >
                    {msg.text}
                  </Text>
                </View>
              </View>
            ))}
            {thinking ? (
              <View className="pet-msg-row is-pet">
                <Image src={PET_AVATAR} mode="aspectFill" className="pet-msg-avatar" />
                <View className="pet-bubble is-pet">
                  <View className="pet-thinking">
                    <Text className="text-sm leading-5 text-[#161823]">噜噜挠头中</Text>
                    <View className="pet-typing">
                      <View className="pet-typing-dot" />
                      <View className="pet-typing-dot" />
                      <View className="pet-typing-dot" />
                    </View>
                  </View>
                </View>
              </View>
            ) : null}
            <View id="pet-scroll-end" className="pet-scroll-end-anchor" />
          </ScrollView>

          {errorText ? (
            <View className="pet-error-row">
              <Text className="text-xs leading-4 text-[#E86A2C]">{errorText}</Text>
            </View>
          ) : null}

          <View className="pet-quick-row">
            {persona.quickAsks.map((ask) => (
              <View
                key={ask}
                className="pet-quick-chip"
                onClick={() => {
                  handleQuickAsk(ask)
                }}
              >
                <Text className="text-xs leading-4 text-[#E86A2C]">{ask}</Text>
              </View>
            ))}
          </View>

          <View className="pet-input-row">
            <View className="pet-input-wrap">
              <Textarea
                value={question}
                maxlength={100}
                placeholder="问问噜噜：想要什么风格/特效？闲聊也行噜"
                className="pet-input text-sm"
                onInput={(event) => {
                  setQuestion(event.detail.value.slice(0, 100))
                }}
              />
            </View>
            <View
              className={`pet-send-btn ${!question.trim() || thinking ? 'is-disabled' : ''}`}
              onClick={() => {
                handleSend()
              }}
            >
              <Text
                className={`text-sm font-semibold leading-5 ${
                  !question.trim() || thinking ? 'text-[#9A9FA6]' : 'text-white'
                }`}
              >
                {thinking ? '…' : '发送'}
              </Text>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  )
}
