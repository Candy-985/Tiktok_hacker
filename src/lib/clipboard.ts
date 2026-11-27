/**
 * 剪贴板复制工具：抖音端 setClipboardData 为主，逐级降级到原生 tt / Web 剪贴板，
 * 全部通道不可用时把原因交给调用方（用于给出可手动复制的降级面板）。
 *
 * 抖音端常见失败原因（tt.setClipboardData）：
 * - 104179 api scope is not declared in the privacy agreement（隐私协议没声明「剪贴板信息」）
 * - 104180 / 104190 用户拒绝隐私授权或系统授权
 *
 * 环境注意：宿主预览里 `globalThis` 可能不存在，DOM 元素也不一定是标准 HTMLElement，
 * 所有全局与 DOM 访问都必须守卫，失败只降级、不抛未捕获异常。
 */
import Taro from '@tarojs/taro'
import { getGlobalScope, getNativeTt } from '@/lib/native'

export type CopyFailureReason =
  /** 运行时没有剪贴板 API */
  | 'api_missing'
  /** 小程序隐私协议里没声明剪贴板信息（104179） */
  | 'privacy_scope'
  /** 用户拒绝了隐私授权或系统授权（104180 / 104190） */
  | 'denied'
  /** 其它失败 */
  | 'failed'

export interface CopyResult {
  ok: boolean
  reason?: CopyFailureReason
  errMsg?: string
}

type CopyOptions = {
  data: string
  success?: () => void
  fail?: (error: unknown) => void
}

type CopyApi = (options: CopyOptions) => unknown

function readErrMsg(error: unknown): string {
  if (!error) {
    return ''
  }
  if (typeof error === 'string') {
    return error
  }
  const record = error as { errMsg?: string; errCode?: number | string; message?: string; errorCode?: number }
  return String(record.errMsg ?? record.message ?? record.errCode ?? record.errorCode ?? '')
}

function classify(errMsg: string): CopyFailureReason {
  if (/104179|scope is not declared|隐私协议/i.test(errMsg)) {
    return 'privacy_scope'
  }
  if (/104180|104190|deny|denied|permission|auth/i.test(errMsg)) {
    return 'denied'
  }
  return 'failed'
}

/** 运行时提供的复制 API：Taro 封装优先，其次是原生的 tt 对象 */
function resolveRuntimeCopyApi(): CopyApi | null {
  const taroRuntime = Taro as typeof Taro & { setClipboardData?: CopyApi }
  if (typeof taroRuntime.setClipboardData === 'function') {
    return (options) => taroRuntime.setClipboardData?.(options)
  }
  const nativeTt = getNativeTt()
  if (nativeTt && typeof nativeTt.setClipboardData === 'function') {
    return (options) => nativeTt.setClipboardData?.(options)
  }
  return null
}

/** 同步执行 Web 复制（必须在点击调用栈内，保住用户手势） */
function copyViaWebSync(content: string): CopyResult | null {
  const scope = getGlobalScope()
  const doc = scope?.document as
    | {
        body?: {
          appendChild?: (node: unknown) => void
          removeChild?: (node: unknown) => void
        }
        createElement?: (tag: string) => unknown
        execCommand?: (command: string) => boolean
      }
    | undefined
  if (!doc || typeof doc.createElement !== 'function' || !doc.body) {
    return null
  }
  const element = doc.createElement('textarea') as {
    value?: string
    style?: Record<string, string>
    setAttribute?: (name: string, value: string) => void
    focus?: () => void
    select?: () => void
    setSelectionRange?: (start: number, end: number) => void
  }
  // 宿主预览里的 DOM 是裁剪实现：没有 select / setSelectionRange 就直接放弃这条通道
  if (!element || typeof element.select !== 'function') {
    return null
  }
  try {
    element.value = content
    element.setAttribute?.('readonly', 'readonly')
    if (element.style) {
      element.style.position = 'fixed'
      element.style.left = '0'
      element.style.top = '0'
      element.style.width = '1px'
      element.style.height = '1px'
      element.style.opacity = '0.01'
      element.style.zIndex = '-1'
    }
    doc.body.appendChild?.(element)
    element.focus?.()
    element.select()
    element.setSelectionRange?.(0, content.length)
    const ok = typeof doc.execCommand === 'function' ? doc.execCommand('copy') : false
    if (ok) {
      console.log('[copy] web execCommand success')
      return { ok: true }
    }
    console.error('[copy] web execCommand returned false')
    return { ok: false, reason: 'failed', errMsg: 'execCommand returned false' }
  } catch (error) {
    console.error('[copy] web execCommand error', error)
    return { ok: false, reason: 'failed', errMsg: readErrMsg(error) }
  } finally {
    try {
      doc.body.removeChild?.(element)
    } catch (error) {
      console.error('[copy] web cleanup failed', error)
    }
  }
}

