/* Phonics Friends — shared brand (symbol + wordmark) for every 시안. User 2026-12-07: name "Phonics Friends",
   wordmark = round type (titles option 5), symbol = app tile the three Classmate friends take turns popping out of; the tile
   takes a lighter tint of each friend's own colour ("캐릭터와 비슷한게 더 나아"). The friends stand behind the block and take turns jumping
   up over its top edge (jack-in-the-box); the block shows the friend's initial (B / T / N) in that friend's colour.
   It is a web component with Shadow DOM, so no page CSS (.logo img, .brand i, …) can reach inside it.
     <pf-brand kind="lock|sym|word" size="64" tone="light|dark|pop" word="30"></pf-brand>
     or any element with data-brand / data-size / data-tone / data-word → Brand.render() puts a <pf-brand> inside it.
   size = symbol px (word size defaults to half of it). Word colours per 시안: set --pf-ink (Phonics) / --pf-acc (Friends) on the page;
   for a gradient Friends set --pf-acc: transparent + --pf-acc-bg: <gradient> (+ --pf-acc-sh: none).
   Type per 시안: --pf-font, --pf-weight, --pf-ls (letter-spacing), --pf-tt (text-transform), --pf-fs (font-style); the font must be loaded by the page. The friends pop up to ~30% of size above the tile — leave room.
   Motion stops under prefers-reduced-motion (Bobo stays out). */
