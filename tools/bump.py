"""Add/refresh ?v=<md5> on every local css/js/page/thumbnail link in the root HTML files, so Chrome never mixes a
renamed or edited file with a cached old one (pitfall: pages were renamed a~e on 2026-12-07 and Chrome showed the old c.html).
python3 tools/bump.py   — run after every change."""
import hashlib, os, re, glob
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
def ver(path):
    try: return hashlib.md5(open(path, 'rb').read()).hexdigest()[:8]
    except FileNotFoundError: return None
pat = re.compile(r'''(href|src)="((?:css/[\w.-]+\.css|js/[\w.-]+\.js|assets/shots/[\w.-]+\.webp|[a-e]\.html|index\.html|flows\.html|alogin\.html))(\?[^"]*)?"''')
for page in sorted(glob.glob('*.html')):
    s = open(page).read()
    def fix(m):
        attr, path, q = m.group(1), m.group(2), (m.group(3) or '')
        v = ver(path)
        if not v: return m.group(0)
        params = [p for p in q.lstrip('?').split('&') if p and not p.startswith('v=')]
        return f'{attr}="{path}?{"&".join(params + ["v=" + v])}"'
    n = pat.sub(fix, s)
    if n != s: open(page, 'w').write(n); print('bumped', page)

# flows.html builds its <img> URLs in JS: stamp one version for the whole assets/flows folder into <meta name="flows-v">
_h = hashlib.md5(b''.join(open(f, 'rb').read() for f in sorted(glob.glob('assets/flows/*.webp')))).hexdigest()[:8]
_s = open('flows.html').read()
_n = re.sub(r'<meta name="flows-v" content="[^"]*">', f'<meta name="flows-v" content="?v={_h}">', _s) if '<meta name="flows-v"' in _s \
     else _s.replace('<meta charset="utf-8">', f'<meta charset="utf-8">\n<meta name="flows-v" content="?v={_h}">', 1)
if _n != _s: open('flows.html', 'w').write(_n); print('bumped flows images', _h)
# mobile.html does the same for assets/mobile (phone shots of A–D, tools/mobile.py)
if os.path.exists('mobile.html'):
    _h = hashlib.md5(b''.join(open(f, 'rb').read() for f in sorted(glob.glob('assets/mobile/*.webp')))).hexdigest()[:8]
    _s = open('mobile.html').read()
    _n = re.sub(r'<meta name="mobile-v" content="[^"]*">', f'<meta name="mobile-v" content="?v={_h}">', _s)
    if _n != _s: open('mobile.html', 'w').write(_n); print('bumped mobile images', _h)
