"""为「表情包工厂」宣传片合成音效轨（不含音乐，只有 SFX）。

设计：每一次画面动作都有对应音效——转场 whoosh、标题字符 pop、胶囊叮、贴纸 boing、
打字 tick、盖章 thud、数字滚动 tick、涟漪 boom、成功 chime、收尾 shimmer。
"""
import math
import wave

import numpy as np

SR = 48000
DUR = 50.0
N = int(SR * DUR)
L = np.zeros(N, dtype=np.float64)
R = np.zeros(N, dtype=np.float64)


def add(sig, at, gain=1.0, pan=0.0):
    """把单声道片段混到左右声道，pan=-1 左 / +1 右"""
    i = int(at * SR)
    if i < 0 or i >= N:
        return
    seg = sig[: max(0, N - i)]
    gl = gain * math.sqrt((1 - pan) / 2)
    gr = gain * math.sqrt((1 + pan) / 2)
    L[i : i + len(seg)] += seg * gl
    R[i : i + len(seg)] += seg * gr


def env(n, attack=0.004, decay=0.25, power=2.2):
    t = np.arange(n) / SR
    a = np.clip(t / max(attack, 1e-4), 0, 1)
    d = np.exp(-power * t / max(decay, 1e-4))
    return a * d


def noise(n):
    return np.random.randn(n) * 0.5


def lowpass(sig, k=24):
    kernel = np.ones(k) / k
    return np.convolve(sig, kernel, mode='same')


def bandpass(sig, lo=6, hi=40):
    return lowpass(sig, lo) - lowpass(sig, hi)


def whoosh(dur=0.55, up=True, bright=1.0):
    n = int(SR * dur)
    src = noise(n)
    src = bandpass(src, 3, 30)
    t = np.linspace(0, 1, n)
    shape = np.sin(np.pi * t) ** 2
    pitch = 1.0 + (t if up else 1 - t) * 1.2
    out = src * shape * bright
    # 用重采样制造“扫”的感觉
    idx = (np.cumsum(pitch) / pitch.sum() * (n - 1)).astype(int)
    return out[idx]


def pop(freq=660, dur=0.16, curve=3.0):
    n = int(SR * dur)
    t = np.arange(n) / SR
    sweep = freq * (1 + 1.6 * np.exp(-curve * 40 * t))
    sig = np.sin(2 * np.pi * np.cumsum(sweep) / SR)
    return sig * env(n, 0.002, dur * 0.55, 3.2)


def ding(freq=1180, dur=0.5, decay=0.35):
    n = int(SR * dur)
    t = np.arange(n) / SR
    sig = (np.sin(2 * np.pi * freq * t) * 0.7 + np.sin(2 * np.pi * freq * 2.01 * t) * 0.3)
    return sig * env(n, 0.002, decay, 3.0)


def thud(freq=110, dur=0.28):
    n = int(SR * dur)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * freq * t * (1 - 0.4 * t / dur))
    click = bandpass(noise(n), 4, 26) * np.exp(-60 * t)
    return (body * env(n, 0.002, 0.16, 3.0) * 0.9 + click * 0.5)


def tick(freq=2400, dur=0.03):
    n = int(SR * dur)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * freq * t) * np.exp(-90 * t)


def chime():
    parts = [ding(1318, 0.7, 0.45), ding(1975, 0.6, 0.3), ding(2637, 0.5, 0.22)]
    n = max(len(p) for p in parts)
    out = np.zeros(n)
    for k, p in enumerate(parts):
        out[: len(p)] += np.concatenate([np.zeros(int(0.055 * SR * k)), p])[:n][: len(p)] if k else p
    return out


def boom(dur=0.5):
    n = int(SR * dur)
    t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * 58 * t * (1 - 0.15 * t / dur))
    air = bandpass(noise(n), 10, 80) * np.exp(-18 * t)
    return (sub * env(n, 0.002, 0.25, 2.4) * 1.0 + air * 0.35)


def shimmer(dur=1.4):
    n = int(SR * dur)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    rnd = np.random.RandomState(5)
    for k in range(16):
        f = rnd.choice([1568, 1760, 2093, 2349, 2637, 3136])
        st = rnd.uniform(0, dur * 0.7)
        ln = rnd.uniform(0.18, 0.5)
        nn = int(ln * SR)
        ii = int(st * SR)
        if ii + nn > n:
            continue
        tt = np.arange(nn) / SR
        sig[ii : ii + nn] += np.sin(2 * np.pi * f * tt) * env(nn, 0.003, ln * 0.6, 3.5) * 0.28
    return sig