window.Brand = (() => {
  const FR = [
    { id: 'bobo', a: '#a6d4ff', b: '#5ca3f6', d: '#2f6fd6' },
    { id: 'tata', a: '#ffd6a8', b: '#ffa65e', d: '#e0742a' },
    { id: 'nunu', a: '#fff4b3', b: '#ffd84d', d: '#e6ad00' },
  ];
  const T = 9;                         // seconds for all three friends (3 s each)
  const BASE = new URL('.', document.currentScript ? document.currentScript.src : location.href).href.replace(/js\/$/, '');
  const CSS = `
  :host { display: inline-flex; vertical-align: middle; line-height: 1; }   /* --s (symbol px) / --w (word px) come from the size/word attributes; page CSS on pf-brand can override them per screen size */
  * { box-sizing: border-box; margin: 0; padding: 0; }
  .lock { display: inline-flex; align-items: center; gap: calc(var(--s) * .26); }
  .sym { position: relative; display: block; width: var(--s); height: var(--s); flex: none; }
  /* jack-in-the-box: the friend stands BEHIND the block and jumps up over its top edge (user 2026-12-07: keep the jump-up motion,
     but the frame must not look odd) — the block front never shows a cut body or an empty hole; it carries the friend's letter */
  .chs { position: absolute; inset: 0; clip-path: inset(-300% -60% 0 -60%); pointer-events: none; }
  .ch { position: absolute; display: block; left: 13%; bottom: 50%; width: 74%; height: auto; max-width: none; transform-origin: 50% 100%; transform: translateY(50%);
    filter: drop-shadow(0 calc(var(--s) * .02) calc(var(--s) * .025) rgba(0, 0, 0, .25)); user-select: none; -webkit-user-drag: none;
    animation: pop ${T}s cubic-bezier(.3, .7, .4, 1) infinite; animation-delay: calc((var(--i) - 3) * ${T / 3}s); }
  .tile { position: absolute; inset: 0; border-radius: 27%; overflow: hidden; isolation: isolate; transform-origin: 50% 100%;
    box-shadow: inset 0 calc(var(--s) * .045) 0 rgba(255, 255, 255, .5), inset 0 calc(var(--s) * -.06) 0 rgba(0, 0, 0, .12), 0 calc(var(--s) * .05) 0 rgba(0, 0, 0, .16), 0 calc(var(--s) * .09) calc(var(--s) * .12) rgba(20, 30, 60, .24);
    animation: bump ${T / 3}s ease-out infinite; }
  .bg { position: absolute; inset: 0; z-index: -1; display: block; background: radial-gradient(120% 95% at 30% 12%, var(--a), var(--b) 58%, var(--d));
    animation: show ${T}s linear infinite; animation-delay: calc((var(--i) - 3) * ${T / 3}s); }
  .lt { position: absolute; inset: 0; display: grid; place-items: center; padding-top: 12%; font: 400 calc(var(--s) * .5)/1 'Lilita One', 'Fredoka', sans-serif; color: #fff;
    text-shadow: 0 calc(var(--s) * .035) 0 var(--d); animation: show ${T}s linear infinite; animation-delay: calc((var(--i) - 3) * ${T / 3}s); }
  @keyframes show { 0%, 33.32% { opacity: 1; } 33.34%, 100% { opacity: 0; } }
  /* each friend owns a third: jumps up from behind the block, lands with a squash, bobs, hops and ducks back down */
  @keyframes pop {
    0% { transform: translateY(50%); }
    4% { transform: translateY(-24%) scale(.92, 1.1); }
    7.5% { transform: translateY(3%) scale(1.08, .93); }
    10% { transform: translateY(-2%) scale(.98, 1.02); }
    12% { transform: translateY(0); }
    20% { transform: translateY(-4%); }
    27% { transform: translateY(0); }
    30% { transform: translateY(-7%) scale(.97, 1.03); }
    33.3%, 100% { transform: translateY(50%) scale(1); } }
  @keyframes bump { 0%, 6%, 18%, 100% { transform: none; } 8.5% { transform: scale(1.05, .93); } 12% { transform: scale(.98, 1.02); } }
  .word { display: block; font-size: var(--w); font-family: var(--pf-font, 'Fredoka', 'Baloo 2', 'Pretendard', system-ui, sans-serif); font-weight: var(--pf-weight, 700);
    line-height: 1; letter-spacing: var(--pf-ls, -.01em); text-transform: var(--pf-tt, none); font-style: var(--pf-fs, normal); white-space: nowrap; color: var(--ink); }   /* type per 시안: --pf-font/-weight/-ls/-tt/-fs */
  .word em { font-style: normal; color: var(--pf-acc, var(--acc)); background: var(--pf-acc-bg, none); -webkit-background-clip: text; background-clip: text; text-shadow: var(--pf-acc-sh, var(--pf-sh, var(--sh))); filter: var(--pf-acc-filter, none); }
  :host([tone="light"]), :host(:not([tone])) { --ink: #1b2a4a; --acc: #ff7a2e; --sh: 0 .07em 0 rgba(27, 42, 74, .12); }
  :host([tone="dark"]) { --ink: #ffffff; --acc: #ffa766; --sh: 0 .07em 0 rgba(0, 0, 0, .35); }
  :host([tone="pop"]) { --ink: #1b2a4a; --acc: #ff6a1f;
    --sh: .045em 0 0 #fff, -.045em 0 0 #fff, 0 .045em 0 #fff, 0 -.045em 0 #fff, .033em .033em 0 #fff, -.033em .033em 0 #fff, .033em -.033em 0 #fff, -.033em -.033em 0 #fff, 0 .12em 0 rgba(27, 42, 74, .25); }
  .word { color: var(--pf-ink, var(--ink)); text-shadow: var(--pf-sh, var(--sh)); }
  @media (prefers-reduced-motion: reduce) {
    .ch, .tile, .bg, .lt { animation: none !important; }
    .ch.f0 { transform: none; } .bg:not(.f0), .lt:not(.f0) { opacity: 0; } }`;
  const LETTER = { bobo: 'B', tata: 'T', nunu: 'N' };   // the block shows the friend's initial — a phonics letter block
  const img = (f, i) => `<img class="ch f${i}" style="--i:${i}" src="${BASE}assets/chars/${f.id}-jump.webp" alt="" draggable="false">`;
  const symHTML = px => `<span class="sym" part="symbol"><span class="chs">${FR.map(img).join('')}</span><span class="tile">
      ${FR.map((f, i) => `<i class="bg f${i}" style="--i:${i};--a:${f.a};--b:${f.b};--d:${f.d}"></i><b class="lt f${i}" style="--i:${i};--d:${f.d}">${LETTER[f.id]}</b>`).join('')}</span></span>`;
  const wordHTML = () => `<span class="word">Phonics <em>Friends</em></span>`;

  class PFBrand extends HTMLElement {
    static get observedAttributes() { return ['kind', 'size', 'tone', 'word']; }
    connectedCallback() { this.draw(); }
    attributeChangedCallback() { if (this.shadowRoot) this.draw(); }
    draw() {
      const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
      const kind = this.getAttribute('kind') || 'lock', px = +this.getAttribute('size') || 48, wp = +this.getAttribute('word') || 0;
      const host = `:host { --s: ${px}px; --w: ${kind === 'word' ? px + 'px' : wp ? wp + 'px' : 'calc(var(--s) * .5)'}; }`;
      const body = kind === 'sym' ? symHTML(px) : kind === 'word' ? wordHTML() : `<span class="lock">${symHTML(px)}${wordHTML()}</span>`;
      root.innerHTML = `<style>${host}${CSS}</style>${body}`;
      this.setAttribute('role', 'img'); this.setAttribute('aria-label', 'Phonics Friends');
    }
  }
  if (!customElements.get('pf-brand')) customElements.define('pf-brand', PFBrand);

  function fonts() {
    if (!document.querySelector('link[href*="family=Fredoka"]')) {
      const l = document.createElement('link'); l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&display=swap'; document.head.appendChild(l);
    }
    if (![...document.fonts].some(f => f.family.replace(/['"]/g, '') === 'Lilita One')) {
      const s = document.createElement('style'); s.textContent = `@font-face { font-family: 'Lilita One'; src: url('${BASE}assets/fonts/LilitaOne.woff2') format('woff2'); }`; document.head.appendChild(s);
    }
  }
  const tag = (kind, size, tone, word) => `<pf-brand kind="${kind}" size="${size}" tone="${tone || 'light'}"${word ? ` word="${word}"` : ''}></pf-brand>`;
  function render(root = document) {
    fonts();
    root.querySelectorAll('[data-brand]').forEach(el => {
      if (el.querySelector(':scope > pf-brand')) return;
      el.innerHTML = tag(el.dataset.brand, +el.dataset.size || 48, el.dataset.tone, +el.dataset.word || 0);
    });
  }
  fonts();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => render()); else render();
  return { render, lock: (px, tone, word) => tag('lock', px, tone, word), sym: px => tag('sym', px), word: (px, tone) => tag('word', px, tone), FRIENDS: FR };
})();
