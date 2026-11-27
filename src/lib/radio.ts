/**
 * 工厂电台：落地页背景音乐播放器（单例 InnerAudioContext）。
 * 曲目复用兴趣卡宿主背景乐资源（已在两个 AppID 的下载/请求白名单内）。
 * 页面切换保持播放；暂停后状态同步（避免每页各起一个播放器）。
 */
import Taro from '@tarojs/taro'

/** 电台曲目：与兴趣卡宿主 BGM 同源 */
const RADIO_SRC =
  'https://lf-aihub.douyinvod.com/obj/developer/card_7710648780945099547_ext/a6f28637f8ef.mp3'

let innerAudio: Taro.InnerAudioContext | null = null

/** 轻量播放状态（供页面读当前是否在播，避免各页状态不同步） */
export const radioState = {
  playing: false,
}

function ensureAudio(): Taro.InnerAudioContext | null {
  if (innerAudio) {
    return innerAudio
  }
  try {
    innerAudio = Taro.createInnerAudioContext()
    innerAudio.src = RADIO_SRC
    innerAudio.loop = true
    innerAudio.volume = 0.5
    innerAudio.onError((error) => {
      console.warn('[radio] play failed', error)
    })
    return innerAudio
  } catch (error) {
    console.error('[radio] create failed', error)
    return null
  }
}

/** 播放工厂电台（幂等：已播放则跳过） */
export function playRadio(): void {
  const audio = ensureAudio()
  if (!audio) {
    return
  }
  try {
    audio.play()
    radioState.playing = true
  } catch (error) {
    console.warn('[radio] play error', error)
  }
}

/** 暂停工厂电台（幂等） */
export function pauseRadio(): void {
  if (!innerAudio) {
    return
  }
  try {
    innerAudio.pause()
    radioState.playing = false
  } catch (error) {
    console.warn('[radio] pause error', error)
  }
}
