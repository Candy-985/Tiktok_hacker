import re

path = r'E:\dsh_hacker\tiktok\promo\render_promo.py'
src = open(path, encoding='utf-8').read()

# 1) 主题色
src = re.sub(r"BG_TOP = \([^)]*\)", "BG_TOP = (34, 15, 8)", src)
src = re.sub(r"BG_BOT = \([^)]*\)", "BG_BOT = (92, 43, 18)", src)
src = re.sub(r"PEACH = \([^)]*\)", "PEACH = (255, 158, 82)", src)
src = re.sub(r"PEACH_SOFT = \([^)]*\)", "PEACH_SOFT = (255, 199, 145)", src)
src = re.sub(r"CREAM = \([^)]*\)", "CREAM = (255, 247, 235)", src)
src = re.sub(r"MUTED = \([^)]*\)", "MUTED = (233, 193, 158)", src)

# 2) 背景函数整体替换
new_bg = '''def background():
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
                   fill=(rnd_b.randint(30, 66), rnd_b.randint(16, 36), 6))
    bokeh = bokeh.filter(ImageFilter.GaussianBlur(36))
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


'''

start = src.index('def background():')
end = src.index('@lru_cache(maxsize=64)\ndef text_layer')
src = src[:start] + new_bg + src[end:]

open(path, 'w', encoding='utf-8').write(src)
print('patched background + palette')
