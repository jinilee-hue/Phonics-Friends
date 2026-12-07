"""Check every shared-logo placement (<pf-brand>) in the five 시안: popped friend not clipped by an ancestor, lockup not
overflowing its container or the viewport; saves crops at the three friend phases.
uv run --with playwright==1.62.0 --with pillow python tools/brandcheck.py  → ~/.cache/agent-scratch/phonics-home/brandcheck/"""
import asyncio, os, io
from PIL import Image
from playwright.async_api import async_playwright
OUT = os.path.expanduser('~/.cache/agent-scratch/phonics-home/brandcheck'); os.makedirs(OUT, exist_ok=True)
SIZES = [('1280x800', 1280, 800, False), ('1920x1080', 1920, 1080, False), ('1024x768', 1024, 768, False), ('844x390', 844, 390, True)]
E_SIZES = [('1280x900', 1280, 900, False), ('1920x1080', 1920, 1080, False), ('390x844', 390, 844, True)]
PLACES = {'a': [('home', "go('home')"), ('login', "go('login')"), ('onboard', "go('onboard')")],
          'b': [('home', "go('home')"), ('login', "go('login')"), ('kids', "go('kids')")],
          'c': [('home', "go('home')"), ('login', "go('login')")],
          'd': [('login', "go('login')")],
          'e': [('login', "go('login')")]}
MEASURE = """() => [...document.querySelectorAll('pf-brand')].filter(h => { const r = h.getBoundingClientRect(); return r.width && r.height && getComputedStyle(h).visibility !== 'hidden'
    && h.closest('[hidden]') === null && h.checkVisibility && h.checkVisibility(); }).map(h => {
  const sym = h.shadowRoot.querySelector('.sym'), s = sym.getBoundingClientRect(), r = h.getBoundingClientRect();
  const rest = s.top - s.width * .32, peak = s.top - s.width * .5;   // friend's head at rest / at the bounce peak
  const issues = [];
  let el = h.parentElement;
  while (el && el !== document.documentElement) {
    const cs = getComputedStyle(el), clips = cs.overflowX !== 'visible' || cs.overflowY !== 'visible' || cs.clipPath !== 'none';
    if (clips) { const a = el.getBoundingClientRect(), name = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').join('.') : '');
      if (rest < a.top - 1) issues.push(`head clipped by ${name} (${Math.round(a.top - rest)}px)`);
      else if (peak < a.top - 1) issues.push(`bounce peak clipped by ${name} (${Math.round(a.top - peak)}px)`);
      if (r.left < a.left - 1 || r.right > a.right + 1) issues.push(`lockup wider than ${name} (${Math.round(Math.max(a.left - r.left, r.right - a.right))}px)`); }
    el = el.parentElement; }
  const p = h.parentElement.getBoundingClientRect();
  if (r.right > p.right + 2 || r.left < p.left - 2) issues.push(`overflows its box ${Math.round(Math.max(p.left - r.left, r.right - p.right))}px`);
  if (r.right > innerWidth || r.left < 0 || rest < 0) issues.push('outside viewport');
  return { box: [r.left, rest, r.width, r.bottom - rest].map(Math.round), size: Math.round(s.width), issues }; })"""
import sys
ONLY = sys.argv[1:]   # e.g. a:844x390 b  → only these concept[:size] pairs
async def run():
    report = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for x, places in PLACES.items():
            for (sz, w, h, mob) in (E_SIZES if x == 'e' else SIZES):
                if ONLY and not any(o == x or o == f'{x}:{sz}' for o in ONLY): continue
                ctx = await b.new_context(viewport={'width': w, 'height': h}, is_mobile=mob, has_touch=mob); pg = await ctx.new_page(); errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)))
                await pg.goto(f'http://127.0.0.1:5320/{x}.html?reset', wait_until='load'); await pg.wait_for_timeout(1500)
                for name, js in places:
                    try: await pg.evaluate(js)
                    except Exception as e: report.append(f'{x} {sz} {name}: go failed {e}'); continue
                    await pg.wait_for_timeout(1300)
                    items = await pg.evaluate(MEASURE)
                    if not items: report.append(f'{x} {sz} {name}: no visible logo'); continue
                    crops = []
                    for k in range(3):
                        png = await pg.screenshot(); im = Image.open(io.BytesIO(png)).convert('RGB')
                        for it in items:
                            l, t, ww, hh = it['box']; pad = 14
                            crops.append(im.crop((max(0, l - pad), max(0, t - pad), min(w, l + ww + pad), min(h, t + hh + pad))))
                        if k < 2: await pg.wait_for_timeout(3000)
                    for it in items:
                        report.append(f"{x} {sz} {name}: logo {it['size']}px " + ('OK' if not it['issues'] else ' / '.join(it['issues'])))
                    hmax = max(c.size[1] for c in crops); sheet = Image.new('RGB', (sum(c.size[0] for c in crops) + 8 * len(crops), hmax), 'white'); xx = 0
                    for c in crops: sheet.paste(c, (xx, 0)); xx += c.size[0] + 8
                    sheet.save(f'{OUT}/{x}-{name}-{sz}.png')
                if errs: report.append(f'{x} {sz}: page errors {errs}')
                await ctx.close()
        await b.close()
    open(f'{OUT}/report.txt', 'w').write('\n'.join(report)); print('\n'.join(report))
asyncio.run(run())
