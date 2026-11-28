import os
from PIL import Image, ImageFilter

src = r'E:\dsh_hacker\tiktok\emoji-factory-latest\.dycard\artifacts\browser\default'
out = r'E:\dsh_hacker\tiktok\emoji-factory-latest\submission\video-assets\stills'
os.makedirs(out, exist_ok=True)

# 目标：统一成 750x1624（手机竖屏 9:19.5），便于剪辑统一缩放
TARGET = (750, 1624)

# 素材表：(源文件名, 输出名, 是否裁掉右半白边)
plan = [
    ('S01.png',                    'S01-兴趣卡-选情绪.png',        True),
    ('S02.png',                    'S02-兴趣卡-选中崩溃.png',      True),
    ('S03b.png',                   'S03-兴趣卡-出炉结果.png',      True),
    ('S04b.png',                   'S04-兴趣卡-换配文.png',        True),
    ('S05b.png',                   'S05-兴趣卡-换一款.png',        True),
    ('S06-landing-home.png',       'S06-落地页首页.png',           False),
    ('S17-designs.png',            'S07-设计稿库.png',             False),
    ('S18-prompt.png',             'S08-设计稿库-提示词展开.png',  False),
    ('S09-copied.png',             'S09-设计稿库-复制成功.png',    False),
    ('S19-inspire.png',            'S10-AI灵感工坊-生成结果.png',  False),
    ('S11-diy-style.png',          'S11-自拍工坊-风格特效.png',    False),
    ('S12a-emoji-pending.png',     'S12-自拍工坊-存入表情成功.png', False),
    ('S13-hot.png',                'S13-热门表情包.png',           False),
    ('S14-hot-saved.png',          'S14-热门-隐私授权弹窗.png',    False),
    ('S15-hot-saved-ok.png',       'S15-热门-存表情完成.png',      False),
    ('S16-pet.png',                'S16-宠物噜噜.png',             False),
]

report = []
for src_name, dst_name, crop_right in plan:
    path = os.path.join(src, src_name)
    if not os.path.exists(path):
        report.append(f'MISSING {src_name}')
        continue
    img = Image.open(path).convert('RGB')
    if crop_right and img.width == 750:
        # 卡面预览在 750 视口里只渲染左上角 375x812，裁掉右侧与下方留白
        img = img.crop((0, 0, 375, min(812, img.height)))
    if img.size != TARGET:
        img = img.resize(TARGET, Image.LANCZOS)
        img = img.filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2))
    img.save(os.path.join(out, dst_name))
    report.append(f'{dst_name}  <- {src_name}  {img.size[0]}x{img.size[1]}')

print('\n'.join(report))
print('total', len(os.listdir(out)))
