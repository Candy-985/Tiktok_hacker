"""表情包工厂 50 秒宣传片渲染器（1080x1920 / 30fps / 逐帧 PIL）。

风格对齐参考片：深梅紫渐变 + 暖桃色强调 + 大字排版 + 星点；
动画强化：视差推镜、光扫、弹入过冲、打字机、数字滚动、环形旋转、涟漪、颗粒与暗角。
"""
import math
import os
import random
from functools import lru_cache

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = r'E:\dsh_hacker\tiktok\promo'
ASSETS = os.path.join(ROOT, 'assets')
SHOTS = r'E:\dsh_hacker\tiktok\submit-pack\screenshots'
SHOTS2 = r'E:\dsh_hacker\tiktok\submit-pack\复审证据'
FRAMES = os.path.join(ROOT, 'frames')

W, H, FPS = 1080, 1920, 30
DUR = 50.0
TOTAL = int(DUR * FPS)

FONT_BOLD = r'C:\Windows\Fonts\msyhbd.ttc'
FONT_REG = r'C:\Windows\Fonts\msyh.ttc'

BG_TOP = (34, 15, 8)
BG_BOT = (92, 43, 18)
PEACH = (255, 158, 82)
PEACH_SOFT = (255, 199, 145)
CREAM = (255, 247, 235)
MUTED = (233, 193, 158)


# ---------- 基础工具 ----------
def ease_out(t):
    return 1 - (1 - t) ** 3


def ease_in_out(t):
    return 3 * t * t - 2 * t * t * t


def back_out(t, s=1.9):
    t -= 1
    return 1 + t * t * ((s + 1) * t + s)


def clamp(v, lo=0.0, hi=1.0):
    return max(lo, min(hi, v))


def lerp(a, b, t):
    return a + (b - a) * t


def seg(t, start, end):
    """把全局时间映射成 0..1 的局部进度"""
    if t <= start:
        return 0.0
    if t >= end:
        return 1.0
    return (t - start) / (end - start)


@lru_cache(maxsize=8)
def font(size, bold=True):
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size)


@lru_cache(maxsize=4)
def background():
    """工厂感底板：暖可可渐变 + 厂房聚光 + 包装纸斜格纹 + 散景光斑 + 细碎糖粒"""
    base = Image.new('RGB', (W, H), BG_TOP)
    draw = ImageDraw.Draw(base)
    for y in range(H):
        k = y / H
        c = tuple(int(lerp(BG_TOP[i], BG_BOT[i], k)) for i in range(3))
        draw.line([(0, y), (W, y)], fill=c)

    # 斜向包装纸格纹（低透明度，给底子一点织物感）
    grid = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grid)
    step = 92
    for offset in range(-H, W + H, step):
        gd.line([(offset, 0), (offset + H, H)], fill=(255, 186, 120, 16), width=2)
        gd.line([(offset, H), (offset + H, 0)], fill=(255, 186, 120, 11), width=2)
    base = Image.alpha_composite(base.convert('RGBA'), grid).convert('RGB')

    # 厂房顶灯：上方暖黄聚光 + 下方压暗
    glow = Image.new('RGB', (W, H), (0, 0, 0))
    gd2 = ImageDraw.Draw(glow)
    gd2.ellipse((-300, -420, W + 300, 1080), fill=(132, 68, 24))
    gd2.ellipse((120, 420, W - 120, 1620), fill=(58, 24, 10))
    glow = glow.filter(ImageFilter.GaussianBlur(240))
    base = ImageChops.add(base, glow)

    # 散景光斑（奶油色焦外圆）
    rnd_b = random.Random(77)
    bokeh = Image.new('RGB', (W, H), (0, 0, 0))
    bd = ImageDraw.Draw(bokeh)
    for _ in range(20):
        rr = rnd_b.randint(30, 110)
        x, y = rnd_b.randrange(-80, W + 80), rnd_b.randrange(H)
        bd.ellipse((x - rr, y - rr, x + rr, y + rr),
                   fill=(rnd_b.randint(20, 46), rnd_b.randint(10, 24), 4))
    bokeh = bokeh.filter(ImageFilter.GaussianBlur(48))
    base = ImageChops.add(base, bokeh)

    # 细糖粒（比星点更暖、更密）
    rnd = random.Random(20261128)
    dots = Image.new('RGB', (W, H), (0, 0, 0))
    dd = ImageDraw.Draw(dots)
    for _ in range(190):
        x, y = rnd.randrange(W), rnd.randrange(H)
        r = rnd.choice([1, 1, 2])
        c = rnd.randint(34, 86)
        dd.ellipse((x, y, x + r, y + r), fill=(c, int(c * 0.62), int(c * 0.26)))
    dots = dots.filter(ImageFilter.GaussianBlur(0.6))
    return ImageChops.add(base, dots)


