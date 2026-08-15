# Bloom Protocol logo 生成器 v7 —— 向日葵单体（最初几何版）
# 金黄花瓣 + 棕色同心花蕊，亮色渐变瓦片
# v7: 每个功能页生成专属 favicon —— 同一朵向日葵，每页一块专属渐变色瓦片，
#     浏览器标签随页面切换同步换图标（Next.js route segment icon 文件约定）
import math

def petal(cx, cy, length, width, rot_deg, sharpness=0.6):
    """水滴形花瓣，sharpness 控制尖度"""
    t = math.radians(rot_deg)
    pts = []
    for (px, py) in [(0, -3), (-width*sharpness, -length*0.40), (-width, -length*0.72),
                     (0, -length), (width, -length*0.72), (width*sharpness, -length*0.40), (0, -3)]:
        rx = px * math.cos(t) - py * math.sin(t)
        ry = px * math.sin(t) + py * math.cos(t)
        pts.append(f"{cx+rx:.2f} {cy+ry:.2f}")
    parts = []
    i = 0
    while i < len(pts) - 1:
        seg_end = min(i + 3, len(pts) - 1)
        parts.append("C " + " ".join(pts[i+1:seg_end+1]))
        i = seg_end
    return "M " + pts[0] + " " + " ".join(parts) + " Z"

def sunflower(cx, cy, scale, n=12):
    """向日葵：金黄花瓣 + 棕色花蕊"""
    out = [f'<g transform="translate({cx} {cy}) scale({scale})">']
    out.append('  <g fill="#fbbf24" stroke="#f59e0b" stroke-width="0.6">')
    for i in range(n):
        out.append(f'    <path d="{petal(0, 0, 40, 10.5, i * 360.0 / n, 0.6)}"/>')
    out.append('  </g>')
    out.append('  <circle r="11.5" fill="#92400e"/>')
    out.append('  <circle r="8" fill="#b45309"/>')
    out.append('  <circle r="4" fill="#d97706"/>')
    out.append('</g>')
    return "\n".join(out)

def xiaokui_svg():
    """小葵 —— 小蜜蜂仙子头像（kawaii 拟人版）
    蜜蜂为向日葵授粉、让善意生根发芽，与品牌叙事契合；
    选蜜蜂而非向日葵脸，避免全站向日葵元素的审美疲劳，更亲近。
    软萌要点：笑眼弧线∪∪、腮红、圆润身体、圆椭圆精灵翅、触角小球，无直视瞳孔无角。"""
    header = '''<svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1" gradientUnits="userSpaceOnUse">
      <stop stop-color="#34d399"/>
      <stop offset="1" stop-color="#0d9488"/>
    </linearGradient>
    <radialGradient id="halo" cx="0.5" cy="0.46" r="0.55">
      <stop stop-color="#ffffff" stop-opacity="0.28"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="head" cx="0.42" cy="0.32" r="0.85">
      <stop stop-color="#fde68a"/>
      <stop offset="0.55" stop-color="#fbbf24"/>
      <stop offset="1" stop-color="#f59e0b"/>
    </radialGradient>
    <clipPath id="bodyClip">
      <ellipse cx="60" cy="66" rx="27" ry="32"/>
    </clipPath>
  </defs>
'''
    halo = '  <circle cx="60" cy="56" r="48" fill="url(#halo)"/>\n'
    # 圆润精灵翅（椭圆斜向上外展，非尖角）
    wings = '  <g fill="#a7f3d0" fill-opacity="0.92" stroke="#065f46" stroke-width="0.7">\n'
    wings += '    <ellipse cx="47" cy="40" rx="9" ry="17" transform="rotate(-28 47 40)"/>\n'
    wings += '    <ellipse cx="73" cy="40" rx="9" ry="17" transform="rotate(28 73 40)"/>\n'
    wings += '  </g>\n'
    # 身体：黄色椭圆 + 深棕条纹（clip 内画带）
    body = '  <ellipse cx="60" cy="66" rx="27" ry="32" fill="#fbbf24" stroke="#f59e0b" stroke-width="0.8"/>\n'
    body += '  <g clip-path="url(#bodyClip)">\n'
    body += '    <rect x="20" y="57" width="80" height="8" rx="4" fill="#7c2d12"/>\n'
    body += '    <rect x="20" y="73" width="80" height="8" rx="4" fill="#7c2d12"/>\n'
    body += '  </g>\n'
    # 头脸：蜂蜜色渐变 + 高光 + 笑眼 + 腮红 + 微笑
    face = '''  <circle cx="60" cy="30" r="17" fill="url(#head)" stroke="#d97706" stroke-opacity="0.55" stroke-width="1"/>
  <ellipse cx="53" cy="21.5" rx="5.5" ry="3" fill="#ffffff" fill-opacity="0.35" transform="rotate(-18 53 21.5)"/>
  <path d="M 49.5 27 Q 53.5 31.5 57.5 27" stroke="#7c2d12" stroke-width="2.8" stroke-linecap="round" fill="none"/>
  <path d="M 62.5 27 Q 66.5 31.5 70.5 27" stroke="#7c2d12" stroke-width="2.8" stroke-linecap="round" fill="none"/>
  <ellipse cx="48.5" cy="33.5" rx="2.8" ry="1.8" fill="#fb7185" fill-opacity="0.55"/>
  <ellipse cx="71.5" cy="33.5" rx="2.8" ry="1.8" fill="#fb7185" fill-opacity="0.55"/>
  <path d="M 55.5 34.5 Q 60 38 64.5 34.5" stroke="#7c2d12" stroke-width="2.2" stroke-linecap="round" fill="none"/>
'''
    # 触角（曲线 + 小球端，昆虫识别 + 可爱）
    antenna = '  <g stroke="#7c2d12" stroke-width="2" stroke-linecap="round" fill="none">\n'
    antenna += '    <path d="M 55 15 Q 52 10.5 50 7.5"/>\n'
    antenna += '    <path d="M 65 15 Q 68 10.5 70 7.5"/>\n'
    antenna += '  </g>\n'
    antenna += '  <circle cx="49.5" cy="7" r="2.8" fill="#7c2d12"/>\n'
    antenna += '  <circle cx="70.5" cy="7" r="2.8" fill="#7c2d12"/>\n'
    sparkle = 'M {0} {1} q1.3 3.4 3.4 4.7 q-2.1 1.3 -3.4 4.7 q-1.3 -3.4 -3.4 -4.7 q2.1 -1.3 3.4 -4.7 z'
    stars = '  <g fill="#fde68a" fill-opacity="0.95">\n'
    for (x, y) in [(28, 26), (92, 26), (54, 104)]:
        stars += f'    <path d="{sparkle.format(x, y)}"/>\n'
    stars += '  </g>\n'
    return "".join([header, TILE, halo, wings, body, face, antenna, stars, FOOTER])

