"""Capture each 시안's journey for flows.html: login → kids → add kid → first guide → home → parent center → game.
uv run --with playwright==1.62.0 --with pillow --with numpy python tools/flows.py [a b c d e]
→ assets/flows/<x>-<n>.webp (E = the phone screen cropped out of its desktop frame)."""
import asyncio, os, sys, io
import numpy as np
from PIL import Image
from playwright.async_api import async_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'assets', 'flows'); os.makedirs(OUT, exist_ok=True)
STEPS = [('1', None), ('2', "go('kids')"), ('3', "go('addkid')"), ('4', "go('onboard')"), ('5', "go('home')"),
         ('6', "go('parent-game','croco')"), ('7', "go('player','puzzle')")]
E_STEPS = [('1', None), ('2', "go('kids')"), ('3', "go('addkid')"), ('4', "go('onboard')"), ('5', "go('home')"),
           ('6', "go('game-guide','croco')"), ('7', "go('play','puzzle')")]
def framed(png):
    """cut E's device frame out of the desktop shot (portrait phone or landscape kid mode), backdrop removed"""
    im = Image.open(io.BytesIO(png)).convert('RGB'); a = np.asarray(im.convert('L')) < 60
    ys, xs = np.where(a); box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    im = im.crop(box); dark = np.asarray(im.convert('L')) < 60
    mask = np.zeros(dark.shape, np.uint8)
    for y, row in enumerate(dark):
        x = np.flatnonzero(row)
        if len(x): mask[y, x[0]:x[-1] + 1] = 255
    im.putalpha(Image.fromarray(mask)); return im
async def run(x):
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 900 if x == 'e' else 800}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'http://127.0.0.1:5320/{x}.html?reset', wait_until='load'); await pg.wait_for_timeout(1800)
        for n, js in (E_STEPS if x == 'e' else STEPS):
            if js: await pg.evaluate(js); await pg.wait_for_timeout(4500 if n == '7' else 1300)
            png = await pg.screenshot()
            if x == 'e':
                im = framed(png); im.thumbnail((900, 900), Image.LANCZOS); im.save(f'{OUT}/{x}-{n}.webp', quality=86)
            else:
                im = Image.open(io.BytesIO(png)).convert('RGB').resize((960, 600), Image.LANCZOS); im.save(f'{OUT}/{x}-{n}.webp', quality=84)
            if n == '7':
                try: await pg.evaluate('FullPlay.close()')
                except Exception: pass
        print(x, 'done', 'errors', errs); await b.close()
async def main():
    for x in (sys.argv[1:] or list('abcde')): await run(x)
asyncio.run(main())