def riser(dur=1.0):
    n = int(SR * dur)
    t = np.linspace(0, 1, n)
    src = bandpass(noise(n), 2, 14)
    return src * (t ** 2.2) * 0.5


# ---------------- 时间轴（与分镜对齐） ----------------
# 转场
for at, pan in [(4.8, -0.2), (11.5, 0.2), (19.0, -0.2), (26.0, 0.25), (33.0, -0.25), (40.0, 0.15), (46.0, 0.0)]:
    add(whoosh(0.6, up=True), at - 0.42, 0.5, pan)
    add(boom(0.45), at, 0.35, pan * 0.5)

# 开场：标题逐字
for i in range(6):
    add(pop(520 + i * 42, 0.18), 0.25 + i * 0.11, 0.32, -0.35 + i * 0.14)
add(ding(1568, 0.6), 1.05, 0.22, -0.1)
add(riser(1.0), 1.2, 0.18, 0.0)

# 卡面：胶囊逐个
for i in range(6):
    add(pop(760 + i * 55, 0.14), 4.8 + 1.1 + i * 0.16, 0.34, -0.4 + (i % 3) * 0.4)
add(ding(1760, 0.5, 0.3), 5.7, 0.16, 0.0)

# 出炉：贴纸 boing + 打字 + 盖章
add(pop(300, 0.35, 2.0), 11.55, 0.5, 0.0)
add(thud(150, 0.3), 11.58, 0.35, 0.0)
for i in range(9):
    add(tick(2100 + (i % 3) * 180, 0.03), 12.55 + i * 0.095, 0.2, 0.1)
add(thud(120, 0.3), 13.55, 0.55, 0.25)
add(pop(880, 0.2), 13.56, 0.3, 0.25)
for i in range(3):
    add(pop(620 + i * 70, 0.16), 14.4 + i * 0.12, 0.26, -0.3 + i * 0.3)

# 设计库：滚动 whoosh + 数字 tick
add(whoosh(0.9, up=False, bright=0.8), 19.05, 0.34, -0.15)
for i in range(26):
    add(tick(1800 + (i % 5) * 90, 0.028), 19.05 + i * 0.058, 0.13, -0.2)
add(ding(1318, 0.5, 0.3), 19.95, 0.22, 0.0)

# 自拍工坊：滑入 + 胶囊
add(whoosh(0.7, up=True, bright=0.9), 26.05, 0.4, 0.3)
for i in range(6):
    add(pop(700 + i * 48, 0.14), 26.9 + i * 0.12, 0.28, -0.4 + (i % 3) * 0.4)

# 热门：环形回响 + 数字 tick
add(riser(0.9), 33.0, 0.22, 0.0)
for i in range(24):
    add(tick(1600 + (i % 4) * 120, 0.026), 33.0 + i * 0.058, 0.12, 0.2)
add(ding(1975, 0.55, 0.32), 34.1, 0.2, -0.1)

# 存入成功：boom + chime
add(boom(0.55), 40.2, 0.5, 0.0)
add(chime(), 40.72, 0.42, 0.05)
add(shimmer(0.9), 40.8, 0.25, 0.0)

# 收尾：hit + shimmer + 收束
add(thud(96, 0.35), 46.05, 0.42, 0.0)
add(ding(1046, 0.8, 0.42), 46.1, 0.26, 0.0)
add(shimmer(1.6), 46.6, 0.3, 0.0)
add(pop(520, 0.3), 48.55, 0.22, 0.0)

# 母带：软限幅 + 淡入淡出
mix = np.stack([L, R], axis=1)
peak = np.max(np.abs(mix)) or 1.0
mix = mix / peak * 0.9
mix = np.tanh(mix * 1.15) * 0.92
t = np.arange(len(mix)) / SR
fade_in = np.clip(t / 0.25, 0, 1)[:, None]
fade_out = np.clip((DUR - t) / 1.6, 0, 1)[:, None]
mix = mix * fade_in * fade_out

pcm = (mix * 32767).astype(np.int16)
with wave.open(r'E:\dsh_hacker\tiktok\promo\sfx.wav', 'wb') as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes(pcm.tobytes())
print('sfx.wav written', round(len(pcm) / SR, 2), 's, peak', round(float(np.max(np.abs(mix))), 3))
