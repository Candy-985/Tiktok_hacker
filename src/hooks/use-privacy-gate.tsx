/** 隐私授权弹层：隐私接口（复制到剪贴板、保存到相册）挂起时弹出，用户点同意后原操作继续 */
import { Button, Text, View } from '@tarojs/components'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  listenPrivacyAuthorization,
  openPrivacyContract,
  PRIVACY_AGREE_BUTTON_ID,
} from '@/lib/privacy'

interface PendingPrivacy {
  resolve: (options: { event: 'agree' | 'disagree'; buttonId?: string }) => void
  referrer: string
}

/** 触发隐私授权的接口 → 给用户看的人话 */
function describeReferrer(referrer: string): string {
  if (/clipboard/i.test(referrer)) {
    return '复制配文和提示词需要用到剪贴板'
  }
  if (/photosAlbum|album/i.test(referrer)) {
    return '把表情包保存到相册需要写入相册权限'
  }
  return '这个功能需要你同意隐私保护指引后使用'
}

const maskStyle = {
  position: 'fixed' as const,
  left: 0,
  top: 0,
  right: 0,
  bottom: 0,
  zIndex: 200,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'rgba(22, 24, 35, 0.55)',
}

const panelStyle = {
  width: '78%',
  maxWidth: '320px',
  display: 'flex',
  flexDirection: 'column' as const,
  gap: '10px',
  padding: '22px 20px 16px',
  borderRadius: '16px',
  background: '#ffffff',
}

/** 挂载一次即可：返回需要渲染的弹层节点 */
export function usePrivacyGate() {
  const [pending, setPending] = useState<PendingPrivacy | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    const listened = listenPrivacyAuthorization((resolve, eventInfo) => {
      if (!mountedRef.current) {
        return
      }
      setPending({ resolve, referrer: String(eventInfo?.referrer ?? '') })
    })
    if (!listened) {
      console.warn('[privacy] gate inactive: listener unavailable')
    }
    return () => {
      mountedRef.current = false
    }
  }, [])

  const handleAgree = useCallback(() => {
    pending?.resolve({ event: 'agree', buttonId: PRIVACY_AGREE_BUTTON_ID })
    setPending(null)
  }, [pending])

  const handleDisagree = useCallback(() => {
    pending?.resolve({ event: 'disagree' })
    setPending(null)
  }, [pending])

  if (!pending) {
    return null
  }

  return (
    <View style={maskStyle}>
      <View style={panelStyle}>
        <Text className="block text-base font-semibold text-[#161823]">先同意隐私保护指引</Text>
        <Text className="block text-sm leading-5 text-[#6B6F76]">
          {describeReferrer(pending.referrer)}。同意后这次操作会继续，不用重新点。
        </Text>
        <View className="mt-1 flex flex-col gap-2">
          <Button
            id={PRIVACY_AGREE_BUTTON_ID}
            className="flex items-center justify-center rounded-lg bg-[#E86A2C] py-2.5 text-sm font-medium text-white"
            {...({ openType: 'agreePrivacyAuthorization' } as object)}
            {...({ onAgreePrivacyAuthorization: handleAgree } as object)}
          >
            同意并继续
          </Button>
          <View
            className="flex items-center justify-center rounded-lg border border-[#E86A2C] py-2"
            onClick={handleDisagree}
          >
            <Text className="text-sm font-medium text-[#E86A2C]">先不同意</Text>
          </View>
          <View className="flex items-center justify-center py-1" onClick={openPrivacyContract}>
            <Text className="text-xs text-[#9A9FA6]">查看隐私保护指引</Text>
          </View>
        </View>
      </View>
    </View>
  )
}
