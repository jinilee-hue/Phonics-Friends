/* Phonics Home — 시안 A "Lobby" (game-lobby launcher). Today's 3 games in a fixed order → daily gift → free play.
   Scene art is generated here as layered SVG (one config per tone), so tones can differ in palette AND landscape. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const W = 1920, H = 1080;

  /* ── tones ─────────────────────────────────────────── */
  const TONES = {
    sunset: {
      name: 'Sunset Valley', sky: ['#2a2168', '#6b3aad', '#e06d98', '#ffbb7a'], stops: [0, .3, .5, .63],
      sun: { x: 1180, y: 655, r: 96, core: '#fff6dc', color: '#ffd08a', glow: '#ffb27a' }, rays: true,
      clouds: { type: 'streak', colors: ['#f59bb3', '#c985d6', '#ffc6a2'] },
      layers: [
        { base: 640, amp: 240, step: 80, freq: .0016, peaks: 1, top: '#d991c2', bot: '#b676ba', rim: '#ffd2a8' },
        { base: 700, amp: 120, step: 70, freq: .0024, top: '#9b58b5', bot: '#8a4ca8', rim: '#ffb4a2' },
        { water: 712, top: '#f29fa6', bot: '#5b3394', glint: '#ffe4b4' },
        { base: 830, amp: 70, step: 60, freq: .003, top: '#64339c', bot: '#552b8c', rim: '#ff9fb5', bumps: [{ x: 1395, w: 140, h: 150 }],
          trees: [{ type: 'round', from: 120, to: 760, gap: [34, 60], h: [60, 110] }, { type: 'round', from: 1520, to: 1860, gap: [30, 56], h: [60, 120] }],
          landmark: { type: 'lighthouse', x: 1395, s: .9 } },
        { base: 950, amp: 60, step: 60, freq: .0035, top: '#40227a', bot: '#351c6c',
          trees: [{ type: 'pine', from: -60, to: 330, gap: [40, 70], h: [150, 260] }, { type: 'pine', from: 1600, to: 1990, gap: [40, 70], h: [150, 280] }] },
      ],
      fg: { color: '#24124d', color2: '#33196a' }, fx: 'dust', fxN: 28,
      swatch: ['#6a3aae', '#ffb37a', '#d86cff', '#55e3cf'],
    },
    twilight: {
      name: 'Moonlit Forest', sky: ['#060b30', '#13285f', '#244d7c', '#4c8a9a'], stops: [0, .4, .62, .78],
      moon: { x: 1450, y: 220, r: 60, color: '#eef8ff', glow: '#9fd8ff' }, stars: 150,
      clouds: { type: 'streak', colors: ['#2c5a8a', '#3b6e96'], opacity: .35 },
      layers: [
        { base: 640, amp: 270, step: 80, freq: .0015, peaks: 1, top: '#2f6189', bot: '#24527b', rim: '#9fd8ff' },
        { base: 730, amp: 110, step: 70, freq: .0026, top: '#1e4870', bot: '#1a3f66',
          trees: [{ type: 'pine', from: -40, to: 1960, gap: [26, 48], h: [70, 130] }] },
        { base: 845, amp: 80, step: 60, freq: .003, top: '#14365c', bot: '#112f52', bumps: [{ x: 1400, w: 260, h: 60 }],
          trees: [{ type: 'pine', from: -40, to: 1230, gap: [30, 56], h: [110, 190] }, { type: 'pine', from: 1600, to: 1960, gap: [30, 56], h: [110, 200] }],
          landmark: { type: 'cabin', x: 1420, s: 1 } },
        { base: 955, amp: 50, step: 60, freq: .0035, top: '#0c2647', bot: '#0a213f',
          trees: [{ type: 'pine', from: -60, to: 380, gap: [36, 64], h: [200, 320] }, { type: 'pine', from: 1560, to: 1990, gap: [36, 64], h: [200, 330] }] },
      ],
      fg: { color: '#051530', color2: '#0b2244' }, fx: 'fireflies', fxN: 26,
      swatch: ['#13285f', '#4c8a9a', '#ffd55c', '#5ce7f1'],
    },
    dawn: {
      name: 'Mint Morning', sky: ['#5ab4ec', '#9bd6f2', '#d6f1ea', '#ffe4c4'], stops: [0, .34, .58, .74],
      sun: { x: 990, y: 210, r: 78, core: '#ffffff', color: '#fff3c8', glow: '#ffe9b0' }, rays: true, rayOpacity: .22,
      clouds: { type: 'puff', colors: ['#ffffff'] },
      layers: [
        { base: 650, amp: 200, step: 80, freq: .0017, peaks: 1, top: '#acdfd6', bot: '#9bd3c8' },
        { base: 735, amp: 110, step: 70, freq: .0025, top: '#88cfb2', bot: '#7ac3a6',
          trees: [{ type: 'round', from: 200, to: 700, gap: [40, 80], h: [50, 90] }, { type: 'round', from: 1100, to: 1400, gap: [40, 80], h: [50, 90] }] },
        { base: 845, amp: 70, step: 60, freq: .003, top: '#60b991', bot: '#55ad87', bumps: [{ x: 1400, w: 200, h: 90 }],
          trees: [{ type: 'round', from: 380, to: 760, gap: [36, 64], h: [80, 140] }], flowers: 1,
          landmark: { type: 'windmill', x: 1400, s: .72 } },
        { base: 955, amp: 50, step: 60, freq: .0035, top: '#45a27d', bot: '#3c9672', flowers: 1,
          trees: [{ type: 'round', from: -60, to: 300, gap: [50, 80], h: [180, 260] }, { type: 'round', from: 1700, to: 1990, gap: [50, 80], h: [180, 260] }] },
      ],
      fg: { color: '#2d8265', color2: '#3a9474' }, fx: 'petals', fxN: 18,
      swatch: ['#5ab4ec', '#ffe4c4', '#ff9f74', '#52dfb5'],
    },
    aurora: {
      name: 'Snow Aurora', sky: ['#0a0627', '#211552', '#3a2d86', '#6e8bd0'], stops: [0, .42, .66, .8],
      moon: { x: 420, y: 170, r: 34, color: '#f4f0ff', glow: '#c9b8ff' }, stars: 120,
      aurora: ['#5cffc8', '#6fa8ff', '#d77bff'],
      layers: [
        { base: 660, amp: 290, step: 70, freq: .0016, peaks: 1, top: '#f2f4ff', mid: '#b9c3f1', bot: '#8e9ad8' },
        { base: 745, amp: 120, step: 70, freq: .0026, top: '#6d7ac5', bot: '#5f6cb8',
          trees: [{ type: 'pine', from: -40, to: 1960, gap: [30, 56], h: [70, 120], snow: 1 }] },
        { base: 850, amp: 70, step: 60, freq: .003, top: '#c4ccf4', bot: '#9ca8e4', bumps: [{ x: 1450, w: 240, h: 50 }],
          trees: [{ type: 'pine', from: 200, to: 900, gap: [40, 80], h: [100, 170], snow: 1 }],
          landmark: { type: 'cabin', x: 1460, s: 1, snow: 1 } },
        { base: 955, amp: 50, step: 60, freq: .0035, top: '#4d56a7', bot: '#434b98',
          trees: [{ type: 'pine', from: -60, to: 360, gap: [36, 64], h: [200, 320], snow: 1 }, { type: 'pine', from: 1580, to: 1990, gap: [36, 64], h: [200, 320], snow: 1 }] },
      ],
      fg: { color: '#232866', color2: '#30367c' }, fx: 'snow', fxN: 40,
      swatch: ['#211552', '#6e8bd0', '#ff84c5', '#70f3d1'],
    },
  };

  /* ── scene builder ─────────────────────────────────── */
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const f1 = n => Math.round(n * 10) / 10;
  function ridge(r, o) {
    const pts = [], p1 = r() * 100, p2 = r() * 100;
    for (let x = -160; x <= W + 160; x += o.step) {
      let y = o.base - o.amp * .55 * (.5 + .5 * Math.sin(x * o.freq + p1)) - o.amp * .3 * (.5 + .5 * Math.sin(x * o.freq * 2.7 + p2));
      if (o.peaks) y -= o.amp * .7 * Math.pow(Math.max(0, Math.sin(x * o.freq * 1.9 + p1 * 1.3)), 4);
      for (const b of o.bumps || []) y -= b.h * Math.exp(-Math.pow((x - b.x) / b.w, 2));
      y -= o.amp * .08 * (r() - .5);
      pts.push([x, y]);
    }
    return pts;
  }
  function curve(pts) {
    let d = `M${pts[0][0]},${f1(pts[0][1])}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)},${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)},${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${p2[0]},${f1(p2[1])}`;
    }
    return d;
  }
  function yAt(pts, x) {
    for (let i = 0; i < pts.length - 1; i++) if (x >= pts[i][0] && x <= pts[i + 1][0]) { const t = (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0]); return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t; }
    return pts[pts.length - 1][1];
  }
  function pine(x, y, h, c, snow) {
    const w = h * .44, p = (a, b) => `${f1(x + a * w)},${f1(y - b * h)}`;
    let s = `<path fill="${c}" d="M${p(0, 1)}L${p(.3, .64)}L${p(.17, .64)}L${p(.42, .3)}L${p(.26, .3)}L${p(.5, 0)}L${p(-.5, 0)}L${p(-.26, .3)}L${p(-.42, .3)}L${p(-.17, .64)}L${p(-.3, .64)}Z"/>`;
    if (snow) s += `<path fill="#eef2ff" opacity=".9" d="M${p(0, 1)}L${p(.16, .8)}L${p(.05, .78)}L${p(0, .82)}L${p(-.06, .77)}L${p(-.16, .8)}Z M${p(-.24, .62)}L${p(-.12, .56)}L${p(0, .6)}L${p(.12, .56)}L${p(.24, .62)}L${p(.17, .64)}L${p(-.17, .64)}Z"/>`;
    return s;
  }
  function roundTree(x, y, h, c) {
    const r = h * .34;
    return `<g fill="${c}"><rect x="${f1(x - h * .04)}" y="${f1(y - h * .45)}" width="${f1(h * .08)}" height="${f1(h * .46)}"/>` +
      `<circle cx="${f1(x)}" cy="${f1(y - h * .62)}" r="${f1(r)}"/><circle cx="${f1(x - r * .7)}" cy="${f1(y - h * .5)}" r="${f1(r * .72)}"/><circle cx="${f1(x + r * .72)}" cy="${f1(y - h * .48)}" r="${f1(r * .7)}"/></g>`;
  }
  function lighthouse(x, y, c, id) {
    const g = `<g>
      <radialGradient id="${id}lh" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(${x} ${y - 236}) scale(140)"><stop offset="0" stop-color="#fff1c2" stop-opacity=".95"/><stop offset="1" stop-color="#ffd28a" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}bm" x1="0" x2="1"><stop offset="0" stop-color="#fff1c2" stop-opacity=".55"/><stop offset="1" stop-color="#fff1c2" stop-opacity="0"/></linearGradient>
      <g class="beam" style="transform-origin:${x}px ${y - 236}px"><path d="M${x},${y - 236} L${x + 900},${y - 330} L${x + 900},${y - 150} Z" fill="url(#${id}bm)"/></g>
      <path fill="${c}" d="M${x - 34},${y} L${x - 22},${y - 210} L${x + 22},${y - 210} L${x + 34},${y} Z"/>
      <path fill="#ffffff" opacity=".13" d="M${x - 30},${y - 60} L${x - 27},${y - 100} L${x + 27},${y - 100} L${x + 30},${y - 60} Z M${x - 25},${y - 140} L${x - 23},${y - 175} L${x + 23},${y - 175} L${x + 25},${y - 140} Z"/>
      <rect x="${x - 32}" y="${y - 216}" width="64" height="9" rx="3" fill="${c}"/>
      <rect x="${x - 16}" y="${y - 252}" width="32" height="36" rx="4" fill="#ffe6a6" class="lamp"/>
      <circle cx="${x}" cy="${y - 236}" r="140" fill="url(#${id}lh)" class="lamp"/>
      <path fill="${c}" d="M${x - 22},${y - 252} Q${x},${y - 292} ${x + 22},${y - 252} Z"/><rect x="${x - 2}" y="${y - 302}" width="4" height="16" fill="${c}"/>
      <rect x="${x - 8}" y="${y - 120}" width="16" height="22" rx="8" fill="#ffd98f" opacity=".85"/>
    </g>`;
    return g;
  }
  function cabin(x, y, c, id, snow) {
    const wc = '#ffcf6b';
    return `<g>
      <radialGradient id="${id}cw" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(${x} ${y - 46}) scale(150)"><stop offset="0" stop-color="${wc}" stop-opacity=".55"/><stop offset="1" stop-color="${wc}" stop-opacity="0"/></radialGradient>
      <circle cx="${x}" cy="${y - 46}" r="150" fill="url(#${id}cw)" class="lamp"/>
      <rect x="${x + 26}" y="${y - 132}" width="18" height="44" fill="${c}"/>
      <circle class="smoke" cx="${x + 35}" cy="${y - 142}" r="10" fill="#dfe8ff" style="animation-delay:0s"/><circle class="smoke" cx="${x + 35}" cy="${y - 142}" r="10" fill="#dfe8ff" style="animation-delay:1.7s"/><circle class="smoke" cx="${x + 35}" cy="${y - 142}" r="10" fill="#dfe8ff" style="animation-delay:3.4s"/>
      <rect x="${x - 62}" y="${y - 80}" width="124" height="82" fill="${c}"/>
      <path fill="${c}" d="M${x - 80},${y - 76} L${x},${y - 136} L${x + 80},${y - 76} Z"/>
      ${snow ? `<path fill="#f2f5ff" d="M${x - 84},${y - 74} L${x},${y - 140} L${x + 84},${y - 74} L${x + 70},${y - 72} Q${x + 40},${y - 84} ${x + 20},${y - 96} Q${x},${y - 112} ${x - 30},${y - 92} Q${x - 56},${y - 76} ${x - 84},${y - 74} Z"/>` : ''}
      <rect x="${x - 44}" y="${y - 60}" width="30" height="26" rx="3" fill="${wc}" class="lamp"/><rect x="${x + 14}" y="${y - 60}" width="30" height="26" rx="3" fill="${wc}" class="lamp" style="animation-delay:.8s"/>
      <path d="M${x - 29},${y - 60}v26M${x - 44},${y - 47}h30M${x + 29},${y - 60}v26M${x + 14},${y - 47}h30" stroke="${c}" stroke-width="3"/>
      <rect x="${x - 10}" y="${y - 30}" width="20" height="32" rx="2" fill="${c}" stroke="#ffcf6b" stroke-opacity=".4" stroke-width="2"/>
    </g>`;
  }
  function windmill(x, y) {
    const body = '#fff4e2', shade = '#f1d9bd', cap = '#ff9f8a';
    let blades = '';
    for (let k = 0; k < 4; k++) blades += `<g transform="rotate(${k * 90} ${x} ${y - 236})"><rect x="${x - 4}" y="${y - 236 - 150}" width="8" height="150" rx="3" fill="${shade}"/><rect x="${x + 4}" y="${y - 236 - 146}" width="34" height="118" rx="4" fill="${body}" stroke="${shade}" stroke-width="3"/><path d="M${x + 4},${y - 236 - 118}h34M${x + 4},${y - 236 - 88}h34M${x + 4},${y - 236 - 58}h34" stroke="${shade}" stroke-width="3"/></g>`;
    return `<g>
      <path fill="${body}" d="M${x - 46},${y} L${x - 28},${y - 220} L${x + 28},${y - 220} L${x + 46},${y} Z"/>
      <path fill="${shade}" d="M${x + 6},${y} L${x + 10},${y - 220} L${x + 28},${y - 220} L${x + 46},${y} Z"/>
      <rect x="${x - 10}" y="${y - 150}" width="16" height="22" rx="8" fill="#7cc3e6"/><rect x="${x - 14}" y="${y - 40}" width="22" height="40" rx="11" fill="#c98a6a"/>
      <path fill="${cap}" d="M${x - 36},${y - 218} Q${x},${y - 280} ${x + 36},${y - 218} Z"/>
      <g class="blades">${blades}<circle cx="${x}" cy="${y - 236}" r="12" fill="${cap}"/></g>
    </g>`;
  }
  function grass(r, from, to, dir, color, color2) {
    let s = '';
    for (let i = 0; i < 70; i++) {
      const t = r(), x = from + (to - from) * t;
      const edge = dir < 0 ? 1 - t : t;            // taller toward the screen edge
      const h = 60 + 300 * Math.pow(edge, 1.6) * (.5 + r() * .7), lean = (r() - .5) * 90 + dir * -30 * edge, w = 7 + r() * 9;
      const c = r() < .35 ? color2 : color;
      s += `<path fill="${c}" d="M${f1(x - w)},${H + 10} Q${f1(x - w * .3 + lean * .4)},${f1(H - h * .55)} ${f1(x + lean)},${f1(H - h)} Q${f1(x + w * .3 + lean * .4)},${f1(H - h * .55)} ${f1(x + w)},${H + 10} Z"/>`;
    }
    for (let i = 0; i < 5; i++) {               // broad leaves
      const t = r(), x = from + (to - from) * t, edge = dir < 0 ? 1 - t : t, len = 120 + 200 * edge, ang = dir < 0 ? -30 - r() * 40 : -150 + r() * 40;
      s += `<ellipse cx="${f1(x)}" cy="${H - 20}" rx="${f1(len)}" ry="${f1(len * .16)}" fill="${color}" transform="rotate(${f1(ang)} ${f1(x)} ${H - 20})"/>`;
    }
    return s;
  }

  function buildScene(key, uid) {
    const T = TONES[key], r = rng(key.length * 977 + 31), id = `${uid}${key}`;
    let defs = '', body = '';
    defs += `<linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1">${T.sky.map((c, i) => `<stop offset="${T.stops[i]}" stop-color="${c}"/>`).join('')}</linearGradient>`;
    defs += `<filter id="${id}b8" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="8"/></filter><filter id="${id}b30" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="28"/></filter>`;
    body += `<rect width="${W}" height="${H}" fill="url(#${id}sky)"/>`;
    if (T.stars) for (let i = 0; i < T.stars; i++) body += `<circle class="twinkle" style="--t:${f1(1.5 + r() * 3)}s;animation-delay:${f1(-r() * 4)}s" cx="${f1(r() * W)}" cy="${f1(r() * 560)}" r="${f1(.6 + r() * r() * 2.4)}" fill="#fff"/>`;
    if (T.aurora) {
      T.aurora.forEach((c, i) => {
        defs += `<linearGradient id="${id}au${i}" x1="0" x2="1"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset=".3" stop-color="${c}" stop-opacity=".9"/><stop offset=".7" stop-color="${c}" stop-opacity=".7"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`;
        const pts = []; const ph = r() * 9;
        for (let x = -100; x <= W + 100; x += 120) pts.push([x, 150 + i * 90 + Math.sin(x * .004 + ph) * 80 + Math.sin(x * .011 + ph) * 24]);
        body += `<g class="aur" style="animation-delay:${-i * 3}s"><path d="${curve(pts)}" fill="none" stroke="url(#${id}au${i})" stroke-width="${170 - i * 25}" filter="url(#${id}b30)" opacity="1" style="mix-blend-mode:screen"/>` +
          `<path d="${curve(pts.map(p => [p[0], p[1] - 40]))}" fill="none" stroke="url(#${id}au${i})" stroke-width="16" filter="url(#${id}b8)" opacity=".95"/>` +
          `<path d="${curve(pts.map(p => [p[0], p[1] - 40]))}" fill="none" stroke="url(#${id}au${i})" stroke-width="3" opacity=".8"/></g>`;
      });
    }
    const cel = T.sun || T.moon;
    if (cel) {
      defs += `<radialGradient id="${id}glow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(${cel.x} ${cel.y}) scale(${T.sun ? 760 : 420})"><stop offset="0" stop-color="${cel.glow}" stop-opacity=".75"/><stop offset=".35" stop-color="${cel.glow}" stop-opacity=".28"/><stop offset="1" stop-color="${cel.glow}" stop-opacity="0"/></radialGradient>`;
      body += `<circle cx="${cel.x}" cy="${cel.y}" r="${T.sun ? 760 : 420}" fill="url(#${id}glow)"/>`;
      if (T.rays) {
        defs += `<radialGradient id="${id}ray" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(${cel.x} ${cel.y}) scale(1300)"><stop offset="0" stop-color="${cel.glow}" stop-opacity="${T.rayOpacity || .3}"/><stop offset="1" stop-color="${cel.glow}" stop-opacity="0"/></radialGradient>`;
        let rays = '';
        for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, b = a + .07; rays += `M${cel.x},${cel.y}L${f1(cel.x + Math.cos(a) * 1400)},${f1(cel.y + Math.sin(a) * 1400)}L${f1(cel.x + Math.cos(b) * 1400)},${f1(cel.y + Math.sin(b) * 1400)}Z`; }
        body += `<g class="rays" style="transform-origin:${cel.x}px ${cel.y}px"><path d="${rays}" fill="url(#${id}ray)"/></g>`;
      }
      defs += `<radialGradient id="${id}disc" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="${T.sun ? cel.core : '#ffffff'}"/><stop offset="1" stop-color="${cel.color}"/></radialGradient>`;
      body += `<circle cx="${cel.x}" cy="${cel.y}" r="${f1(cel.r * 1.5)}" fill="${cel.color}" opacity=".25"/><circle cx="${cel.x}" cy="${cel.y}" r="${cel.r}" fill="url(#${id}disc)"/>`;
      if (T.moon) body += `<g fill="#b9c7e6" opacity=".35"><circle cx="${cel.x - cel.r * .3}" cy="${cel.y - cel.r * .2}" r="${f1(cel.r * .18)}"/><circle cx="${cel.x + cel.r * .25}" cy="${cel.y + cel.r * .3}" r="${f1(cel.r * .12)}"/><circle cx="${cel.x + cel.r * .35}" cy="${cel.y - cel.r * .35}" r="${f1(cel.r * .08)}"/></g>`;
    }
    if (T.clouds) {
      let cl = '';
      if (T.clouds.type === 'streak') {
        for (let i = 0; i < 9; i++) { const c = T.clouds.colors[i % T.clouds.colors.length]; cl += `<ellipse cx="${f1(r() * W)}" cy="${f1(330 + r() * 260)}" rx="${f1(220 + r() * 320)}" ry="${f1(10 + r() * 16)}" fill="${c}" opacity="${T.clouds.opacity || (.4 + r() * .3)}"/>`; }
        body += `<g class="drift" filter="url(#${id}b8)">${cl}</g>`;
      } else {
        for (let i = 0; i < 5; i++) {
          const cx = 120 + i * 400 + r() * 160, cy = 150 + r() * 230, s = .7 + r() * .6;
          cl += `<g opacity=".92" fill="#fff"><ellipse cx="${f1(cx)}" cy="${f1(cy + 28 * s)}" rx="${f1(120 * s)}" ry="${f1(26 * s)}"/><circle cx="${f1(cx - 50 * s)}" cy="${f1(cy + 10 * s)}" r="${f1(36 * s)}"/><circle cx="${f1(cx)}" cy="${f1(cy - 8 * s)}" r="${f1(52 * s)}"/><circle cx="${f1(cx + 56 * s)}" cy="${f1(cy + 12 * s)}" r="${f1(34 * s)}"/></g>`;
        }
        body += `<g class="drift">${cl}</g>`;
      }
    }
    T.layers.forEach((L, li) => {
      if (L.water) {
        defs += `<linearGradient id="${id}wat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.top}"/><stop offset="1" stop-color="${L.bot}"/></linearGradient>`;
        body += `<rect x="0" y="${L.water}" width="${W}" height="${H - L.water}" fill="url(#${id}wat)"/>`;
        if (cel) for (let k = 0; k < 9; k++) { const w = (230 - k * 22) * (.7 + r() * .4); body += `<rect class="shimmer" style="animation-delay:${f1(-r() * 2)}s" x="${f1(cel.x - w / 2 + (r() - .5) * 30)}" y="${L.water + 10 + k * 13}" width="${f1(w)}" height="4" rx="2" fill="${L.glint}" opacity=".75"/>`; }
        return;
      }
      const pts = ridge(r, L), d = curve(pts);
      defs += `<linearGradient id="${id}L${li}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.top}"/>${L.mid ? `<stop offset=".32" stop-color="${L.mid}"/>` : ''}<stop offset="${L.mid ? .7 : 1}" stop-color="${L.bot}"/></linearGradient>`;
      body += `<path d="${d}L${W + 160},${H + 20}L-160,${H + 20}Z" fill="url(#${id}L${li})"/>`;
      if (L.rim) body += `<path d="${d}" fill="none" stroke="${L.rim}" stroke-width="3" opacity=".45"/>`;
      for (const tr of L.trees || []) {
        for (let x = tr.from; x < tr.to; x += tr.gap[0] + r() * (tr.gap[1] - tr.gap[0])) {
          const y = yAt(pts, x) + 6, h = tr.h[0] + r() * (tr.h[1] - tr.h[0]);
          body += tr.type === 'pine' ? pine(x, y, h, L.bot, tr.snow) : roundTree(x, y, h, L.bot);
        }
      }
      if (L.flowers) {
        const cols = ['#ffffff', '#ffd1df', '#fff0a8', '#ffb3c7'];
        for (let i = 0; i < 46; i++) { const x = r() * W, y = yAt(pts, x) + 14 + r() * 60; body += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(3 + r() * 4)}" fill="${cols[i % 4]}" opacity=".9"/>`; }
      }
      if (L.landmark) {
        const lm = L.landmark, y = yAt(pts, lm.x) + 8;
        const art = lm.type === 'lighthouse' ? lighthouse(lm.x, y, L.bot, id) : lm.type === 'cabin' ? cabin(lm.x, y, L.bot, id, lm.snow) : windmill(lm.x, y);
        body += lm.s && lm.s !== 1 ? `<g transform="translate(${lm.x} ${f1(y)}) scale(${lm.s}) translate(${-lm.x} ${f1(-y)})">${art}</g>` : art;
      }
    });
    // fog between the mid layers and the foreground (depth)
    defs += `<linearGradient id="${id}fog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.sky[3]}" stop-opacity="0"/><stop offset=".5" stop-color="${T.sky[3]}" stop-opacity=".18"/><stop offset="1" stop-color="${T.sky[3]}" stop-opacity="0"/></linearGradient>`;
    body += `<rect x="0" y="780" width="${W}" height="200" fill="url(#${id}fog)"/>`;
    // foreground ground + grass framing the screen edges
    const g = ridge(r, { base: 1050, amp: 34, step: 80, freq: .003 });
    body += `<path d="${curve(g)}L${W + 160},${H + 20}L-160,${H + 20}Z" fill="${T.fg.color}"/>`;
    body += grass(r, -40, 520, -1, T.fg.color, T.fg.color2) + grass(r, 1400, 1960, 1, T.fg.color, T.fg.color2);
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${body}</svg>`;
  }

  function particles(key) {
    const T = TONES[key], fx = $('#fx'), r = rng(7);
    fx.className = 'fx ' + T.fx;
    let s = '';
    for (let i = 0; i < T.fxN; i++) {
      const size = T.fx === 'fireflies' ? 10 + r() * 14 : T.fx === 'petals' ? 8 + r() * 8 : T.fx === 'snow' ? 3 + r() * 6 : 4 + r() * 7;
      const y = T.fx === 'snow' || T.fx === 'petals' ? -5 + r() * 20 : 35 + r() * 60;
      s += `<i style="--x:${f1(r() * 100)}%;--y:${f1(y)}%;--s:${f1(size)}px;--d:${f1(T.fx === 'snow' ? 9 + r() * 8 : 7 + r() * 9)}s;--dl:${f1(-r() * 14)}s"></i>`;
    }
    fx.innerHTML = s;
  }

  /* ── state ─────────────────────────────────────────── */
  const KEY = 'phonics-home.a2'; // new key: the archived A (_archive/a-v1) kept 'phonics-home.a' with another shape
  const QPOOL = ['toy-catch', 'puzzle', 'phonics-run', 'phonics-match'];
  const TOGETHER = ['eye-catch', 'croco', 'magic-block'];
  const qs = new URLSearchParams(location.search);
  const DEMO = { tone: 'sunset', perDay: 3, alert: 15, off: [], sfx: true, bgm: true, done: ['toy-catch'], stars: 120, xp: 12, lv: 3, stickers: ['monkey', 'mouse', 'map'], gift: false, newSticker: null };
  const FRESH = { ...DEMO, done: [], stars: 0, xp: 0, lv: 1, stickers: [], gift: false };
  let S;
  try { S = qs.has('reset') ? null : JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  S = Object.assign({}, qs.has('reset') ? FRESH : DEMO, S || {});
  if (qs.get('tone') && TONES[qs.get('tone')]) S.tone = qs.get('tone');
  if (qs.has('done')) { const n = +qs.get('done') || 0; S.done = quest().slice(0, n); S.gift = false; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } };

  function quest() { return QPOOL.filter(id => !(S && S.off || []).includes(id)).slice(0, S ? S.perDay : 3); }
  const current = () => quest().find(id => !S.done.includes(id));
  const allDone = () => quest().every(id => S.done.includes(id));
  const G = id => window.GAME(id);
  const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
  const todayIdx = (() => { const d = new Date().getDay(); return d >= 1 && d <= 5 ? d - 1 : -1; })();

  /* ── sound (tiny WebAudio blips) ───────────────────── */
  let AC;
  function sfx(kind) {
    if (!S.sfx) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const seq = { tap: [[660, .06]], pop: [[520, .07], [780, .09]], win: [[523, .1], [659, .1], [784, .1], [1047, .22]], gift: [[784, .08], [988, .08], [1175, .08], [1568, .3]], no: [[240, .12]] }[kind] || [[600, .05]];
      let t = AC.currentTime;
      for (const [f, d] of seq) {
        const o = AC.createOscillator(), g = AC.createGain();
        o.type = kind === 'no' ? 'triangle' : 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.18, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); t += d * .8;
      }
    } catch (e) { /* audio blocked */ }
  }
  function say(text) {
    try { if (!('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = .85; speechSynthesis.speak(u); } catch (e) { }
  }

  /* ── render ────────────────────────────────────────── */
  function setTone(key) {
    S.tone = key; document.body.dataset.tone = key; save();
    $('#scene').innerHTML = buildScene(key, 'm');
    particles(key);
  }
  function render() {
    const q = quest(), cur = current(), n = q.filter(id => S.done.includes(id)).length;
    $('#starCount').textContent = S.stars;
    $('#stickerCount').textContent = `${S.stickers.length}/${window.M_WORDS.length}`;
    $('#tileStickers').textContent = `${S.stickers.length} / ${window.M_WORDS.length}`;
    $('#lv').textContent = S.lv;
    $('#xpFill').style.width = `${Math.max(4, S.xp / 20 * 100)}%`;
    $('#xpText').textContent = `${S.xp}/20`;
    // rail
    $('#giftDots').innerHTML = q.map(id => `<i class="${S.done.includes(id) ? 'on' : ''}"></i>`).join('');
    const ready = allDone() && !S.gift;
    $('#giftBadge').hidden = !ready; $('#tileGift').classList.toggle('ready', ready);
    // quest panel
    $('#days').innerHTML = DAYS.map((d, i) => `<span class="${i === todayIdx ? 'today' : ''} ${i === todayIdx && allDone() ? 'star' : ''}"><i>${i === todayIdx && allDone() ? '<img src="assets/icons/star.webp" alt="">' : ''}</i>${d[0]}</span>`).join('');
    $('#qlist').innerHTML = q.map(id => {
      const g = G(id), st = S.done.includes(id) ? 'done' : id === cur ? 'now' : 'next';
      const icon = st === 'done' ? '#i-check' : st === 'now' ? '#i-play' : '#i-lock';
      return `<li class="q ${st}" data-id="${id}"><img src="${g.img}" alt=""><b>${g.title}</b><span class="st"><svg class="ic ${st === 'now' ? 'fill' : ''}"><use href="${icon}"/></svg></span></li>`;
    }).join('');
    $('#qFill').style.width = `${Math.max(6, n / q.length * 100)}%`;
    $('#qText').textContent = `${n}/${q.length}`;
    $('.chest').classList.toggle('ready', ready);
    // stage + play
    const pg = cur ? G(cur) : G('phonics-match');
    $('#posterImg').src = cur ? pg.img : S.gift ? G('croco').img : G(q[q.length - 1]).img;
    $('#posterRibbon').textContent = cur ? 'NEXT' : S.gift ? 'FREE PLAY' : 'ALL CLEAR';
    $('#posterNum').textContent = cur ? `${q.indexOf(cur) + 1}/${q.length}` : `${q.length}/${q.length}`;
    $('#bobo').src = cur ? 'assets/chars/bobo-point.webp' : 'assets/chars/bobo-jump.webp';
    if (cur) { $('#playLabel').textContent = 'PLAY'; $('#playName').textContent = pg.title; $('#playThumb').src = pg.img; $('#playThumb').hidden = false; }
    else if (!S.gift) { $('#playLabel').textContent = 'GIFT!'; $('#playName').textContent = 'Daily Gift'; $('#playThumb').src = 'assets/icons/gift.webp'; }
    else { $('#playLabel').textContent = 'PLAY'; $('#playName').textContent = 'All Games'; $('#playThumb').src = 'assets/icons/gamepad.webp'; }
    $('#btnPlay .pl use').setAttribute('href', cur || S.gift ? '#i-play' : '#i-gift');
    $('#gamesLock').hidden = allDone();
  }

  /* ── modal panels ──────────────────────────────────── */
  let openName = null;
  function open(name, arg) {
    openName = name;
    const P = PANELS[name]; if (!P) return;
    const panel = $('#panel');
    panel.className = 'panel big ' + (P.size || '');
    $('#ptab').innerHTML = P.tab(arg);
    $('#pbody').innerHTML = P.body(arg);
    $('#dim').hidden = false; $('#modal').hidden = false;
    panel.style.animation = 'none'; void panel.offsetWidth; panel.style.animation = '';
    P.after && P.after(arg);
    sfx('pop');
  }
  function close() { $('#dim').hidden = true; $('#modal').hidden = true; openName = null; render(); }

  const tags = g => `<span class="${g.players === 2 ? 'p2' : ''}">${g.players}P</span>` + g.skills.map(s => `<span><svg class="ic"><use href="#i-${s === 'listen' ? 'ear' : 'mic'}"/></svg></span>`).join('');
  const dayName = () => ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'][new Date().getDay()];

  function mapCard() {
    const q = quest(), cur = current(), n = q.filter(id => S.done.includes(id)).length;
    const xs = q.map((_, i) => 12 + i * (64 / Math.max(1, q.length - 1))), ys = q.map((_, i) => i % 2 ? 36 : 62);
    const pts = xs.map((x, i) => [x, ys[i]]).concat([[88, 48]]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ',' + p[1]).join('');
    return `<div class="mapwrap"><div class="mapcard">
      <svg class="route" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="var(--ink-soft)" stroke-width="1.2" stroke-dasharray="2.4 2.4" vector-effect="non-scaling-stroke" style="stroke-width:calc(var(--u)*.6)"/></svg>
      ${q.map((id, i) => `<img class="mapnode ${S.done.includes(id) ? '' : id === cur ? 'now' : 'dim'}" style="left:${xs[i]}%;top:${ys[i]}%" src="${G(id).img}" alt="">`).join('')}
      <img class="mapgift" style="left:88%;top:48%" src="assets/icons/gift.webp" alt="">
    </div></div>
    <div class="mapbar"><div class="bar"><i style="width:${Math.max(8, n / q.length * 100)}%"></i><span>${n}/${q.length}</span></div></div>`;
  }
  function giftSVG(top, left, right, rib, ribD) {
    return `<svg viewBox="0 0 200 200"><g class="body">
      <path d="M30,86 L100,116 L100,180 L30,150Z" fill="${left}"/><path d="M100,116 L170,86 L170,150 L100,180Z" fill="${right}"/>
      <path d="M58,98 L72,104 L72,168 L58,162Z" fill="${rib}"/><path d="M128,104 L142,98 L142,162 L128,168Z" fill="${ribD}"/></g>
      <g class="lid"><path d="M24,68 L100,100 L100,118 L24,86Z" fill="${left}"/><path d="M100,100 L176,68 L176,86 L100,118Z" fill="${right}"/>
      <path d="M100,36 L176,68 L100,100 L24,68Z" fill="${top}"/>
      <path d="M58,82.3 L72,88.2 L148,56.2 L134,50.3Z" fill="${rib}"/><path d="M128,88.2 L142,82.3 L66,50.3 L52,56.2Z" fill="${rib}"/>
      <path d="M58,82.3 L72,88.2 L72,106.2 L58,100.3Z" fill="${rib}"/><path d="M128,88.2 L142,82.3 L142,100.3 L128,106.2Z" fill="${ribD}"/>
      <ellipse cx="84" cy="52" rx="20" ry="11" transform="rotate(-28 84 52)" fill="${rib}" stroke="${ribD}" stroke-width="3"/><ellipse cx="116" cy="52" rx="20" ry="11" transform="rotate(28 116 52)" fill="${rib}" stroke="${ribD}" stroke-width="3"/>
      <path d="M96,64 Q86,80 78,84 M104,64 Q114,80 122,84" stroke="${ribD}" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="100" cy="62" r="8" fill="${ribD}"/>
      <ellipse cx="128" cy="40" rx="13" ry="6" transform="rotate(-35 128 40)" fill="#5cc46b"/><ellipse cx="138" cy="50" rx="11" ry="5" transform="rotate(10 138 50)" fill="#3f9f53"/><ellipse cx="72" cy="42" rx="11" ry="5" transform="rotate(30 72 42)" fill="#3f9f53"/>
      <circle cx="122" cy="34" r="3.4" fill="#ffd36b"/></g></svg>`;
  }

  const PANELS = {
    complete: {
      size: 'mid',
      tab: () => `${dayName()}<small>QUEST</small>`,
      body: id => {
        const cur = current(), g = cur && G(cur);
        return `<div class="stars3"><img src="assets/icons/star.webp" alt=""><img src="assets/icons/star.webp" alt=""><img src="assets/icons/star.webp" alt=""></div>
          <div class="cap">GREAT JOB!</div>${mapCard()}
          <div class="reward"><span class="chip"><img src="assets/icons/star.webp" alt="">+10</span><span class="chip"><img src="${G(id).img}" alt="" style="border-radius:50%;object-fit:cover">${G(id).title}</span></div>
          <div class="row">${g
            ? `<button class="gbtn ghost small" data-act="close"><svg class="ic"><use href="#i-home"/></svg></button><button class="gbtn" data-act="next"><svg class="ic fill"><use href="#i-play"/></svg>NEXT · ${g.title}</button>`
            : `<button class="gbtn gold" data-act="gift"><svg class="ic"><use href="#i-gift"/></svg>OPEN GIFT</button>`}</div>`;
      },
      after: () => sfx('win'),
    },
    gift: {
      size: 'mid',
      tab: () => 'DAILY GIFT',
      body: () => {
        const ready = allDone(), q = quest(), n = q.filter(id => S.done.includes(id)).length;
        const boxes = [['#62e3c9', '#3cc7ae', '#26a48f', '#ffe08a', '#f2b640'], ['#ffa093', '#f57466', '#d9564c', '#fff1c9', '#f0c46e'], ['#8279f2', '#5b52d6', '#4238b5', '#7be0c8', '#3fb99d']];
        return `<div class="giftstage"><div class="cap sm">${S.gift ? 'SEE YOU TOMORROW!' : ready ? 'PICK A GIFT!' : 'PLAY TODAY\'S GAMES'}</div>
          <div class="burst" id="burst"></div>
          <div class="gifts ${S.gift ? 'chosen' : ready ? 'ready' : 'locked'}" id="gifts">${boxes.map((b, i) => `<button class="gbox ${S.gift && i === 1 ? 'open' : ''}" data-i="${i}" aria-label="gift">${giftSVG(...b)}</button>`).join('')}</div>
          <div class="reveal ${S.gift ? 'on' : ''}" id="reveal">${S.gift && S.newSticker ? `<img src="assets/words/${S.newSticker}.webp" alt=""><b>${S.newSticker}</b>` : ''}</div></div>
          ${ready ? (S.gift ? `<div class="row"><button class="gbtn blue" data-act="games"><svg class="ic"><use href="#i-grid"/></svg>ALL GAMES</button></div>` : `<div class="row" id="collectRow" hidden><button class="gbtn gold" data-act="collect"><svg class="ic"><use href="#i-check"/></svg>COLLECT</button></div>`)
            : `<div class="lockline"><svg class="ic"><use href="#i-lock"/></svg><div class="bar"><i style="width:${Math.max(8, n / q.length * 100)}%"></i><span>${n}/${q.length}</span></div></div>`}`;
      },
    },
    games: {
      tab: () => `<svg class="ic"><use href="#i-grid"/></svg>ALL GAMES`,
      body: () => {
        const q = quest(), unlocked = allDone();
        const n = q.filter(id => S.done.includes(id)).length;
        const list = window.GAMES.filter(g => !S.off.includes(g.id));
        return (unlocked ? '' : `<div class="lockhint"><img src="assets/icons/lock.webp" alt=""><div class="bar"><i style="width:${Math.max(8, n / q.length * 100)}%"></i><span>${n}/${q.length}</span></div></div>`) +
          `<div class="ggrid">${list.map(g => {
            const open = unlocked || q.includes(g.id) && (S.done.includes(g.id) || g.id === current());
            return `<button class="gcard" data-game="${g.id}" data-locked="${open ? 0 : 1}"><img src="${g.img}" alt=""><div class="gn"><b>${g.title}</b><span class="tags">${tags(g)}</span></div>${open ? '' : '<span class="glock"><span><svg class="ic"><use href="#i-lock"/></svg></span></span>'}</button>`;
          }).join('')}</div>`;
      },
    },
    together: {
      size: 'mid',
      tab: () => `<svg class="ic"><use href="#i-two"/></svg>TOGETHER`,
      body: () => `<div class="tgrid">${TOGETHER.filter(id => !S.off.includes(id)).map(id => { const g = G(id); return `<div class="tcard"><span class="badge2"><svg class="ic"><use href="#i-two"/></svg>2P</span><img src="${g.img}" alt=""><b>${g.title}</b><button class="gbtn teal" data-game="${id}"><svg class="ic fill"><use href="#i-play"/></svg>PLAY</button></div>`; }).join('')}</div>`,
    },
    stickers: {
      tab: () => `STICKERS<small>${S.stickers.length}/${window.M_WORDS.length}</small>`,
      body: () => `<div class="sgrid">${window.M_WORDS.map((w, i) => S.stickers.includes(w)
        ? `<div class="slot got" style="--r:${(i * 37 % 7) - 3}deg"><img src="assets/words/${w}.webp" alt=""><b>${w}</b>${w === S.newSticker ? '<span class="new">NEW</span>' : ''}</div>`
        : `<div class="slot empty"><img src="assets/words/${w}.webp" alt=""><b></b></div>`).join('')}</div>`,
    },
    week: {
      size: 'mid',
      tab: () => 'THIS WEEK',
      body: () => `<div class="wk"><div class="bigletter">Mm<button class="sq" data-say="m, m, moon" aria-label="Listen"><svg class="ic"><use href="#i-sound"/></svg></button></div>
        <div class="wwords">${window.M_WORDS.slice(0, 8).map(w => `<button data-say="${w}"><img src="assets/words/${w}.webp" alt=""><b>${w}</b></button>`).join('')}</div></div>`,
    },
    theme: {
      tab: () => `<svg class="ic"><use href="#i-palette"/></svg>THEME`,
      body: () => `<div class="tgrid4">${Object.entries(TONES).map(([k, T]) => `<button class="tone ${S.tone === k ? 'on' : ''}" data-pick-tone="${k}"><span class="ok"><svg class="ic"><use href="#i-check"/></svg></span><div class="mini">${buildScene(k, 't')}</div><b>${T.name}</b><div class="sw">${T.swatch.map(c => `<i style="background:${c}"></i>`).join('')}</div></button>`).join('')}</div>`,
    },
    gate: {
      size: 'narrow',
      tab: () => 'PARENTS',
      body: () => `<div class="gate"><button class="hold" id="hold" aria-label="Hold"><svg class="ringp" viewBox="0 0 104 104"><circle class="bg" cx="52" cy="52" r="48"/><circle class="fg" id="holdRing" cx="52" cy="52" r="48"/></svg><svg class="ic"><use href="#i-lock"/></svg></button><p>2초 동안 꾹 눌러 주세요</p></div>`,
      after: () => holdGate(),
    },
    parent: {
      tab: () => '부모님 설정',
      body: () => {
        const q = quest();
        return `<div class="pset"><div class="pcol">
          <div class="sec"><h4><svg class="ic"><use href="#i-sound"/></svg>소리</h4>
            <div class="tg"><span><svg class="ic"><use href="#i-sound"/></svg>효과음</span><button class="sw2 ${S.sfx ? 'on' : ''}" data-set="sfx" aria-label="효과음"></button></div>
            <div class="tg"><span><svg class="ic"><use href="#i-music"/></svg>배경 음악</span><button class="sw2 ${S.bgm ? 'on' : ''}" data-set="bgm" aria-label="배경 음악"></button></div></div>
          <div class="sec"><h4><svg class="ic"><use href="#i-layers"/></svg>하루 놀이 수</h4><div class="chips">${[2, 3, 4].map(n => `<button class="gbtn ${S.perDay === n ? 'on' : ''}" data-per="${n}">${n}개</button>`).join('')}</div></div>
          <div class="sec"><h4><svg class="ic"><use href="#i-clock"/></svg>놀이 시간 알림</h4><div class="chips">${[10, 15, 20].map(n => `<button class="gbtn ${S.alert === n ? 'on' : ''}" data-alert="${n}">${n}분</button>`).join('')}</div></div>
          <div class="sec"><h4><svg class="ic"><use href="#i-cal"/></svg>이번 주</h4><div class="wkrow">${['월', '화', '수', '목', '금'].map((d, i) => {
            const isT = i === todayIdx, done = isT ? q.filter(id => S.done.includes(id)) : [];
            return `<div class="wkday ${isT ? 'today' : ''}">${d}${isT && allDone() ? '<img class="st" src="assets/icons/star.webp" alt="">' : ''}<div class="thumbs">${isT ? q.map(id => done.includes(id) ? `<img src="${G(id).img}" alt="">` : '<i></i>').join('') : '<i></i>'}</div><small>${isT ? `${done.length}/${q.length}` : '–'}</small></div>`;
          }).join('')}</div></div>
        </div><div class="pcol">
          <div class="sec"><h4><svg class="ic"><use href="#i-pad"/></svg>게임 켜기·끄기</h4><div class="glist">${window.GAMES.map(g => `<div class="gl ${S.off.includes(g.id) ? 'off' : ''}"><img src="${g.img}" alt=""><div><b>${g.title}</b><small>${g.ko} · ${g.players}인${q.includes(g.id) ? ' · 오늘' : ''}</small></div><button class="sw2 ${S.off.includes(g.id) ? '' : 'on'}" data-game-toggle="${g.id}" aria-label="${g.ko}"></button></div>`).join('')}</div></div>
        </div></div>`;
      },
    },
  };

  function holdGate() {
    const btn = $('#hold'), ring = $('#holdRing'); let t0 = 0, raf = 0;
    const L = 302;
    const stop = () => { cancelAnimationFrame(raf); t0 = 0; ring.style.transition = 'stroke-dashoffset .25s'; ring.style.strokeDashoffset = L; };
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / 2000);
      ring.style.strokeDashoffset = L * (1 - p);
      if (p >= 1) { sfx('win'); open('parent'); return; }
      raf = requestAnimationFrame(tick);
    };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); ring.style.transition = 'none'; t0 = performance.now(); sfx('tap'); tick(); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, () => { if (t0) stop(); }));
  }

  /* ── player ────────────────────────────────────────── */
  let playing = null;
  function startGame(id) {
    const g = G(id); if (!g) return;
    playing = id; close();
    $('#pThumb').src = g.img; $('#pTitle').textContent = g.title;
    const q = quest();
    $('#pDots').innerHTML = q.map(x => `<i class="${S.done.includes(x) ? 'on' : x === id ? 'now' : ''}"></i>`).join('');
    $('#frame').src = g.url;
    $('#player').hidden = false; sfx('pop');
  }
  function endGame() {
    const id = playing; playing = null;
    $('#frame').src = 'about:blank'; $('#player').hidden = true;
    if (id && quest().includes(id) && !S.done.includes(id)) {
      S.done.push(id); S.stars += 10; S.xp += 4;
      if (S.xp >= 20) { S.xp -= 20; S.lv += 1; }
      save(); render(); open('complete', id);
    } else render();
  }

  function fly(fromEl, src, toEl, done) {
    const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
    const img = document.createElement('img'); img.src = src; img.className = 'fly';
    Object.assign(img.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', borderRadius: '16px', objectFit: 'contain' });
    document.body.appendChild(img);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const s = b.height / a.height;
      img.style.transform = `translate(${b.left + b.width / 2 - (a.left + a.width / 2)}px, ${b.top + b.height / 2 - (a.top + a.height / 2)}px) scale(${s})`;
      img.style.opacity = '.4';
    }));
    setTimeout(() => { img.remove(); done && done(); }, 950);
  }
  function toast(html) { const t = $('#toast'); t.innerHTML = html; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 1800); }

  /* ── events ────────────────────────────────────────── */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-open],[data-act],[data-game],[data-pick-tone],[data-say],[data-set],[data-per],[data-alert],[data-game-toggle],.q,.gbox');
    if (!el) return;
    if (el.dataset.open) { open(el.dataset.open); return; }
    if (el.classList.contains('q')) {
      const id = el.dataset.id;
      if (el.classList.contains('next')) { sfx('no'); el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], 260); return; }
      startGame(id); return;
    }
    if (el.classList.contains('gbox')) { pickGift(el); return; }
    if (el.dataset.game) {
      if (el.dataset.locked === '1') { sfx('no'); toast('<img src="assets/icons/lock.webp" alt="">' + quest().filter(id => S.done.includes(id)).length + ' / ' + quest().length); return; }
      startGame(el.dataset.game); return;
    }
    if (el.dataset.pickTone) { setTone(el.dataset.pickTone); open('theme'); return; }
    if (el.dataset.say) { say(el.dataset.say); sfx('tap'); return; }
    if (el.dataset.set) { S[el.dataset.set] = !S[el.dataset.set]; el.classList.toggle('on', S[el.dataset.set]); save(); return; }
    if (el.dataset.per) { S.perDay = +el.dataset.per; save(); open('parent'); return; }
    if (el.dataset.alert) { S.alert = +el.dataset.alert; save(); open('parent'); return; }
    if (el.dataset.gameToggle) {
      const id = el.dataset.gameToggle, i = S.off.indexOf(id);
      i >= 0 ? S.off.splice(i, 1) : S.off.push(id); save(); open('parent'); return;
    }
    const act = el.dataset.act;
    if (act === 'close') close();
    else if (act === 'next') { const c = current(); c && startGame(c); }
    else if (act === 'gift') open('gift');
    else if (act === 'games') open('games');
    else if (act === 'collect') collect();
  });
  function onPlay() { const c = current(); if (c) startGame(c); else if (!S.gift) open('gift'); else open('games'); }
  $('#btnPlay').addEventListener('click', onPlay);
  $('#poster').addEventListener('click', onPlay);
  $('#btnClose').addEventListener('click', close);
  $('#dim').addEventListener('click', close);
  $('#btnHome').addEventListener('click', endGame);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#player').hidden) endGame(); else close(); } });

  let picked = null;
  function pickGift(box) {
    const wrap = $('#gifts'); if (!wrap || !wrap.classList.contains('ready')) { sfx('no'); return; }
    wrap.classList.remove('ready'); wrap.classList.add('chosen'); box.classList.add('open');
    picked = window.M_WORDS.find(w => !S.stickers.includes(w)) || window.M_WORDS[0];
    $('#reveal').innerHTML = `<img src="assets/words/${picked}.webp" alt=""><b>${picked}</b>`;
    $('#burst').classList.add('on'); sfx('gift');
    setTimeout(() => { $('#reveal').classList.add('on'); say(picked); }, 250);
    setTimeout(() => { const r = $('#collectRow'); if (r) r.hidden = false; }, 900);
  }
  function collect() {
    if (!picked) return;
    const from = $('#reveal img'), to = $('.pill:nth-child(2) > img');
    S.gift = true; S.newSticker = picked; if (!S.stickers.includes(picked)) S.stickers.push(picked); save();
    fly(from, from.src, to, () => { render(); toast(`<img src="assets/icons/notebook.webp" alt="">+1 · ${picked}`); });
    close();
  }

  /* ── boot + hooks for screenshots ──────────────────── */
  setTone(S.tone);
  render();
  if (qs.get('go')) setTimeout(() => go(qs.get('go'), qs.get('arg')), 60);
  function go(name, arg) {
    if (name === 'home') { close(); return; }
    if (name === 'tone') { setTone(arg); render(); return; }
    if (name === 'complete') { open('complete', arg || S.done[S.done.length - 1] || 'toy-catch'); return; }
    if (name === 'gift-open') { S.done = quest().slice(); S.gift = false; render(); open('gift'); pickGift($('.gbox[data-i="1"]')); return; }
    if (name === 'player') { startGame(arg || current() || 'puzzle'); return; }
    open(name, arg);
  }
  window.go = go;
  window.demo = {
    finish() { const c = current(); if (c) { playing = c; endGame(); } },
    finishAll() { S.done = quest().slice(); save(); render(); },
    reset() { S = Object.assign({}, FRESH, { tone: S.tone }); save(); render(); },
  };
})();
