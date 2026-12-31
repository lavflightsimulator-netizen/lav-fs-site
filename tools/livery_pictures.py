"""Make img/liveries/*.webp from the game's own livery pictures.

    python site/tools/livery_pictures.py GAME_DIR [EXTRA_DIR]

GAME_DIR holds assets/aircraft. EXTRA_DIR holds <aircraft>_<livery>.png shots
(tools/studio_shots.py --colour transparent --livery ID) for the liveries whose
logo.png is only a marking. Which paints appear is LIVERIES in build_pages.py.
"""
import os, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_pages import LIVERIES, SITE

game, extra = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else '')
out = os.path.join(SITE, 'img', 'liveries')
os.makedirs(out, exist_ok=True)


def picture(job):
    aid, lid = job
    base = os.path.join(game, 'assets', 'aircraft', aid)
    src = os.path.join(extra, f'{aid}_{lid}.png')
    if not (extra and os.path.exists(src)):
        src = os.path.join(base, 'logo.png') if lid == 'stock' else os.path.join(base, 'liveries', lid, 'logo.png')
    im = Image.open(src).convert('RGBA')
    assert im.width > im.height * 1.5, f'{src} is a marking, not a picture'
    b = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    im = im.crop((max(b[0] - 3, 0), max(b[1] - 3, 0), min(b[2] + 3, im.width), min(b[3] + 3, im.height)))
    h = round(im.height * 640 / im.width)
    dst = os.path.join(out, f'{aid}-{lid}.webp')
    im.convert('RGBa').resize((640, h), Image.LANCZOS).convert('RGBA').save(dst, quality=84, method=6)
    return os.path.getsize(dst)


with ThreadPoolExecutor(3) as ex:
    sizes = list(ex.map(picture, [(aid, r[0]) for aid, rows in LIVERIES.items() for r in rows]))
print(len(sizes), 'pictures,', sum(sizes) // 1024, 'KB')
