/**
 * 用户内容安全检测（前端侧收口）。
 *
 * 平台驳回意见要求：用户上传的图片、文字必须先过内容安全检测，
 * 命中风险不展示并提示「图片存在风险，请重新上传」；
 * 审核未完成同样阻断（提示重试），不能当作通过继续走后续流程。
 *
 * 检测统一在后端做（服务端持有凭证与超时保护），前端只负责：
 * 取本地图片 base64 → 调 /api/meme/censor/image → 按结论决定是否展示/合成。
 */
import Taro from '@tarojs/taro'
import { Network } from '@/network'

export type CensorStatus = 'pass' | 'violation' | 'not_completed'

interface CensorResponse {
  success?: boolean
  data?: { status?: CensorStatus; message?: string }
  error?: string
}

/** 图片 base64 上限：超过就提示用户换图（后端也会再校验一次） */
const MAX_IMAGE_BASE64 = 7_500_000

function normalize(status?: string): CensorStatus {
  if (status === 'pass' || status === 'violation' || status === 'not_completed') {
    return status
  }
  return 'not_completed'
}

async function postCensor(url: string, payload: Record<string, unknown>): Promise<CensorStatus> {
  try {
    const res = await Network.request<CensorResponse>({ url, method: 'POST', data: payload })
    const body = res?.data as CensorResponse | null
    if (!body?.success) {
      console.error('[censor] api returned failure', body?.error)
      return 'not_completed'
    }
    return normalize(body?.data?.status)
  } catch (error) {
    console.error('[censor] request failed', error)
    return 'not_completed'
  }
}

/** 文字检测：空文本直接放行 */
export async function censorTextRemote(text: string): Promise<CensorStatus> {
  const content = (text ?? '').trim()
  if (!content) {
    return 'pass'
  }
  return postCensor('/api/meme/censor/text', { text: content })
}

/** 读本地文件为 base64；失败返回空串 */
function readFileAsBase64(path: string): Promise<string> {
  return new Promise((resolve) => {
    const runtime = Taro as typeof Taro & {
      getFileSystemManager?: () => {
        readFile: (options: {
          filePath: string
          encoding: string
          success: (res: { data?: string }) => void
          fail: (error: unknown) => void
        }) => void
      }
    }
    const fs = runtime.getFileSystemManager?.()
    if (!fs) {
      console.error('[censor] file system unavailable')
      resolve('')
      return
    }
    try {
      fs.readFile({
        filePath: path,
        encoding: 'base64',
        success: (res) => resolve(typeof res?.data === 'string' ? res.data : ''),
        fail: (error) => {
          console.error('[censor] read file failed', error)
          resolve('')
        },
      })
    } catch (error) {
      console.error('[censor] read file error', error)
      resolve('')
    }
  })
}

/** 图片检测：读本地图片为 base64 再送审 */
export async function censorLocalImage(path: string): Promise<CensorStatus> {
  if (!path) {
    return 'not_completed'
  }
  const base64 = await readFileAsBase64(path)
  if (!base64) {
    return 'not_completed'
  }
  if (base64.length > MAX_IMAGE_BASE64) {
    console.error('[censor] image too large', base64.length)
    return 'not_completed'
  }
  return postCensor('/api/meme/censor/image', { imageData: base64 })
}

/** 图片检测：直接传可下载的 https 地址（平台素材、基底图走这条） */
export async function censorRemoteImage(imageUrl: string): Promise<CensorStatus> {
  if (!/^https:\/\//i.test(imageUrl ?? '')) {
    console.error('[censor] remote image url invalid')
    return 'not_completed'
  }
  return postCensor('/api/meme/censor/image', { imageUrl })
}

/** 检测结论 → 弹窗提示（违规与未完成分开说，别把未完成说成违规） */
export function showCensorBlocked(status: CensorStatus, kind: 'image' | 'text'): void {
  if (status === 'violation') {
    void Taro.showModal({
      title: kind === 'image' ? '图片存在风险' : '文字存在风险',
      content: kind === 'image' ? '换一张合规图片重新上传' : '改一句合规文案重新提交',
      showCancel: false,
      confirmText: '知道了',
    })
    return
  }
  void Taro.showModal({
    title: kind === 'image' ? '暂时无法完成图片检测' : '文字审核未完成',
    content: kind === 'image' ? '请稍后重试，本次图片不会展示也不能保存' : '网络或审核服务没返回结果，请重试一次',
    showCancel: false,
    confirmText: '知道了',
  })
}
