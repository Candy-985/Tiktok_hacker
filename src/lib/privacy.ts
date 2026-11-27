/**
 * 隐私授权：抖音小程序的剪贴板、相册等属于隐私接口，用户没同意隐私协议时会返回
 * `112080 privacy permission is not authorized` / `104180`。
 *
 * 正确姿势（基础库 3.19.0+）：
 * 1. 提前 `onNeedPrivacyAuthorization` 监听；隐私接口被调用且需要授权时会挂起该接口；
 * 2. 弹出说明，用户点 `<button open-type="agreePrivacyAuthorization">` 后调用
 *    `resolve({ event: 'agree', buttonId: '<同意按钮的 id>' })`；
 * 3. 被挂起的原接口继续执行，成功或失败照常回调。
 *
 * 拒绝时传 `resolve({ event: 'disagree' })`，原接口返回 privacy permission is not authorized。
 */
import Taro from '@tarojs/taro'
import { getNativeTt } from '@/lib/native'

/** 同意按钮的 id，必须与 <Button id> 完全一致，基础库靠它校验用户真的点过 */
export const PRIVACY_AGREE_BUTTON_ID = 'privacy-agree-btn'

type PrivacyResolveOptions = { event: 'agree' | 'disagree'; buttonId?: string }
type PrivacyResolve = (options: PrivacyResolveOptions) => void
type PrivacyEventListener = (resolve: PrivacyResolve, eventInfo?: { referrer?: string }) => void

type PrivacyRuntime = {
  onNeedPrivacyAuthorization?: (listener: PrivacyEventListener) => unknown
  getPrivacySetting?: (options: {
    success?: (res: { needAuthorization?: boolean; privacyContractName?: string }) => void
    fail?: (error: unknown) => void
  }) => unknown
  openPrivacyContract?: (options?: { success?: () => void; fail?: (error: unknown) => void }) => unknown
}

function resolvePrivacyRuntime(): PrivacyRuntime | null {
  const taroRuntime = Taro as unknown as PrivacyRuntime
  if (typeof taroRuntime.onNeedPrivacyAuthorization === 'function') {
    return taroRuntime
  }
  const nativeTt = getNativeTt() as PrivacyRuntime | undefined
  if (nativeTt && typeof nativeTt.onNeedPrivacyAuthorization === 'function') {
    return nativeTt
  }
  return null
}

/** 注册隐私授权监听；运行时不支持时返回 false，调用方可跳过授权 UI */
export function listenPrivacyAuthorization(listener: PrivacyEventListener): boolean {
  const runtime = resolvePrivacyRuntime()
  if (!runtime?.onNeedPrivacyAuthorization) {
    console.warn('[privacy] onNeedPrivacyAuthorization unavailable')
    return false
  }
  try {
    runtime.onNeedPrivacyAuthorization(listener)
    return true
  } catch (error) {
    console.error('[privacy] listen failed', error)
    return false
  }
}

/** 查询当前是否需要用户授权隐私协议 */
export function getPrivacySetting(): Promise<{
  needAuthorization: boolean
  privacyContractName: string
} | null> {
  const runtime = resolvePrivacyRuntime()
  if (!runtime?.getPrivacySetting) {
    return Promise.resolve(null)
  }
  return new Promise((resolve) => {
    try {
      runtime.getPrivacySetting?.({
        success: (res) => {
          resolve({
            needAuthorization: Boolean(res?.needAuthorization),
            privacyContractName: String(res?.privacyContractName ?? '《隐私保护指引》'),
          })
        },
        fail: (error) => {
          console.error('[privacy] getPrivacySetting failed', error)
          resolve(null)
        },
      })
    } catch (error) {
      console.error('[privacy] getPrivacySetting error', error)
      resolve(null)
    }
  })
}

/** 打开隐私协议正文 */
export function openPrivacyContract(): void {
  const runtime = resolvePrivacyRuntime()
  if (!runtime?.openPrivacyContract) {
    void Taro.showToast({ title: '暂时打不开隐私协议', icon: 'none', duration: 1500 })
    return
  }
  try {
    runtime.openPrivacyContract({
      fail: (error) => {
        console.error('[privacy] openPrivacyContract failed', error)
        void Taro.showToast({ title: '暂时打不开隐私协议', icon: 'none', duration: 1500 })
      },
    })
  } catch (error) {
    console.error('[privacy] openPrivacyContract error', error)
  }
}
