/**
 * 一键存入抖音表情包：
 * 抖音当前没有开放「直接写入我的表情包」的 JSAPI（能力清单里只有 saveImageToPhotosAlbum），
 * 所以标准链路是「合成图 → 存系统相册 → 复制配文」，抖音表情面板从相册取图即可添加；
 * 同时保留特性检测：一旦运行时的 tt 上出现直连 API，就直接调用，不再走相册中转。
 */
import Taro from '@tarojs/taro'
import { getNativeTt } from '@/lib/native'
import { dataUrlToLocalFile, saveFileToAlbum, type AlbumResult } from '@/lib/album'
import { copyTextDetailed } from '@/lib/clipboard'

/** 候选直连 API 名（平台尚未公开，出现即用） */
const DIRECT_API_CANDIDATES = ['addEmojiToPackage', 'addToEmojiPackage', 'saveEmojiToPackage'] as const

export interface EmojiPackageResult {
  ok: boolean
  /** 相册写入结果 */
  album?: AlbumResult
  /** 是否走了直连表情包 API */
  direct: boolean
  /** 配文是否复制成功 */
  captionCopied: boolean
  /** 失败原因（相册失败时透传） */
  reason?: AlbumResult['reason']
}

function resolveDirectApi():
  | ((options: { filePath: string; success?: () => void; fail?: (error: unknown) => void }) => unknown)
  | null {
  const nativeTt = getNativeTt() as Record<string, unknown> | undefined
  if (!nativeTt) {
    return null
  }
  for (const name of DIRECT_API_CANDIDATES) {
    const candidate = nativeTt[name]
    if (typeof candidate === 'function') {
      return candidate as (options: {
        filePath: string
        success?: () => void
        fail?: (error: unknown) => void
      }) => unknown
    }
  }
  return null
}

/** 把远程图片下载成本地临时文件 */
function downloadToLocalFile(url: string): Promise<string | null> {
  const runtime = Taro as typeof Taro & {
    downloadFile?: (options: {
      url: string
      success: (res: { statusCode?: number; tempFilePath?: string }) => void
      fail: (error: unknown) => void
    }) => void
  }
  if (typeof runtime.downloadFile !== 'function') {
    return Promise.resolve(null)
  }
  return new Promise((resolve) => {
    try {
      runtime.downloadFile?.({
        url,
        success: (res) => resolve(res?.tempFilePath ?? null),
        fail: (error) => {
          console.error('[emoji-package] download failed', error)
          resolve(null)
        },
      })
    } catch (error) {
      console.error('[emoji-package] download error', error)
      resolve(null)
    }
  })
}

/** 解析出可写入相册/表情包的本地文件路径 */
async function resolveLocalFile(options: { imageUrl?: string; dataUrl?: string }): Promise<string | null> {
  if (options.dataUrl) {
    const local = await dataUrlToLocalFile(options.dataUrl)
    if (local) {
      return local
    }
  }
  if (options.imageUrl) {
    return downloadToLocalFile(options.imageUrl)
  }
  return null
}

/**
 * 一键存入抖音表情包：落到本地文件 → 直连 API（若存在）→ 相册 → 复制配文。
 * 返回结构化结果，调用方按 `ok / reason` 给提示。
 */
export async function saveToEmojiPackage(options: {
  imageUrl?: string
  dataUrl?: string
  caption?: string
}): Promise<EmojiPackageResult> {
  const localFile = await resolveLocalFile(options)
  if (!localFile) {
    return { ok: false, direct: false, captionCopied: false, reason: 'download' }
  }

  const directApi = resolveDirectApi()
  if (directApi) {
    const directOk = await new Promise<boolean>((resolve) => {
      try {
        directApi({
          filePath: localFile,
          success: () => resolve(true),
          fail: (error) => {
            console.error('[emoji-package] direct api failed', error)
            resolve(false)
          },
        })
      } catch (error) {
        console.error('[emoji-package] direct api error', error)
        resolve(false)
      }
    })
    if (directOk) {
      const captionResult = options.caption ? await copyTextDetailed(options.caption) : { ok: false }
      return { ok: true, direct: true, captionCopied: captionResult.ok }
    }
  }

  const album = await saveFileToAlbum(localFile)
  const captionResult = options.caption ? await copyTextDetailed(options.caption) : { ok: false }
  return {
    ok: album.ok,
    album,
    direct: false,
    captionCopied: captionResult.ok,
    reason: album.ok ? undefined : album.reason,
  }
}

/** 结果 → 一句人话（直连成功 / 存相册成功 / 失败） */
export function describeEmojiPackageResult(result: EmojiPackageResult): string {
  if (result.ok && result.direct) {
    return result.captionCopied ? '已存入抖音表情包，配文也复制好了' : '已存入抖音表情包'
  }
  if (result.ok) {
    return result.captionCopied
      ? '已存进相册并复制配文，去私信表情面板「＋」添加即可'
      : '已存进相册，去私信表情面板「＋」添加即可'
  }
  if (result.reason === 'denied') {
    return '没有相册权限，去设置里开启后再存一次'
  }
  if (result.reason === 'privacy_scope') {
    return '保存能力还没开通，可以先长按图片手动保存'
  }
  return '这次没存成功，再点一次试试'
}
