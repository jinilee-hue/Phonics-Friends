"""Build index.html thumbnails (assets/shots/*.webp) from ~/.cache/agent-scratch/phonics-home/shots.
uv run --with pillow --with numpy python tools/thumbs.py   (take the shots first with tools/shots.py)"""
import os
from PIL import Image
S = os.path.expanduser('~/.cache/agent-scratch/phonics-home/shots')
O = os.path.join(os.path.dirname(__file__), '..', 'assets', 'shots')
BG = (236, 240, 246)          # C backdrop tone
PHONE = (439, 29, 841, 872)   # phone frame in c-*-1280x900 shots (dark-pixel bounds)
LAND = (206, 244, 1074, 657)  # landscape kid frame in c-kid-1280x900

def framed(f, box):
    """Crop the device frame and cut away the page backdrop: per row, keep pixels between the first and last dark frame pixel."""
    import numpy as np
    im = Image.open(os.path.join(S, f)).convert('RGB').crop(box)
    dark = np.asarray(im.convert('L')) < 60
    mask = np.zeros(dark.shape, np.uint8)
    for y, row in enumerate(dark):
        xs = np.flatnonzero(row)
        if len(xs): mask[y, xs[0]:xs[-1] + 1] = 255
    im.putalpha(Image.fromarray(mask)); return im

def save(im, name, w=1280):
    im = im.convert('RGB'); im = im.resize((w, round(im.size[1] * w / im.size[0])), Image.LANCZOS)
    im.save(os.path.join(O, name + '.webp'), quality=84); print(name, im.size)

def cover(f, ratio=1.6):
    im = Image.open(os.path.join(S, f)); w, h = im.size
    if w / h > ratio: nw = round(h * ratio); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else: nh = round(w / ratio); im = im.crop((0, 0, w, nh))
    return im

def phone_on_canvas(f, W=1280, H=800):
    p = framed(f, PHONE); s = (H - 40) / p.size[1]
    p = p.resize((round(p.size[0] * s), H - 40), Image.LANCZOS)
    c = Image.new('RGB', (W, H), BG); c.paste(p, ((W - p.size[0]) // 2, 20), p); return c

FL = os.path.join(os.path.dirname(__file__), '..', 'assets', 'flows')
# A–D come from the flow captures (tools/flows.py): home = 5, strip = login 1 · kids 2 · parent game page 6
for x in 'abcd':
    for k, n in [('home', 5), ('2', 1), ('3', 2), ('4', 6)]:
        im = Image.open(os.path.join(FL, f'{x}-{n}.webp')).convert('RGB'); save(im, f'{x}-{k}')
for k, f in []:
    save(cover(f), k)

# E (family) main: parent phone (portrait) + kid mode (landscape) side by side
W, H = 1600, 1000
c = Image.new('RGB', (W, H), BG)
p = framed('e2-home-1280x900.png', PHONE); s = 900 / p.size[1]
p = p.resize((round(p.size[0] * s), 900), Image.LANCZOS); c.paste(p, (70, 50), p)
k = framed('e2-kid-1280x900.png', LAND); s = (W - 70 - p.size[0] - 60 - 60) / k.size[0]
k = k.resize((round(k.size[0] * s), round(k.size[1] * s)), Image.LANCZOS)
c.paste(k, (70 + p.size[0] + 60, (H - k.size[1]) // 2), k); save(c, 'e-home')
# E (family) strip: a 16:10 window of the phone screen (x 451–829), so the content stays legible at strip size
for k2, f, y0 in [('e-2', 'e-login-1280x900.png', 300), ('e-3', 'e-game-guide-1280x900.png', 100), ('e-4', 'e-settings-1280x900.png', 110)]:
    im = Image.open(os.path.join(S, f)).crop((451, y0, 829, y0 + 236)); save(im, k2, 960)
