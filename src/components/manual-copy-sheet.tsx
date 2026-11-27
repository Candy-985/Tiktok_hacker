/** 复制通道不可用时的降级面板：把文本摊开，让用户长按选中手动复制 */
import { ScrollView, Text, View } from '@tarojs/components'

interface ManualCopySheetProps {
  /** 面板标题，例如「手动复制提示词」 */
  title: string
  /** 失败原因说明（来自 describeCopyFailure） */
  hint: string
  /** 需要复制的完整文本 */
  text: string
  onClose: () => void
}

/** 弹层外壳走内联样式：避开端上对简写属性与工具类的兼容差异 */
const maskStyle = {
  position: 'fixed' as const,
  left: 0,
  top: 0,
  right: 0,
  bottom: 0,
  zIndex: 120,
  display: 'flex',
  alignItems: 'flex-end',
  background: 'rgba(22, 24, 35, 0.55)',
}

const panelStyle = {
  width: '100%',
  maxHeight: '76vh',
  display: 'flex',
  flexDirection: 'column' as const,
  borderTopLeftRadius: '16px',
  borderTopRightRadius: '16px',
  background: '#ffffff',
}

const scrollStyle = {
  height: '38vh',
  marginTop: '8px',
  borderRadius: '10px',
  background: '#FFF7EE',
}

export function ManualCopySheet({ title, hint, text, onClose }: ManualCopySheetProps) {
  return (
    <View style={maskStyle} onClick={onClose}>
      <View
        style={panelStyle}
        className="px-4 pb-5 pt-4"
        onClick={(event) => event.stopPropagation()}
      >
        <View className="flex items-start justify-between">
          <Text className="block text-base font-semibold text-[#161823]">{title}</Text>
          <View className="shrink-0 rounded-full bg-[#F4F1EC] px-3 py-1" onClick={onClose}>
            <Text className="text-xs text-[#6B6F76]">关闭</Text>
          </View>
        </View>
        <Text className="mt-1 block text-xs leading-5 text-[#9A9FA6]">{hint}</Text>
        <ScrollView scrollY style={scrollStyle} className="px-3 py-2.5">
          <Text className="block text-sm leading-6 text-[#3D3A36]" selectable>
            {text}
          </Text>
        </ScrollView>
        <Text className="mt-2 block text-xs leading-5 text-[#9A9FA6]">
          长按上面的文字 → 全选 → 复制，就能粘到聊天框或绘图工具里。
        </Text>
      </View>
    </View>
  )
}
