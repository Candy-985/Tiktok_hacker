/**
 * 原生运行时兜底：抖音小程序的 `tt` 全局对象。
 *
 * 注意：这个预览/宿主环境里 `globalThis` 可能不存在（直接读会抛 TypeError），
 * 所以所有全局对象都要用 `typeof x !== 'undefined'` 守卫后再取。
 */
declare const tt: NativeTt | undefined

export interface NativeTt {
  setClipboardData?: (options: {
    data: string
    success?: () => void
    fail?: (error: unknown) => void
  }) => void
  getFileSystemManager?: () => {
    writeFile: (options: {
      filePath: string
      data: string
      encoding: string
      success?: () => void
      fail?: (error: unknown) => void
    }) => void
  }
  saveImageToPhotosAlbum?: (options: {
    filePath: string
    success?: () => void
    fail?: (error: unknown) => void
  }) => void
  saveVideoToPhotosAlbum?: (options: {
    filePath: string
    success?: () => void
    fail?: (error: unknown) => void
  }) => void
  env?: { USER_DATA_PATH?: string }
  openSetting?: (options: unknown) => void
}

/** 取当前环境的全局对象；都不存在时返回 undefined（不要用裸 globalThis） */
export function getGlobalScope(): Record<string, unknown> | undefined {
  if (typeof globalThis !== 'undefined') {
    return globalThis as unknown as Record<string, unknown>
  }
  if (typeof window !== 'undefined') {
    return window as unknown as Record<string, unknown>
  }
  if (typeof self !== 'undefined') {
    return self as unknown as Record<string, unknown>
  }
  return undefined
}

/** 抖音端原生 tt 对象；拿不到时返回 undefined，由调用方继续降级 */
export function getNativeTt(): NativeTt | undefined {
  if (typeof tt !== 'undefined' && tt) {
    return tt
  }
  const scope = getGlobalScope()
  const candidate = scope?.tt
  if (candidate && typeof candidate === 'object') {
    return candidate as NativeTt
  }
  return undefined
}
