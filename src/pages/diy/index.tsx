import { View, Text, Image, Canvas } from '@tarojs/components'
import Taro, { useLoad, useShareAppMessage } from '@tarojs/taro'
import { useCallback, useEffect, useRef, useState } from 'react'
import { CustomNavSpace } from '@/components/custom-nav-space'
import { usePrivacyGate } from '@/hooks/use-privacy-gate'
import { PetCompanion } from '@/components/pet-companion'
import { Textarea } from '@open-dy/vibecoding-sdk-taro/ui/textarea'
import { Button } from '@open-dy/vibecoding-sdk-taro/ui/button'
import { Network } from '@/network'
import { eventBus } from '@/lib/event-bus'
import { dataUrlToLocalFile, saveFileToAlbum } from '@/lib/album'
import { describeEmojiPackageResult, saveToEmojiPackage } from '@/lib/emoji-package'
import { censorLocalImage, censorRemoteImage, censorTextRemote, showCensorBlocked } from '@/lib/censor'
import { getFavorites, getLastBaked } from '@/lib/meme-store'
import {
  STYLE_RECIPES,
  EFFECT_SPECS,
  RATIO_OPTIONS,
  RATIO_TOLERANCE,
  COMMON_RATIOS,
  TEXT_STYLES,
  MAX_DECOR_COUNT,
  CAPTION_DEFAULT_TRANSFORM,
  TRANSFORM_SCALE_MIN,
  TRANSFORM_SCALE_MAX,
  TRANSFORM_ROTATE_LIMIT,
  type PlacedTransform,
  type TextStyleId,
} from '@/lib/diy'
import type { DecorSticker, MemeDesign } from '@/lib/types'

import './index.css'

/** 已添加的装饰（贴纸 + 自由变换） */
interface PlacedDecor {
  stickerId: string
  image: string
  label: string
  /** 素材来源：factory=工厂贴纸 / stock=收藏或出炉库存 */
  kind: 'factory' | 'stock'
  transform: PlacedTransform
}

interface DiyCanvasNode {
  width: number
  height: number
  getContext: (type: string) => CanvasRenderingContext2D
  createImage: () => HTMLImageElement
}

/** 选中目标：装饰实例（下标）或配文 */
type SelectionTarget = { type: 'decor'; index: number } | { type: 'caption' } | null

/** 选择图片：相册或相机；返回本地临时路径 */
function pickPhoto(sourceType: 'album' | 'camera'): Promise<string | null> {
  return new Promise((resolve) => {
    const runtime = Taro as typeof Taro & {
      chooseImage?: (options: {
        count: number
        sourceType: string[]
        success: (res: { tempFilePaths?: string[] }) => void
        fail: (error: unknown) => void
      }) => void
    }
    if (typeof runtime.chooseImage !== 'function') {
      console.error('[diy] chooseImage unavailable')
      Taro.showToast({ title: '当前环境不支持选图，先用示例照片试试', icon: 'none', duration: 1500 })
      resolve(null)
      return
    }
    runtime.chooseImage({
      count: 1,
      sourceType: [sourceType],
      success: (res) => {
        const path = res?.tempFilePaths?.[0] ?? ''
        console.log('[diy] chooseImage success')
        resolve(path || null)
      },
      fail: (error) => {
        console.error('[diy] chooseImage fail', error)
        resolve(null)
      },
    })
  })
}

/** 压缩过大的本地图片（仅 jpg），失败时返回原路径 */
async function compressIfNeeded(path: string): Promise<string> {
  try {
    const stat = Taro.getFileSystemManager().statSync(path) as { size?: number }
    if ((stat?.size ?? 0) <= 4 * 1024 * 1024) return path
  } catch (error) {
    console.warn('[diy] stat photo failed', error)
    return path
  }
  return new Promise((resolve) => {
    const runtime = Taro as typeof Taro & {
      compressImage?: (options: {
        src: string
        quality: number
        success: (res: { tempFilePath?: string }) => void
        fail: (error: unknown) => void
      }) => void
    }
    if (typeof runtime.compressImage !== 'function') {
      resolve(path)
      return
    }
    runtime.compressImage({
      src: path,
      quality: 80,
      success: (res) => {
        console.log('[diy] compressImage success')
        resolve(res?.tempFilePath || path)
      },
      fail: (error) => {
        console.error('[diy] compressImage fail', error)
        resolve(path)
      },
    })
  })
}

/** 网络基底图本地化：二次创作基底为 CDN 图时先下载为本地临时文件再进入加工 */
function downloadToTemp(url: string): Promise<string | null> {
  return new Promise((resolve) => {
    const runtime = Taro as typeof Taro & {
      downloadFile?: (options: {
        url: string
        success: (res: { statusCode?: number; tempFilePath?: string }) => void
        fail: (error: { errMsg?: string }) => void
      }) => void
    }
    if (typeof runtime.downloadFile !== 'function') {
      console.warn('[diy] downloadFile unavailable')
      resolve(null)
      return
    }
    runtime.downloadFile({
      url,
      success: (res) => {
        if (res?.statusCode === 200 && res.tempFilePath) {
          console.log('[diy] base image downloaded')
          resolve(res.tempFilePath)
        } else {
          console.error('[diy] base image download bad status', res?.statusCode)
          resolve(null)
        }
      },
      fail: (error) => {
        console.error('[diy] base image download fail', error)
        resolve(null)
      },
    })
  })
}

/** 获取图片宽高（本地临时路径或白名单网络图） */
function getPhotoSize(src: string): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const runtime = Taro as typeof Taro & {
      getImageInfo?: (options: {
        src: string
        success: (res: { width?: number; height?: number }) => void
        fail: (error: unknown) => void
      }) => void
    }
    if (typeof runtime.getImageInfo !== 'function') {
      console.warn('[diy] getImageInfo unavailable')
      resolve(null)
      return
    }
    runtime.getImageInfo({
      src,
      success: (res) => {
        resolve({ width: res?.width ?? 0, height: res?.height ?? 0 })
      },
      fail: (error) => {
        console.warn('[diy] getImageInfo fail', error)
        resolve(null)
      },
    })
  })
}

/** 图片宽高比与常用比例的匹配：命中返回档位 id，未命中 null */
export function matchCommonRatio(width: number, height: number): string | null {
  if (!width || !height) return null
  const ratio = width / height
  for (const common of COMMON_RATIOS) {
    if (Math.abs(ratio - common.value) <= RATIO_TOLERANCE) {
      const target = RATIO_OPTIONS.find((opt) => !opt.auto && opt.label === common.label)
      return target?.id ?? null
    }
  }
  return null
}