@lru_cache(maxsize=64)
def text_layer(text, size, color, bold=True, stroke=0, stroke_fill=(0, 0, 0)):
    f = font(size, bold)
    tmp = Image.new('RGBA', (10, 10))
    d = ImageDraw.Draw(tmp)
    box = d.textbbox((0, 0), text, font=f, stroke_width=stroke)
    w, h = box[2] - box[0] + 8, box[3] - box[1] + 8
    layer = Image.new('RGBA', (w, h))
    ImageDraw.Draw(layer).text(
        (4 - box[0], 4 - box[1]), text, font=f, fill=color, stroke_width=stroke, stroke_fill=stroke_fill
    )
    return layer


@lru_cache(maxsize=64)
def glow_layer(text, size, color, radius=24, bold=True):
    base = text_layer(text, size, color, bold)
    g = base.filter(ImageFilter.GaussianBlur(radius))
    out = Image.new('RGBA', (base.width + radius * 4, base.height + radius * 4))
    out.paste(g, (radius * 2, radius * 2), g)
    out.paste(base, (radius * 2, radius * 2), base)
    return out


@lru_cache(maxsize=96)
def sticker(name, size):
    img = Image.open(os.path.join(ASSETS, name)).convert('RGBA')
    return img.resize((size, size), Image.LANCZOS)


@lru_cache(maxsize=16)
def shot(name, width):
    path = os.path.join(SHOTS, name)
    if not os.path.exists(path):
        path = os.path.join(SHOTS2, name)
    img = Image.open(path).convert('RGB')
    ratio = width / img.width
    return img.resize((width, int(img.height * ratio)), Image.LANCZOS)


def paste(canvas, layer, cx, cy, alpha=1.0, scale=1.0, rotate=0.0, shadow=False):
    if alpha <= 0.01 or scale <= 0.01:
        return
    img = layer
    if abs(scale - 1.0) > 0.01:
        img = img.resize((max(1, int(img.width * scale)), max(1, int(img.height * scale))), Image.LANCZOS)
    if abs(rotate) > 0.2:
        img = img.rotate(rotate, expand=True, resample=Image.BICUBIC)
    if alpha < 0.99:
        img = img.copy()
        a = img.getchannel('A').point(lambda v: int(v * alpha))
        img.putalpha(a)
    x, y = int(cx - img.width / 2), int(cy - img.height / 2)
    if shadow:
        sh = Image.new('RGBA', img.size, (0, 0, 0, 0))
        sh.paste((0, 0, 0, 120), (0, 0), img.getchannel('A'))
        sh = sh.filter(ImageFilter.GaussianBlur(18))
        canvas.paste(sh, (x, y + 16), sh)
    canvas.paste(img, (x, y), img)


def card_panel(canvas, img, cx, cy, w, radius=44, alpha=1.0, scale=1.0, rotate=0.0, border=True):
    """把截图做成带圆角与描边的白色卡片"""
    panel = img.resize((int(w), int(img.height * w / img.width)), Image.LANCZOS).convert('RGBA')
    mask = Image.new('L', panel.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, panel.size[0], panel.size[1]), radius=radius, fill=255)
    panel.putalpha(mask)
    if border:
        edge = Image.new('RGBA', panel.size, (0, 0, 0, 0))
        ImageDraw.Draw(edge).rounded_rectangle(
            (0, 0, panel.size[0] - 1, panel.size[1] - 1), radius=radius, outline=(255, 214, 190, 220), width=3
        )
        panel = Image.alpha_composite(panel, edge)
    paste(canvas, panel, cx, cy, alpha=alpha, scale=scale, rotate=rotate, shadow=True)


