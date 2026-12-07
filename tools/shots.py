"""Screenshot a concept page.  uv run --with playwright==1.62.0 python tools/shots.py a.html [--size 1280x800] [--js "code"] [--name out] [--mobile]
Saves to ~/.cache/agent-scratch/phonics-home/shots/<name>.png. --js runs after load (e.g. "go('report')"), then waits 900 ms.
Console errors are printed."""
import argparse, asyncio, os
from playwright.async_api import async_playwright
ap = argparse.ArgumentParser(); ap.add_argument('page'); ap.add_argument('--size', default='1280x800')
ap.add_argument('--js', action='append', default=[]); ap.add_argument('--name'); ap.add_argument('--mobile', action='store_true')
ap.add_argument('--port', default='5320'); a = ap.parse_args()
out = os.path.expanduser('~/.cache/agent-scratch/phonics-home/shots'); os.makedirs(out, exist_ok=True)
async def main():
    w, h = map(int, a.size.split('x'))
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=a.mobile, has_touch=a.mobile)
        pg = await ctx.new_page()
        pg.on('console', lambda m: m.type == 'error' and print('console error:', m.text))
        pg.on('pageerror', lambda e: print('page error:', e))
        await pg.goto(f'http://127.0.0.1:{a.port}/{a.page}', wait_until='networkidle'); await pg.wait_for_timeout(1200)
        for js in a.js:
            await pg.evaluate(js); await pg.wait_for_timeout(900)
        f = f"{out}/{a.name or a.page.replace('.html','')}-{a.size}.png"
        await pg.screenshot(path=f); print(f); await b.close()
asyncio.run(main())
