"""宣传片 v2：17 个镜头 / 更快节奏 / 补齐全部玩法。

复用 render_promo.py 的底板与合成工具，重写时间轴与新增玩法镜头：
AI 灵感工坊、斗图军师、盲盒扭蛋、动态表情、宠物噜噜、工厂电台、今日限定、图鉴、内容安全。
"""
import math
import os

from PIL import Image, ImageDraw, ImageFilter

import render_promo as base

W, H, FPS = base.W, base.H, base.FPS
PEACH, CREAM, MUTED = base.PEACH, base.CREAM, base.MUTED
FONT_BOLD = base.FONT_BOLD
font = base.font
text_layer = base.text_layer
glow_layer = base.glow_layer
paste = base.paste
card_panel = base.card_panel
capsule = base.capsule
sticker = base.sticker
sparkles = base.sparkles
vignette = base.vignette
grain = base.grain
light_sweep = base.light_sweep
clamp, ease_out, back_out, lerp = base.clamp, base.ease_out, base.back_out, base.lerp
STICKERS = base.STICKERS
ASSETS = base.ASSETS

FRAMES = os.path.join(base.ROOT, 'frames2')

SHOT_DIRS = [os.path.join(base.ROOT, 'assets'), base.SHOTS, base.SHOTS2]


def shot2(name, width):
    for d in SHOT_DIRS:
        path = os.path.join(d, name)
        if os.path.exists(path):
            img = Image.open(path).convert('RGB')
            ratio = width / img.width
            return img.resize((width, int(img.height * ratio)), Image.LANCZOS)
    raise FileNotFoundError(name)


def feature(canvas, local, dur, shot_name, title, sub, badge=None, crop=1.0, card_w=520, cy=1020,
            from_right=True):
    """通用玩法镜头：卡片滑入 + 标题划入 + 徽标弹入"""
    p = clamp(local / min(0.5, dur * 0.4))
    img = shot2(shot_name, card_w)
    if crop < 1.0:
        img = img.crop((0, 0, img.width, int(img.height * crop)))
    cx = lerp(W + 260, W / 2, ease_out(p)) if from_right else lerp(-260, W / 2, ease_out(p))
    card_panel(canvas, img, cx, cy, card_w, radius=42, alpha=ease_out(p),
               scale=lerp(0.94, 1.0, ease_out(p)), rotate=lerp(4 if from_right else -4, 0, ease_out(p)))
    # 标题：从左侧划入
    tp = clamp((local - 0.05) / 0.4)
    if tp > 0:
        layer = glow_layer(title, 66, (255, 247, 235, int(255 * tp)), 18)
        paste(canvas, layer, W / 2 + (1 - ease_out(tp)) * 60, 226, alpha=tp)
    sp = clamp((local - 0.22) / 0.4)
    if sp > 0:
        paste(canvas, text_layer(sub, 34, (255, 214, 170, 240), False), W / 2, 300, alpha=sp)
    if badge:
        bp = clamp((local - 0.35) / 0.35)
        if bp > 0:
            sc = lerp(1.6, 1.0, back_out(bp))
            tag = text_layer(badge, 36, (40, 18, 12, 255))
            stamp = Image.new('RGBA', (tag.width + 52, tag.height + 22), (0, 0, 0, 0))
            ImageDraw.Draw(stamp).rounded_rectangle(
                (0, 0, stamp.width - 1, stamp.height - 1), radius=20, fill=(255, 168, 74, 245))
            stamp.paste(tag, (26, 11), tag)
            paste(canvas, stamp, W / 2 + 250, 360, alpha=clamp(bp * 1.8), scale=sc, rotate=-7)
    # 轻扫光
    swept = light_sweep(canvas, clamp((local - 0.1) / max(0.6, dur * 0.6)))
    canvas.paste(swept.convert('RGB'), (0, 0))


