"""宣传片 v2 音效轨：按 17 镜新时间轴合成 SFX（无音乐）。"""
import math
import wave

import numpy as np

SR = 48000
DUR = 50.0
N = int(SR * DUR)
L = np.zeros(N)
R = np.zeros(N)


def add(sig, at, gain=1.0, pan=0.0):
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
    return np.convolve(sig, np.ones(k) / k, mode='same')


def bandpass(sig, lo=6, hi=40):
    return lowpass(sig, lo) - lowpass(sig, hi)


def whoosh(dur=0.5, bright=1.0):
    n = int(SR * dur)
    src = bandpass(noise(n), 3, 30)
    t = np.linspace(0, 1, n)
    return src * (np.sin(np.pi * t) ** 2) * bright


def pop(freq=660, dur=0.14, curve=3.0):
    n = int(SR * dur)
    t = np.arange(n) / SR
    sweep = freq * (1 + 1.5 * np.exp(-curve * 40 * t))
    return np.sin(2 * np.pi * np.cumsum(sweep) / SR) * env(n, 0.002, dur * 0.5, 3.2)


def ding(freq=1180, dur=0.5, decay=0.32):
    n = int(SR * dur)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * freq * t) * 0.7 + np.sin(2 * np.pi * freq * 2.01 * t) * 0.3) * env(n, 0.002, decay, 3.0)


def thud(freq=110, dur=0.26):
    n = int(SR * dur)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * freq * t * (1 - 0.4 * t / dur))
    click = bandpass(noise(n), 4, 26) * np.exp(-60 * t)
    return body * env(n, 0.002, 0.15, 3.0) * 0.9 + click * 0.5


def tick(freq=2400, dur=0.026):
    n = int(SR * dur)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * freq * t) * np.exp(-95 * t)


def chime():
    parts = [ding(1318, 0.65, 0.42), ding(1975, 0.55, 0.28), ding(2637, 0.45, 0.2)]
    n = sum(len(p) for p in parts)
    out = np.zeros(n)
    pos = 0
    for p in parts:
        out[pos : pos + len(p)] += p
        pos += int(0.05 * SR)
    return out


def boom(dur=0.45):
    n = int(SR * dur)
    t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * 58 * t * (1 - 0.15 * t / dur))
    air = bandpass(noise(n), 10, 80) * np.exp(-18 * t)
    return sub * env(n, 0.002, 0.24, 2.4) + air * 0.32


def shimmer(dur=1.2):
    n = int(SR * dur)
    sig = np.zeros(n)
    rnd = np.random.RandomState(9)
    for _ in range(14):
        f = rnd.choice([1568, 1760, 2093, 2349, 2637])
        st = rnd.uniform(0, dur * 0.6)
        ln = rnd.uniform(0.15, 0.42)
        ii, nn = int(st * SR), int(ln * SR)
        if ii + nn > n:
            continue
        tt = np.arange(nn) / SR
        sig[ii : ii + nn] += np.sin(2 * np.pi * f * tt) * env(nn, 0.003, ln * 0.55, 3.5) * 0.26
    return sig


def riser(dur=0.8):
    n = int(SR * dur)
    t = np.linspace(0, 1, n)
    return bandpass(noise(n), 2, 14) * (t ** 2.2) * 0.5


def warn():
    out = np.concatenate([pop(520, 0.16), np.zeros(int(0.05 * SR)), pop(440, 0.2)])
    return out


CUTS = [2.6, 5.8, 9.2, 12.0, 15.2, 18.2, 21.0, 23.6, 26.0, 28.6, 31.2, 33.4, 36.0, 38.4, 41.4, 43.8]

# 1) 每次换镜：whoosh + 轻 boom
for idx, at in enumerate(CUTS):
    pan = -0.25 if idx % 2 == 0 else 0.25
    add(whoosh(0.5), at - 0.34, 0.42, pan)
    add(boom(0.38), at, 0.28, pan * 0.4)

# 2) 逐镜动作音
# 开场
for i in range(6):
    add(pop(520 + i * 45, 0.16), 0.12 + i * 0.075, 0.3, -0.3 + i * 0.12)
for i in range(4):
    add(pop(760 + i * 60, 0.12), 1.35 + i * 0.13, 0.26, -0.35 + (i % 2) * 0.7)

# 卡面
for i in range(6):
    add(pop(700 + i * 52, 0.12), 2.95 + i * 0.1, 0.3, -0.4 + (i % 3) * 0.4)
