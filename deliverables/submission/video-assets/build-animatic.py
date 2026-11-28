import os, glob, shutil
from PIL import Image, ImageDraw, ImageFont

base = r'E:\dsh_hacker\tiktok\emoji-factory-latest\submission\video-assets'
raw = os.path.join(base, 'raw')
stills = os.path.join(base, 'stills')
os.makedirs(stills, exist_ok=True)

# 清掉上一轮的旧命名，避免混入
for f in glob.glob(os.path.join(stills, '*.png')):
    os.remove(f)

# 剪辑用的统一序列：(源文件, 目标名, 是否卡面裁切)
plan = [
    ('S01.png',                'S01-兴趣卡-选情绪.png',         True),
    ('S02.png',                'S02-兴趣卡-选中崩溃.png',       True),
    ('S03b.png',               'S03-兴趣卡-出炉结果.png',       True),
    ('S04b.png',               'S04-兴趣卡-换配文.png',         True),
    ('S05b.png',               'S05-兴趣卡-换一款.png',         True),
    ('S06-landing-home.png',   'S06-落地页首页.png',            False),
    ('S17-designs.png',        'S07-设计稿库.png',              False),
    ('S18-prompt.png',         'S08-设计稿库-提示词展开.png',   False),
    ('S19-inspire.png',        'S09-AI灵感工坊-生成结果.png',   False),
    ('S11-diy-style.png',      'S10-自拍工坊-风格特效.png',     False),
    ('S12a-emoji-pending.png', 'S11-自拍工坊-存入表情成功.png', False),
    ('S13-hot.png',            'S12-热门表情包.png',            False),
    ('S14-hot-saved.png',      'S13-热门-存表情中.png',         False),
    ('S16-pet.png',            'S14-宠物噜噜.png',              False),
    ('S09b.png',               'X1-隐私授权-剪贴板.png',        False),
]

TARGET = (750, 1624)
for src_name, dst_name, crop in plan:
    path = os.path.join(raw, src_name) if os.path.exists(os.path.join(raw, src_name)) else os.path.join(
        r'E:\dsh_hacker\tiktok\emoji-factory-latest\.dycard\artifacts\browser\default', src_name)
    img = Image.open(path).convert('RGB')
    if crop and img.width == 750:
        img = img.crop((0, 0, 375, min(812, img.height)))
    if img.size != TARGET:
        img = img.resize(TARGET, Image.LANCZOS)
    img.save(os.path.join(stills, dst_name))
    print(dst_name, img.size)

# ===== 分镜动画（animatic）：720x1280 / 20fps / 约 1'45" =====
frames_dir = os.path.join(base, 'frames')
shutil.rmtree(frames_dir, ignore_errors=True)
os.makedirs(frames_dir, exist_ok=True)

FONT = r'C:\Windows\Fonts\msyhbd.ttc'
f_cap = ImageFont.truetype(FONT, 34)
f_small = ImageFont.truetype(FONT, 22)
f_title = ImageFont.truetype(FONT, 58)
f_sub = ImageFont.truetype(FONT, 26)

W, H = 720, 1280
FPS = 20

story = [
    ('S01-兴趣卡-选情绪.png',          6.0, '在抖音刷到这张卡'),
    ('S02-兴趣卡-选中崩溃.png',        5.0, '选一个心情'),
    ('S03-兴趣卡-出炉结果.png',        8.0, '点出炉，成品立刻出来'),
    ('S04-兴趣卡-换配文.png',          5.0, '不满意就换配文'),
    ('S05-兴趣卡-换一款.png',          5.0, '或者换一款'),
    ('S06-落地页首页.png',             8.0, '进厂逛一圈'),
    ('S07-设计稿库.png',               8.0, '80 款设计稿随便抄'),
    ('S08-设计稿库-提示词展开.png',    7.0, '配文和提示词一键复制'),
    ('S09-AI灵感工坊-生成结果.png',    8.0, '说一句话，AI 出新款'),
    ('S10-自拍工坊-风格特效.png',      8.0, '自拍选风格加特效'),
    ('S11-自拍工坊-存入表情成功.png',  9.0, '一键存入抖音表情'),
    ('S12-热门表情包.png',             8.0, '44 款热门梗图一键存'),
    ('S13-热门-存表情中.png',          4.0, '隐私授权后继续执行'),
    ('S14-宠物噜噜.png',               8.0, '水豚噜噜随时答疑'),
]

cache = {}
for name, _, _ in story:
    img = Image.open(os.path.join(stills, name)).convert('RGB')
    cache[name] = img


def cover(img, zoom):
    """按 cover 铺满 720x1280，zoom>1 时缓慢推近"""
    scale = max(W / img.width, H / img.height) * zoom
    nw, nh = int(img.width * scale), int(img.height * scale)
    resized = img.resize((nw, nh), Image.LANCZOS)
    left = (nw - W) // 2
    top = (nh - H) // 2
    return resized.crop((left, top, left + W, top + H))


def draw_caption(frame, idx, total, text):
    bar = Image.new('RGBA', (W, 132), (0, 0, 0, 0))
    d = ImageDraw.Draw(bar)
    d.rectangle((0, 0, W, 132), fill=(0, 0, 0, 128))
    d.text((36, 30), text, font=f_cap, fill=(255, 255, 255, 255))
    d.text((W - 120, 90), f'{idx:02d}/{total:02d}', font=f_small, fill=(255, 255, 255, 170))
    frame.paste(bar, (0, H - 132), bar)


def draw_title(frame, title, sub):
    d = ImageDraw.Draw(frame)
    d.rectangle((0, 0, W, H), fill=(18, 14, 10, 190))
    tw = d.textlength(title, font=f_title)
    d.text(((W - tw) / 2, H / 2 - 120), title, font=f_title, fill=(255, 255, 255, 255))
    sw = d.textlength(sub, font=f_sub)
    d.text(((W - sw) / 2, H / 2 - 30), sub, font=f_sub, fill=(255, 214, 150, 255))


n = 0
# 片头 3s
typo = Image.new('RGB', (W, H), (24, 18, 12))
draw_title(typo, '表情包工厂', '选心情 → 出炉 → 存入抖音表情')
for _ in range(int(3.0 * FPS)):
    typo.save(os.path.join(frames_dir, f'f{n:05d}.jpg'), quality=88)
    n += 1

total = len(story)
for idx, (name, dur, cap) in enumerate(story, start=1):
    img = cache[name]
    count = int(dur * FPS)
    for i in range(count):
        zoom = 1.0 + 0.05 * (i / max(1, count - 1))
        frame = cover(img, zoom)
        draw_caption(frame, idx, total, cap)
        frame.save(os.path.join(frames_dir, f'f{n:05d}.jpg'), quality=88)
        n += 1

# 片尾 4s
end = Image.new('RGB', (W, H), (24, 18, 12))
draw_title(end, '表情包工厂', '选心情一键出炉 · 自拍同款 · 一键存入抖音表情')
for _ in range(int(4.0 * FPS)):
    end.save(os.path.join(frames_dir, f'f{n:05d}.jpg'), quality=88)
    n += 1

print('frames', n, 'duration', round(n / FPS, 1), 's')