def capsule(draw, cx, cy, text, size=44, active=False, alpha=255):
    f = font(size, True)
    pad_x, pad_y = 34, 18
    box = draw.textbbox((0, 0), text, font=f)
    w, h = box[2] - box[0] + pad_x * 2, box[3] - box[1] + pad_y * 2
    x0, y0 = cx - w / 2, cy - h / 2
    if active:
        fill = (255, 138, 61, alpha)
        outline = (255, 196, 150, alpha)
        text_fill = (38, 18, 12, alpha)
    else:
        fill = (16, 8, 12, int(alpha * 0.55))
        outline = (255, 214, 190, int(alpha * 0.55))
        text_fill = (255, 243, 233, int(alpha * 0.9))
    draw.rounded_rectangle((x0, y0, x0 + w, y0 + h), radius=h / 2, fill=fill, outline=outline, width=3)
    draw.text((cx - (box[2] - box[0]) / 2, cy - (box[3] - box[1]) / 2 - box[1]), text, font=f, fill=text_fill)


def light_sweep(canvas, t):
    """斜向高光扫过"""
    band = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(band)
    x = int(lerp(-600, W + 600, t))
    d.polygon([(x, 0), (x + 260, 0), (x - 220, H), (x - 480, H)], fill=(255, 226, 200, 26))
    band = band.filter(ImageFilter.GaussianBlur(40))
    return Image.alpha_composite(canvas.convert('RGBA'), band)


def sparkles(canvas, t, seed=7):
    rnd = random.Random(seed)
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(26):
        x = rnd.randrange(60, W - 60)
        y = (rnd.randrange(H) + t * rnd.uniform(30, 90)) % H
        phase = (t * rnd.uniform(0.6, 1.4) + rnd.random()) % 1
        a = int(150 * (0.5 + 0.5 * math.sin(phase * math.tau)))
        r = rnd.choice([2, 3, 4])
        d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 226, 205, a))
    layer = layer.filter(ImageFilter.GaussianBlur(1.1))
    return Image.alpha_composite(canvas.convert('RGBA'), layer)


def vignette(canvas, strength=110):
    if not hasattr(vignette, '_mask'):
        mask = Image.new('L', (W, H), 0)
        d = ImageDraw.Draw(mask)
        d.ellipse((-W * 0.35, -H * 0.2, W * 1.35, H * 1.2), fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(180))
        vignette._mask = mask.point(lambda v: int((255 - v) * strength / 255))
    dark = Image.new('RGBA', (W, H), (18, 7, 3, 255))
    dark.putalpha(vignette._mask)
    return Image.alpha_composite(canvas.convert('RGBA'), dark)