# ---------------- 镜头 ----------------
def s_intro(canvas, t):
    draw = ImageDraw.Draw(canvas, 'RGBA')
    chars = '表情包工厂'
    size = 132
    widths = [draw.textlength(c, font=font(size, True)) for c in chars]
    total = sum(widths)
    x = (W - total) / 2
    for i, ch in enumerate(chars):
        p = clamp((t - 0.12 - i * 0.075) / 0.4)
        if p > 0:
            layer = glow_layer(ch, size, (255, 247, 235, int(255 * p)), 22)
            paste(canvas, layer, x + widths[i] / 2, 800 + int((1 - ease_out(p)) * 80))
        x += widths[i]
    p2 = clamp((t - 0.7) / 0.4)
    if p2 > 0:
        paste(canvas, text_layer('一个信息流里的表情包工厂', 46, (255, 199, 145, 235), False),
              W / 2, 950, alpha=ease_out(p2))
    p3 = clamp((t - 1.0) / 0.4)
    if p3 > 0:
        w = int(260 * ease_out(p3))
        draw.rectangle((W / 2 - w, 1012, W / 2 + w, 1017), fill=(255, 158, 82, 225))
    # 四个关键词快速掠过
    words = ['选情绪', '一键出炉', '自拍同款', '存进表情库']
    for i, w in enumerate(words):
        q = clamp((t - 1.35 - i * 0.13) / 0.3)
        if q > 0:
            capsule(draw, 200 + (i % 2) * 460, 1140 + (i // 2) * 96, w, 34, active=(i == 1), alpha=int(240 * q))


def s_card(canvas, t):
    p = clamp(t / 0.45)
    img = shot2('01-兴趣卡-选情绪.png', 520)
    card_panel(canvas, img, W / 2, lerp(1180, 1010, ease_out(p)), 520, radius=44,
               alpha=ease_out(p), scale=lerp(0.9, 1.0, ease_out(p)), rotate=lerp(-5, 0, ease_out(p)))
    swept = light_sweep(canvas, clamp((t - 0.2) / 0.9))
    canvas.paste(swept.convert('RGB'), (0, 0))
    draw = ImageDraw.Draw(canvas, 'RGBA')
    tp = clamp((t - 0.1) / 0.35)
    if tp > 0:
        paste(canvas, glow_layer('卡上直接玩', 72, (255, 247, 235, int(255 * tp)), 18), W / 2, 196)
    for i, mood in enumerate(['崩溃', '摆烂', '委屈', '没钱', '暴富', '开心']):
        a = clamp((t - 0.35 - i * 0.1) / 0.28)
        if a > 0:
            capsule(draw, 196 + (i % 3) * 344, 1608 + (i // 3) * 96, mood, 36, active=(i == 0), alpha=int(255 * a))


def s_bake(canvas, t):
    p = clamp(t / 0.4)
    pad = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(pad).ellipse((W / 2 - 380, 420, W / 2 + 380, 1180), fill=(28, 11, 4, 150))
    pad = pad.filter(ImageFilter.GaussianBlur(90))
    canvas.paste(Image.alpha_composite(canvas.convert('RGBA'), pad).convert('RGB'), (0, 0))
    halo = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    hd = ImageDraw.Draw(halo)
    for k in range(12):
        ang = t * 0.9 + k * (math.tau / 12)
        hd.polygon([(W / 2, 800), (W / 2 + math.cos(ang) * 620 - 24, 800 + math.sin(ang) * 620),
                    (W / 2 + math.cos(ang) * 620 + 24, 800 + math.sin(ang) * 620)], fill=(255, 168, 110, 20))
    halo = halo.filter(ImageFilter.GaussianBlur(42))
    canvas.paste(Image.alpha_composite(canvas.convert('RGBA'), halo).convert('RGB'), (0, 0))
    paste(canvas, sticker(STICKERS[0], 430), W / 2, 800, alpha=clamp(p * 2), scale=lerp(0.55, 1.0, back_out(p)),
          rotate=lerp(-10, 0, ease_out(p)))
    draw = ImageDraw.Draw(canvas, 'RGBA')
    cp = clamp((t - 0.55) / 0.6)
    if cp > 0:
        text = '在忙，但没忙什么'
        shown = text[: max(1, int(len(text) * cp))] if cp < 1 else text
        draw.rounded_rectangle((W / 2 - 350, 1180, W / 2 + 350, 1320), radius=30,
                               fill=(255, 250, 244, 246), outline=(255, 196, 168, 220), width=3)
        paste(canvas, text_layer(shown, 52, (36, 20, 14, 255)), W / 2, 1250)
    sp = clamp((t - 1.15) / 0.3)
    if sp > 0:
        tag = text_layer('反差', 40, (255, 240, 230, 255))
        stamp = Image.new('RGBA', (tag.width + 54, tag.height + 24), (0, 0, 0, 0))
        ImageDraw.Draw(stamp).rounded_rectangle((0, 0, stamp.width - 1, stamp.height - 1), radius=22,
                                                fill=(232, 106, 44, 238))
        stamp.paste(tag, (27, 12), tag)
        paste(canvas, stamp, W / 2 + 240, 1150, alpha=clamp(sp * 1.8), scale=lerp(1.7, 1.0, back_out(sp)),
              rotate=-8)
    tp = clamp((t - 0.15) / 0.35)
    if tp > 0:
        paste(canvas, glow_layer('点出炉，三秒出片', 62, (255, 247, 235, int(255 * tp)), 18), W / 2, 232)
        paste(canvas, text_layer('贴纸 + 配文 + 场景 + 机制', 32, (255, 214, 170, 240), False), W / 2, 300, alpha=tp)


def s_library(canvas, t):
    cols, cell, gap = 3, 300, 26
    tile = cell + gap
    start_x = (W - (cols * cell + (cols - 1) * gap)) / 2
    for c in range(cols):
        for row in range(9):
            idx = (row * 3 + c * 5) % len(STICKERS)
            y = (row * tile - t * (620 + c * 150) + c * 140) % (9 * tile) - tile
            alpha = 0.35 + 0.65 * (1 - min(1.0, abs(y - 960) / 900))
            paste(canvas, sticker(STICKERS[idx], cell), start_x + c * tile + cell / 2, y + cell / 2,
                  alpha=clamp(alpha, 0.25, 1.0), scale=0.92)
    scrim = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(scrim).ellipse((-200, 520, W + 200, 1420), fill=(30, 13, 6, 225))
    scrim = scrim.filter(ImageFilter.GaussianBlur(120))
    canvas.paste(Image.alpha_composite(canvas.convert('RGBA'), scrim).convert('RGB'), (0, 0))
    num = int(80 * ease_out(clamp(t / 0.9)))
    paste(canvas, glow_layer(f'{num} 款', 148, (255, 158, 82, 255), 26), W / 2, 880)
    paste(canvas, text_layer('设计稿库', 50, (255, 247, 235, 240), False), W / 2, 1005)
    paste(canvas, text_layer('12 个聊天场景 · 配文与提示词都能复制', 32, (255, 214, 170, 235), False),
          W / 2, 1080, alpha=clamp((t - 0.5) / 0.4))


def s_inspire(canvas, t):
    feature(canvas, t, 3.2, '05-AI灵感工坊.png', 'AI 灵感工坊', '一句话，现场生成两款新梗',
            badge='AI 生成', crop=0.75, card_w=500, cy=1035)
    # 两颗“生成中”光点在卡片上掠过
    for i in range(2):
        q = clamp((t - 0.4 - i * 0.35) / 0.5)
        if q > 0:
            gx = lerp(W * 0.2, W * 0.8, q)
            dot = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            ImageDraw.Draw(dot).ellipse((gx - 90, 900 - 90, gx + 90, 900 + 90), fill=(255, 190, 120, 60))
            dot = dot.filter(ImageFilter.GaussianBlur(30))
            canvas.paste(Image.alpha_composite(canvas.convert('RGBA'), dot).convert('RGB'), (0, 0))


def s_battle(canvas, t):
    feature(canvas, t, 3.0, 'shot-battle.png', '斗图军师', '对方一句话，军师排三连', badge='三连出招',
            crop=0.8, card_w=500, cy=1035)
    # 三张“牌”依次翻入
    for i in range(3):
        a = clamp((t - 0.55 - i * 0.18) / 0.3)
        if a <= 0:
            continue
        cx = 250 + i * 290
        paste(canvas, sticker(STICKERS[(i * 3 + 1) % len(STICKERS)], 170), cx, 1620 + (1 - ease_out(a)) * 80,
              alpha=a, scale=lerp(0.8, 1.0, ease_out(a)), rotate=(i - 1) * 6)


def s_diy(canvas, t):
    feature(canvas, t, 2.8, '07-上传前注意事项.png', '自拍表情工坊', '8 风格 · 5 特效 · 12 装饰',
            badge='自拍同款', crop=0.58, card_w=500, cy=1010, from_right=False)
    draw = ImageDraw.Draw(canvas, 'RGBA')
    for i, name in enumerate(['霓虹夜色', '复古胶片', '黑白漫画']):
        a = clamp((t - 0.5 - i * 0.12) / 0.3)
        if a > 0:
            capsule(draw, 200 + i * 340, 1680, name, 32, active=(i == 0), alpha=int(240 * a))


def s_gacha(canvas, t):
    feature(canvas, t, 2.6, 'shot-gacha.png', '盲盒扭蛋机', '每天一款今日限定，跨天累积图鉴',
            badge='80 款图鉴', crop=0.85, card_w=520, cy=1020)

def s_dynamic(canvas, t):
    feature(canvas, t, 2.4, 'shot-dynamic.png', '动态表情包', '16 支会动的，才好斗图', badge='会动',
            crop=0.8, card_w=500, cy=1030)
    # 竖向“运动线”提示
    lines = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ld = ImageDraw.Draw(lines)
    for k in range(9):
        x = 120 + k * 105 + (t * 220) % 105
        ld.line([(x, 1180), (x, 1180 - 40 - (k % 3) * 26)], fill=(255, 200, 150, 90), width=5)
    lines = lines.filter(ImageFilter.GaussianBlur(1.5))
    canvas.paste(Image.alpha_composite(canvas.convert('RGBA'), lines).convert('RGB'), (0, 0))


def s_hot(canvas, t):
    cx, cy, radius = W / 2, 1150, 330
    for i in range(8):
        ang = (i / 8) * math.tau + t * 1.1
        x = cx + math.cos(ang) * radius
        y = cy + math.sin(ang) * radius * 0.42
        depth = (math.sin(ang) + 1) / 2
        paste(canvas, sticker(STICKERS[i % len(STICKERS)], int(lerp(140, 220, depth))), x, y,
              alpha=lerp(0.4, 0.95, depth))
    scrim = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(scrim).ellipse((-260, 300, W + 260, 1120), fill=(28, 12, 6, 218))
    scrim = scrim.filter(ImageFilter.GaussianBlur(120))
    canvas.paste(Image.alpha_composite(canvas.convert('RGBA'), scrim).convert('RGB'), (0, 0))
    num = int(44 * ease_out(clamp(t / 0.8)))
    paste(canvas, glow_layer(f'{num} 款', 146, (255, 158, 82, 255), 26), cx, 720)
    paste(canvas, text_layer('热门梗图，实时上新', 46, (255, 247, 235, 245), False), cx, 845)
    paste(canvas, text_layer('水豚噜噜 · 拉布布 · 奶龙 · 美团袋鼠', 30, (255, 214, 170, 235), False), cx, 908,
          alpha=clamp((t - 0.5) / 0.4))


def s_pet(canvas, t):
    feature(canvas, t, 2.6, '08-宠物噜噜.png', 'AI 宠物噜噜', '按页面给配方，聊着聊着就做出来了',
            badge='随时待命', crop=0.85, card_w=500, cy=1040)
    # 聊天气泡依次冒出
    bubbles = ['试试「霓虹夜色」', '再加点装饰？', '这梗可以！']
    draw = ImageDraw.Draw(canvas, 'RGBA')
    for i, text in enumerate(bubbles):
        a = clamp((t - 0.45 - i * 0.28) / 0.3)
        if a <= 0:
            continue
        y = 1330 + i * 96
        w = 470
        draw.rounded_rectangle((W / 2 - w / 2, y, W / 2 + w / 2, y + 78), radius=26,
                               fill=(255, 250, 244, int(240 * a)))
        paste(canvas, text_layer(text, 32, (60, 32, 22, int(255 * a))), W / 2, y + 39, alpha=a)


def s_fm(canvas, t):
    # 电台：无截图，纯图形 + 声波
    draw = ImageDraw.Draw(canvas, 'RGBA')
    tp = clamp(t / 0.35)
    if tp > 0:
        paste(canvas, glow_layer('工厂电台', 84, (255, 247, 235, int(255 * tp)), 22), W / 2, 720)
        paste(canvas, text_layer('边做表情包边听，可随时关掉', 36, (255, 214, 170, 240), False), W / 2, 812,
              alpha=tp)
    bars = 41
    for i in range(bars):
        phase = math.sin(t * 6 + i * 0.55)
        hh = 40 + abs(phase) * 150
        x = W / 2 - (bars * 20) / 2 + i * 20
        a = int(120 + abs(phase) * 120)
        draw.rounded_rectangle((x, 980 - hh / 2, x + 10, 980 + hh / 2), radius=5,
                               fill=(255, int(170 * (1 if phase > 0 else 0.7)), 110, int(min(235, a))))
    # 音符飘出
    for i in range(3):
        q = (t * 0.7 + i * 0.33) % 1
        paste(canvas, text_layer('♪', 54, (255, 210, 160, int(220 * (1 - q))), False),
              W / 2 + 300 * math.sin(q * 6) * 0.4, 780 - q * 220, alpha=1 - q)


def s_today(canvas, t):
    # 今日限定：卡片局部 + 日期戳
    p = clamp(t / 0.4)
    img = shot2('01-兴趣卡-选情绪.png', 500)
    img = img.crop((0, 120, img.width, int(img.height * 0.62)))
    card_panel(canvas, img, W / 2, lerp(1120, 1000, ease_out(p)), 500, radius=44, alpha=ease_out(p),
               scale=lerp(0.92, 1.0, ease_out(p)))
    draw = ImageDraw.Draw(canvas, 'RGBA')
    paste(canvas, glow_layer('今日限定', 72, (255, 247, 235, 255), 18), W / 2, 226)
    paste(canvas, text_layer('卡与页面同一套算法，同一天同一款', 32, (255, 214, 170, 240), False), W / 2, 296,
          alpha=clamp((t - 0.2) / 0.3))
    q = clamp((t - 0.5) / 0.3)
    if q > 0:
        draw.rounded_rectangle((W / 2 - 150, 1420, W / 2 + 150, 1500), radius=22,
                               fill=(255, 168, 74, int(245 * q)))
        paste(canvas, text_layer('每日 1 款', 36, (40, 18, 12, int(255 * q))), W / 2, 1460, alpha=q)


def s_atlas(canvas, t):
    feature(canvas, t, 2.4, 'shot-gacha.png', '扭蛋图鉴', '收集进度实时累积', badge='0/80 →',
            crop=0.55, card_w=520, cy=1040)
    num = int(80 * ease_out(clamp((t - 0.3) / 0.9)))
    paste(canvas, glow_layer(f'{num}/80', 110, (255, 158, 82, 255), 22), W / 2, 1660)


def s_save(canvas, t):
    p = clamp(t / 0.45)
    img = shot2('06-存入抖音表情成功.png', 560)
    card_panel(canvas, img, W / 2, lerp(1120, 1000, ease_out(p)), 560, radius=46, alpha=ease_out(p),
               scale=lerp(0.88, 1.02, ease_out(p)))
    rip = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rip)
    for k in range(3):
        rr = ((t * 0.9 + k * 0.33) % 1)
        r = int(120 + rr * 520)
        rd.ellipse((W / 2 - r, 1000 - r, W / 2 + r, 1000 + r), outline=(255, 178, 120, int(85 * (1 - rr))), width=6)
    rip = rip.filter(ImageFilter.GaussianBlur(2))
    canvas.paste(Image.alpha_composite(canvas.convert('RGBA'), rip).convert('RGB'), (0, 0))
    paste(canvas, glow_layer('一键存入抖音表情', 74, (255, 247, 235, 255), 20), W / 2, 232)
    paste(canvas, text_layer('存相册 · 复制配文 · 两步发出去', 34, (255, 214, 170, 240), False), W / 2, 306,
          alpha=clamp((t - 0.2) / 0.3))


def s_privacy(canvas, t):
    feature(canvas, t, 2.4, '07-上传前注意事项.png', '内容安全', '上传前自动检测，风险图不展示',
            badge='平台接口', crop=0.42, card_w=500, cy=1000)
    draw = ImageDraw.Draw(canvas, 'RGBA')
    q = clamp((t - 0.45) / 0.35)
    if q > 0:
        box_w = 620
        draw.rounded_rectangle((W / 2 - box_w / 2, 1560, W / 2 + box_w / 2, 1690), radius=24,
                               fill=(255, 90, 60, int(40 * q)), outline=(255, 150, 120, int(230 * q)), width=3)
        paste(canvas, text_layer('图片存在风险，请重新上传', 34, (255, 214, 200, int(255 * q))), W / 2, 1625, alpha=q)


def s_outro(canvas, t):
    p = clamp(t / 0.5)
    if p > 0:
        paste(canvas, glow_layer('表情包工厂', 104, (255, 247, 235, 255), 24), W / 2, 700,
              scale=lerp(0.95, 1.0, ease_out(p)))
    q = clamp((t - 0.25) / 0.4)
    if q > 0:
        w = int(260 * ease_out(q))
        ImageDraw.Draw(canvas, 'RGBA').rounded_rectangle((W / 2 - w, 780, W / 2 + w, 785), radius=3,
                                                        fill=(255, 158, 82, 210))
    r = clamp((t - 0.35) / 0.4)
    if r > 0:
        paste(canvas, text_layer('选一个情绪，三秒出片', 44, (255, 199, 145, 235), False), W / 2, 862, alpha=r)
    draw = ImageDraw.Draw(canvas, 'RGBA')
    feats = ['设计稿库 80 款', 'AI 灵感工坊', '斗图军师', '自拍工坊', '扭蛋图鉴', '宠物噜噜']
    for i, f in enumerate(feats):
        a = clamp((t - 0.7 - i * 0.09) / 0.3)
        if a > 0:
            capsule(draw, 210 + (i % 3) * 330, 1010 + (i // 3) * 92, f, 28, active=(i == 0), alpha=int(235 * a))
    z = clamp((t - 1.5) / 0.4)
    if z > 0:
        paste(canvas, text_layer('抖音兴趣卡 · 表情包工厂', 32, (230, 190, 160, 210), False), W / 2, 1250, alpha=z)
    fade = clamp((t - 2.6) / 0.9)
    if fade > 0:
        black = Image.new('RGBA', (W, H), (14, 5, 2, int(255 * fade)))
        canvas.paste(Image.alpha_composite(canvas.convert('RGBA'), black).convert('RGB'), (0, 0))


SCENES = [
    (0.0, 2.6, s_intro),
    (2.6, 5.8, s_card),
    (5.8, 9.2, s_bake),
    (9.2, 12.0, s_library),
    (12.0, 15.2, s_inspire),
    (15.2, 18.2, s_battle),
    (18.2, 21.0, s_diy),
    (21.0, 23.6, s_gacha),
    (23.6, 26.0, s_dynamic),
    (26.0, 28.6, s_hot),
    (28.6, 31.2, s_pet),
    (31.2, 33.4, s_fm),
    (33.4, 36.0, s_today),
    (36.0, 38.4, s_atlas),
    (38.4, 41.4, s_save),
    (41.4, 43.8, s_privacy),
    (43.8, 50.0, s_outro),
]

TOTAL = int(50.0 * FPS)


def render_frame(t, frame_index):
    canvas = base.background().convert('RGBA')
    canvas = Image.alpha_composite(canvas, base.center_scrim())
    for start, end, fn in SCENES:
        if start <= t < end:
            fn(canvas, t - start)
            break
    canvas = sparkles(canvas, t, seed=int(t * 4))
    canvas = vignette(canvas)
    return grain(canvas, frame_index)


def main():
    os.makedirs(FRAMES, exist_ok=True)
    for i in range(TOTAL):
        t = i / FPS
        render_frame(t, i).save(os.path.join(FRAMES, f'f{i:05d}.jpg'), quality=92, subsampling=2)
        if i % 100 == 0:
            print(f'frame {i}/{TOTAL}', flush=True)
    print('done', TOTAL)


if __name__ == '__main__':
    main()
