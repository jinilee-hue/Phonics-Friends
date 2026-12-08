"""Capture the four launcher concepts (A–D) on a phone for mobile.html: landscape 844x390 (touch, the phone-only layout) for the
same seven steps as flows.html, plus one portrait shot (the "turn your phone" screen).
uv run --with playwright==1.62.0 --with pillow python tools/mobile.py [a b c d]
→ assets/mobile/<x>-<n>.webp (1-7 landscape) and <x>-p.webp (portrait)."""
import asyncio, os, sys, io
from PIL import Image
from playwright.async_api import async_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'assets', 'mobile'); os.makedirs(OUT, exist_ok=True)
STEPS = [('1', None), ('2', "go('kids')"), ('3', "go('addkid')"), ('4', "go('onboard')"), ('5', "go('home')"),
         ('6', "go('parent-game','croco')"), ('7', "go('player','puzzle')")]
PHONE = dict(is_mobile=True, has_touch=True, device_scale_factor=2)
async def run(b, x):
    errs = []
    ctx = await b.new_context(viewport={'width': 844, 'height': 390}, **PHONE); pg = await ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(f'http://127.0.0.1:5320/{x}.html?reset', wait_until='load'); await pg.wait_for_timeout(1800)
    for n, js in STEPS:
        if js: await pg.evaluate(js); await pg.wait_for_timeout(4500 if n == '7' else 1300)
        im = Image.open(io.BytesIO(await pg.screenshot())).convert('RGB').resize((1266, 585), Image.LANCZOS)
        im.save(f'{OUT}/{x}-{n}.webp', quality=84)
        if n == '7':
            try: await pg.evaluate('FullPlay.close()')
            except Exception: pass
    await ctx.close()
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, **PHONE); pg = await ctx.new_page()
    await pg.goto(f'http://127.0.0.1:5320/{x}.html?go=home', wait_until='load'); await pg.wait_for_timeout(1500)
    Image.open(io.BytesIO(await pg.screenshot())).convert('RGB').resize((390, 844), Image.LANCZOS).save(f'{OUT}/{x}-p.webp', quality=84)
    await ctx.close()
    print(x, 'done', 'errors', errs)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for x in (sys.argv[1:] or list('abcd')): await run(b, x)
        await b.close()
asyncio.run(main())
