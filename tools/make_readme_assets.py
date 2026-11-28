#!/usr/bin/env python3
"""Generate animated assets used by README.md.

Dev-only: requires Pillow. Tidak dipakai oleh aplikasi saat runtime.
Jalankan: python3 tools/make_readme_assets.py
"""

from pathlib import Path
import math

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets'
OUT.mkdir(exist_ok=True)

FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
FR = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
FM = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'
FALLBACK = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'


def font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except OSError:
        return ImageFont.truetype(FALLBACK, size)


F12 = font(FM, 12)
F14 = font(FR, 14)
F18 = font(FR, 18)
F22B = font(FB, 22)
F28B = font(FB, 28)
F42B = font(FB, 42)

CYAN = (74, 222, 213)
AMBER = (255, 190, 92)
TEXT = (232, 240, 249)
MUTED = (135, 154, 178)
BG_TOP = (7, 12, 21)
BG_BOTTOM = (15, 26, 41)


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def background(w, h, warm=0.0):
    img = Image.new('RGBA', (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / max(1, h - 1)
        col = mix(BG_TOP, BG_BOTTOM, t)
        if warm:
            col = mix(col, (38, 30, 25), warm * 0.45)
        d.line([(0, y), (w, y)], fill=col + (255,))
    return img


def glow_text(img, xy, text, fnt, fill, glow, blur=7, shift=(0, 0)):
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.text((xy[0] + shift[0], xy[1] + shift[1]), text, font=fnt, fill=glow + (190,))
    img.alpha_composite(layer.filter(ImageFilter.GaussianBlur(blur)))
    ImageDraw.Draw(img).text(xy, text, font=fnt, fill=fill + (255,))


def glow_box(img, box, color, radius=12, width=2, blur=9):
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).rounded_rectangle(box, radius=radius, outline=color + (210,), width=width + 1)
    img.alpha_composite(layer.filter(ImageFilter.GaussianBlur(blur)))
    ImageDraw.Draw(img).rounded_rectangle(box, radius=radius, outline=color + (255,), width=width)


def scanlines(img, step=4, alpha=7):
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for y in range(0, img.height, step):
        d.line([(0, y), (img.width, y)], fill=(255, 255, 255, alpha))
    img.alpha_composite(layer)


def vignette(img, strength=90):
    layer = Image.new('L', img.size, 0)
    d = ImageDraw.Draw(layer)
    w, h = img.size
    d.ellipse((-w // 4, -h // 3, w + w // 4, h + h // 3), fill=255)
    layer = layer.filter(ImageFilter.GaussianBlur(70))
    dark = Image.new('RGBA', img.size, (0, 0, 0, 255))
    dark.putalpha(Image.eval(layer, lambda v: int((255 - v) * strength / 255)))
    img.alpha_composite(dark)


def save_gif(frames, path, duration):
    palettes = [f.convert('P', palette=Image.Palette.ADAPTIVE, colors=160) for f in frames]
    palettes[0].save(
        path, save_all=True, append_images=palettes[1:], duration=duration,
        loop=0, optimize=True, disposal=2,
    )
    print(f'wrote {path.relative_to(ROOT)} ({path.stat().st_size:,} bytes)')


def hero_frame(i, total):
    w, h = 960, 360
    t = i / (total - 1)
    img = background(w, h)
    d = ImageDraw.Draw(img)

    d.text((54, 28), 'ALKITAB AYT  /  66 KITAB  /  OFFLINE', font=F12, fill=CYAN + (255,))
    glow_text(img, (52, 62), 'FIRMAN YANG', F42B, TEXT, CYAN, blur=8)
    reveal = int(ease(min(1.0, t * 1.5)) * len('SELALU DEKAT.'))
    glow_text(img, (52, 111), 'SELALU DEKAT.'[:reveal], F42B, AMBER, AMBER, blur=9)

    d.rounded_rectangle((54, 167, 654, 171), radius=2, fill=(38, 54, 72, 255))
    d.rounded_rectangle((54, 167, 54 + int(600 * ease(t)), 171), radius=2, fill=CYAN + (255,))

    # 66 kitab: 39 PL (cyan) + 27 PB (amber), menyala berurutan.
    for n in range(66):
        col, row = n % 11, n // 11
        x, y = 54 + col * 17, 190 + row * 22
        base = CYAN if n < 39 else AMBER
        lit = n < int(ease(t) * 70)
        c = base if lit else mix((30, 43, 58), base, 0.18)
        if lit:
            layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
            ImageDraw.Draw(layer).rounded_rectangle((x, y, x + 12, y + 12), radius=3, fill=c + (150,))
            img.alpha_composite(layer.filter(ImageFilter.GaussianBlur(4)))
        ImageDraw.Draw(img).rounded_rectangle((x, y, x + 12, y + 12), radius=3, fill=c + (255,))

    # Kartu reader mengapung di kanan.
    card = (676, 104, 918, 292)
    d.rounded_rectangle(card, radius=16, fill=(16, 27, 42, 238))
    glow_box(img, card, CYAN, radius=16, width=1, blur=8)
    d = ImageDraw.Draw(img)
    d.text((696, 124), 'YOHANES 3', font=F22B, fill=CYAN + (255,))
    lines = [
        'Karena Allah sangat',
        'mengasihi dunia ini,',
        'Dia menganugerahkan',
        'Putra-Nya yang tunggal…',
    ]
    for j, line in enumerate(lines):
        show = t * 1.35 > j * 0.22
        if not show:
            continue
        y = 166 + j * 25
        d.text((696, y), line, font=F14, fill=TEXT + (255,))
    if t > 0.72:
        d.rounded_rectangle((696, 270, 758, 278), radius=4, fill=AMBER + (255,))
        d.text((766, 266), 'ayat 16 tersorot', font=F12, fill=AMBER + (255,))

    scanlines(img)
    vignette(img, 80)
    return img


def demo_frame(i, total):
    w, h = 900, 480
    p = i / (total - 1)
    warm = max(0.0, min(1.0, (p - 0.84) / 0.16))
    img = background(w, h, warm)
    d = ImageDraw.Draw(img)

    # Window chrome.
    d.rounded_rectangle((28, 24, 872, 456), radius=18, fill=(11, 19, 31, 250))
    glow_box(img, (28, 24, 872, 456), mix(CYAN, AMBER, warm), radius=18, width=1, blur=10)
    d = ImageDraw.Draw(img)
    for x, c in ((54, (255, 110, 110)), (76, (255, 190, 92)), (98, CYAN)):
        d.ellipse((x, 46, x + 9, 55), fill=c + (255,))
    d.text((122, 43), 'firman / alkitab-ayt', font=F12, fill=MUTED + (255,))

    if p < 0.26:  # Home + ripple pada tombol cari.
        k = ease(p / 0.26)
        glow_text(img, (64, 92), 'FIRMAN', F42B, TEXT, CYAN, blur=8)
        d.text((66, 150), 'Alkitab AYT · Lama + Baru · Statis · Offline', font=F18, fill=MUTED + (255,))
        d.rounded_rectangle((64, 196, 250, 244), radius=12, fill=CYAN + (235,))
        d.text((88, 210), 'Mulai membaca', font=F18, fill=(6, 16, 24, 255))
        d.rounded_rectangle((266, 196, 390, 244), radius=12, outline=AMBER + (255,), width=2)
        d.text((292, 210), 'Cari ayat', font=F18, fill=AMBER + (255,))
        r = int(8 + (k % 1) * 42)
        a = int(120 * (1 - (k % 1)))
        layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
        ImageDraw.Draw(layer).ellipse((328 - r, 220 - r, 328 + r, 220 + r), outline=AMBER + (a,), width=3)
        img.alpha_composite(layer)
        for j in range(6):
            x = 64 + j * 116
            d.rounded_rectangle((x, 300, x + 98, 386), radius=12, fill=(18, 30, 46, 255), outline=(40, 58, 78, 255))
            d.text((x + 14, 320), ['Kejadian', 'Matius', 'Mazmur', 'Yohanes', 'Roma', 'Wahyu'][j], font=F14, fill=TEXT + (255,))
            d.text((x + 14, 352), f'{18 + j * 7} pasal', font=F12, fill=MUTED + (255,))

    elif p < 0.57:  # Search dialog + typewriter + quick ref.
        q = ease((p - 0.26) / 0.31)
        slide = int(70 * (1 - q))
        d.rounded_rectangle((150, 92 + slide, 750, 414 + slide), radius=18, fill=(14, 24, 38, 252))
        glow_box(img, (150, 92 + slide, 750, 414 + slide), CYAN, radius=18, width=1, blur=9)
        d = ImageDraw.Draw(img)
        d.text((178, 120 + slide), 'CARI AYAT', font=F12, fill=CYAN + (255,))
        d.rounded_rectangle((176, 150 + slide, 724, 198 + slide), radius=10, fill=(22, 36, 54, 255))
        typed = 'Yohanes 3:16'[:max(0, int((q - 0.12) * 3.2 * len('Yohanes 3:16')))]
        d.text((194, 166 + slide), typed or ' Ketik referensi atau kata kunci…', font=F22B, fill=TEXT + (255,))
        if q > 0.48:
            pop = ease((q - 0.48) / 0.2)
            d.rounded_rectangle((176, 220 + slide, 724, 276 + slide), radius=12, fill=(20, 35, 52, 255), outline=AMBER + (255,), width=1)
            d.text((196, 236 + slide), 'REFERENSI', font=F12, fill=AMBER + (255,))
            d.text((196, 254 + slide), 'Yohanes 3:16', font=F18, fill=TEXT + (255,))
            d.text((560, 244 + slide), f'{int(pop * 100)}%', font=F12, fill=MUTED + (255,))
        if q > 0.72:
            for j, line in enumerate(('Yohanes 3:16  Karena Allah sangat…', 'Yohanes 3:17  Dia tidak mengutus…')):
                d.text((196, 306 + slide + j * 34), line, font=F14, fill=MUTED + (255,))

    elif p < 0.86:  # Reader + sorot ayat + bookmark pop.
        k = ease((p - 0.57) / 0.29)
        d.rounded_rectangle((64, 88, 836, 138), radius=14, fill=(18, 30, 46, 255), outline=(40, 58, 78, 255))
        d.text((92, 104), 'Yohanes 3', font=F22B, fill=TEXT + (255,))
        d.text((760, 108), '←   →', font=F14, fill=MUTED + (255,))
        d.rounded_rectangle((64, 138, 836, 142), radius=2, fill=(35, 50, 68, 255))
        d.rounded_rectangle((64, 138, 64 + int(772 * k), 142), radius=2, fill=CYAN + (255,))
        verses = [
            ('1', 'Ada seorang Farisi bernama Nikodemus…'),
            ('16', 'Karena Allah sangat mengasihi dunia ini…'),
            ('17', 'Allah tidak mengutus Putra-Nya ke dunia…'),
            ('21', 'Barangsiapa melakukan kebenaran…'),
        ]
        for j, (n, line) in enumerate(verses):
            y = 170 + j * 62
            off = int((1 - k) * 26)
            if n == '16' and k > 0.45:
                layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
                ImageDraw.Draw(layer).rounded_rectangle((80, y - 8 + off, 824, y + 46 + off), radius=10, fill=AMBER + (55,))
                img.alpha_composite(layer.filter(ImageFilter.GaussianBlur(7)))
                d = ImageDraw.Draw(img)
                d.rounded_rectangle((80, y - 8 + off, 824, y + 46 + off), radius=10, outline=AMBER + (200,), width=1)
                d.ellipse((806, y + 2 + off, 828, y + 24 + off), fill=AMBER + (255,))
                d.text((811, y + 6 + off), '★', font=F14, fill=(20, 26, 32, 255))
            d.text((92, y + off), n, font=F12, fill=CYAN + (255,))
            d.text((124, y - 2 + off), line, font=F18, fill=TEXT + (255,))

    else:  # Switcher PL/PB + tema.
        k = ease((p - 0.86) / 0.14)
        d.text((64, 88), 'Semua', font=F14, fill=TEXT if k < 0.5 else MUTED)
        d.text((170, 88), 'Perjanjian Lama', font=F14, fill=MUTED)
        d.text((350, 88), 'Perjanjian Baru', font=F14, fill=AMBER if k > 0.5 else MUTED)
        d.rounded_rectangle((64 + int(286 * k), 116, 160 + int(286 * k), 120), radius=2, fill=AMBER + (255,))
        groups = [
            ('INJIL & KISAH', ['Matius', 'Markus', 'Lukas', 'Yohanes', 'Kisah']),
            ('SURAT PAULUS', ['Roma', '1 Korintus', '2 Korintus', 'Galatia', 'Efesus']),
            ('SURAT UMUM & WAHYU', ['Ibrani', 'Yakobus', '1 Petrus', 'Yudas', 'Wahyu']),
        ]
        for row, (label, names) in enumerate(groups):
            y = 152 + row * 96
            d.text((66, y), label, font=F12, fill=AMBER + (255,))
            for col, name in enumerate(names):
                x = 66 + col * 150
                d.rounded_rectangle((x, y + 24, x + 132, y + 76), radius=12, fill=(20, 34, 50, 255), outline=(42, 62, 82, 255))
                d.text((x + 12, y + 40), name, font=F14, fill=TEXT + (255,))
        d.rounded_rectangle((720, 402, 836, 438), radius=9, fill=mix((22, 36, 54), (70, 52, 36), warm) + (255,))
        d.text((742, 412), 'tema: gelap → sepia', font=F12, fill=TEXT + (255,))

    scanlines(img)
    vignette(img, 70)
    return img


def write_svg():
    svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 360" role="img" aria-label="Animasi 66 kitab menyala">
  <style>
    .tile { opacity:.22; animation: pulse 2.8s ease-in-out infinite; }
    .p1 { fill:#4aded5; } .p2 { fill:#ffbe5c; }
    .bar { animation: sweep 2.8s ease-in-out infinite; transform-origin:54px 168px; }
    .card { animation: float 4s ease-in-out infinite; }
    .word { animation: reveal 2.8s steps(13,end) infinite; overflow:hidden; white-space:nowrap; }
    @keyframes pulse { 0%,100%{opacity:.22} 45%{opacity:1} }
    @keyframes sweep { 0%{transform:scaleX(0)} 55%,100%{transform:scaleX(1)} }
    @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
    @keyframes reveal { 0%{width:0} 55%,100%{width:290px} }
    @media (prefers-reduced-motion: reduce) { * { animation:none !important; opacity:1 !important; } .bar{transform:none} }
  </style>
  <rect width="960" height="360" fill="#080d16"/>
  <text x="54" y="30" fill="#4aded5" font-family="monospace" font-size="12">ALKITAB AYT / 66 KITAB / OFFLINE</text>
  <text x="52" y="82" fill="#e8f0f9" font-family="sans-serif" font-size="42" font-weight="700">FIRMAN YANG</text>
  <g class="word"><text x="52" y="130" fill="#ffbe5c" font-family="sans-serif" font-size="42" font-weight="700">SELALU DEKAT.</text></g>
  <rect x="54" y="166" width="600" height="5" rx="2" fill="#223648"/>
  <rect class="bar" x="54" y="166" width="600" height="5" rx="2" fill="#4aded5"/>
  <g transform="translate(54 190)">
'''
    for n in range(66):
        cls = 'p1' if n < 39 else 'p2'
        delay = (n % 22) * 0.11
        x, y = (n % 11) * 17, (n // 11) * 22
        svg += f'    <rect class="tile {cls}" x="{x}" y="{y}" width="12" height="12" rx="3" style="animation-delay:{delay:.2f}s"/>\n'
    svg += '''  </g>
  <g class="card">
    <rect x="676" y="104" width="242" height="188" rx="16" fill="#101b2a" stroke="#4aded5" stroke-opacity=".55"/>
    <text x="696" y="136" fill="#4aded5" font-family="sans-serif" font-size="22" font-weight="700">YOHANES 3</text>
    <text x="696" y="176" fill="#e8f0f9" font-family="sans-serif" font-size="14">Karena Allah sangat</text>
    <text x="696" y="200" fill="#e8f0f9" font-family="sans-serif" font-size="14">mengasihi dunia ini,</text>
    <text x="696" y="224" fill="#e8f0f9" font-family="sans-serif" font-size="14">Dia menganugerahkan…</text>
    <rect x="696" y="266" width="62" height="8" rx="4" fill="#ffbe5c"/>
  </g>
</svg>
'''
    p = OUT / 'readme-hero.svg'
    p.write_text(svg, encoding='utf-8')
    print(f'wrote {p.relative_to(ROOT)} ({p.stat().st_size:,} bytes)')


def main():
    save_gif([hero_frame(i, 20) for i in range(20)], OUT / 'readme-hero.gif', 95)
    save_gif([demo_frame(i, 40) for i in range(40)], OUT / 'readme-demo.gif', 105)
    write_svg()


if __name__ == '__main__':
    main()