export default function Diy() {
  /** 隐私授权弹层：剪贴板/相册等隐私接口需要用户同意时挂起并弹层 */
  const privacyGate = usePrivacyGate()
  const [assetsLoading, setAssetsLoading] = useState(true)
  const [decorStickers, setDecorStickers] = useState<DecorSticker[]>([])
  const [samplePhoto, setSamplePhoto] = useState('')
  /** 收藏 + 最近出炉的库存贴纸（第 3 步「我的库存」Tab） */
  const [stockStickers, setStockStickers] = useState<DecorSticker[]>([])
  const [decorTab, setDecorTab] = useState<'factory' | 'stock'>('factory')

  const [photo, setPhoto] = useState('')
  const [photoSource, setPhotoSource] = useState<'sample' | 'local' | ''>('')
  /**
   * 图片检测状态机（两个入口共用）：
   * checking 检测中（画布占位、图片不进任何预览）→ pass 通过才上画布
   * violation 命中风险 → failed 检测失败（断网/超时/接口异常/结果不明确）
   * auditSeq 保证结果只作用于本次选中的那张图（A 的迟到结果不能放行 B）
   */
  const [photoAudit, setPhotoAudit] = useState<{
    seq: number
    status: 'idle' | 'checking' | 'pass' | 'violation' | 'failed'
  }>({ seq: 0, status: 'idle' })
  const auditSeqRef = useRef(0)
  /** 检测超过 8 秒仍未返回：切换为慢网络提示，避免用户以为卡死 */
  const [auditSlow, setAuditSlow] = useState(false)
  useEffect(() => {
    if (photoAudit.status !== 'checking') {
      setAuditSlow(false)
      return
    }
    const timer = setTimeout(() => setAuditSlow(true), 8000)
    return () => clearTimeout(timer)
  }, [photoAudit.status])
  const [ratioId, setRatioId] = useState<string>('ratio-1-1')
  /** 自动档时记录原图宽高（用于画幅与说明） */
  const [originSize, setOriginSize] = useState<{ width: number; height: number } | null>(null)
  const [styleId, setStyleId] = useState<string>(STYLE_RECIPES[0].id)
  const [effectId, setEffectId] = useState<string>(EFFECT_SPECS[0].id)
  const [decors, setDecors] = useState<PlacedDecor[]>([])
  const [caption, setCaption] = useState('')
  const [textStyleId, setTextStyleId] = useState<TextStyleId>('white-black')
  const [captionTransform, setCaptionTransform] = useState<PlacedTransform>({
    ...CAPTION_DEFAULT_TRANSFORM,
  })
  const [selection, setSelection] = useState<SelectionTarget>(null)
  const [saving, setSaving] = useState(false)
  const [published, setPublished] = useState(false)
  const [step, setStep] = useState(1)
  /** 本次保存是否由「在抖音上发布」触发：只有存进相册才切按钮状态 */
  const publishIntentRef = useRef(false)

  /** 预览卡实际尺寸（随比例变化） */
  const [previewSize, setPreviewSize] = useState<{ width: number; height: number }>({
    width: 300,
    height: 300,
  })

  /** 素材手势状态（点选/拖动/捏合/手柄） */
  const itemGestureRef = useRef<ItemGestureState | null>(null)
  /** 预览容器节点：手柄手势换算素材中心用 */
  const previewBoxRef = useRef<HTMLDivElement | null>(null)
  /** 容器触摸起点：区分「点空白取消选中」与「滚动页面」（source 标记鼠标来源） */
  const containerTouchRef = useRef<{ x: number; y: number; source?: 'mouse' } | null>(null)
  /** selection 的 ref 镜像：鼠标手势层闭包读取最新选中态（避免 useEffect 空依赖闭包固化） */
  const selectionRef = useRef<SelectionTarget>(null)
  /** 手势共享函数的 ref 镜像：鼠标层 useEffect 空依赖下不固化首次渲染闭包 */
  const gestureHelpersRef = useRef<{
    currentTransformOf: (target: NonNullable<SelectionTarget>) => PlacedTransform | null
    resolveItemCenter: (gesture: ItemGestureState) => void
    applyDragMove: (gesture: ItemGestureState, x: number, y: number) => PlacedTransform
    applyHandleMove: (gesture: ItemGestureState, x: number, y: number) => PlacedTransform
    writeTransform: (target: NonNullable<SelectionTarget>, next: PlacedTransform) => void
  } | null>(null)

  const activeStyle = STYLE_RECIPES.find((s) => s.id === styleId) ?? STYLE_RECIPES[0]
  const activeEffect = EFFECT_SPECS.find((e) => e.id === effectId) ?? EFFECT_SPECS[0]
  const activeTextStyle = TEXT_STYLES.find((t) => t.id === textStyleId) ?? TEXT_STYLES[0]
  const activeRatio = RATIO_OPTIONS.find((r) => r.id === ratioId) ?? RATIO_OPTIONS[0]

  useShareAppMessage(() => ({
    channel: 'video',
    success: () => console.log('[diy] share video publisher open success'),
    fail: (error: unknown) => console.error('[diy] share video publisher fail', error),
  }))

  /** 比例 → 预览/画布尺寸 */
  const resolveCanvasSize = useCallback(() => {
    const maxSide = 1080
    if (activeRatio.auto && originSize && originSize.width > 0 && originSize.height > 0) {
      const { width, height } = originSize
      if (width >= height) {
        return { width: maxSide, height: Math.round((height / width) * maxSide) }
      }
      return { width: Math.round((width / height) * maxSide), height: maxSide }
    }
    if (activeRatio.auto) {
      return { width: maxSide, height: maxSide }
    }
    if (activeRatio.w >= activeRatio.h) {
      return { width: maxSide, height: Math.round((activeRatio.h / activeRatio.w) * maxSide) }
    }
    return { width: Math.round((activeRatio.w / activeRatio.h) * maxSide), height: maxSide }
  }, [activeRatio, originSize])

  /** 素材基础尺寸（预览，随比例自适应短边）——供渲染共用 */
  const decorPreviewBase = Math.round(Math.min(previewSize.width, previewSize.height) * 0.18)

  /** 把变换写入目标（装饰或配文）；素材手势统一出口 */
  const writeTransform = useCallback(
    (target: NonNullable<SelectionTarget>, next: PlacedTransform) => {
      if (target.type === 'caption') {
        setCaptionTransform(next)
        return
      }
      setDecors((prev) =>
        prev.map((decor, index) =>
          index === target.index ? { ...decor, transform: next } : decor,
        ),
      )
    },
    [],
  )

  /** 手势事件抽出的触摸点（兼容 touches 与 changedTouches） */
  const readTouches = (event): TouchLike[] => {
    const list = event?.touches?.length ? event.touches : event?.changedTouches ?? []
    return (list as TouchLike[]).filter(
      (t) => typeof t?.clientX === 'number' && typeof t?.clientY === 'number',
    )
  }

  /** 读取目标当前变换（手势基准） */
  const currentTransformOf = (target: NonNullable<SelectionTarget>): PlacedTransform | null => {
    if (target.type === 'caption') return captionTransform
    return decors[target.index]?.transform ?? null
  }

  /** 单指拖动：相对上次触点位置连续累计（touch 与鼠标路径共用） */
  const applyDragMove = (gesture: ItemGestureState, x: number, y: number): PlacedTransform => {
    const deltaX = x - gesture.clientX
    const deltaY = y - gesture.clientY
    const next: PlacedTransform = {
      ...gesture.latest,
      x: clamp(gesture.latest.x + deltaX / previewSize.width, 0.05, 0.95),
      y: clamp(gesture.latest.y + deltaY / previewSize.height, 0.05, 0.95),
    }
    gesture.clientX = x
    gesture.clientY = y
    gesture.latest = next
    return next
  }

  /** 双指捏合：距离比→缩放、夹角差→旋转、中心位移→平移（touch 路径） */
  const applyPinchMove = (gesture: ItemGestureState, t0: TouchLike, t1: TouchLike): PlacedTransform | null => {
    const dist = touchDistance(t0, t1)
    const angle = touchAngle(t0, t1)
    const centerX = (t0.clientX + t1.clientX) / 2
    const centerY = (t0.clientY + t1.clientY) / 2
    if (!gesture.startDist || gesture.startDist <= 0) return null
    const ratio = dist / gesture.startDist
    const deltaAngle = angle - (gesture.startAngle ?? 0)
    const deltaX = centerX - (gesture.centerX ?? centerX)
    const deltaY = centerY - (gesture.centerY ?? centerY)
    const base = gesture.base
    const next: PlacedTransform = {
      x: clamp(base.x + deltaX / previewSize.width, 0.05, 0.95),
      y: clamp(base.y + deltaY / previewSize.height, 0.05, 0.95),
      scale: clamp(base.scale * ratio, TRANSFORM_SCALE_MIN, TRANSFORM_SCALE_MAX),
      rotate: clamp(base.rotate + deltaAngle, -TRANSFORM_ROTATE_LIMIT, TRANSFORM_ROTATE_LIMIT),
    }
    // 以当前双指状态为新的捏合基准：连续手势下一段增量正确
    gesture.startDist = dist
    gesture.startAngle = angle
    gesture.centerX = centerX
    gesture.centerY = centerY
    gesture.base = next
    gesture.latest = next
    return next
  }

  /** 素材屏幕中心（手柄缩放/旋转的基准点）：预览环境同步取 boundingRect；真机端异步 SelectorQuery 回填 */
  const resolveItemCenter = (gesture: ItemGestureState): void => {
    const box = previewBoxRef.current as { getBoundingClientRect?: () => DOMRect } | null
    if (box && typeof box.getBoundingClientRect === 'function') {
      const rect = box.getBoundingClientRect()
      gesture.centerX = rect.left + gesture.base.x * rect.width
      gesture.centerY = rect.top + gesture.base.y * rect.height
      return
    }
    const itemId = gesture.target.type === 'caption' ? 'diy-caption-placed' : `diy-decor-${gesture.target.index}`
    try {
      const query = Taro.createSelectorQuery()
      query.select(`#${itemId}`).boundingClientRect()
      query.exec((res) => {
        const rect = res?.[0] as { left: number; top: number; width: number; height: number } | undefined
        if (rect && itemGestureRef.current === gesture) {
          gesture.centerX = rect.left + rect.width / 2
          gesture.centerY = rect.top + rect.height / 2
          // 手柄手势在中心未就绪时 startRadius=0（ratio 恒为 1 不跳变）；中心就绪后补算真实基准
          if (gesture.mode === 'handle' && (!gesture.startRadius || gesture.startRadius <= 0)) {
            gesture.startRadius = Math.hypot(gesture.clientX - gesture.centerX, gesture.clientY - gesture.centerY)
          }
        }
      })
    } catch (error) {
      console.error('[diy] item center query failed', error)
    }
  }

  /** 角度差归一化到 [-180, 180)，避免手柄拖过 ±180° 时旋转跳变 */
  const deltaAngleClamp = (delta: number): number => {
    let value = delta
    while (value > 180) value -= 360
    while (value < -180) value += 360
    return value
  }

  /** 右下手柄：触点相对素材中心的距离比→缩放、角度差→旋转（touch 与鼠标路径共用） */
  const applyHandleMove = (gesture: ItemGestureState, x: number, y: number): PlacedTransform => {
    const centerX = gesture.centerX ?? gesture.clientX
    const centerY = gesture.centerY ?? gesture.clientY
    const radius = Math.hypot(x - centerX, y - centerY)
    const angle = (Math.atan2(y - centerY, x - centerX) * 180) / Math.PI
    const baseAngle = (Math.atan2(gesture.clientY - centerY, gesture.clientX - centerX) * 180) / Math.PI
    const ratio = gesture.startRadius && gesture.startRadius > 0 ? radius / gesture.startRadius : 1
    const next: PlacedTransform = {
      x: gesture.base.x,
      y: gesture.base.y,
      scale: clamp(gesture.base.scale * ratio, TRANSFORM_SCALE_MIN, TRANSFORM_SCALE_MAX),
      rotate: clamp(gesture.base.rotate + deltaAngleClamp(angle - baseAngle), -TRANSFORM_ROTATE_LIMIT, TRANSFORM_ROTATE_LIMIT),
    }
    // 以当前触点为新的角度/半径基准：连续拖动手柄旋转不跳变
    gesture.clientX = x
    gesture.clientY = y
    gesture.startRadius = radius
    gesture.latest = next
    return next
  }

  // 共享手势函数实时镜像（每渲染刷新，鼠标层空依赖闭包经 ref 读最新实现）
  gestureHelpersRef.current = {
    currentTransformOf,
    resolveItemCenter,
    applyDragMove,
    applyHandleMove,
    writeTransform,
  }
  // selection 同步镜像（滚轮缩放读最新选中态）
  selectionRef.current = selection

  /**
   * 素材手势开始：绑定在素材自身节点（触摸）。
   * - 单指按下素材：选中 + 记录 drag 基准（抬起未移动即为点选）
   * - 双指按下：pinch 模式（距离→缩放，夹角→旋转，中心→平移）
   * 右下手柄为独立绑定（见 handleHandleTouch*）。
   * 注意：
   * - preventDefault 必须在 touchstart 阶段就调用：浏览器/宿主把「慢速大位移 touchmove」
   *   判定为页面滚动或侧滑返回手势；在 start 阶段取消默认行为可阻止该手势链，
   *   拖动素材才不会被误判成滑动返回。真机端另有 catchMove 兜底。
   */
  const handleItemTouchStart = useCallback(
    (event, target: NonNullable<SelectionTarget>) => {
      // 先阻止默认手势链，再读触点（滚动/侧滑返回的判定发生在 touchstart 之后）
      event.preventDefault?.()
      const touches = readTouches(event)
      if (!touches.length) return
      const base = currentTransformOf(target)
      if (!base) return
      setSelection(target)
      const gesture: ItemGestureState = {
        mode: 'drag',
        source: 'touch',
        target,
        base,
        latest: base,
        clientX: touches[0].clientX,
        clientY: touches[0].clientY,
      }
      if (touches.length >= 2) {
        gesture.mode = 'pinch'
        gesture.startDist = touchDistance(touches[0], touches[1])
        gesture.startAngle = touchAngle(touches[0], touches[1])
        gesture.centerX = (touches[0].clientX + touches[1].clientX) / 2
        gesture.centerY = (touches[0].clientY + touches[1].clientY) / 2
      }
      itemGestureRef.current = gesture
      event.stopPropagation?.()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [captionTransform, decors],
  )

  const handleItemTouchMove = useCallback(
    (event) => {
      const gesture = itemGestureRef.current
      if (!gesture || gesture.source !== 'touch') return
      const touches = readTouches(event)
      if (!touches.length) return
      const { target } = gesture
      let next: PlacedTransform | null = null

      if (gesture.mode === 'pinch' && touches.length >= 2) {
        next = applyPinchMove(gesture, touches[0], touches[1])
      } else if (gesture.mode === 'drag') {
        next = applyDragMove(gesture, touches[0].clientX, touches[0].clientY)
      }
      if (next) writeTransform(target, next)
      event.stopPropagation?.()
      event.preventDefault?.()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [previewSize],
  )

  const handleItemTouchEnd = useCallback((event) => {
    itemGestureRef.current = null
    event.stopPropagation?.()
  }, [])

  /**
   * 右下变换手柄：单指拖动实现缩放+旋转。
   * 触点相对素材中心的距离比→缩放；触点相对素材中心的角度差→旋转。
   */
  const handleHandleTouchStart = useCallback(
    (event, target: NonNullable<SelectionTarget>) => {
      // 手柄拖动同样在 start 阶段取消默认手势链（滚动/侧滑返回）
      event.preventDefault?.()
      const touches = readTouches(event)
      if (!touches.length) return
      const base = currentTransformOf(target)
      if (!base) return
      setSelection(target)
      const gesture: ItemGestureState = {
        mode: 'handle',
        source: 'touch',
        target,
        base,
        latest: base,
        clientX: touches[0].clientX,
        clientY: touches[0].clientY,
        startRadius: 0,
      }
      resolveItemCenter(gesture)
      gesture.startRadius = Math.hypot(
        touches[0].clientX - (gesture.centerX ?? touches[0].clientX),
        touches[0].clientY - (gesture.centerY ?? touches[0].clientY),
      )
      itemGestureRef.current = gesture
      event.stopPropagation?.()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [captionTransform, decors],
  )

  const handleHandleTouchMove = useCallback(
    (event) => {
      const gesture = itemGestureRef.current
      if (!gesture || gesture.mode !== 'handle' || gesture.source !== 'touch') return
      const touches = readTouches(event)
      if (!touches.length) return
      const next = applyHandleMove(gesture, touches[0].clientX, touches[0].clientY)
      writeTransform(gesture.target, next)
      event.stopPropagation?.()
      event.preventDefault?.()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [previewSize],
  )

  /** 点预览空白处：取消选中（touch 判定轻点，不拦截页面滚动） */
  const handleContainerTouchStart = useCallback((event) => {
    const gesture = itemGestureRef.current
    const touches = readTouches(event)
    // 双指捏合升级：第一指已按在素材上拖动时，第二指落在预览任意位置都并入同一捏合手势
    if (gesture && gesture.source === 'touch' && gesture.mode === 'drag' && touches.length >= 2) {
      // 升级为捏合时同步取消默认手势链（避免双指操作被宿主识别成缩放/滚动）
      event.preventDefault?.()
      gesture.mode = 'pinch'
      gesture.startDist = touchDistance(touches[0], touches[1])
      gesture.startAngle = touchAngle(touches[0], touches[1])
      gesture.centerX = (touches[0].clientX + touches[1].clientX) / 2
      gesture.centerY = (touches[0].clientY + touches[1].clientY) / 2
      gesture.base = { ...gesture.latest }
      event.stopPropagation?.()
      return
    }
    const touch = event?.touches?.[0]
    if (!touch) return
    containerTouchRef.current = { x: touch.clientX, y: touch.clientY }
  }, [])

  /** 捏合期间第二指的 touchmove 目标是预览容器：容器侧同样驱动 pinch（与素材侧幂等） */
  const handleContainerTouchMove = useCallback(
    (event) => {
      const gesture = itemGestureRef.current
      if (!gesture || gesture.source !== 'touch' || gesture.mode !== 'pinch') return
      const touches = readTouches(event)
      if (touches.length < 2) return
      const next = applyPinchMove(gesture, touches[0], touches[1])
      if (next) writeTransform(gesture.target, next)
      event.stopPropagation?.()
      event.preventDefault?.()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [previewSize],
  )

  const handleContainerTouchEnd = useCallback(
    (event) => {
      const gesture = itemGestureRef.current
      if (gesture && gesture.source === 'touch' && gesture.mode === 'pinch') {
        itemGestureRef.current = null
        event.stopPropagation?.()
        return
      }
      const start = containerTouchRef.current
      containerTouchRef.current = null
      if (!start) return
      const touch = event?.changedTouches?.[0]
      if (!touch) return
      const moved = Math.hypot(touch.clientX - start.x, touch.clientY - start.y)
      // 轻点（位移极小）且未落在素材上（素材手势会 stopPropagation，容器收不到 start）→ 取消选中
      if (moved < 8) {
        setSelection(null)
      }
    },
    [],
  )

  /**
   * 预览环境（鼠标）手势层：Taro 事件白名单只转发 touch/tap，
   * 鼠标拖动/缩放/旋转通过预览容器原生 DOM 监听实现，与 touch 路径共用同一手势状态机。
   * 仅在支持 addEventListener 的节点上挂载（预览环境真实 DOM），真机端无 DOM 事件不挂载。
   */
  useEffect(() => {
    const box = previewBoxRef.current as HTMLElement | null
    if (!box || typeof box.addEventListener !== 'function') return undefined

    const itemFromEvent = (node: EventTarget | null): { target: NonNullable<SelectionTarget>; kind: 'item' | 'handle' } | null => {
      const element = node as HTMLElement | null
      if (!element || typeof element.closest !== 'function') return null
      const handleEl = element.closest('.diy-item-handle')
      const itemEl = handleEl?.closest('[data-item-type]') ?? element.closest('[data-item-type]')
      if (!itemEl) return null
      const type = itemEl.getAttribute('data-item-type')
      if (type === 'decor') {
        const index = Number(itemEl.getAttribute('data-item-index'))
        if (!Number.isInteger(index)) return null
        return { target: { type: 'decor', index }, kind: handleEl ? 'handle' : 'item' }
      }
      if (type === 'caption') return { target: { type: 'caption' }, kind: handleEl ? 'handle' : 'item' }
      return null
    }

    const beginMouseGesture = (event: MouseEvent, target: NonNullable<SelectionTarget>, kind: 'item' | 'handle') => {
      const helpers = gestureHelpersRef.current
      if (!helpers) return
      const base = helpers.currentTransformOf(target)
      if (!base) return
      setSelection(target)
      const gesture: ItemGestureState = {
        mode: kind === 'handle' ? 'handle' : 'drag',
        source: 'mouse',
        target,
        base,
        latest: base,
        clientX: event.clientX,
        clientY: event.clientY,
        startRadius: 0,
      }
      helpers.resolveItemCenter(gesture)
      gesture.startRadius = Math.hypot(
        event.clientX - (gesture.centerX ?? event.clientX),
        event.clientY - (gesture.centerY ?? event.clientY),
      )
      itemGestureRef.current = gesture
    }

    const onMouseDown = (event: MouseEvent) => {
      if (event.button !== 0) return
      if (itemGestureRef.current) return
      const found = itemFromEvent(event.target)
      if (found) {
        event.preventDefault()
        event.stopPropagation()
        beginMouseGesture(event, found.target, found.kind)
        return
      }
      // 空白处按下：记录起点，轻点（无位移）抬起时取消选中
      containerTouchRef.current = { x: event.clientX, y: event.clientY, source: 'mouse' }
    }

    const onMouseMove = (event: MouseEvent) => {
      const gesture = itemGestureRef.current
      if (!gesture || gesture.source !== 'mouse') return
      const helpers = gestureHelpersRef.current
      if (!helpers) return
      const next = gesture.mode === 'handle'
        ? helpers.applyHandleMove(gesture, event.clientX, event.clientY)
        : helpers.applyDragMove(gesture, event.clientX, event.clientY)
      helpers.writeTransform(gesture.target, next)
    }

    const onMouseUp = (event: MouseEvent) => {
      const wasGesture = itemGestureRef.current && itemGestureRef.current.source === 'mouse'
      if (wasGesture) itemGestureRef.current = null
      const start = containerTouchRef.current as { x: number; y: number; source?: string } | null
      if (start?.source === 'mouse') {
        containerTouchRef.current = null
        const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y)
        if (!wasGesture && moved < 8) setSelection(null)
      }
    }

    /** 滚轮缩放选中素材（预览环境便利操作；真机用双指捏合） */
    const onWheel = (event: WheelEvent) => {
      const helpers = gestureHelpersRef.current
      const selectionTarget = selectionRef.current
      if (!helpers || !selectionTarget) return
      event.preventDefault()
      const base = helpers.currentTransformOf(selectionTarget)
      if (!base) return
      const factor = event.deltaY < 0 ? 1.08 : 1 / 1.08
      helpers.writeTransform(selectionTarget, {
        ...base,
        scale: clamp(base.scale * factor, TRANSFORM_SCALE_MIN, TRANSFORM_SCALE_MAX),
      })
    }

    /** 阻止浏览器对贴纸图片的原生拖拽（与鼠标手势冲突） */
    const onDragStart = (event: Event) => {
      const found = itemFromEvent(event.target)
      if (found) event.preventDefault()
    }

    box.addEventListener('mousedown', onMouseDown)
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    box.addEventListener('wheel', onWheel, { passive: false })
    box.addEventListener('dragstart', onDragStart)
    return () => {
      box.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
      box.removeEventListener('wheel', onWheel)
      box.removeEventListener('dragstart', onDragStart)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo])

  /** 库存贴纸：收藏设计稿 + 最近出炉款（进入页面时刷新） */
  const loadStockStickers = useCallback(() => {
    const collected: DecorSticker[] = []
    const seen = new Set<string>()
    const lastBaked = getLastBaked()
    if (lastBaked?.stickerImage && !seen.has(lastBaked.stickerImage)) {
      seen.add(lastBaked.stickerImage)
      collected.push({
        id: `stock-${lastBaked.id}`,
        label: lastBaked.title || '出炉款',
        image: lastBaked.stickerImage,
      })
    }
    const favoriteIds = new Set(getFavorites())
    if (favoriteIds.size === 0) {
      setStockStickers(collected)
      return
    }
    void Network.request<{ success: boolean; data?: { designs?: MemeDesign[] } }>({
      url: '/api/meme/designs',
      method: 'GET',
    })
      .then((res) => {
        const body = res?.data as { data?: { designs?: MemeDesign[] } } | null
        const designs = body?.data?.designs ?? []
        for (const design of designs) {
          if (favoriteIds.has(design.id) && !seen.has(design.stickerImage)) {
            seen.add(design.stickerImage)
            collected.push({
              id: `stock-${design.id}`,
              label: design.title,
              image: design.stickerImage,
            })
          }
        }
        setStockStickers(collected)
      })
      .catch((error) => {
        console.error('[diy] stock stickers load failed', error)
        setStockStickers(collected)
      })
  }, [])

  useLoad((options) => {
    // 二次创作入口：携带动图/设计稿基底贴纸直接进入加工（无需自拍）
    // query 参数到达时为 URL 编码态（navigateTo 不自动解码），先解码再使用
    const rawBase = typeof options?.baseImage === 'string' ? options.baseImage : ''
    let baseImage = ''
    if (rawBase) {
      try {
        baseImage = /%[0-9A-Fa-f]{2}/.test(rawBase) ? decodeURIComponent(rawBase) : rawBase
      } catch (error) {
        console.error('[diy] baseImage decode failed', error)
        baseImage = rawBase
      }
    }
    const remix = options?.remix === '1'
    if (baseImage && remix) {
      setPhotoSource('sample')
      setStep(2)
      const beginRemix = (finalPath: string) => {
        setPhoto(finalPath)
        void getPhotoSize(finalPath).then((size) => {
          if (size) {
            const matched = matchCommonRatio(size.width, size.height)
            if (matched) {
              setRatioId(matched)
            } else {
              setRatioId('ratio-auto')
              setOriginSize({ width: size.width, height: size.height })
            }
          }
        })
      }
      if (/^https?:\/\//.test(baseImage)) {
        // 网络基底图先本地化，预览与 Canvas 均使用本地临时文件
        void downloadToTemp(baseImage).then(async (tempPath) => {
          if (!tempPath) {
            console.error('[diy] remix base image localize failed')
            Taro.showToast({ title: '基底图加载失败，稍后再试', icon: 'none', duration: 1500 })
            setStep(1)
            return
          }
          // 基底图来自平台内容库，仍按平台要求走一次图片检测：命中风险不展示
          const verdict = await censorRemoteImage(baseImage)
          if (verdict === 'violation') {
            showCensorBlocked('violation', 'image')
            setStep(1)
            return
          }
          if (verdict !== 'pass') {
            // 与用户上传同一规则：未明确通过就不进画布
            console.warn('[diy] remix base censor blocked:', verdict)
            showCensorBlocked(verdict, 'image')
            setStep(1)
            return
          }
          beginRemix(tempPath)
        })
      } else {
        // 本地基底图（兜底分支）：与用户上传同一规则先过图片检测，未通过不展示也不进画布
        void censorLocalImage(baseImage).then((verdict) => {
          if (verdict !== 'pass') {
            console.warn('[diy] local base censor blocked:', verdict)
            showCensorBlocked(verdict, 'image')
            setStep(1)
            return
          }
          beginRemix(baseImage)
        })
      }
    }
    void Network.request<{ success: boolean }>({
      url: '/api/meme/diy-assets',
      method: 'GET',
    })
      .then((res) => {
        const body =
          res?.data as
            | { success?: boolean; data?: { decorStickers?: DecorSticker[]; samplePhoto?: string } }
            | null
        const stickers = body?.data?.decorStickers ?? []
        const sample = body?.data?.samplePhoto ?? ''
        if (stickers.length > 0 && sample) {
          setDecorStickers(stickers)
          setSamplePhoto(sample)
        } else {
          console.error('[diy] diy-assets empty')
          Taro.showToast({ title: '素材加载失败，请下拉重试', icon: 'none', duration: 1500 })
        }
      })
      .catch((error) => {
        console.error('[diy] diy-assets load failed', error)
        Taro.showToast({ title: '素材加载失败，请下拉重试', icon: 'none', duration: 1500 })
      })
      .finally(() => {
        setAssetsLoading(false)
      })
    loadStockStickers()
  })

  /** 比例切换后同步预览尺寸 */
  useEffect(() => {
    const canvasSize = resolveCanvasSize()
    const previewMaxW = 300
    const previewMaxH = 400
    const scale = Math.min(
      previewMaxW / canvasSize.width,
      previewMaxH / canvasSize.height,
    )
    setPreviewSize({
      width: Math.round(canvasSize.width * scale),
      height: Math.round(canvasSize.height * scale),
    })
  }, [resolveCanvasSize])

  /** 根据照片宽高自动选比例：命中常用比例直选，否则切自动档 */
  const applyPhotoRatio = useCallback((width: number, height: number) => {
    if (!width || !height) return
    const matched = matchCommonRatio(width, height)
    if (matched) {
      setRatioId(matched)
      setOriginSize(null)
      return
    }
    setRatioId('ratio-auto')
    setOriginSize({ width, height })
  }, [])

  const useSamplePhoto = useCallback(() => {
    if (!samplePhoto) return
    // 示例素材同样走一次图片检测（平台素材通常秒过）；命中风险不展示，
    // 检测未完成时仍可使用示例图，避免审核服务抖动把演示流程卡死。
    const seq = auditSeqRef.current + 1
    auditSeqRef.current = seq
    setPhoto('')
    setPhotoSource('')
    setDecors([])
    setSelection(null)
    setStep(1)
    setPhotoAudit({ seq, status: 'checking' })
    void censorRemoteImage(samplePhoto).then((verdict) => {
      if (seq !== auditSeqRef.current) return
      if (verdict !== 'pass') {
        // 与用户上传同一条规则：未明确通过就不展示、不可使用
        setPhotoAudit({ seq, status: verdict === 'violation' ? 'violation' : 'failed' })
        showCensorBlocked(verdict, 'image')
        return
      }
      setPhotoAudit({ seq, status: 'pass' })
      setPhoto(samplePhoto)
      setPhotoSource('sample')
      setStep(2)
      void getPhotoSize(samplePhoto).then((size) => {
        if (size) applyPhotoRatio(size.width, size.height)
      })
    })
  }, [samplePhoto, applyPhotoRatio])

  /**
   * 两个入口（从相册选 / 拍一张）共用同一套检测流程：
   * 选图 → 压缩 → 送服务端 censorImage 检测 → 只有明确通过才把图片送进画布。
   * 检测中先清空画布与旧图，避免待检图片在预览/缩略图/合成结果里闪现。
   */
  const startPhotoAudit = useCallback(
    async (source: 'album' | 'camera') => {
      const raw = await pickPhoto(source)
      if (!raw) {
        // 用户取消相册/拍照：作废进行中的检测并恢复可继续操作的状态
        auditSeqRef.current += 1
        setPhotoAudit((prev) => ({ seq: prev.seq, status: prev.status === 'checking' ? 'idle' : prev.status }))
        return
      }
      const seq = auditSeqRef.current + 1
      auditSeqRef.current = seq
      setPhoto('')
      setPhotoSource('')
      setDecors([])
      setSelection(null)
      setStep(1)
      setPhotoAudit({ seq, status: 'checking' })

      let verdict: Awaited<ReturnType<typeof censorLocalImage>> = 'not_completed'
      try {
        const finalPath = await compressIfNeeded(raw)
        verdict = await censorLocalImage(finalPath)
        // 连续换图：结果只对本次这张图生效，迟到的结果直接丢弃
        if (seq !== auditSeqRef.current) {
          console.log('[diy] photo audit result discarded (stale):', { seq, verdict })
          return
        }
        if (verdict === 'pass') {
          setPhoto(finalPath)
          setPhotoSource('local')
          setPhotoAudit({ seq, status: 'pass' })
          setStep(2)
          void getPhotoSize(finalPath).then((size) => {
            if (size) applyPhotoRatio(size.width, size.height)
          })
          return
        }
        setPhotoAudit({ seq, status: verdict === 'violation' ? 'violation' : 'failed' })
        showCensorBlocked(verdict, 'image')
      } catch (error) {
        console.error('[diy] photo audit failed', error)
        if (seq !== auditSeqRef.current) return
        setPhotoAudit({ seq, status: 'failed' })
        showCensorBlocked('not_completed', 'image')
      }
    },
    [applyPhotoRatio],
  )

  /** 手动切比例：自动档显示原图说明，其余直选 */
  const handlePickRatio = useCallback(
    (optionId: string) => {
      setRatioId(optionId)
      if (optionId !== 'ratio-auto') {
        setOriginSize(null)
      } else if (photo && !originSize) {
        void getPhotoSize(photo).then((size) => {
          if (size) setOriginSize({ width: size.width, height: size.height })
        })
      }
    },
    [photo, originSize],
  )

  const handleAddDecor = useCallback(
    (sticker: DecorSticker, kind: 'factory' | 'stock') => {
      setDecors((prev) => {
        if (prev.length >= MAX_DECOR_COUNT) {
          Taro.showToast({ title: `装饰最多放 ${MAX_DECOR_COUNT} 个啦`, icon: 'none', duration: 1200 })
          return prev
        }
        const placeIndex = prev.length
        const center = { x: 0.5, y: 0.5, scale: 1, rotate: 0 }
        // 多个装饰错开落位，避免完全重叠
        if (placeIndex > 0) {
          center.x = 0.3 + ((placeIndex - 1) % 3) * 0.2
          center.y = placeIndex % 2 === 0 ? 0.3 : 0.7
        }
        const placed: PlacedDecor = {
          stickerId: sticker.id,
          image: sticker.image,
          label: sticker.label,
          kind,
          transform: center,
        }
        setSelection({ type: 'decor', index: placeIndex })
        return [...prev, placed]
      })
    },
    [],
  )

  const handleUndoDecor = useCallback(() => {
    setDecors((prev) => (prev.length > 0 ? prev.slice(0, -1) : prev))
    setSelection(null)
  }, [])

  /** 删除选中素材（装饰移除实例；配文清空文字） */
  const handleDeleteSelected = useCallback(() => {
    if (!selection) return
    if (selection.type === 'caption') {
      setCaption('')
    } else {
      setDecors((prev) => prev.filter((_, index) => index !== selection.index))
    }
    setSelection(null)
  }, [selection])

  const handleResetPhoto = useCallback(() => {
    setPhoto('')
    setPhotoSource('')
    setDecors([])
    setCaption('')
    setCaptionTransform({ ...CAPTION_DEFAULT_TRANSFORM })
    setSelection(null)
    setPublished(false)
    setOriginSize(null)
    setRatioId('ratio-1-1')
    setStep(1)
  }, [])

  /** Canvas 合成：按当前比例 + 风格 + 特效 + 装饰 + 配文绘制（画布直读结果含 dataUrl） */
  const compositeToTempFile = useCallback((): Promise<
    { tempPath: string; dataUrl?: string } | { tempPath: null; dataUrl: string } | null
  > => {
    return new Promise((resolve) => {
      const style = activeStyle
      const effect = activeEffect
      const textStyle = activeTextStyle
      const canvasId = 'diy-canvas'
      const query = Taro.createSelectorQuery()
      query
        .select(`#${canvasId}`)
        .fields({ node: true, size: true })
        .exec(async (res) => {
          const item = res?.[0] as { node?: DiyCanvasNode } | undefined
          if (!item?.node) {
            console.error('[diy] canvas node not found')
            setSaving(false)
            resolve(null)
            return
          }
          const canvas = item.node
          const { width, height } = resolveCanvasSize()
          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext('2d')
          ctx.clearRect(0, 0, width, height)

          // 1. 底色
          ctx.fillStyle = style.bgColor
          ctx.fillRect(0, 0, width, height)

          // 2. 照片（区域内缩 + 等比 cover 裁切绘制）
          const inset = Math.round(Math.min(width, height) * style.insetRatio)
          const photoX = inset
          const photoY = inset
          const photoW = width - inset * 2
          const photoH = height - inset * 2

          const loadPhoto = () =>
            new Promise<HTMLImageElement>((resolveImg, reject) => {
              const img = canvas.createImage()
              // CDN 图域返回 CORS 头，匿名加载让画布不被跨域污染：预览环境 toDataURL 兜底才能产出长按保存预览图
              // （本地临时路径不加，避免影响真机本地图加载）
              if (/^https?:/i.test(photo) && 'crossOrigin' in img) img.crossOrigin = 'anonymous'
              img.onerror = () => reject(new Error('照片加载失败'))
              img.onload = () => resolveImg(img)
              img.src = photo
            })

          try {
            const photoImg = await loadPhoto()
            const ratio = Math.max(photoW / photoImg.width, photoH / photoImg.height)
            const drawW = photoImg.width * ratio
            const drawH = photoImg.height * ratio
            ctx.save()
            const radius = style.previewRadius * 3
            if (radius > 0) {
              roundRectPath(ctx, photoX, photoY, photoW, photoH, radius)
              ctx.clip()
            }
            if (style.grayscale) {
              ctx.filter = 'grayscale(1) contrast(1.25)'
            }
            ctx.drawImage(
              photoImg,
              photoX + (photoW - drawW) / 2,
              photoY + (photoH - drawH) / 2,
              drawW,
              drawH,
            )
            ctx.restore()
            ctx.filter = 'none'
          } catch (error) {
            console.error('[diy] draw photo failed', error)
            setSaving(false)
            resolve(null)
            return
          }

          // 3. 照片描边
          if (style.canvasBorder > 0) {
            ctx.save()
            if (style.borderGlow) {
              ctx.shadowBlur = style.borderGlow.blur
              ctx.shadowColor = style.borderGlow.color
            }
            ctx.strokeStyle = style.borderColor
            ctx.lineWidth = style.canvasBorder
            const borderOffset = style.canvasBorder / 2
            if (style.previewRadius > 0) {
              roundRectPath(
                ctx,
                photoX - borderOffset,
                photoY - borderOffset,
                photoW + style.canvasBorder,
                photoH + style.canvasBorder,
                (style.previewRadius + 4) * 3,
              )
            } else {
              ctx.strokeRect(
                photoX - borderOffset,
                photoY - borderOffset,
                photoW + style.canvasBorder,
                photoH + style.canvasBorder,
              )
            }
            ctx.stroke()
            ctx.restore()
          }

          // 4. 特效层（星点/彩虹/暗角/波纹，仅照片区域内绘制）
          drawEffectLayer(ctx, effect, photoX, photoY, photoW, photoH)

          // 5. 装饰贴纸（自由变换：位置/缩放/旋转；去白底）
          const decorBase = Math.round(Math.min(width, height) * 0.18)
          await Promise.all(
            decors.map(
              (decor) =>
                new Promise<void>((resolveDecor) => {
                  const img = canvas.createImage()
                  // 同上：匿名加载避免画布跨域污染，保证预览环境画布直读兜底可用（本地路径跳过）
                  if (/^https?:/i.test(decor.image) && 'crossOrigin' in img) img.crossOrigin = 'anonymous'
                  img.onerror = () => {
                    console.error('[diy] decor load failed', decor.stickerId)
                    resolveDecor()
                  }
                  img.onload = () => {
                    const t = decor.transform
                    const size = decorBase * t.scale
                    ctx.save()
                    ctx.translate(t.x * width, t.y * height)
                    ctx.rotate((t.rotate * Math.PI) / 180)
                    ctx.drawImage(img, -size / 2, -size / 2, size, size)
                    ctx.restore()
                    resolveDecor()
                  }
                  img.src = decor.image
                }),
            ),
          )

          // 6. 配文（自由变换：位置/缩放/旋转，粗体描边）；未通过内容安全检测的配文不上画布
          const text = captionStatus === 'pass' ? caption.trim() : ''
          if (text) {
            const t = captionTransform
            const fontSize = Math.round(64 * t.scale * (Math.min(width, height) / 1080) * 1.5)
            ctx.save()
            ctx.translate(t.x * width, t.y * height)
            ctx.rotate((t.rotate * Math.PI) / 180)
            ctx.font = `bold ${fontSize}px sans-serif`
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.lineJoin = 'round'
            ctx.strokeStyle = textStyle.stroke
            ctx.lineWidth = Math.max(6, Math.round(fontSize * 0.22))
            ctx.strokeText(text, 0, 0)
            ctx.fillStyle = textStyle.color
            ctx.fillText(text, 0, 0)
            ctx.restore()
          }

          // 兜底：部分预览环境 canvasToTempFilePath 静默不回调，5s 超时后尝试画布直读导出
          // 注意：这里不弹 Toast（保存结果弹窗已承载同样的指引文案；Toast 过渡层会干扰预览环境控件识别）
          let exportSettled = false
          const exportTimeout = new Promise<null>((resolveTimeout) => {
            setTimeout(() => {
              if (exportSettled) return
              exportSettled = true
              console.error('[diy] canvas export timeout')
              resolveTimeout(null)
            }, 5000)
          })

          const exportPromise = new Promise<string | null>((resolveExport) => {
            Taro.canvasToTempFilePath({
              canvasId,
              canvas: canvas as unknown as Taro.Canvas,
              success: (tmp) => {
                if (exportSettled) return
                exportSettled = true
                resolveExport(tmp.tempFilePath)
              },
              fail: (error) => {
                if (exportSettled) return
                exportSettled = true
                console.error('[diy] canvas to temp file failed', error)
                resolveExport(null)
              },
            })
          })

          const tempPath = await Promise.race([exportPromise, exportTimeout])
          // 画布直读兜底：原生导出不可用时直接从画布读出图片数据，供弹窗展示长按保存
          let exportDataUrl = ''
          if (!tempPath) {
            try {
              const toDataURL = (canvas as unknown as { toDataURL?: (type: string) => string })
                .toDataURL
              if (typeof toDataURL === 'function') {
                exportDataUrl = toDataURL.call(canvas, 'image/png') || ''
              }
            } catch (error) {
              console.error('[diy] canvas toDataURL fallback failed', error)
              exportDataUrl = ''
            }
          }
          setSaving(false)
          resolve(
            tempPath
              ? { tempPath }
              : exportDataUrl
                ? { tempPath: null, dataUrl: exportDataUrl }
                : null,
          )
        })
    })
  }, [
    activeStyle,
    activeEffect,
    activeTextStyle,
    caption,
    captionTransform,
    decors,
    photo,
    resolveCanvasSize,
  ])

  /** 保存结果弹窗：成功 / 失败（含原因与指引，预览画布直读图供长按保存） */
  const [saveResult, setSaveResult] = useState<{
    kind: 'success' | 'fail'
    reason?: string
    dataUrl?: string
    /** album：保存到相册；emoji：存入抖音表情包 */
    mode?: 'album' | 'emoji'
    /** emoji 模式的说明文案 */
    detail?: string
  } | null>(null)

  /** 把导出结果写进相册：本地文件优先，画布直读的 base64 落盘后再写，最后才退回长按保存 */
  const persistToAlbum = useCallback(async (exportResult: { tempPath: string } | { tempPath: null; dataUrl: string }) => {
    let filePath = exportResult.tempPath
    if (!filePath) {
      const dataUrl = 'dataUrl' in exportResult ? exportResult.dataUrl : ''
      filePath = dataUrl ? await dataUrlToLocalFile(dataUrl) : null
      if (!filePath) {
        publishIntentRef.current = false
        setSaving(false)
        setSaveResult({ kind: 'fail', reason: '长按保存', dataUrl })
        return
      }
    }
    const result = await saveFileToAlbum(filePath)
    setSaving(false)
    if (result.ok) {
      setSaveResult({ kind: 'success' })
      eventBus.emit('meme:baked', { source: 'diy', moodId: 'happy' })
      // 只有真的存进相册，才把「在抖音上发布」切成已存入相册的状态
      if (publishIntentRef.current) {
        publishIntentRef.current = false
        setPublished(true)
      }
      return
    }
    publishIntentRef.current = false
    const reason =
      result.reason === 'privacy_scope'
        ? '相册功能还没开通'
        : result.reason === 'denied'
          ? '没有相册权限'
          : '保存被中断了'
    const dataUrl = 'dataUrl' in exportResult ? exportResult.dataUrl : undefined
    setSaveResult({ kind: 'fail', reason, dataUrl })
  }, [])

  /** 配文送审状态：只有 pass 才展示/合成，checking 与 blocked 都不上屏（平台要求风险文字不展示） */
  const [captionStatus, setCaptionStatus] = useState<'idle' | 'checking' | 'pass' | 'blocked'>('idle')

  useEffect(() => {
    const text = caption.trim()
    if (!text) {
      setCaptionStatus('idle')
      return
    }
    setCaptionStatus('checking')
    let cancelled = false
    const timer = setTimeout(() => {
      void censorTextRemote(text).then((verdict) => {
        if (cancelled) return
        setCaptionStatus(verdict === 'pass' ? 'pass' : 'blocked')
      })
    }, 500)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [caption])

  /** 可以上屏/合成的配文：未通过审核一律按空处理 */
  const safeCaption = captionStatus === 'pass' ? caption.trim() : ''

  /** 配文送审：命中风险或审核未完成都阻断，避免带着风险文案去合成/保存 */
  const ensureCaptionSafe = useCallback(async (): Promise<boolean> => {
    const text = caption.trim()
    if (!text) return true
    const verdict = await censorTextRemote(text)
    if (verdict === 'pass') {
      setCaptionStatus('pass')
      return true
    }
    setCaptionStatus('blocked')
    showCensorBlocked(verdict, 'text')
    return false
  }, [caption])

  const handleGenerate = useCallback(async () => {
    if (!photo || saving) return
    if (photoAudit.status !== 'pass') {
      // 生成/保存前再校验一次检测状态，避免只依赖按钮显示
      showCensorBlocked(photoAudit.status === 'violation' ? 'violation' : 'not_completed', 'image')
      return
    }
    if (!(await ensureCaptionSafe())) return
    setSaving(true)
    const exportResult = await compositeToTempFile()
    if (!exportResult) {
      // 导出失败/超时：弹窗告知并给长按保存预览图的兜底指引
      setSaving(false)
      setSaveResult({ kind: 'fail', reason: '导出超时了' })
      return
    }
    await persistToAlbum(exportResult)
  }, [photo, saving, compositeToTempFile, persistToAlbum, ensureCaptionSafe])

  /** 在抖音上发布：先合成保存，存进相册后才把按钮切成「已存入相册」 */
  const handlePublishClick = useCallback(() => {
    if (!photo || saving) return
    if (photoAudit.status !== 'pass') {
      showCensorBlocked(photoAudit.status === 'violation' ? 'violation' : 'not_completed', 'image')
      return
    }
    console.log('[diy] publish click: ensure saved then open video publisher')
    publishIntentRef.current = true
    void handleGenerate()
  }, [photo, saving, handleGenerate, photoAudit.status])

  /** 一键存入抖音表情包：合成 → 直连表情包 API（若开放）/ 存相册 → 复制配文 */
  const handleEmojiPackage = useCallback(async () => {
    if (!photo || saving) return
    if (photoAudit.status !== 'pass') {
      showCensorBlocked(photoAudit.status === 'violation' ? 'violation' : 'not_completed', 'image')
      return
    }
    if (!(await ensureCaptionSafe())) return
    setSaving(true)
    const exportResult = await compositeToTempFile()
    if (!exportResult) {
      setSaving(false)
      setSaveResult({ kind: 'fail', reason: '导出超时了' })
      return
    }
    const result = await saveToEmojiPackage({
      dataUrl: 'dataUrl' in exportResult ? exportResult.dataUrl : undefined,
      caption: caption.trim() || undefined,
    })
    setSaving(false)
    if (result.ok) {
      setSaveResult({
        kind: 'success',
        mode: 'emoji',
        detail: describeEmojiPackageResult(result),
        // 成功态也带图：相册写入被拦时用户还能长按这张图手动存
        dataUrl: 'dataUrl' in exportResult ? exportResult.dataUrl : undefined,
      })
      eventBus.emit('meme:baked', { source: 'diy', moodId: 'happy' })
      return
    }
    const reason =
      result.reason === 'denied'
        ? '没有相册权限'
        : result.reason === 'privacy_scope'
          ? '相册功能还没开通'
          : '保存被中断了'
    setSaveResult({
      kind: 'fail',
      reason,
      dataUrl: 'dataUrl' in exportResult ? exportResult.dataUrl : undefined,
    })
  }, [photo, saving, compositeToTempFile, caption, ensureCaptionSafe, photoAudit.status])

  /** 保存弹窗：失败时打开设置页授权相册 */
  const handleOpenAuth = useCallback(() => {
    setSaveResult(null)
    const runtime = Taro as typeof Taro & { openSetting?: (opts: unknown) => void }
    if (typeof runtime.openSetting === 'function') {
      runtime.openSetting({})
    } else {
      void Taro.showToast({ title: '请在设置中开启相册权限', icon: 'none', duration: 1500 })
    }
  }, [])

  /** 预览容器尺寸样式 */
  const previewBoxStyle = {
    width: `${previewSize.width}px`,
    height: `${previewSize.height}px`,
  }

  /** 自动档说明文字 */
  const autoRatioNote =
    activeRatio.auto && originSize
      ? `已按原图比例适配（${originSize.width}×${originSize.height}）`
      : activeRatio.auto && photo
        ? '自动按原图比例适配'
        : ''

  return (
    <View className="diy-page flex flex-col">
      <CustomNavSpace />

      <View className="px-4 pb-2 pt-4">
        <Text className="block text-lg font-semibold leading-8 text-[#161823]">自拍表情工坊</Text>
        <Text className="mt-1 block text-sm font-normal leading-5 text-[#6B6F76]">
          用自己的脸做表情包，风格装饰配文随心搭
        </Text>
      </View>

      {/* 步骤条 */}
      <View className="flex items-center gap-2 px-4 pb-1 pt-2">
        {['选照片', '选风格', '加装饰', '写配文'].map((label, index) => {
          const stepNo = index + 1
          const isActive = step === stepNo
          return (
            <View
              key={label}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 ${
                isActive ? 'bg-[#E86A2C]' : 'bg-white'
              }`}
              onClick={() => setStep(stepNo)}
            >
              <Text className={`text-xs ${isActive ? 'text-white' : 'text-[#9A9FA6]'}`}>
                {stepNo}. {label}
              </Text>
            </View>
          )
        })}
      </View>

      <View className="flex flex-col gap-3 px-4 pb-8 pt-2">
        {/* 预览区：常驻（随比例变形） */}
        <View className="flex flex-col gap-2 rounded-xl bg-white p-3">
          {photo ? (
            <View className="flex items-center justify-center">
              <View
                ref={previewBoxRef}
                className="diy-preview-stage relative overflow-hidden"
                style={{
                  ...previewBoxStyle,
                  borderRadius: `${activeStyle.previewRadius}px`,
                  background: activeStyle.bgColor,
                  border: `4px solid ${activeStyle.canvasBorder > 0 ? activeStyle.borderColor : 'transparent'}`,
                }}
                onTouchStart={handleContainerTouchStart}
                onTouchMove={handleContainerTouchMove}
                onTouchEnd={handleContainerTouchEnd}
                onTouchCancel={handleContainerTouchEnd}
              >
                <Image
                  src={photo}
                  mode="aspectFill"
                  className="h-full w-full"
                  style={{ filter: activeStyle.cssFilter }}
                />
                {/* 特效叠加层 */}
                <View className="diy-fx-layer" style={{ ...previewBoxStyle }} data-fx={activeEffect.id}>
                  {activeEffect.id === 'starry' && activeEffect.stars
                    ? activeEffect.stars.map((star, index) => (
                        <View
                          key={index}
                          className="diy-fx-star"
                          style={{
                            left: `${star.x * 100}%`,
                            top: `${star.y * 100}%`,
                            width: `${star.r * 200}%`,
                            height: `${star.r * 200}%`,
                            opacity: star.alpha,
                          }}
                        />
                      ))
                    : null}
                  {activeEffect.id === 'ripple' ? <View className="diy-fx-ripple-a" /> : null}
                  {activeEffect.id === 'ripple' ? <View className="diy-fx-ripple-b" /> : null}
                  {activeEffect.id === 'spotlight' ? <View className="diy-fx-spotlight" /> : null}
                </View>
                {/* 已放置装饰：素材级手势（点选/单指拖动/双指捏合；选中后左上删除、右下手柄） */}
                {decors.map((decor, index) => {
                  const isSelected = selection?.type === 'decor' && selection.index === index
                  return (
                    <View
                      key={`${decor.stickerId}-${index}`}
                      id={`diy-decor-${index}`}
                      className={`diy-decor-placed ${isSelected ? 'is-selected' : ''}`}
                      aria-role="button"
                      aria-label={`装饰贴纸${index + 1}`}
                      data-item-type="decor"
                      data-item-index={index}
                      catchMove
                      style={{
                        left: `${decor.transform.x * 100}%`,
                        top: `${decor.transform.y * 100}%`,
                        width: `${decorPreviewBase * decor.transform.scale}px`,
                        height: `${decorPreviewBase * decor.transform.scale}px`,
                        transform: `translate(-50%, -50%) rotate(${decor.transform.rotate}deg)`,
                      }}
                      onTouchStart={(event) => handleItemTouchStart(event, { type: 'decor', index })}
                      onTouchMove={handleItemTouchMove}
                      onTouchEnd={handleItemTouchEnd}
                      onTouchCancel={handleItemTouchEnd}
                      onClick={(event) => {
                        // 鼠标/合成点击兜底选中（触摸手势在 onTouchStart 已选中，幂等）
                        event.stopPropagation?.()
                        setSelection({ type: 'decor', index })
                      }}
                    >
                      <Image
                        src={decor.image}
                        mode="aspectFit"
                        className="diy-decor-image"
                      />
                      {isSelected ? (
                        <>
                          <View
                            className="diy-item-corner diy-item-delete"
                            aria-role="button"
                            aria-label="删除装饰"
                            onClick={handleDeleteSelected}
                          >
                            <Text className="diy-item-corner-icon text-sm">✕</Text>
                          </View>
                          <View
                            className="diy-item-corner diy-item-handle"
                            aria-role="button"
                            aria-label="缩放旋转手柄"
                            catchMove
                            onTouchStart={(event) => handleHandleTouchStart(event, { type: 'decor', index })}
                            onTouchMove={handleHandleTouchMove}
                            onTouchEnd={handleItemTouchEnd}
                            onTouchCancel={handleItemTouchEnd}
                          >
                            <Text className="diy-item-corner-icon text-sm">⤢</Text>
                          </View>
                        </>
                      ) : null}
                    </View>
                  )
                })}
                {/* 配文：与装饰同一套素材级手势；未通过内容安全检测的配文不展示 */}
                {safeCaption ? (
                  <View
                    id="diy-caption-placed"
                    className={`diy-caption-placed ${selection?.type === 'caption' ? 'is-selected' : ''}`}
                    aria-role="button"
                    aria-label="配文素材"
                    data-item-type="caption"
                    catchMove
                    style={{
                      left: `${captionTransform.x * 100}%`,
                      top: `${captionTransform.y * 100}%`,
                      transform: `translate(-50%, -50%) rotate(${captionTransform.rotate}deg) scale(${captionTransform.scale})`,
                    }}
                    onTouchStart={(event) => handleItemTouchStart(event, { type: 'caption' })}
                    onTouchMove={handleItemTouchMove}
                    onTouchEnd={handleItemTouchEnd}
                    onTouchCancel={handleItemTouchEnd}
                    onClick={(event) => {
                      event.stopPropagation?.()
                      setSelection({ type: 'caption' })
                    }}
                  >
                    <Text
                      className="diy-preview-text text-xl"
                      style={{
                        color: activeTextStyle.color,
                        textShadow: `0 0 3px ${activeTextStyle.stroke}, 0 0 3px ${activeTextStyle.stroke}, 0 0 3px ${activeTextStyle.stroke}`,
                      }}
                    >
                      {safeCaption}
                    </Text>
                    {selection?.type === 'caption' ? (
                      <>
                        <View
                          className="diy-item-corner diy-item-delete"
                          aria-role="button"
                          aria-label="删除配文"
                          onClick={handleDeleteSelected}
                        >
                          <Text className="diy-item-corner-icon text-sm">✕</Text>
                        </View>
                        <View
                          className="diy-item-corner diy-item-handle"
                          aria-role="button"
                          aria-label="缩放旋转手柄"
                          catchMove
                          onTouchStart={(event) => handleHandleTouchStart(event, { type: 'caption' })}
                          onTouchMove={handleHandleTouchMove}
                          onTouchEnd={handleItemTouchEnd}
                          onTouchCancel={handleItemTouchEnd}
                        >
                          <Text className="diy-item-corner-icon text-sm">⤢</Text>
                        </View>
                      </>
                    ) : null}
                  </View>
                ) : null}
              </View>
            </View>
          ) : (
            <View className="flex h-56 flex-col items-center justify-center gap-2 rounded-lg bg-[#FFF7EE]">
              <Text className="text-3xl">{photoAudit.status === 'checking' ? '⏳' : '📸'}</Text>
              <Text className="text-sm text-[#6B6F76]">
                {photoAudit.status === 'checking'
                  ? auditSlow
                    ? '网络有点慢，仍在检测中，请再等一下'
                    : '正在检测图片，请稍候'
                  : photoAudit.status === 'violation'
                    ? '图片存在风险，请重新上传'
                    : photoAudit.status === 'failed'
                      ? '暂时无法完成图片检测，请稍后重试'
                      : '先选一张照片，工厂才能开工'}
              </Text>
              {photoAudit.status === 'violation' || photoAudit.status === 'failed' ? (
                <View
                  className="diy-audit-retry mt-1 flex items-center justify-center rounded-full bg-[#E86A2C] px-6 py-2"
                  aria-role="button"
                  aria-label="重新上传照片"
                  onClick={() => {
                    void startPhotoAudit('album')
                  }}
                >
                  <Text className="text-sm font-semibold text-white">重新上传</Text>
                </View>
              ) : null}
            </View>
          )}
          <View className="flex items-center justify-between">
            <View className="flex min-w-0 flex-wrap items-center gap-2">
              {photoAudit.status === 'pass' && photoSource === 'local' ? (
                <View className="rounded-full bg-[#EAF7EA] px-2 py-0.5">
                  <Text className="text-xs font-semibold text-[#1F7A3A]">
                    ✅ 已通过抖音内容安全检测
                  </Text>
                </View>
              ) : null}
              <Text className="text-xs text-[#9A9FA6]">
                {photo
                  ? `${photoSource === 'sample' ? '示例照片' : '我的照片'} · ${activeStyle.label}${activeEffect.id !== 'none' ? ` · ${activeEffect.label}` : ''}`
                  : '等待照片'}
              </Text>
            </View>
            {decors.length > 0 ? (
              <Text className="text-xs text-[#9A9FA6]">{`装饰 ${decors.length}/${MAX_DECOR_COUNT}`}</Text>
            ) : null}
          </View>
          {photo && photoAudit.status === 'pass' ? (
            <Text className="text-xs font-medium text-[#0A9E4E]">
              ✅ 已通过抖音内容安全检测
            </Text>
          ) : null}
          {autoRatioNote ? (
            <Text className="text-xs text-[#E86A2C]">{autoRatioNote}</Text>
          ) : null}
          {/* 手势提示：无按钮工具条，素材交互全部走触摸手势 */}
          <Text className="text-xs text-[#9A9FA6]">
            点素材选中 · 拖动移动 · 双指捏合缩放旋转 · 拖右下⤢手柄变换
          </Text>
        </View>

        {/* 第 1 步：选照片 + 比例 */}
        {step === 1 ? (
          <View className="flex flex-col gap-3 rounded-xl bg-white p-4">
            <Text className="text-base font-semibold text-[#161823]">第 1 步 · 选照片</Text>
            {photoAudit.status === 'checking' ? (
              // 检测中：整块换成状态卡，避免按钮与比例区之间出现无意义空档
              <View className="flex flex-col items-center gap-2 rounded-lg bg-[#FFF7EE] px-3 py-6">
                <Text className="text-2xl">⏳</Text>
                <Text className="text-sm font-semibold text-[#E86A2C]">正在检测图片，请稍候</Text>
                <Text className="text-xs text-[#9A9FA6]">检测通过后才会显示在画布上</Text>
              </View>
            ) : null}
            {photoAudit.status === 'violation' ? (
              <View className="flex flex-col items-start gap-2 rounded-lg bg-[#FFF3E8] px-3 py-2.5">
                <Text className="text-sm font-medium text-[#E86A2C]">图片存在风险，请重新上传</Text>
                <View
                  className="diy-audit-retry flex items-center justify-center rounded-full bg-[#E86A2C] px-5 py-1.5"
                  aria-role="button"
                  aria-label="重新选一张照片"
                  onClick={() => {
                    void startPhotoAudit('album')
                  }}
                >
                  <Text className="text-xs font-semibold text-white">重新选一张</Text>
                </View>
              </View>
            ) : null}
            {photoAudit.status === 'failed' ? (
              <View className="flex flex-col items-start gap-2 rounded-lg bg-[#FFF3E8] px-3 py-2.5">
                <Text className="text-sm font-medium text-[#E86A2C]">
                  暂时无法完成图片检测，请稍后重试
                </Text>
                <View
                  className="diy-audit-retry flex items-center justify-center rounded-full bg-[#E86A2C] px-5 py-1.5"
                  aria-role="button"
                  aria-label="重试上传"
                  onClick={() => {
                    void startPhotoAudit('album')
                  }}
                >
                  <Text className="text-xs font-semibold text-white">重试上传</Text>
                </View>
              </View>
            ) : null}
            {photoAudit.status === 'checking' ? null : (
              <>
                {assetsLoading ? (
                  <Text className="text-sm text-[#9A9FA6]">素材加载中…</Text>
                ) : samplePhoto ? (
                  <View
                    className="flex items-center gap-3 rounded-lg bg-[#FFF7EE] p-3"
                    onClick={useSamplePhoto}
                  >
                    <View className="h-16 w-16 shrink-0 overflow-hidden rounded-lg">
                      <Image src={samplePhoto} mode="aspectFill" className="h-full w-full" />
                    </View>
                    <View className="flex min-w-0 flex-1 flex-col">
                      <Text className="text-sm font-medium text-[#161823]">没有自拍？用示例照片先玩</Text>
                      <Text className="mt-0.5 text-xs text-[#9A9FA6]">工厂替你准备了一张上镜的自拍示例</Text>
                    </View>
                    <Text className="text-sm font-medium text-[#E86A2C]">开玩 →</Text>
                  </View>
                ) : null}
            <View className="flex gap-3">
              <View
                className="flex flex-1 flex-col items-center gap-1 rounded-lg bg-[#FF8A3D] py-3"
                onClick={() => {
                  void startPhotoAudit('camera')
                }}
              >
                <Text className="text-lg">🤳</Text>
                <Text className="text-sm font-semibold text-white">拍一张</Text>
              </View>
              <View
                className="flex flex-1 flex-col items-center gap-1 rounded-lg border border-[#E86A2C] py-3"
                onClick={() => {
                  void startPhotoAudit('album')
                }}
              >
                <Text className="text-lg">🖼️</Text>
                <Text className="text-sm font-semibold text-[#E86A2C]">从相册选</Text>
              </View>
            </View>
            {/* 上传前注意事项：与平台内容安全规则对齐，放在两个入口正下方 */}
            <View className="flex flex-col gap-1 rounded-lg border border-[#F4C9A8] bg-[#FFF3E8] p-3">
              <Text className="text-xs font-semibold text-[#B4550F]">上传前请注意</Text>
              <Text className="text-xs leading-5 text-[#8A5A32]">
                本页已接入抖音内容安全检测接口（图片检测 + 文字检测），照片会先经接口检测，通过后才会进入画布。
              </Text>
              <Text className="text-xs leading-5 text-[#8A5A32]">
                含色情低俗、赌博及导流、毒品宣传或交易、涉政违法违规、暴恐极端、血腥暴力、惊悚恐怖等内容的图片不予过审，也不会展示或保存。
              </Text>
              <Text className="text-xs leading-5 text-[#8A5A32]">
                图片中出现的文字同样需要合规；检测未通过请换一张重试。
              </Text>
            </View>
            {/* 画幅比例选择 */}
            <View className="flex flex-col gap-1.5">
              <Text className="text-sm font-medium text-[#161823]">常用比例</Text>
              <View className="flex flex-wrap gap-2">
                {RATIO_OPTIONS.map((option) => (
                  <View
                    key={option.id}
                    className={`diy-ratio-chip ${ratioId === option.id ? 'is-active' : ''}`}
                    onClick={() => handlePickRatio(option.id)}
                  >
                    <Text
                      className={`text-xs ${ratioId === option.id ? 'text-white' : 'text-[#6B6F76]'}`}
                    >
                      {option.label}
                    </Text>
                  </View>
                ))}
              </View>
              <Text className="text-xs text-[#9A9FA6]">
                选「自动」按你上传图片的原始比例出图；非标准比例会自动适配
              </Text>
            </View>
              </>
            )}
          </View>
        ) : null}

        {/* 第 2 步：选风格 + 特效 */}
        {step === 2 ? (
          <View className="flex flex-col gap-3 rounded-xl bg-white p-4">
            <View className="flex items-center justify-between">
              <Text className="text-base font-semibold text-[#161823]">第 2 步 · 选风格</Text>
              <Text className="text-xs text-[#9A9FA6]">选好进入下一步</Text>
            </View>
            <View className="diy-style-grid">
              {STYLE_RECIPES.map((recipe) => (
                <View
                  key={recipe.id}
                  className={`diy-style-card ${styleId === recipe.id ? 'is-active' : ''}`}
                  onClick={() => setStyleId(recipe.id)}
                >
                  {photo ? (
                    <View
                      className="h-14 w-14 overflow-hidden"
                      style={{ borderRadius: `${recipe.previewRadius}px`, background: recipe.bgColor }}
                    >
                      <Image
                        src={photo}
                        mode="aspectFill"
                        className="h-full w-full"
                        style={{ filter: recipe.cssFilter }}
                      />
                    </View>
                  ) : (
                    <View
                      className="flex h-14 w-14 items-center justify-center"
                      style={{
                        borderRadius: `${recipe.previewRadius}px`,
                        background: recipe.bgColor,
                      }}
                    >
                      <Text className="text-xs text-[#9A9FA6]">预览</Text>
                    </View>
                  )}
                  <Text
                    className={`text-xs ${
                      styleId === recipe.id ? 'font-semibold text-[#E86A2C]' : 'text-[#6B6F76]'
                    }`}
                  >
                    {recipe.label}
                  </Text>
                </View>
              ))}
            </View>
            {/* 特效选择 */}
            <View className="flex flex-col gap-1.5">
              <Text className="text-sm font-medium text-[#161823]">加特效（可与风格叠加）</Text>
              <View className="flex flex-wrap gap-2">
                {EFFECT_SPECS.map((spec) => (
                  <View
                    key={spec.id}
                    className={`diy-effect-chip ${effectId === spec.id ? 'is-active' : ''}`}
                    onClick={() => setEffectId(spec.id)}
                  >
                    <Text
                      className={`text-xs ${effectId === spec.id ? 'text-white' : 'text-[#6B6F76]'}`}
                    >
                      {spec.label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
            <View className="flex justify-end">
              <Text
                className="text-sm font-medium text-[#E86A2C]"
                onClick={() => setStep(3)}
              >
                下一步：加装饰 →
              </Text>
            </View>
          </View>
        ) : null}

        {/* 第 3 步：加装饰（工厂贴纸 / 我的库存） */}
        {step === 3 ? (
          <View className="flex flex-col gap-3 rounded-xl bg-white p-4">
            <View className="flex items-center justify-between">
              <Text className="text-base font-semibold text-[#161823]">第 3 步 · 加装饰</Text>
              <Text className="text-xs text-[#9A9FA6]" onClick={handleUndoDecor}>
                {decors.length > 0 ? '撤销上一个' : '点击贴纸添加'}
              </Text>
            </View>
            <View className="flex gap-2">
              {(
                [
                  ['factory', `工厂贴纸 ${decorStickers.length}`],
                  ['stock', `我的收藏 ${stockStickers.length}`],
                ] as const
              ).map(([tab, label]) => (
                <View
                  key={tab}
                  className={`rounded-full px-3 py-1 ${decorTab === tab ? 'bg-[#E86A2C]' : 'bg-[#FFF7EE]'}`}
                  onClick={() => setDecorTab(tab)}
                >
                  <Text className={`text-xs ${decorTab === tab ? 'text-white' : 'text-[#6B6F76]'}`}>
                    {label}
                  </Text>
                </View>
              ))}
            </View>
            {assetsLoading && decorTab === 'factory' ? (
              <Text className="text-sm text-[#9A9FA6]">装饰素材加载中…</Text>
            ) : decorTab === 'factory' ? (
              <View className="diy-decor-grid">
                {decorStickers.map((sticker) => (
                  <View
                    key={sticker.id}
                    className="diy-decor-item"
                    onClick={() => handleAddDecor(sticker, 'factory')}
                  >
                    <Image src={sticker.image} mode="aspectFit" className="diy-decor-thumb" />
                    <Text className="text-xs text-[#6B6F76]">{sticker.label}</Text>
                  </View>
                ))}
              </View>
            ) : stockStickers.length > 0 ? (
              <View className="diy-decor-grid">
                {stockStickers.map((sticker) => (
                  <View
                    key={sticker.id}
                    className="diy-decor-item"
                    onClick={() => handleAddDecor(sticker, 'stock')}
                  >
                    <Image src={sticker.image} mode="aspectFit" className="diy-decor-thumb" />
                    <Text className="text-xs text-[#6B6F76]">{sticker.label}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text className="text-sm text-[#9A9FA6]">
                还没有收藏款，去设计稿库点「☆ 收藏」，或出炉一款后再来
              </Text>
            )}
            <View className="flex justify-end">
              <Text className="text-sm font-medium text-[#E86A2C]" onClick={() => setStep(4)}>
                下一步：写配文 →
              </Text>
            </View>
          </View>
        ) : null}

        {/* 第 4 步：写配文 */}
        {step === 4 ? (
          <View className="flex flex-col gap-3 rounded-xl bg-white p-4">
            <Text className="text-base font-semibold text-[#161823]">第 4 步 · 写配文</Text>
            <Text className="text-xs leading-5 text-[#8A5A32]">
              配文会先过文字安全检测，含色情低俗、赌博导流、涉毒、涉政、暴恐、血腥暴力等违规内容不予过审，也不会显示在表情包上。
            </Text>
            <Textarea
              value={caption}
              maxlength={12}
              placeholder="写一句想说的，比如：我尽力了"
              className="min-h-14 rounded-lg bg-[#FFF7EE] p-2"
              onInput={(event) => {
                setCaption(event.detail.value.slice(0, 12))
              }}
            />
            {captionStatus === 'checking' ? (
              <Text className="text-xs text-[#9A9FA6]">配文审核中，通过后才会显示在表情包上</Text>
            ) : null}
            {captionStatus === 'blocked' ? (
              <Text className="text-xs text-[#E86A2C]">
                文字存在风险，已暂不展示，换一句再试
              </Text>
            ) : null}
            <View className="flex flex-wrap gap-2">
              {TEXT_STYLES.map((style) => (
                <View
                  key={style.id}
                  className={`diy-text-chip ${textStyleId === style.id ? 'is-active' : ''}`}
                  onClick={() => setTextStyleId(style.id)}
                >
                  <Text
                    className="text-xs font-semibold"
                    style={{ color: style.color, textShadow: `0 0 2px ${style.stroke}` }}
                  >
                    {style.label}
                  </Text>
                </View>
              ))}
            </View>
            <Text className="text-xs text-[#9A9FA6]">
              点配文选中 · 拖动移动 · 双指捏合缩放旋转 · 拖右下⤢手柄变换
            </Text>
          </View>
        ) : null}

        {/* 发布区 + 底部操作条 */}
        <View className="flex flex-col gap-3">
          {photo ? (
            <View className="flex flex-col items-center gap-1.5">
              <Button
                openType="share"
                dataChannel="video"
                className="diy-publish-btn"
                onClick={handlePublishClick}
              >
                <Text className="text-base font-bold leading-6 text-white">
                  {published ? '🎬 已存入相册，去抖音发布创作吧' : '🎬 在抖音上发布'}
                </Text>
              </Button>
              <Text className="text-center text-xs leading-4 text-[#9A9FA6]">先保存图片到相册，再跳抖音发布页选图/配乐/加特效</Text>
            </View>
          ) : null}
          <View className="flex gap-2">
            <View
              className={`flex flex-1 items-center justify-center rounded-lg py-3 ${
                !photo || saving ? 'bg-[#F0E6D8]' : 'bg-[#FF8A3D]'
              }`}
              onClick={() => {
                void handleGenerate()
              }}
            >
              <Text className={`text-base font-semibold ${!photo || saving ? 'text-[#9A9FA6]' : 'text-white'}`}>
                {saving ? '合成中…' : '保存到相册'}
              </Text>
            </View>
            <View
              className={`flex flex-1 items-center justify-center rounded-lg border py-3 ${
                !photo || saving ? 'border-[#F0E6D8]' : 'border-[#E86A2C]'
              }`}
              onClick={() => {
                void handleEmojiPackage()
              }}
            >
              <Text
                className={`text-base font-semibold ${!photo || saving ? 'text-[#C9BDAD]' : 'text-[#E86A2C]'}`}
              >
                存入抖音表情
              </Text>
            </View>
          </View>
          {photo ? (
            <View
              className="flex items-center justify-center rounded-lg border border-[#E86A2C] py-3"
              onClick={handleResetPhoto}
            >
              <Text className="text-base font-semibold text-[#E86A2C]">换一张照片</Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* 保存结果弹窗 */}
      {saveResult ? (
        <View className="diy-save-mask" onClick={() => setSaveResult(null)}>
          <View className="diy-save-modal" onClick={(event) => event.stopPropagation()}>
            <Text className="text-3xl">{saveResult.kind === 'success' ? '🎉' : '😵'}</Text>
            <Text className="mt-2 block text-base font-semibold text-[#161823]">
              {saveResult.kind === 'success'
                ? saveResult.mode === 'emoji'
                  ? '表情包已备好'
                  : '表情包已保存到相册'
                : '这次没保存成功'}
            </Text>
            <Text className="mt-1 block text-sm leading-5 text-[#6B6F76]">
              {saveResult.kind === 'success'
                ? saveResult.mode === 'emoji'
                  ? saveResult.detail ?? '已存好，去抖音表情面板添加即可'
                  : '打开相册就能看到你的新表情包，快去发给朋友斗图吧！'
                : saveResult.reason === '没有相册权限'
                  ? '需要在设置里允许访问相册，再回来保存一次'
                  : saveResult.reason === '相册功能还没开通'
                    ? '保存相册的能力还没开通，长按下面的图片即可直接存到手机相册'
                    : saveResult.reason === '长按保存'
                      ? '长按下方图片即可保存这张表情包到设备'
                      : saveResult.reason === '导出超时了'
                        ? '这次合成超时了，再点一次「再试一次」；也可以长按上方预览图截图保存'
                        : '保存被中断了，再点一次「保存到相册」试试'}
            </Text>
            {saveResult.dataUrl ? (
              <Image
                src={saveResult.dataUrl}
                mode="widthFix"
                className="diy-save-preview"
              />
            ) : null}
            {saveResult.kind === 'fail' ? (
              <View className="mt-3 flex w-full flex-col gap-2">
                {saveResult.reason === '没有相册权限' ? (
                  <View
                    className="flex items-center justify-center rounded-lg bg-[#E86A2C] py-2.5"
                    onClick={handleOpenAuth}
                  >
                    <Text className="text-sm font-medium text-white">去开启相册权限</Text>
                  </View>
                ) : null}
                <View
                  className="flex items-center justify-center rounded-lg border border-[#E86A2C] py-2.5"
                  onClick={() => {
                    setSaveResult(null)
                    void handleGenerate()
                  }}
                >
                  <Text className="text-sm font-medium text-[#E86A2C]">再试一次</Text>
                </View>
                <View
                  className="flex items-center justify-center rounded-lg py-1.5"
                  onClick={() => setSaveResult(null)}
                >
                  <Text className="text-sm text-[#9A9FA6]">先不保存</Text>
                </View>
              </View>
            ) : (
              <View
                className="mt-3 flex w-full items-center justify-center rounded-lg bg-[#E86A2C] py-2.5"
                onClick={() => setSaveResult(null)}
              >
                <Text className="text-sm font-medium text-white">好耶！</Text>
              </View>
            )}
          </View>
        </View>
      ) : null}

      {privacyGate}

      <PetCompanion pageKey="diy" />

      <Canvas
        canvasId="diy-canvas"
        id="diy-canvas"
        type="2d"
        className="hidden-canvas"
      />
    </View>
  )
}

/** 数值夹紧 */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** 两指间距离 */
function touchDistance(a: TouchLike, b: TouchLike): number {
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
}

/** 两指夹角（度） */
function touchAngle(a: TouchLike, b: TouchLike): number {
  return (Math.atan2(a.clientY - b.clientY, a.clientX - b.clientX) * 180) / Math.PI
}

/** 极简触摸点结构（兼容 Taro 合成事件与原生 Touch） */
interface TouchLike {
  clientX: number
  clientY: number
}

/** 素材手势状态：拖动 / 捏合 / 手柄三种模式共用 */
interface ItemGestureState {
  mode: 'drag' | 'pinch' | 'handle'
  /** 手势来源：触摸（真机/触屏）或鼠标（预览环境） */
  source: 'touch' | 'mouse'
  /** 手势目标（与 selection 解耦，直接写状态） */
  target: NonNullable<SelectionTarget>
  /** 手势开始时的变换基准 */
  base: PlacedTransform
  /** 当前生效变换（模式切换时作为新基准） */
  latest: PlacedTransform
  /** 单指基准点（drag/handle） */
  clientX: number
  clientY: number
  /** 捏合基准：两指距离 / 夹角 / 中心 */
  startDist?: number
  startAngle?: number
  centerX?: number
  centerY?: number
  /** 手柄基准：触点相对素材中心的距离 / 角度 */
  startRadius?: number
}

/** 特效层绘制（Canvas，与预览 DOM 同参数） */
function drawEffectLayer(
  ctx: CanvasRenderingContext2D,
  effect: { id: string; stars?: { x: number; y: number; r: number; alpha: number }[] },
  x: number,
  y: number,
  w: number,
  h: number,
) {
  if (effect.id === 'none') return
  ctx.save()
  if (effect.id === 'rainbow') {
    const bands = [
      { color: 'rgba(255, 90, 90, 0.16)', offset: 0 },
      { color: 'rgba(255, 180, 60, 0.14)', offset: 0.2 },
      { color: 'rgba(90, 220, 120, 0.14)', offset: 0.4 },
      { color: 'rgba(80, 160, 255, 0.16)', offset: 0.6 },
      { color: 'rgba(170, 100, 255, 0.16)', offset: 0.8 },
    ]
    for (const band of bands) {
      ctx.fillStyle = band.color
      const bandX = x + (w * band.offset) / 1.6
      ctx.fillRect(bandX, y, w * 0.22, h)
    }
  } else if (effect.id === 'starry' && effect.stars) {
    for (const star of effect.stars) {
      ctx.globalAlpha = star.alpha
      ctx.fillStyle = '#FFFFFF'
      const cx = x + star.x * w
      const cy = y + star.y * h
      const r = Math.max(2, star.r * Math.min(w, h))
      ctx.beginPath()
      ctx.moveTo(cx, cy - r)
      ctx.quadraticCurveTo(cx + r * 0.18, cy - r * 0.18, cx + r, cy)
      ctx.quadraticCurveTo(cx + r * 0.18, cy + r * 0.18, cx, cy + r)
      ctx.quadraticCurveTo(cx - r * 0.18, cy + r * 0.18, cx - r, cy)
      ctx.quadraticCurveTo(cx - r * 0.18, cy - r * 0.18, cx, cy - r)
      ctx.closePath()
      ctx.fill()
    }
  } else if (effect.id === 'tv') {
    ctx.globalAlpha = 0.06
    ctx.fillStyle = '#FFFFFF'
    for (let i = 0; i < Math.round((w * h) / 900); i += 1) {
      const noiseX = x + Math.random() * w
      const noiseY = y + Math.random() * h
      ctx.fillRect(noiseX, noiseY, 2, 2)
    }
    ctx.globalAlpha = 0.1
    ctx.fillStyle = '#161823'
    for (let lineY = y; lineY < y + h; lineY += 6) {
      ctx.fillRect(x, lineY, w, 1)
    }
  } else if (effect.id === 'spotlight') {
    const gradient = ctx.createRadialGradient(
      x + w / 2,
      y + h / 2,
      Math.min(w, h) * 0.2,
      x + w / 2,
      y + h / 2,
      Math.max(w, h) * 0.72,
    )
    gradient.addColorStop(0, 'rgba(0,0,0,0)')
    gradient.addColorStop(0.68, 'rgba(0,0,0,0.05)')
    gradient.addColorStop(1, 'rgba(0,0,0,0.5)')
    ctx.fillStyle = gradient
    ctx.fillRect(x, y, w, h)
  } else if (effect.id === 'ripple') {
    const gradient = ctx.createRadialGradient(
      x + w * 0.3,
      y + h * 0.3,
      0,
      x + w * 0.3,
      y + h * 0.3,
      w * 0.5,
    )
    gradient.addColorStop(0, 'rgba(255,255,255,0.22)')
    gradient.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = gradient
    ctx.fillRect(x, y, w, h)
    const gradient2 = ctx.createRadialGradient(
      x + w * 0.75,
      y + h * 0.75,
      0,
      x + w * 0.75,
      y + h * 0.75,
      w * 0.42,
    )
    gradient2.addColorStop(0, 'rgba(180,220,255,0.25)')
    gradient2.addColorStop(1, 'rgba(180,220,255,0)')
    ctx.fillStyle = gradient2
    ctx.fillRect(x, y, w, h)
  }
  ctx.restore()
}

/** 圆角矩形路径 */
function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.arcTo(x + w, y, x + w, y + radius, radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius)
  ctx.lineTo(x + radius, y + h)
  ctx.arcTo(x, y + h, x, y + h - radius, radius)
  ctx.lineTo(x, y + radius)
  ctx.arcTo(x, y, x + radius, y, radius)
  ctx.closePath()
}