def grain(canvas, frame_index):
    rnd = random.Random(frame_index)
    noise = Image.new('L', (W // 3, H // 3))
    noise.putdata([rnd.randint(118, 138) for _ in range((W // 3) * (H // 3))])
    noise = noise.resize((W, H), Image.BILINEAR)
    over = Image.merge('RGBA', (noise, noise, noise, Image.new('L', (W, H), 10)))
    return Image.blend(canvas.convert('RGB'), Image.alpha_composite(canvas.convert('RGBA'), over).convert('RGB'), 0.35)


# ---------- 分镜 ----------
STICKERS = ['sticker-05.png', 'sticker-01.png', 'sticker-03.png', 'sticker-07.png',
            'sticker-09.png', 'sticker-11.png', 'sticker-13.png', 'sticker-15.png',
            'sticker-17.png', 'sticker-19.png', 'sticker-21.png', 'sticker-23.png']


def scene_intro(canvas, t):
    """0-4.8s 开场：标题逐字升起 + 副标题 + 高光分隔线"""
    draw = ImageDraw.Draw(canvas)
    title = '表情包工厂'
    size = 128
    total_w = 0
    widths = []
    for ch in title:
        w = draw.textlength(ch, font=font(size, True))
        widths.append(w)
        total_w += w
    x = (W - total_w) / 2
    base_y = 760
    for i, ch in enumerate(title):
        p = clamp((t - 0.25 - i * 0.11) / 0.55)
        if p <= 0:
            x += widths[i]
            continue
        dy = int((1 - ease_out(p)) * 90)
        alpha = p
        layer = glow_layer(ch, size, (255, 243, 233, int(255 * alpha)), 22)
        paste(canvas, layer, x + widths[i] / 2, base_y + dy)
        x += widths[i]
    # 副标题
    p2 = clamp((t - 1.0) / 0.6)
    if p2 > 0:
        sub = text_layer('选一个情绪，现场出炉', 46, (255, 190, 165, int(230 * p2)), False)
        paste(canvas, sub, W / 2, base_y + 150 + int((1 - ease_out(p2)) * 40))
    # 分隔线
    p3 = clamp((t - 1.5) / 0.7)
    if p3 > 0:
        w = int(230 * ease_out(p3))
        draw.rectangle((W / 2 - w, base_y + 214, W / 2 + w, base_y + 218), fill=(255, 150, 120, 220))
    # 左上角标签（呼应参考片标识）
    if t > 1.9:
        a = clamp((t - 1.9) / 0.5)
        draw.rounded_rectangle((72, 96, 96, 130), radius=8, fill=(255, 138, 61, int(230 * a)))
        cap = text_layer('表情包工厂', 34, (255, 243, 233, int(235 * a)), False)
        paste(canvas, cap, 116 + cap.width / 2, 113)


def scene_card(canvas, t):
    """4.8-11.5s 卡面：卡片推入 + 光扫 + 情绪胶囊逐个亮起"""
    local = t - 4.8
    dur = 6.7
    p = clamp(local / 0.9)
    shot_img = shot('01-兴趣卡-选情绪.png', 620)
    scale = lerp(0.82, 1.0, ease_out(p))
    cy = lerp(H * 0.68, H * 0.47, ease_out(p))
    card_panel(canvas, shot_img, W / 2, cy, 520, radius=46, alpha=ease_out(p), scale=scale,
               rotate=lerp(-4, 0, ease_out(p)))
    # 光扫
    canvas_rgba = light_sweep(canvas, clamp((local - 0.6) / 1.6))
    canvas.paste(canvas_rgba.convert('RGB'), (0, 0))

    draw = ImageDraw.Draw(canvas, 'RGBA')
    head = text_layer('卡上直接玩', 76, (255, 243, 233, 255))
    hp = clamp((local - 0.5) / 0.6)
    if hp > 0:
        paste(canvas, head, W / 2, 196 - int((1 - ease_out(hp)) * 40), alpha=ease_out(hp))
    sub = text_layer('不用下载，不用跳转', 42, (255, 190, 165, 230), False)
    sp = clamp((local - 0.8) / 0.6)
    if sp > 0:
        paste(canvas, sub, W / 2, 272, alpha=ease_out(sp))

    # 情绪胶囊
    moods = ['崩溃', '摆烂', '委屈', '没钱', '暴富', '开心']
    for i, mood in enumerate(moods):
        appear = clamp((local - 1.1 - i * 0.16) / 0.45)
        if appear <= 0:
            continue
        col = i % 3
        row = i // 3
        cx = 210 + col * 330
        cyy = 1622 + row * 104
        offset = (1 - back_out(appear)) * 40
        capsule(draw, cx, cyy + offset, mood, 42, active=(i == 0), alpha=int(255 * appear))


def scene_bake(canvas, t):
    """11.5-19s 出炉：贴纸弹入 + 配文打字 + 机制盖章"""
    local = t - 11.5
    # 贴纸暗底，避免和暖色背景糊在一起
    if clamp(local / 0.55) > 0.15:
        pad = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(pad).ellipse((W / 2 - 380, 400, W / 2 + 380, 1160), fill=(28, 11, 4, 150))
        pad = pad.filter(ImageFilter.GaussianBlur(90))
        canvas.paste(Image.alpha_composite(canvas.convert('RGBA'), pad).convert('RGB'), (0, 0))
    # 主贴纸
    p = clamp(local / 0.55)
    s = 470
    sc = lerp(0.5, 1.0, back_out(p)) if p > 0 else 0.0
    paste(canvas, sticker(STICKERS[0], s), W / 2, 780, alpha=clamp(p * 2), scale=sc,
          rotate=lerp(-12, 0, ease_out(p)))
    # 光晕
    if p > 0.2:
        halo = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        hd = ImageDraw.Draw(halo)
        hd.ellipse((W / 2 - 330, 450, W / 2 + 330, 1110), fill=(255, 150, 110, 46))
        for k in range(12):
            ang = local * 0.5 + k * (math.tau / 12)
            x2 = W / 2 + math.cos(ang) * 620
            y2 = 780 + math.sin(ang) * 620
            hd.polygon([(W / 2, 780), (x2 - 26, y2), (x2 + 26, y2)], fill=(255, 158, 118, 22))
        halo = halo.filter(ImageFilter.GaussianBlur(46))
        canvas.paste(Image.alpha_composite(canvas.convert('RGBA'), halo).convert('RGB'), (0, 0))

    draw = ImageDraw.Draw(canvas, 'RGBA')
    # 配文卡片（打字机）
    cap_p = clamp((local - 1.0) / 0.9)
    if cap_p > 0:
        text = '在忙，但没忙什么'
        shown = text[: max(1, int(len(text) * cap_p))] if cap_p < 1 else text
        box_w, box_h = 720, 150
        y0 = 1180
        draw.rounded_rectangle((W / 2 - box_w / 2, y0, W / 2 + box_w / 2, y0 + box_h), radius=32,
                               fill=(255, 249, 243, 246), outline=(255, 196, 168, 220), width=3)
        cap = text_layer(shown, 56, (38, 22, 18, 255))
        paste(canvas, cap, W / 2, y0 + box_h / 2)
    # 机制标签盖章
    stamp_p = clamp((local - 2.0) / 0.45)
    if stamp_p > 0:
        sc2 = lerp(1.8, 1.0, back_out(stamp_p))
        tag = text_layer('反差', 44, (255, 240, 230, 255))
        stamp = Image.new('RGBA', (tag.width + 60, tag.height + 28), (0, 0, 0, 0))
        ImageDraw.Draw(stamp).rounded_rectangle((0, 0, stamp.width - 1, stamp.height - 1), radius=24,
                                                fill=(232, 106, 44, 235))
        stamp.paste(tag, (30, 14), tag)
        paste(canvas, stamp, W / 2 + 250, 1150, alpha=clamp(stamp_p * 1.6), scale=sc2,
              rotate=lerp(-18, -8, ease_out(stamp_p)))
    # 标题
    head = '点出炉，三秒出片'
    hp = clamp((local - 2.4) / 0.6)
    if hp > 0:
        layer = glow_layer(head, 62, (255, 243, 233, int(255 * hp)), 18)
        paste(canvas, layer, W / 2, 300, alpha=hp)
    sub = text_layer('贴纸 + 配文 + 使用场景 + 梗的机制，一次给全', 36, (222, 178, 168, 235), False)
    sp = clamp((local - 2.7) / 0.6)
    if sp > 0:
        paste(canvas, sub, W / 2, 380, alpha=sp)
    # 底部三张候选款，填补留白
    for i in range(3):
        a = clamp((local - 2.9 - i * 0.12) / 0.5)
        if a <= 0:
            continue
        paste(canvas, sticker(STICKERS[1 + i], 190), W / 2 + (i - 1) * 230, 1700 + int((1 - ease_out(a)) * 50),
              alpha=a * 0.95, scale=lerp(0.9, 1.0, ease_out(a)), rotate=(i - 1) * 5)


def scene_library(canvas, t):
    """19-26s 80 款瀑布流 + 数字滚动"""
    local = t - 19.0
    cols = 3
    cell = 300
    gap = 26
    start_x = (W - (cols * cell + (cols - 1) * gap)) / 2
    tile = cell + gap
    for c in range(cols):
        speed = 340 + c * 120
        for row in range(9):
            idx = (row * 3 + c * 5) % len(STICKERS)
            y = (row * tile - local * speed + c * 140) % (9 * tile) - tile
            alpha = 0.35 + 0.65 * (1 - min(1.0, abs(y - 960) / 900))
            x = start_x + c * tile
            paste(canvas, sticker(STICKERS[idx], cell), x + cell / 2, y + cell / 2,
                  alpha=clamp(alpha, 0.25, 1.0), scale=0.92)
    # 中心暗幕，突出数字
    scrim = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(scrim).ellipse((-200, 520, W + 200, 1420), fill=(30, 13, 6, 225))
    scrim = scrim.filter(ImageFilter.GaussianBlur(120))
    canvas.paste(Image.alpha_composite(canvas.convert('RGBA'), scrim).convert('RGB'), (0, 0))

    draw = ImageDraw.Draw(canvas, 'RGBA')
    num_p = clamp(local / 1.6)
    value = int(80 * ease_out(num_p))
    layer = glow_layer(f'{value} 款', 150, (255, 150, 120, 255), 26)
    paste(canvas, layer, W / 2, 880, scale=lerp(1.12, 1.0, ease_out(num_p)))
    top = text_layer('设计稿库', 52, (255, 243, 233, 240), False)
    paste(canvas, top, W / 2, 1010)
    line_p = clamp((local - 0.8) / 0.5)
    if line_p > 0:
        w = int(300 * ease_out(line_p))
        draw.rectangle((W / 2 - w, 1060, W / 2 + w, 1064), fill=(255, 150, 120, 200))
    sub = text_layer('12 个聊天场景 · 每款都能复制配文与提示词', 34, (222, 178, 168, 230), False)
    paste(canvas, sub, W / 2, 1130, alpha=clamp((local - 1.0) / 0.6))


def scene_diy(canvas, t):
    """26-33s 自拍工坊：手机卡片右滑入 + 风格胶囊轮播 + 装饰飞入"""
    local = t - 26.0
    p = clamp(local / 0.8)
    img = shot('07-上传前注意事项.png', 520)
    img = img.crop((0, 0, img.width, int(img.height * 0.60)))
    cx = lerp(W + 240, W / 2, ease_out(p))
    card_panel(canvas, img, cx, 1075, 520, radius=44, alpha=ease_out(p), scale=lerp(0.92, 1.0, ease_out(p)),
               rotate=lerp(6, 0, ease_out(p)))
    styles = ['贴纸描边', '复古胶片', '黑白漫画', '奶油柔和', '水彩晕染', '霓虹夜色']
    draw = ImageDraw.Draw(canvas, 'RGBA')
    for i, name in enumerate(styles):
        appear = clamp((local - 0.9 - i * 0.12) / 0.4)
        if appear <= 0:
            continue
        active = (int(local * 2.2) % len(styles)) == i
        capsule(draw, 196 + (i % 3) * 344, 1712 + (i // 3) * 86, name, 34, active=active,
                alpha=int(255 * appear))
    head = '自拍也能同款'
    hp = clamp((local - 0.5) / 0.6)
    if hp > 0:
        paste(canvas, glow_layer(head, 78, (255, 243, 233, int(255 * hp)), 20), W / 2, 300, alpha=hp)
    sub = text_layer('8 种风格 · 5 种特效 · 12 款装饰，随手一搭就出片', 34, (222, 178, 168, 235), False)
    paste(canvas, sub, W / 2, 380, alpha=clamp((local - 0.8) / 0.6))


def scene_hot(canvas, t):
    """33-40s 热门 44 款：环形旋转 + 数字滚动"""
    local = t - 33.0
    cx, cy = W / 2, 1330
    radius = 355
    for i in range(8):
        ang = (i / 8) * math.tau + local * 0.55
        x = cx + math.cos(ang) * radius
        y = cy + math.sin(ang) * radius * 0.42
        depth = (math.sin(ang) + 1) / 2
        size = int(lerp(150, 235, depth))
        alpha = lerp(0.4, 0.95, depth)
        paste(canvas, sticker(STICKERS[i % len(STICKERS)], size), x, y, alpha=alpha, scale=1.0)
    # 环形下压暗场，保证文字始终压在最上层
    scrim = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(scrim).ellipse((-260, 240, W + 260, 1180), fill=(28, 12, 6, 215))
    scrim = scrim.filter(ImageFilter.GaussianBlur(120))
    canvas.paste(Image.alpha_composite(canvas.convert('RGBA'), scrim).convert('RGB'), (0, 0))
    num_p = clamp(local / 1.4)
    value = int(44 * ease_out(num_p))
    paste(canvas, glow_layer(f'{value} 款', 150, (255, 150, 120, 255), 28), cx, 700)
    paste(canvas, text_layer('热门梗图，实时上新', 48, (255, 243, 233, 245), False), cx, 830)
    names = '水豚噜噜 · 拉布布 · 奶龙 · lulu猪 · 美团袋鼠'
    paste(canvas, text_layer(names, 32, (222, 178, 168, 235), False), cx, 900,
          alpha=clamp((local - 0.9) / 0.6))
    head = '热点梗，第一时间有'
    hp = clamp((local - 1.2) / 0.6)
    if hp > 0:
        paste(canvas, glow_layer(head, 74, (255, 243, 233, int(255 * hp)), 20), cx, 300, alpha=hp)
def scene_save(canvas, t):
    """40-46s 存入成功：截图放大 + 涟漪 + 光斑"""
    local = t - 40.0
    p = clamp(local / 0.7)
    img = shot('06-存入抖音表情成功.png', 600)
    card_panel(canvas, img, W / 2, 1040, 600, radius=48, alpha=ease_out(p),
               scale=lerp(0.86, 1.02, ease_out(p)), rotate=lerp(3, 0, ease_out(p)))
    # 涟漪
    ripples = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ripples)
    for k in range(3):
        rr = ((local * 0.8 + k * 0.33) % 1)
        r = int(120 + rr * 520)
        a = int(90 * (1 - rr))
        rd.ellipse((W / 2 - r, 1040 - r, W / 2 + r, 1040 + r), outline=(255, 170, 130, a), width=6)
    ripples = ripples.filter(ImageFilter.GaussianBlur(2))
    canvas.paste(Image.alpha_composite(canvas.convert('RGBA'), ripples).convert('RGB'), (0, 0))
    head = '一键存入抖音表情'
    hp = clamp((local - 0.6) / 0.6)
    if hp > 0:
        paste(canvas, glow_layer(head, 80, (255, 243, 233, int(255 * hp)), 20), W / 2, 300, alpha=hp)
    sub = text_layer('存进相册 · 复制配文 · 两步就能发', 36, (222, 178, 168, 235), False)
    paste(canvas, sub, W / 2, 386, alpha=clamp((local - 0.9) / 0.6))


def scene_outro(canvas, t):
    """46-50s 收尾：logo + slogan + 星光收束"""
    local = t - 46.0
    p = clamp(local / 0.8)
    title = '表情包工厂'
    layer = glow_layer(title, 108, (255, 243, 233, 255), 26)
    paste(canvas, layer, W / 2, 880, alpha=ease_out(p), scale=lerp(0.94, 1.0, ease_out(p)))
    # 副线：暖色下划线 + 呼吸光
    line_p = clamp((local - 0.9) / 0.6)
    if line_p > 0:
        lw = int(280 * ease_out(line_p))
        ImageDraw.Draw(canvas, 'RGBA').rounded_rectangle(
            (W / 2 - lw, 936, W / 2 + lw, 942), radius=3, fill=(255, 150, 120, 210))
    p2 = clamp((local - 0.5) / 0.7)
    if p2 > 0:
        paste(canvas, text_layer('你的情绪，值得一张表情包', 46, (255, 190, 165, 235), False),
              W / 2, 1000, alpha=ease_out(p2))
    p3 = clamp((local - 1.2) / 0.8)
    if p3 > 0:
        paste(canvas, text_layer('抖音兴趣卡 · 表情包工厂', 32, (200, 158, 150, 200), False),
              W / 2, 1090, alpha=ease_out(p3))
    # 收束光
    fade = clamp((local - 3.5) / 1.1)
    if fade > 0:
        black = Image.new('RGBA', (W, H), (14, 5, 2, int(255 * fade)))
        canvas.paste(Image.alpha_composite(canvas.convert('RGBA'), black).convert('RGB'), (0, 0))


SCENES = [
    (0.0, 4.8, scene_intro),
    (4.8, 11.5, scene_card),
    (11.5, 19.0, scene_bake),
    (19.0, 26.0, scene_library),
    (26.0, 33.0, scene_diy),
    (33.0, 40.0, scene_hot),
    (40.0, 46.0, scene_save),
    (46.0, 50.0, scene_outro),
]


@lru_cache(maxsize=1)
def center_scrim():
    scrim = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(scrim).ellipse((-160, 120, W + 160, H - 120), fill=(26, 10, 4, 96))
    return scrim.filter(ImageFilter.GaussianBlur(160))


def render_frame(t, frame_index):
    canvas = background().convert('RGBA')
    canvas = Image.alpha_composite(canvas, center_scrim())
    for start, end, fn in SCENES:
        if start <= t < end:
            fn(canvas, t)
            break
    canvas = sparkles(canvas, t, seed=int(t * 3))
    canvas = vignette(canvas)
    out = grain(canvas, frame_index)
    return out


def main():
    os.makedirs(FRAMES, exist_ok=True)
    for i in range(TOTAL):
        t = i / FPS
        frame = render_frame(t, i)
        frame.save(os.path.join(FRAMES, f'f{i:05d}.jpg'), quality=92, subsampling=2)
        if i % 60 == 0:
            print(f'frame {i}/{TOTAL} t={t:.1f}', flush=True)
    print('done', TOTAL)


if __name__ == '__main__':
    main()