def icon_svg(c_from, c_to):
    """瓦片渐变 favicon：向日葵 + 根"""
    header = f'''<svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1" gradientUnits="userSpaceOnUse">
      <stop stop-color="{c_from}"/>
      <stop offset="1" stop-color="{c_to}"/>
    </linearGradient>
  </defs>
'''
    return "".join([header, TILE, sunflower(60, 50, 1.12), ROOTS, FOOTER])

TILE = '''<rect x="4" y="4" width="112" height="112" rx="30" fill="url(#bg)"/>
<rect x="5" y="5" width="110" height="110" rx="29" stroke="#ffffff" stroke-opacity="0.25" stroke-width="1.5" fill="none"/>
'''

FOOTER = '</svg>\n'

ROOTS = '''<g stroke="#ffffff" stroke-opacity="0.95" stroke-width="3.5" stroke-linecap="round" fill="none">
  <path d="M 60 94 C 61 99, 59 103, 60 106"/>
  <path d="M 60 103 C 55 107, 50 109, 46 110.5"/>
  <path d="M 60 103 C 65 107, 70 109, 74 110.5"/>
  <path d="M 60 106 C 57 109.5, 54 111.5, 51 113"/>
  <path d="M 60 106 C 63 109.5, 66 111.5, 69 113"/>
  <path d="M 60 105 L 60 112"/>
</g>
'''

BASE = '/Users/noe/src/demo/bloom-protocol/'

# 品牌 logo（页面内 header 用，品牌 emerald 不变）
open(BASE + 'public/logo/bloom-logo.svg', 'w').write(icon_svg('#34d399', '#0d9488'))

# 各功能页专属 favicon —— 瓦片颜色 = 页面身份色，浏览器标签随页面切换
PAGES = [
    ('app/icon.svg',              '#34d399', '#0d9488', '/ 国库'),
    ('app/dashboard/icon.svg',    '#fb7185', '#e11d48', '/dashboard Dashboard（玫瑰 · 绽放）'),
    ('app/explore/icon.svg',      '#818cf8', '#6d28d9', '/explore 提案广场'),
    ('app/certificates/icon.svg', '#7c2d12', '#1c1917', '/certificates 花信（夜色土壤 · 金葵，深色瓦片让金色花瓣对比最强）'),
    ('app/tracker/icon.svg',      '#22d3ee', '#1d4ed8', '/tracker 资金追踪'),
    ('app/proposal/icon.svg',     '#818cf8', '#6d28d9', '/proposal/* 提案详情'),
]
for path, c1, c2, label in PAGES:
    open(BASE + path, 'w').write(icon_svg(c1, c2))
    print('generated:', path, '(' + label + ')')

# apple touch icon = 品牌根 icon
open(BASE + 'app/apple-icon.svg', 'w').write(icon_svg('#34d399', '#0d9488'))

# 透明背景单花（Hero 装饰用）
transparent = '<svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">\n'
flower = [transparent, sunflower(60, 60, 1.0), FOOTER]
open('/Users/noe/src/demo/bloom-protocol/public/logo/flower-sunflower.svg', 'w').write("".join(flower))

# 小葵 —— 小蜜蜂仙子头像（AI 助手专用，区别于品牌几何 logo）
open(BASE + 'public/logo/xiaokui.svg', 'w').write(xiaokui_svg())
print('generated: xiaokui.svg (小蜜蜂仙子)')

print('generated: bloom-logo.svg, flower-sunflower.svg (geometric sunflower)')