add(ding(1568, 0.5, 0.3), 3.55, 0.18, 0.0)

# 出炉
add(pop(300, 0.3, 2.0), 5.9, 0.46, 0.0)
add(thud(150, 0.28), 5.93, 0.32, 0.0)
for i in range(8):
    add(tick(2100 + (i % 3) * 180, 0.026), 6.38 + i * 0.08, 0.18, 0.1)
add(thud(120, 0.28), 7.0, 0.5, 0.25)
add(pop(880, 0.18), 7.01, 0.26, 0.25)

# 设计稿库
for i in range(18):
    add(tick(1800 + (i % 5) * 90, 0.024), 9.2 + i * 0.05, 0.12, -0.2)
add(ding(1318, 0.45, 0.3), 9.95, 0.2, 0.0)

# AI 灵感工坊
add(shimmer(0.6), 12.42, 0.22, -0.2)
add(shimmer(0.6), 12.78, 0.22, 0.2)
add(ding(1760, 0.5, 0.3), 13.6, 0.2, 0.0)

# 斗图三连：三张牌
for i in range(3):
    add(thud(190 + i * 30, 0.2), 15.75 + i * 0.18, 0.3, -0.3 + i * 0.3)
    add(pop(720 + i * 60, 0.1), 15.77 + i * 0.18, 0.2, -0.3 + i * 0.3)

# 自拍工坊
for i in range(3):
    add(pop(760 + i * 50, 0.12), 18.7 + i * 0.12, 0.26, -0.3 + i * 0.3)

# 扭蛋
add(pop(420, 0.22, 1.6), 21.45, 0.32, 0.2)
add(ding(1480, 0.5, 0.32), 22.2, 0.2, 0.1)

# 动态表情
add(riser(0.7), 23.62, 0.2, 0.0)

# 热门
for i in range(16):
    add(tick(1600 + (i % 4) * 120, 0.024), 26.0 + i * 0.05, 0.11, 0.2)
add(ding(1975, 0.5, 0.3), 26.9, 0.18, -0.1)

# 宠物噜噜：三条气泡
for i in range(3):
    add(pop(680 + i * 70, 0.12), 29.05 + i * 0.28, 0.24, -0.25 + i * 0.25)

# 工厂电台：轻垫音
for i in range(8):
    add(tick(1200 + (i % 3) * 160, 0.02), 31.35 + i * 0.18, 0.07, -0.2 + (i % 2) * 0.4)

# 今日限定
add(thud(140, 0.24), 33.9, 0.34, 0.0)
add(pop(820, 0.14), 33.92, 0.2, 0.0)

# 图鉴计数
for i in range(12):
    add(tick(1900 + (i % 4) * 110, 0.022), 36.2 + i * 0.065, 0.1, 0.1)
add(ding(1568, 0.45, 0.28), 37.1, 0.18, 0.0)

# 存入成功
add(boom(0.5), 38.55, 0.44, 0.0)
add(chime(), 39.05, 0.38, 0.05)
add(shimmer(0.8), 39.1, 0.2, 0.0)

# 内容安全提示
add(warn(), 41.85, 0.3, 0.0)

# 收尾
add(thud(96, 0.32), 43.88, 0.4, 0.0)
add(ding(1046, 0.7, 0.4), 43.92, 0.24, 0.0)
add(shimmer(1.4), 44.4, 0.26, 0.0)
for i in range(6):
    add(pop(700 + i * 40, 0.1), 44.5 + i * 0.09, 0.18, -0.35 + (i % 3) * 0.35)
add(pop(520, 0.26), 47.5, 0.2, 0.0)

mix = np.stack([L, R], axis=1)
peak = np.max(np.abs(mix)) or 1.0
mix = mix / peak * 0.92
mix = np.tanh(mix * 1.2) * 0.93
t = np.arange(len(mix)) / SR
mix = mix * np.clip(t / 0.2, 0, 1)[:, None] * np.clip((DUR - t) / 1.4, 0, 1)[:, None]

pcm = (mix * 32767).astype(np.int16)
with wave.open(r'E:\dsh_hacker\tiktok\promo\sfx2.wav', 'wb') as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes(pcm.tobytes())
print('sfx2.wav ok', round(len(pcm) / SR, 2), 's, peak', round(float(np.max(np.abs(mix))), 3))
