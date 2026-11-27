/**
 * 保存图片到相册的统一收口：各页面原来各写一套 downloadFile + saveImageToPhotosAlbum，
 * 失败原因分辨不出来（隐私协议未声明 / 未授权 / 其它），这里统一处理并翻译成可操作的提示。
 *
 * 抖音端错误码：
 * - 112079 saveImageToPhotosAlbum:fail api scope is not declared in the privacy agreement
 * - 112080 saveImageToPhotosAlbum:fail privacy permission is not authorized
 * - auth deny 用户在系统层拒绝了相册权限
 */
import Taro from '@tarojs/taro'
import { getNativeTt } from '@/lib/native'

export type AlbumFailureReason =
  /** 图片下载失败，没拿到本地文件 */
  | 'download'
  /** 隐私协议里没声明相册（写入）能力 */
  | 'privacy_scope'
  /** 用户未授权相册 */
  | 'denied'
  /** 运行时不支持保存相册 */
  | 'no_api'
  /** 其它原因 */
  | 'failed'

export interface AlbumResult {
  ok: boolean
  reason?: AlbumFailureReason
  errMsg?: string
}

type AlbumRuntime = typeof Taro & {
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
  getFileSystemManager?: () => {
    writeFile: (options: {
      filePath: string
      data: string
      encoding: string
      success?: () => void
      fail?: (error: unknown) => void
    }) => void
  }
  env?: { USER_DATA_PATH?: string }
  openSetting?: (options: unknown) => void
}

function readErrMsg(error: unknown): string {
  if (!error) {
    return ''
  }
  if (typeof error === 'string') {
    return error
  }
  const record = error as { errMsg?: string; errCode?: number | string; message?: string }
  return String(record.errMsg ?? record.message ?? record.errCode ?? '')
}

function classify(errMsg: string): AlbumFailureReason {
  if (/112079|scope is not declared|隐私协议/i.test(errMsg)) {
    return 'privacy_scope'
  }
  if (/112080|auth|deny|denied|permission/i.test(errMsg)) {
    return 'denied'
  }
  return 'failed'
}

/** 把 base64(dataURL) 落成本地临时文件，供不支持 canvasToTempFilePath 的环境写相册 */
export function dataUrlToLocalFile(dataUrl: string): Promise<string | null> {
  const commaIndex = dataUrl.indexOf(',')
  const base64 = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl
  if (!base64) {
    return Promise.resolve(null)
  }
  const runtime = Taro as AlbumRuntime
  const nativeTt = getNativeTt()
  const fileSystem = runtime.getFileSystemManager?.() ?? nativeTt?.getFileSystemManager?.()
  const userDataPath = runtime.env?.USER_DATA_PATH ?? nativeTt?.env?.USER_DATA_PATH
  if (!fileSystem || !userDataPath) {
    console.error('[album] file system unavailable')
    return Promise.resolve(null)
  }
  const filePath = `${userDataPath}/meme-${Date.now()}-${Math.floor(Math.random() * 1000)}.png`
  return new Promise<string | null>((resolve) => {
    try {
      fileSystem.writeFile({
        filePath,
        data: base64,
        encoding: 'base64',
        success: () => resolve(filePath),
        fail: (error) => {
          console.error('[album] write temp file failed', error)
          resolve(null)
        },
      })
    } catch (error) {
      console.error('[album] write temp file error', error)
      resolve(null)
    }
  })
}

/** 把已经在本地的图片文件写进系统相册 */
export function saveFileToAlbum(filePath: string): Promise<AlbumResult> {
  const runtime = Taro as AlbumRuntime
  const save = runtime.saveImageToPhotosAlbum ?? getNativeTt()?.saveImageToPhotosAlbum
  if (typeof save !== 'function') {
    console.error('[album] saveImageToPhotosAlbum unavailable')
    return Promise.resolve({ ok: false, reason: 'no_api' })
  }
  return new Promise<AlbumResult>((resolve) => {
    try {
      save({
        filePath,
        success: () => {
          console.log('[album] save success')
          resolve({ ok: true })
        },
        fail: (error) => {
          const errMsg = readErrMsg(error)
          console.error('[album] save failed', errMsg)
          resolve({ ok: false, reason: classify(errMsg), errMsg })
        },
      })
    } catch (error) {
      const errMsg = readErrMsg(error)
      console.error('[album] save error', errMsg)
      resolve({ ok: false, reason: classify(errMsg), errMsg })
    }
  })
}

/** 把已经在本地的视频文件写进系统相册（动态表情） */
export function saveVideoFileToAlbum(filePath: string): Promise<AlbumResult> {
  const runtime = Taro as AlbumRuntime
  const save = runtime.saveVideoToPhotosAlbum ?? getNativeTt()?.saveVideoToPhotosAlbum
  if (typeof save !== 'function') {
    console.error('[album] saveVideoToPhotosAlbum unavailable')
    return Promise.resolve({ ok: false, reason: 'no_api' })
  }
  return new Promise<AlbumResult>((resolve) => {
    try {
      save({
        filePath,
        success: () => {
          console.log('[album] save video success')
          resolve({ ok: true })
        },
        fail: (error) => {
          const errMsg = readErrMsg(error)
          console.error('[album] save video failed', errMsg)
          resolve({ ok: false, reason: classify(errMsg), errMsg })
        },
      })
    } catch (error) {
      const errMsg = readErrMsg(error)
      console.error('[album] save video error', errMsg)
      resolve({ ok: false, reason: classify(errMsg), errMsg })
    }
  })
}

/** 失败原因 → 面向用户的一句话说明 */
export function describeAlbumFailure(reason?: AlbumFailureReason): string {
  if (reason === 'download') {
    return '图片没下载下来，换一张或稍后再试'
  }
  if (reason === 'privacy_scope') {
    return '保存相册的能力还没开通，可以长按图片手动保存'
  }
  if (reason === 'denied') {
    return '没有相册权限，去设置里把「保存到相册」打开再试'
  }
  if (reason === 'no_api') {
    return '这台设备不支持直接存相册，可以长按图片手动保存'
  }
  return '保存被中断了，再试一次'
}

/** 需要授权时打开设置页 */
export function openAlbumSetting(): void {
  const runtime = Taro as AlbumRuntime
  if (typeof runtime.openSetting === 'function') {
    runtime.openSetting({})
    return
  }
  void Taro.showToast({ title: '请在设置里开启相册权限', icon: 'none', duration: 1500 })
}

/** 相册保存失败的统一提示：能授权时给「去开启」，其余给一句人话 */
export function showAlbumFailure(result: AlbumResult): void {
  const content = describeAlbumFailure(result.reason)
  if (result.reason === 'denied') {
    void Taro.showModal({
      title: '需要相册权限',
      content,
      confirmText: '去开启',
      cancelText: '先不保存',
      success: (modal) => {
        if (modal.confirm) {
          openAlbumSetting()
        }
      },
    })
    return
  }
  void Taro.showToast({ title: content, icon: 'none', duration: 2000 })
}