/** 异步 Web 剪贴板（navigator.clipboard），失败不抛，交给上层决定 */
async function copyViaWebAsync(content: string): Promise<CopyResult | null> {
  const scope = getGlobalScope()
  const clipboard = (scope?.navigator as { clipboard?: { writeText?: (text: string) => Promise<void> } })
    ?.clipboard
  if (!clipboard || typeof clipboard.writeText !== 'function') {
    return null
  }
  try {
    await clipboard.writeText(content)
    console.log('[copy] navigator.clipboard success')
    return { ok: true }
  } catch (error) {
    console.error('[copy] navigator.clipboard error', error)
    return { ok: false, reason: 'failed', errMsg: readErrMsg(error) }
  }
}

/** 复制文本，返回失败原因；调用方据此决定是否弹手动复制面板 */
export function copyTextDetailed(content: string): Promise<CopyResult> {
  const runtimeApi = resolveRuntimeCopyApi()

  // 运行时没有复制 API（部分预览环境）：先走同步 Web 复制，避免异步丢手势
  if (!runtimeApi) {
    const webResult = copyViaWebSync(content)
    if (webResult?.ok) {
      return Promise.resolve(webResult)
    }
    return copyViaWebAsync(content).then(
      (asyncResult) => asyncResult ?? webResult ?? { ok: false, reason: 'api_missing' },
      () => webResult ?? { ok: false, reason: 'api_missing' },
    )
  }

  return new Promise<CopyResult>((resolve) => {
    let settled = false
    const finish = (result: CopyResult) => {
      if (settled) {
        return
      }
      settled = true
      resolve(result)
    }
    try {
      const maybePromise = runtimeApi({
        data: content,
        success: () => {
          console.log('[copy] runtime success')
          finish({ ok: true })
        },
        fail: (error) => {
          const errMsg = readErrMsg(error)
          console.error('[copy] runtime fail', errMsg)
          const webResult = copyViaWebSync(content)
          if (webResult?.ok) {
            finish(webResult)
            return
          }
          copyViaWebAsync(content).then(
            (asyncResult) => {
              finish(asyncResult?.ok ? asyncResult : { ok: false, reason: classify(errMsg), errMsg })
            },
            () => {
              finish({ ok: false, reason: classify(errMsg), errMsg })
            },
          )
        },
      })
      // 部分运行时的剪贴板 API 同时返回 Promise，失败会触发未捕获拒绝：这里显式吞掉
      if (maybePromise && typeof (maybePromise as Promise<unknown>).catch === 'function') {
        ;(maybePromise as Promise<unknown>).catch(() => undefined)
      }
    } catch (error) {
      const errMsg = readErrMsg(error)
      console.error('[copy] runtime error', errMsg)
      const webResult = copyViaWebSync(content)
      finish(webResult?.ok ? webResult : { ok: false, reason: classify(errMsg), errMsg })
    }
  })
}

/** 兼容旧调用：只关心成功与否 */
export function copyText(content: string): Promise<boolean> {
  return copyTextDetailed(content).then((result) => result.ok)
}

/** 失败原因 → 面向用户的一句话说明 */
export function describeCopyFailure(reason?: CopyFailureReason): string {
  if (reason === 'privacy_scope') {
    return '复制通道还没开通，长按下面文字可以手动选中复制'
  }
  if (reason === 'denied') {
    return '复制授权被拒绝了，长按下面文字可以手动选中复制'
  }
  return '这台设备没复制成功，长按下面文字可以手动选中复制'
}
