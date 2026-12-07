/* Phonics Home — 시안 D "Character Room" · card system v2 (2026-12-07: every screen in the ALL GAMES card language).
   Login (parent) → WHO'S PLAYING? (each kid keeps their own character, stars, items, stickers) → first-run guide →
   home: a big "my character" card (character colour, BAG) + today's game cards 1·2·3 (the next one has a big PLAY) +
   Together / All Games cards. BAG opens the dress-up room (stars → items → WEAR, drag worn items). SURPRISE after each game.
   Parent center behind a 2-second hold: 설정(리포트 · 아이 프로필 · 놀이 수 · 알림 · 게임 켜기) · 사용 가이드 · 게임 설명 · 자주 묻는 질문.
   State: localStorage 'phonics-home.room' · URL ?reset (fresh + logged out) · ?login · ?ground=<hex> (flat ground colour)
   · window.go(screen, arg) for screenshots.
   Login is a mock: any input or button proceeds; the password field is never read, stored or logged. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const G = id => window.GAME(id);
  const PG = window.PARENT_GUIDE || { games: {}, appSteps: [], faq: [] };
  const clone = o => JSON.parse(JSON.stringify(o));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = (id, cls = '') => `<svg class="ic ${cls}"><use href="#${id}"/></svg>`;

  /* ── data ─────────────────────────────────────────── */
  // item anchor per character, in % of the character image box (x, y = item centre; w = % of box width)
  const CHARS = {
    bobo: { name: 'BOBO', img: 'assets/chars/bobo-point.webp', face: 'assets/chars/bobo-face.webp', jump: 'assets/chars/bobo-jump.webp', stand: 'assets/chars/bobo-plain.webp',
      pos: { head: { x: 52, y: 7, w: 34, r: -8 }, chest: { x: 44, y: 54, w: 19 }, hand: { x: 100, y: 21, w: 34, r: 8 }, side: { x: 12, y: 91, w: 28, r: -6 },
        side2: { x: 92, y: 91, w: 26, r: 6 }, back: { x: 50, y: 25, w: 110, back: 1 }, float: { x: 84, y: -3, w: 20, float: 1 }, aura: { x: 8, y: 26, w: 26, float: 1 } } },
    tata: { name: 'TATA', img: 'assets/chars/tata-book.webp', face: 'assets/chars/tata-face.webp', jump: 'assets/chars/tata-jump.webp', stand: 'assets/chars/tata-plain.webp',
      pos: { head: { x: 49, y: 6, w: 44, r: -4 }, chest: { x: 76, y: 45, w: 22 }, hand: { x: 106, y: 30, w: 42, r: 8 }, side: { x: 8, y: 91, w: 36, r: -6 },
        side2: { x: 96, y: 91, w: 34, r: 6 }, back: { x: 50, y: 24, w: 135, back: 1 }, float: { x: 92, y: -1, w: 26, float: 1 }, aura: { x: 2, y: 28, w: 32, float: 1 } } },
    nunu: { name: 'NUNU', img: 'assets/chars/nunu-book.webp', face: 'assets/chars/nunu-face.webp', jump: 'assets/chars/nunu-jump.webp', stand: 'assets/chars/nunu-plain.webp',
      pos: { head: { x: 58, y: 9, w: 32, r: 4 }, chest: { x: 84, y: 44, w: 19 }, hand: { x: 105, y: 32, w: 36, r: 8 }, side: { x: 10, y: 91, w: 30, r: -6 },
        side2: { x: 94, y: 91, w: 28, r: 6 }, back: { x: 56, y: 22, w: 115, back: 1 }, float: { x: 96, y: 1, w: 22, float: 1 }, aura: { x: 4, y: 28, w: 28, float: 1 } } },
  };
  const ITEMS = [
    { id: 'crown', name: 'Crown', slot: 'head', price: 30 },
    { id: 'medal', name: 'Medal', slot: 'chest', price: 20 },
    { id: 'balloon', name: 'Balloon', slot: 'hand', price: 15 },
    { id: 'teddy', name: 'Teddy', slot: 'side', price: 25 },
    { id: 'rainbow', name: 'Rainbow', slot: 'back', price: 40 },
    { id: 'gem', name: 'Gem', slot: 'float', price: 35 },
    { id: 'trophy', name: 'Trophy', slot: 'side2', price: 50 },
    { id: 'sparkles', name: 'Sparkles', slot: 'aura', price: 10 },
  ];
  const ITEM = id => ITEMS.find(i => i.id === id);
  const SLOTNAME = { head: 'HEAD', chest: 'CHEST', hand: 'HAND', side: 'SIDE', side2: 'SIDE', back: 'BACK', float: 'FLOAT', aura: 'SHINE' };
  const QPOOL = ['toy-catch', 'puzzle', 'phonics-run', 'phonics-match'];
  const TOGETHER = ['eye-catch', 'croco', 'magic-block'];
  const XPMAX = 300;

  /* ── state ────────────────────────────────────────── */
  const KEY = 'phonics-home.room';
  const qs = new URLSearchParams(location.search);
  const PROG = ['char', 'lv', 'xp', 'stars', 'stickers', 'newSticker', 'newItem', 'owned', 'wear', 'itemPos', 'done', 'skills', 'tab', 'sel', 'selWord'];
  const W0 = () => ({ bobo: {}, tata: {}, nunu: {} });
  const FRESH_P = c => ({ char: c, lv: 1, xp: 0, stars: 20, stickers: [], newSticker: null, newItem: null, owned: [], wear: W0(), done: [],
    skills: { listen: 10, speak: 10, letter: 10 }, tab: 'items', sel: 'sparkles', selWord: null });
  // two fictional sample kids
  const KIDS0 = [{ id: 'sora', name: 'Sora', age: 5 }, { id: 'jun', name: 'Jun', age: 7 }];
  const DEMO_P = {
    sora: { char: 'nunu', lv: 4, xp: 120, stars: 85, stickers: ['monkey', 'mouse', 'map'], newSticker: null, newItem: null, owned: ['balloon', 'sparkles'],
      wear: { bobo: {}, tata: {}, nunu: { hand: 'balloon' } }, done: ['toy-catch'], skills: { listen: 72, speak: 58, letter: 64 }, tab: 'items', sel: 'crown', selWord: 'monkey' },
    jun: { char: 'tata', lv: 6, xp: 210, stars: 140, stickers: ['moon', 'monkey', 'mouse', 'milk', 'map', 'mop', 'man'], newSticker: null, newItem: null, owned: ['crown', 'teddy', 'sparkles'],
      wear: { bobo: {}, tata: { head: 'crown', side: 'teddy' }, nunu: {} }, done: [], skills: { listen: 81, speak: 66, letter: 74 }, tab: 'items', sel: 'rainbow', selWord: 'map' },
  };
  const BASE = { loggedIn: false, onboarded: false, kids: KIDS0, kidId: null, prog: DEMO_P, perDay: 3, off: [], sfx: true, remind: 15 };
  const RESET = { ...BASE, prog: { sora: FRESH_P('nunu'), jun: FRESH_P('tata') } };
  let saved = null;
  try { saved = qs.has('reset') ? null : JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
  if (saved && !Array.isArray(saved.kids)) saved = null;          // a save from before profiles existed → start as a first visit
  let S = Object.assign(clone(qs.has('reset') ? RESET : BASE), saved || {});
  if (!S.kids.length) S.kids = clone(KIDS0);
  for (const k of S.kids) if (!S.prog[k.id]) S.prog[k.id] = FRESH_P('bobo');
  if (!S.kids.some(k => k.id === S.kidId)) S.kidId = null;
  const pick = () => Object.fromEntries(PROG.map(k => [k, clone(S[k])]));
  function loadProg(id) {
    Object.assign(S, clone(S.prog[id] || FRESH_P('bobo')));
    if (!CHARS[S.char]) S.char = 'bobo';
    S.wear = Object.assign(W0(), S.wear || {});
    S.itemPos = Object.assign(W0(), S.itemPos || {});   // the kid's own item placement per character (dress-up drag)
  }
  function useKid(id) { if (S.kidId && S.prog[S.kidId]) S.prog[S.kidId] = pick(); loadProg(id); S.kidId = id; }
  loadProg(S.kidId || S.kids[0].id);                                   // the first kid stands behind login / kid select
  { const g = (qs.get('ground') || '').replace(/^#/, '');          // ?ground=ff7a5c → one flat ground colour (default = the blue in d.css)
    if (/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(g)) {
      const h = g.length === 3 ? g.replace(/./g, c => c + c) : g, R = document.documentElement.style;
      const lum = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((a, c, i) => a + c * [.2126, .7152, .0722][i], 0);
      R.setProperty('--ground', '#' + h);
      R.setProperty('--ground-deep', `color-mix(in srgb, #${h} 70%, var(--black))`);
      R.setProperty('--ground-edge', `color-mix(in srgb, #${h} 45%, transparent)`);
      if (lum < .45) { R.setProperty('--on-ground', 'var(--white)'); R.setProperty('--on-ground-sh', `color-mix(in srgb, #${h} 60%, var(--black))`); }   // dark ground → white type
    } }
  const save = () => { if (S.kidId) S.prog[S.kidId] = pick(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } };
  if (qs.has('reset')) save();
  const kid = () => S.kids.find(k => k.id === S.kidId) || null;
  const pp = id => (id === S.kidId ? S : S.prog[id]);
  const quest = () => QPOOL.filter(id => !S.off.includes(id)).slice(0, S.perDay);
  const nextGame = () => quest().find(id => !S.done.includes(id));
  const todayIdx = (() => { const d = new Date().getDay(); return d >= 1 && d <= 5 ? d - 1 : -1; })();

  /* ── sound ────────────────────────────────────────── */
  let AC;
  function sfx(kind) {
    if (!S.sfx) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const seq = { tap: [[660, .06]], pop: [[520, .07], [780, .09]], buy: [[880, .07], [1175, .12]], wear: [[523, .07], [784, .07], [1047, .14]],
        win: [[523, .1], [659, .1], [784, .1], [1047, .24]], no: [[240, .14]] }[kind] || [[600, .05]];
      let t = AC.currentTime;
      for (const [f, d] of seq) {
        const o = AC.createOscillator(), g = AC.createGain();
        o.type = kind === 'no' ? 'triangle' : 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); t += d * .8;
      }
    } catch (e) { /* audio blocked */ }
  }
  function say(text) { try { if (!('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = .85; speechSynthesis.speak(u); } catch (e) { } }

  /* ── screens ──────────────────────────────────────── */
  const SCREENS = ['home', 'room', 'kids', 'login'];
  let scr = 'home';
  function show(name) {
    scr = name;
    for (const id of SCREENS) $('#' + id).hidden = id !== name;
    $('#app').className = 'on-' + name;
    if (name === 'kids') renderKids();
    else if (name === 'login') { $('#lid').value = ''; $('#lpw').value = ''; renderLogin(); }
    else render();
    if (name === 'room') {        // the kid has now seen what's new on the open tab
      setTimeout(hintDrag, 450);
      if (S.tab === 'stickers' && S.newSticker) S.newSticker = null;
      if (S.tab === 'items' && S.newItem && S.sel === S.newItem) S.newItem = null;
      save();
    }
  }

  /* ── dress-up: the kid drags worn items to place them (user 2026-12-07: "아이템들 위치 본인이 직접 옮길수 있게") ── */
  let drag = null;
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
  function dragStart(e) {
    const it = e.target.closest('#rbody .it.mv'); if (!it) return;
    e.preventDefault();
    const box = it.parentElement.getBoundingClientRect();
    drag = { it, slot: it.dataset.slot, box, px: e.clientX, py: e.clientY, x0: parseFloat(it.style.left), y0: parseFloat(it.style.top), moved: false };
    try { it.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
    it.classList.remove('wig'); it.classList.add('dragging'); $('#rbody').classList.add('dragging'); sfx('tap');
  }
  function dragMove(e) {
    if (!drag) return;
    const { it, box } = drag;
    const x = clampN(drag.x0 + (e.clientX - drag.px) / box.width * 100, -30, 130);
    const y = clampN(drag.y0 + (e.clientY - drag.py) / box.height * 100, -20, 112);
    it.style.left = x + '%'; it.style.top = y + '%'; drag.x = x; drag.y = y; drag.moved = true;
  }
  function dragEnd() {
    if (!drag) return;
    const d = drag; drag = null;
    d.it.classList.remove('dragging'); $('#rbody').classList.remove('dragging');
    if (!d.moved) return;
    S.itemPos[S.char] = S.itemPos[S.char] || {};
    S.itemPos[S.char][d.slot] = { x: Math.round(d.x * 10) / 10, y: Math.round(d.y * 10) / 10 };
    save(); sfx('pop'); renderBody();
  }
  function resetPos() { delete S.itemPos[S.char]; S.itemPos[S.char] = {}; save(); sfx('tap'); renderBody(true); }
  function hintDrag() {          // a little wiggle tells the kid the worn items can be moved
    document.querySelectorAll('#rbody .it.mv').forEach((it, i) => { it.classList.remove('wig'); void it.offsetWidth; it.style.animationDelay = (i * .15) + 's'; it.classList.add('wig'); });
  }

  /* ── render ───────────────────────────────────────── */
  let preview = null; // { slot, id } shown on the character for a moment (try before buy)
  const chc = c => 'ch-' + (CHARS[c] ? c : 'bobo');                // character colour class (Bobo blue · Tata orange · Nunu yellow)
  function setChc(el, c) { if (!el) return; el.classList.remove('ch-bobo', 'ch-tata', 'ch-nunu'); el.classList.add(chc(c)); }
  function renderTop() {
    document.querySelectorAll('.starN').forEach(b => { b.textContent = S.stars; });
    const k = kid(), C = CHARS[S.char];
    $('#kidFace').src = C.face; $('#kidName').textContent = k ? k.name : C.name;
    for (const el of [$('#kidAv'), $('#meCard'), $('#stage'), $('.pack')]) setChc(el, S.char);
    const n = (S.newItem ? 1 : 0) + (S.newSticker ? 1 : 0), b = $('#bagBadge');
    b.hidden = !n; b.textContent = n;
  }
  function renderRoster() {
    $('#roster').innerHTML = Object.entries(CHARS).map(([k, c]) =>
      `<button class="cd rt ${chc(k)} ${S.char === k ? 'on' : ''}" data-char="${k}" aria-label="${c.name}"><img src="${c.stand}" alt=""><b>${c.name}</b><span class="tick">${ic('i-check')}</span></button>`).join('');
  }
  function renderBody(swap) {
    const C = CHARS[S.char], worn = Object.assign({}, S.wear[S.char] || {});
    if (preview) worn[preview.slot] = preview.id;
    const mine = (S.itemPos && S.itemPos[S.char]) || {};
    const items = room => Object.entries(worn).map(([slot, id]) => {
      const p = C.pos[slot]; if (!p || !ITEM(id)) return '';
      const at = mine[slot] || p, isPrev = preview && preview.slot === slot;
      return `<img class="it ${p.back ? 'back' : ''} ${p.float ? 'float' : ''} ${isPrev ? 'preview' : ''} ${room && !isPrev ? 'mv' : ''}" data-slot="${slot}" src="assets/icons/${id}.webp" alt="" draggable="false" style="left:${at.x}%;top:${at.y}%;--w:${p.w}%;width:${p.w}%;--r:${p.r || 0}deg">`;
    }).join('');
    const mr = $('#mvReset'); if (mr) mr.hidden = !Object.keys(mine).some(k => worn[k]);
    for (const b of [$('#body'), $('#rbody')]) {
      b.innerHTML = `<div class="bounce"><img class="char" src="${C.img}" alt="${C.name}" draggable="false">${items(b.id === 'rbody')}</div>`;
      if (swap) { b.classList.remove('swap'); void b.offsetWidth; b.classList.add('swap'); }
    }
  }
  // today's cards: number (or check) · hero popping out · title · chips · round play (the next game: a big PLAY bar)
  function todayCard(id, i, mini) {
    const g = G(id), done = S.done.includes(id), nx = id === nextGame();
    return `<${mini ? 'span' : 'button'} class="cd ${mini ? 'mtc' : 'tc'} ${done ? 'done' : ''} ${nx ? 'next' : ''}" style="--gcol:${g.color}" ${mini ? '' : `data-game="${id}" aria-label="${g.title}"`}>
      <img class="gh" src="${g.hero}" alt=""><i class="num">${done ? ic('i-check') : i + 1}</i><b class="ttl2">${g.title}</b>
      ${mini ? '' : `<span class="chips2">${tagHTML(g)}</span>`}
      ${nx ? `<span class="go">${ic('i-play', 'fill')}PLAY</span>` : (mini ? '' : `<span class="pbtn">${ic(done ? 'i-replay' : 'i-play', done ? '' : 'fill')}</span>`)}</${mini ? 'span' : 'button'}>`;
  }
  function renderToday() {
    const q = quest(), t = $('#today');
    t.style.setProperty('--n', Math.max(1, q.length));
    t.innerHTML = q.map((id, i) => todayCard(id, i)).join('');
    const two = TOGETHER.filter(id => !S.off.includes(id)), all = window.GAMES.filter(g => !S.off.includes(g.id));
    const crowd = ids => `<span class="crowd">${ids.slice(0, 3).map(id => `<img src="${G(id).hero}" alt="">`).join('')}</span>`;
    $('#more').innerHTML =
      `<button class="cd mc" style="--gcol:var(--c-two)" data-open="together" aria-label="Together">${crowd(two)}<b class="ttl2">Together</b>
        <span class="chips2"><span>${ic('i-two')}2P</span></span><span class="pbtn">${ic('i-play', 'fill')}</span></button>` +
      `<button class="cd mc ${nextGame() ? '' : 'next'}" style="--gcol:var(--c-all)" data-open="games" aria-label="All games">${crowd(['phonics-match', 'ring-ding-dong', 'word-mashup'].filter(id => !S.off.includes(id)))}<b class="ttl2">All Games</b>
        <span class="chips2"><span>${ic('i-grid')}${all.length}</span></span><span class="pbtn">${ic('i-plus')}</span></button>`;
  }
  function renderLv() {
    $('#lvText').textContent = `LV ${S.lv}`;
    $('#xpFill').style.width = `${Math.max(4, S.xp / XPMAX * 100)}%`;
  }
  function renderPack() {
    document.querySelectorAll('.vt').forEach(b => b.classList.toggle('on', b.dataset.tab === S.tab));
    $('#stickerDot').hidden = !S.newSticker || S.tab === 'stickers';
    const worn = Object.values(S.wear[S.char] || {}), star = '<img src="assets/icons/star.webp" alt="">';
    $('#grid').className = 'grid ' + S.tab;
    if (S.tab === 'items') {
      $('#packCount').textContent = `${S.owned.length}/${ITEMS.length}`;
      $('#grid').innerHTML = ITEMS.map(it => {
        const own = S.owned.includes(it.id);
        return `<button class="slot ${S.sel === it.id ? 'sel' : ''}" data-item="${it.id}" aria-label="${it.name}"><img src="assets/icons/${it.id}.webp" alt="">
          ${own ? '' : `<span class="price">${star}${it.price}</span>`}
          ${worn.includes(it.id) ? `<i class="worn">${ic('i-shirt')}</i>` : ''}${S.newItem === it.id ? '<i class="new">NEW</i>' : ''}</button>`;
      }).join('');
      const it = ITEM(S.sel) || ITEMS[0], own = S.owned.includes(it.id), on = worn.includes(it.id);
      const btns = own
        ? (on ? `<button class="gbtn white" data-act="off">${ic('i-minus')}TAKE OFF</button>` : `<button class="gbtn warm" data-act="wear">${ic('i-shirt')}WEAR</button>`)
        : `<button class="gbtn white" data-act="try">${ic('i-eye')}TRY</button><button class="gbtn warm" data-act="buy" ${S.stars < it.price ? 'data-short="1"' : ''}>${star}${it.price}</button>`;
      $('#detail').innerHTML = `<div class="big"><img src="assets/icons/${it.id}.webp" alt=""></div><div class="dt"><b>${it.name}</b>
        <div class="tags"><span>${SLOTNAME[it.slot]}</span>${own ? `<span>${ic('i-check')}MINE</span>` : `<span>${star}${it.price}</span>`}</div></div>
        <div class="btns">${btns}</div>`;
    } else {
      $('#packCount').textContent = `${S.stickers.length}/${window.M_WORDS.length}`;
      $('#grid').innerHTML = window.M_WORDS.map(w => {
        const got = S.stickers.includes(w);
        return `<button class="slot word ${got ? '' : 'locked'} ${S.selWord === w ? 'sel' : ''}" data-word="${w}" aria-label="${got ? w : 'locked'}"><img src="assets/words/${w}.webp" alt="">${S.newSticker === w ? '<i class="new">NEW</i>' : ''}</button>`;
      }).join('');
      const w = S.stickers.includes(S.selWord) ? S.selWord : S.stickers[S.stickers.length - 1];
      $('#detail').innerHTML = w
        ? `<div class="big word"><img src="assets/words/${w}.webp" alt=""></div><div class="dt"><b>${w}</b><div class="tags"><span>Mm</span><span>STICKER</span></div></div>
           <div class="btns"><button class="gbtn" data-say="${w}">${ic('i-sound')}LISTEN</button></div>`
        : `<div class="big"><img src="assets/icons/notebook.webp" alt=""></div><div class="dt"><b>Stickers</b><div class="tags"><span>0/${window.M_WORDS.length}</span></div></div>
           <div class="btns"><button class="gbtn" data-act="playnext">${ic('i-play', 'fill')}PLAY</button></div>`;
    }
  }
  function renderKids() {
    $('#kidsBack').hidden = !S.kidId;
    $('#kidTiles').innerHTML = S.kids.map(k => {
      const p = pp(k.id), c = CHARS[p.char] ? p.char : 'bobo', C = CHARS[c];
      return `<button class="cd kt ${chc(c)} ${k.id === S.kidId ? 'on' : ''}" data-kid="${k.id}" aria-label="${esc(k.name)}">
        <img class="kimg" src="${C.stand}" alt=""><b class="ttl2">${esc(k.name)}</b>
        <span class="chips2"><span class="lvc">LV ${p.lv}</span><span>AGE ${k.age}</span></span><span class="tick">${ic('i-check')}</span></button>`;
    }).join('') + (S.kids.length < 4 ? `<button class="cd kt add" data-go="addkid" aria-label="Add">
        <span class="plusc">${ic('i-plus')}</span><b class="ttl2">ADD</b></button>` : '');
  }
  function renderLogin() {          // sticker collage of six game cards, heroes popping out
    const ids = ['phonics-run', 'puzzle', 'eye-catch', 'toy-catch', 'croco', 'phonics-match'], rot = [-4, 3, -2, 2, -3, 4];
    $('#lCollage').innerHTML = ids.map((id, i) => { const g = G(id);
      return `<span class="cd lgc" style="--gcol:${g.color};--rot:${rot[i]}deg;--dl:${(i * .07).toFixed(2)}s"><img class="gh" src="${g.hero}" alt=""><b class="ttl2">${g.title}</b></span>`; }).join('');
    // background wall (user 2026-12-08): game-card columns flowing up / down in turn; every other slot is left empty, offset per
    // column, so the wall reads as a light checkerboard instead of a packed grid. Each column is doubled for a seamless loop.
    const COLS = 10, SLOTS = 10, GS = window.GAMES;   // 10 slots: one set stays taller than a 4:3 screen
    $('#lWall').innerHTML = Array.from({ length: COLS }, (_, c) => {
      const slots = Array.from({ length: SLOTS }, (_, k) => (k + c) % 2 ? '<i class="wgap"></i>' : (() => { const g = GS[(c * 4 + k * 3) % GS.length];
        return `<span class="cd wc" style="--gcol:${g.color}"><img class="gh" src="${g.hero}" alt="" loading="lazy"><b class="ttl2">${g.title}</b></span>`; })()).join('');
      return `<div class="wcol ${c % 2 ? 'dn' : ''}" style="--wd:${(60 + (c % 3) * 8)}s">${slots}${slots}</div>`; }).join('');
  }
  function render(swap) { renderTop(); renderBody(swap); renderToday(); renderLv(); renderRoster(); renderPack(); }

  /* ── actions ──────────────────────────────────────── */
  function pickChar(k) { if (!CHARS[k] || S.char === k) return; S.char = k; preview = null; save(); sfx('pop'); render(true); }
  function buy() {
    const it = ITEM(S.sel); if (!it || S.owned.includes(it.id)) return;
    if (S.stars < it.price) { sfx('no'); const b = document.querySelector('[data-act="buy"]'); b && b.classList.add('shake'); toast(`<img src="assets/icons/star.webp" alt="">${S.stars} / ${it.price}`); setTimeout(() => b && b.classList.remove('shake'), 320); return; }
    S.stars -= it.price; S.owned.push(it.id); sfx('buy');
    wear(true);
  }
  function wear(fromBuy) {
    const it = ITEM(S.sel); if (!it || !S.owned.includes(it.id)) return;
    S.wear[S.char] = S.wear[S.char] || {};
    S.wear[S.char][it.slot] = it.id; preview = null; if (S.newItem === it.id) S.newItem = null; save();
    if (!fromBuy) sfx('wear'); else setTimeout(() => sfx('wear'), 160);
    render(); toast(`<img src="assets/icons/${it.id}.webp" alt="">${it.name}`);
  }
  function takeOff() { const it = ITEM(S.sel); if (!it) return; const w = S.wear[S.char] || {}; if (w[it.slot] === it.id) delete w[it.slot]; save(); sfx('tap'); render(); }
  let tryT = 0;
  function tryOn() {
    const it = ITEM(S.sel); if (!it) return;
    preview = { slot: it.slot, id: it.id }; sfx('pop'); renderBody();
    clearTimeout(tryT); tryT = setTimeout(() => { preview = null; renderBody(); }, 2600);
  }
  function pickKid(id) {
    if (!S.kids.some(k => k.id === id)) return;
    if (id !== S.kidId) useKid(id);
    preview = null; save(); sfx('pop'); show('home'); render(true);
    if (!S.onboarded) openOnb();
  }

  /* ── login (mock) ─────────────────────────────────── */
  function login() {
    $('#lpw').value = ''; $('#lid').value = '';   // nothing typed here is read, kept or logged
    S.loggedIn = true; save(); sfx('pop'); show('kids');
  }
  function logout() {
    save(); S.loggedIn = false; save(); closeLayers(); sfx('tap'); show('login');
  }

  /* ── player + surprise ────────────────────────────── */
  let playing = null, playFrom = null, remindT = 0;
  function startGame(id, from) {
    const g = G(id); if (!g) return;
    closeModal(); playing = id; playFrom = from || null;
    FullPlay.open(g.url, endGame); sfx('pop');      // full screen, no app bar (shared js/fullplay.js)
    clearTimeout(remindT);   // 놀이 시간 알림 (parent setting)
    remindT = setTimeout(() => { if (playing) toast(`<img src="assets/icons/clock.webp" alt="">Break time!`, 4000); }, S.remind * 60000);
  }
  function endGame() {
    const id = playing, from = playFrom; playing = null; playFrom = null; clearTimeout(remindT);
    FullPlay.dismiss();
    if (from === 'parent') { show('home'); return; }     // a parent's 바로 해 보기 → back to the kid home; the parent center needs the 2-s gate again (a child may hold the device), no rewards
    show('home');
    if (id && quest().includes(id) && !S.done.includes(id)) { S.done.push(id); surprise(id); }
  }
  let pending = null;
  function surprise(id) {
    const g = G(id) || G('toy-catch'), cards = [];
    const word = window.M_WORDS.find(w => !S.stickers.includes(w));
    if (word) { S.stickers.push(word); S.newSticker = word; S.selWord = word; cards.push({ img: `assets/words/${word}.webp`, label: word, tag: 'STICKER' }); }
    S.stars += 15; cards.push({ img: 'assets/icons/star.webp', label: '+15', tag: 'STARS' });
    S.xp += 40; let up = false; if (S.xp >= XPMAX) { S.xp -= XPMAX; S.lv += 1; up = true; }
    for (const k of g.skills) S.skills[k] = Math.min(100, S.skills[k] + 4);
    S.skills.letter = Math.min(100, S.skills.letter + 2);
    if (quest().every(q => S.done.includes(q))) {        // all of today → a free item
      const free = ITEMS.filter(i => !S.owned.includes(i.id)).sort((a, b) => a.price - b.price)[0];
      if (free) { S.owned.push(free.id); S.newItem = free.id; cards.push({ img: `assets/icons/${free.id}.webp`, label: free.name, tag: 'ITEM' }); pending = 'items'; S.sel = free.id; }
    } else pending = 'stickers';
    if (up) cards.push({ img: 'assets/icons/medal.webp', label: `Lv ${S.lv}`, tag: 'LEVEL UP' });
    save();
    $('#sJump').src = CHARS[S.char].jump; setChc($('#sMe'), S.char);
    $('#sCards').innerHTML = cards.map(c => `<div class="scard"><div class="sc-img"><img src="${c.img}" alt=""></div><b>${c.label}</b><i>${c.tag}</i></div>`).join('');
    $('#confetti').innerHTML = Array.from({ length: 46 }, (_, i) => `<s style="--x:${(i * 37) % 100}%;--c:var(--cf${(i % 5) + 1});--d:${2.2 + (i % 7) * .3}s;--dl:${(i % 9) * .08}s;--dx:${((i % 11) - 5) * 14}px"></s>`).join('');
    $('#surprise').hidden = false; sfx('win');
    render();
  }
  function collect() {
    const cards = [...document.querySelectorAll('.scard .sc-img img')], to = $('#bag');
    if (!$('#home').hidden) cards.forEach((im, i) => setTimeout(() => fly(im, to), i * 120));
    $('#surprise').hidden = true;
    S.tab = pending || 'stickers'; pending = null; save(); render();
    setTimeout(() => { to.classList.remove('shake'); void to.offsetWidth; to.classList.add('shake'); }, 700);
  }

  /* ── first-run guide (parents, Korean) ────────────── */
  // slide pictures = small copies of the real cards
  const mtc = (id, n, st) => { const g = G(id);
    return `<span class="cd mtc ${st || ''}" style="--gcol:${g.color}"><img class="gh" src="${g.hero}" alt=""><i class="num">${st === 'done' ? ic('i-check') : n}</i><b class="ttl2">${g.title}</b>${st === 'next' ? `<span class="go">${ic('i-play', 'fill')}PLAY</span>` : ''}</span>`; };
  const mcard = (img, label, tag) => `<div class="scard"><div class="sc-img"><img src="${img}" alt=""></div><b>${label}</b><i>${tag}</i></div>`;
  const ONB = [
    { t: '번호 카드가 오늘의 놀이예요', d: '1·2·3 순서로 하루 3판(약 10분)을 해요. 다음 차례 카드의 큰 PLAY를 누르면 바로 시작돼요.',
      v: () => `<div class="mrow">${mtc('toy-catch', 1, 'done')}${mtc('puzzle', 2, 'next')}${mtc('phonics-run', 3)}</div>` },
    { t: '한 판 끝나면 SURPRISE!', d: '게임을 마치고 돌아오면 스티커와 별을 받아요. 오늘 놀이를 다 하면 아이템 선물도 있어요.',
      v: () => `<div class="msur"><span class="cd ${chc(S.char)}"><img src="${CHARS[S.char].jump}" alt=""></span><div class="mst"><b>SURPRISE!</b><div class="scards">${mcard('assets/words/moon.webp', 'moon', 'STICKER')}${mcard('assets/icons/star.webp', '+15', 'STARS')}${mcard('assets/icons/crown.webp', 'Crown', 'ITEM')}</div></div></div>` },
    { t: '별로 캐릭터를 꾸며요', d: '캐릭터 카드의 BAG을 열고 별로 아이템을 사요. WEAR를 누르면 캐릭터가 바로 입고, 손가락으로 끌어 자리를 옮길 수 있어요.',
      v: () => `<div class="mrow"><div class="mpanel ${chc(S.char)}">${['crown', 'balloon', 'teddy', 'gem'].map((id, i) => `<span class="slot ${i === 0 ? 'sel' : ''}"><img src="assets/icons/${id}.webp" alt=""><span class="price"><img src="assets/icons/star.webp" alt="">${ITEM(id).price}</span></span>`).join('')}</div>
        ${ic('i-next', 'marrow')}<div class="mwear"><span class="cd ${chc(S.char)}"><span class="mbody"><img class="char" src="${CHARS[S.char].img}" alt=""><img class="it crown" src="assets/icons/crown.webp" alt="" style="left:${CHARS[S.char].pos.head.x}%;top:${CHARS[S.char].pos.head.y}%;width:${CHARS[S.char].pos.head.w}%;--r:${CHARS[S.char].pos.head.r || 0}deg"></span></span><span class="gbtn warm">${ic('i-shirt')}WEAR</span></div></div>` },
    { t: '마이크를 허용해 주세요', d: (PG.appSteps[2] && PG.appSteps[2].d) || '',
      v: () => `<div class="mrow"><span class="cd mmic"><img src="assets/icons/mic.webp" alt=""></span><div class="mperm"><b>${ic('i-mic')}마이크 사용을 허용할까요?</b><div class="mpb"><span>허용 안 함</span><span class="ok">허용${ic('i-hand')}</span></div></div></div>` },
    { t: '부모님 영역은 2초 꾹', d: '오른쪽 위 톱니바퀴를 누르고 자물쇠를 2초 동안 꾹 누르면 설정·가이드가 열려요. 아이가 실수로 들어오지 않아요.',
      v: () => `<div class="mrow"><span class="round mgear">${ic('i-gear')}</span>${ic('i-next', 'marrow')}<span class="mholdw"><span class="mhold"><i class="hbg"></i><i class="hfill"></i>${ic('i-lock')}</span><i>${ic('i-clock')}2s</i></span></div>` },
  ];
  let onbI = 0;
  function openOnb() { onbI = 0; renderOnb(); $('#onb').hidden = false; sfx('pop'); }
  function renderOnb() {
    const s = ONB[onbI], last = onbI === ONB.length - 1;
    $('#oVis').innerHTML = s.v();
    $('#oNum').textContent = `${onbI + 1} / ${ONB.length}`;
    $('#oT').textContent = s.t; $('#oD').textContent = s.d;
    $('#oDots').innerHTML = ONB.map((_, i) => `<i class="${i === onbI ? 'on' : ''}"></i>`).join('');
    $('#oNext').innerHTML = last ? `${ic('i-check')}시작하기` : `다음${ic('i-next')}`;
  }
  function closeOnb() { $('#onb').hidden = true; if (!S.onboarded) { S.onboarded = true; save(); } }

  /* ── modal sheets ─────────────────────────────────── */
  const tagHTML = g => `<span>${g.players}P</span>` + g.skills.map(s => `<span>${ic(s === 'listen' ? 'i-ear' : 'i-mic')}</span>`).join('');
  const card = g => `<button class="gc" style="--gcol:${g.color}" data-game="${g.id}"><img class="gh" src="${g.hero}" alt=""><b>${g.title}</b><span class="gt">${tagHTML(g)}</span><span class="pb">${ic('i-play', 'fill')}</span></button>`;
  const PTABS = [['settings', '설정', 'i-gear'], ['guide', '사용 가이드', 'i-book'], ['games', '게임 설명', 'i-pad'], ['faq', '자주 묻는 질문', 'i-help']];
  let ptab = 'settings', pgame = null, faqOpen = 0, delArm = null, draft = null;
  const gtags = (g, big) => {
    const gd = PG.games[g.id] || {}, c = `ptag${big ? ' big' : ''}`;
    return `<span class="${c}">${ic(g.players > 1 ? 'i-two' : 'i-user')}${g.players}인</span><span class="${c}">${ic('i-clock')}${gd.time || `약 ${g.mins}분`}</span>` +
      `<span class="${c}">${ic(gd.mic ? 'i-mic' : 'i-micoff')}${gd.mic ? '마이크 필요' : '마이크 없음'}</span>`;
  };
  function pSettings() {
    const q = quest(), k = kid() || { name: CHARS[S.char].name, age: 5 }, C = CHARS[S.char], doneN = q.filter(id => S.done.includes(id)).length;
    const gauge = (key, icon, label, c) => `<div class="gauge" style="--c:${c}"><span class="si">${ic(icon)}</span><small>${label}</small><div class="bar"><i style="--v:${S.skills[key]}%"></i></div><em>${S.skills[key]}</em></div>`;
    const week = ['월', '화', '수', '목', '금'].map((d, i) => {
      const isT = i === todayIdx, n = isT ? doneN : 0;
      return `<div class="wd ${isT ? 'today' : ''}">${d}<span class="st ${isT && n ? `on ${chc(S.char)}` : ''}">${isT && n ? `<img src="${C.face}" alt="">` : ''}</span><small>${isT ? `${n}/${q.length}` : '–'}</small></div>`;
    }).join('');
    const prof = S.kids.map(x => {
      const p = pp(x.id), PC = CHARS[p.char] || CHARS.bobo, cur = x.id === S.kidId;
      return `<div class="kp ${cur ? 'cur' : ''}"><span class="rface ${chc(p.char)}"><img src="${PC.face}" alt=""></span><div><b>${esc(x.name)}</b><small>${x.age}세 · ${PC.name} · LV ${p.lv}${cur ? ' · 지금 놀이 중' : ''}</small></div>
        <button class="nbtn" data-kedit="${x.id}">${ic('i-edit')}수정</button>
        <button class="nbtn ${delArm === x.id ? 'arm' : ''}" data-kdel="${x.id}" ${S.kids.length < 2 ? 'disabled' : ''}>${ic('i-trash')}${delArm === x.id ? '삭제할까요?' : '삭제'}</button></div>`;
    }).join('');
    return `<div class="pset"><div class="pcol">
      <div class="sec rep"><h4>${ic('i-gauge')}아이 리포트<em>항목마다 0–100</em></h4>
        <div class="rhead"><span class="rface ${chc(S.char)}"><img src="${C.face}" alt=""></span><div><b>${esc(k.name)} · ${k.age}세</b>
          <div class="rmeta"><span>LV ${S.lv}</span><span><img src="assets/icons/star.webp" alt="">${S.stars}</span><span><img src="assets/icons/notebook.webp" alt="">스티커 ${S.stickers.length}/${window.M_WORDS.length}</span><span>${ic('i-check')}오늘 ${doneN}/${q.length}</span></div></div></div>
        ${gauge('listen', 'i-ear', '듣기', 'var(--s-listen)')}${gauge('speak', 'i-mic', '말하기', 'var(--s-speak)')}${gauge('letter', 'i-aa', '글자', 'var(--s-letter)')}
        <div class="week">${week}</div></div>
      <div class="sec"><h4>${ic('i-two')}아이 프로필 관리</h4><div class="kprof">${prof}</div>${S.kids.length < 4 ? `<button class="nbtn wide" data-kadd="1">${ic('i-plus')}아이 추가</button>` : ''}</div>
    </div><div class="pcol">
      <div class="sec"><h4>${ic('i-layers')}하루 놀이 수</h4><div class="chips">${[2, 3, 4].map(n => `<button class="gbtn ${S.perDay === n ? 'on' : ''}" data-per="${n}">${n}개</button>`).join('')}</div></div>
      <div class="sec"><h4>${ic('i-bell')}놀이 시간 알림</h4><div class="chips">${[10, 15, 20].map(n => `<button class="gbtn ${S.remind === n ? 'on' : ''}" data-remind="${n}">${n}분</button>`).join('')}</div></div>
      <div class="sec row"><h4>${ic('i-sound')}효과음</h4><button class="sw ${S.sfx ? 'on' : ''}" data-set="sfx" aria-label="효과음"></button></div>
      <div class="sec"><h4>${ic('i-pad')}게임 켜기·끄기</h4><div class="glist">${window.GAMES.map(g => `<div class="gl ${S.off.includes(g.id) ? 'off' : ''}"><span class="mini" style="--gcol:${g.color}"><img src="${g.hero}" alt=""></span><div><b>${g.title}</b><small>${g.ko} · ${g.players}인${q.includes(g.id) ? ' · 오늘' : ''}</small></div><button class="sw ${S.off.includes(g.id) ? '' : 'on'}" data-toggle="${g.id}" aria-label="${g.ko}"></button></div>`).join('')}</div></div>
      <button class="nbtn wide" data-act="logout">${ic('i-logout')}로그아웃</button>
    </div></div>`;
  }
  function pGuide() {
    const where = [
      `<img src="${CHARS[S.char].face}" alt="">왼쪽 위 아이 이름`, `${ic('i-play')}오늘 카드 1·2·3 · PLAY`, `${ic('i-mic')}말하기 게임 첫 화면`,
      `${ic('i-gear')}오른쪽 위 톱니바퀴`, `${ic('i-two')}Together 카드`];
    return `<div class="pguide"><ol class="gsteps">${PG.appSteps.map((s, i) => `<li><span class="hn">${i + 1}</span><div><b>${s.t}</b><p>${s.d}</p>${where[i] ? `<span class="where">${where[i]}</span>` : ''}</div></li>`).join('')}</ol>
      <div class="replay"><div class="rv"><img src="assets/chars/bobo-plain.webp" alt=""><img src="assets/chars/nunu-plain.webp" alt=""><img src="assets/chars/tata-plain.webp" alt=""></div>
        <b>처음 안내 다시 보기</b><div class="dots">${ONB.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div>
        <button class="gbtn" data-act="replay">${ic('i-replay')}안내 ${ONB.length}장 보기</button></div></div>`;
  }
  function pGames() {
    if (pgame && G(pgame)) {
      const g = G(pgame), gd = PG.games[g.id] || { learn: '', how: [], tip: '' };
      return `<div class="pd"><div class="pdtop"><button class="nbtn pback" data-act="pback">${ic('i-back')}게임 목록</button></div>
        <div class="pdg"><div class="pdl"><div class="gc" style="--gcol:${g.color}"><img class="gh" src="${g.hero}" alt=""><b>${g.title}</b><span class="gt">${tagHTML(g)}</span></div>
          <div class="pdtop" style="margin:0"><h3>${g.ko}</h3></div>
          <div class="ptags">${gtags(g, true)}</div>
          <button class="gbtn" data-try="${g.id}">${ic('i-play', 'fill')}바로 해 보기</button></div>
        <div class="pdr"><div class="sec"><h4>${ic('i-target')}배우는 것</h4><p>${gd.learn}</p></div>
          <div class="sec"><h4>${ic('i-steps')}이렇게 놀아요</h4><ol class="how">${gd.how.map((h, i) => `<li><span class="hn">${i + 1}</span><span>${h}</span></li>`).join('')}</ol></div>
          <div class="sec tip"><h4>${ic('i-bulb')}부모님 팁</h4><p>${gd.tip}</p></div></div></div></div>`;
    }
    return `<div class="pgrid">${window.GAMES.map(g => `<button class="pg" data-pgame="${g.id}" aria-label="${g.ko}"><span class="gc" style="--gcol:${g.color}"><img class="gh" src="${g.hero}" alt=""><b>${g.title}</b><small>${g.ko}</small>
      <span class="pb">${ic('i-next')}</span></span><span class="ptags">${gtags(g)}</span></button>`).join('')}</div>`;
  }
  // the voice-data placeholder stays exactly as written in guide.js; it is only marked with a dashed underline
  const faqA = a => esc(a).replace(/\((음성 데이터[^)]*)\)/, '<span class="ph">($1)</span>');
  function pFaq() {
    return `<div class="faq">${PG.faq.map((f, i) => `<div class="fq ${faqOpen === i ? 'open' : ''}"><button data-faq="${i}" aria-expanded="${faqOpen === i}"><span class="qm">Q</span><span>${esc(f.q)}</span>${ic('i-down')}</button>
      ${faqOpen === i ? `<p class="fa">${faqA(f.a)}</p>` : ''}</div>`).join('')}</div>`;
  }
  const SHEETS = {
    games: { title: 'ALL GAMES', body: () => `<div class="gcards">${window.GAMES.filter(g => !S.off.includes(g.id)).map(card).join('')}</div>` },
    together: { title: 'TOGETHER', body: () => `<div class="gcards two">${TOGETHER.filter(id => !S.off.includes(id)).map(id => card(G(id))).join('')}</div>` },
    gate: { title: 'PARENTS', size: 'narrow', body: () => `<div class="gate" lang="ko"><button class="hold" id="hold" aria-label="Hold"><i class="hbg"></i><i class="hfill" id="hfill"></i>${ic('i-lock')}</button><p>${ic('i-clock')} 2초 동안 꾹 눌러 주세요</p></div>`, after: holdGate },
    parent: {
      title: '부모님 센터', kr: 1, size: 'tall',
      tabs: () => PTABS.map(([k, t, i]) => `<button class="stab ${ptab === k ? 'on' : ''}" data-ptab="${k}">${ic(i)}${t}</button>`).join(''),
      body: () => ({ settings: pSettings, guide: pGuide, games: pGames, faq: pFaq }[ptab] || pSettings)(),
    },
    addkid: {
      title: () => (draft && draft.id ? '프로필 수정' : '아이 추가'), kr: 1, size: 'mid',
      body: () => `<div class="kform" lang="ko">
        <label>이름<span class="fld">${ic('i-user')}<input id="kname" type="text" maxlength="10" placeholder="예: 하니" value="${esc(draft.name)}" autocomplete="off" spellcheck="false"></span></label>
        <div class="lab">나이<div class="chips">${[5, 6, 7].map(a => `<button class="gbtn ${draft.age === a ? 'on' : ''}" data-age="${a}">${a}세</button>`).join('')}</div></div>
        <div class="lab">캐릭터 고르기<div class="kchars">${Object.entries(CHARS).map(([c, C]) => `<button class="cd kc ${chc(c)} ${draft.char === c ? 'on' : ''}" data-kchar="${c}" aria-label="${C.name}"><img src="${C.stand}" alt=""><b class="ttl2">${C.name}</b><span class="tick">${ic('i-check')}</span></button>`).join('')}</div></div>
        <button class="gbtn go" data-act="kidsave">${ic(draft.id ? 'i-check' : 'i-plus')}${draft.id ? '저장' : '만들기'}</button></div>`,
    },
  };
  let cur = null;
  function openSheet(name, keep) {
    const sh = SHEETS[name]; if (!sh) return;
    const again = cur === name && !$('#modal').hidden;
    cur = name;
    const h = $('#shTitle'); h.textContent = typeof sh.title === 'function' ? sh.title() : sh.title; h.classList.toggle('kr', !!sh.kr);
    $('#sheet').className = 'sheet' + (sh.size ? ' ' + sh.size : '');
    const tabs = sh.tabs ? sh.tabs() : ''; $('#sTabs').hidden = !tabs; $('#sTabs').innerHTML = tabs;
    const body = $('#sBody'), top = body.scrollTop;
    body.innerHTML = sh.body(); body.scrollTop = keep ? top : 0;
    $('#dim').hidden = false; $('#modal').hidden = false;
    if (!again) { const el = $('#sheet'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; sfx('pop'); }
    sh.after && sh.after();
  }
  const refresh = () => openSheet(cur, true);
  function openParent(tab, arg) { ptab = tab || 'settings'; pgame = ptab === 'games' ? (arg || null) : null; delArm = null; openSheet('parent'); }
  function closeModal() { $('#dim').hidden = true; $('#modal').hidden = true; cur = null; }
  function closeSheet() { if (cur === 'addkid' && draft && draft.from === 'parent') return openParent('settings'); closeModal(); }
  function holdGate() {
    const btn = $('#hold'), fill = $('#hfill'); let t0 = 0, raf = 0;
    const stop = () => { cancelAnimationFrame(raf); t0 = 0; fill.style.transition = 'transform .25s'; fill.style.transform = 'scaleY(0)'; };
    const tick = () => { const p = Math.min(1, (performance.now() - t0) / 2000); fill.style.transform = `scaleY(${p})`; if (p >= 1) { sfx('win'); openParent('settings'); return; } raf = requestAnimationFrame(tick); };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); fill.style.transition = 'none'; t0 = performance.now(); sfx('tap'); tick(); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, () => { if (t0) stop(); }));
  }
  function openAddKid(editId, from) {
    const k = editId && S.kids.find(x => x.id === editId);
    draft = k ? { id: k.id, name: k.name, age: k.age, char: pp(k.id).char, from } : { id: null, name: '', age: 5, char: 'bobo', from };
    openSheet('addkid');
  }
  function saveKid() {
    const inp = $('#kname'), name = (inp.value || '').trim().slice(0, 10);
    if (!name) { sfx('no'); const f = inp.closest('.fld'); f.classList.add('shake'); setTimeout(() => f.classList.remove('shake'), 320); return inp.focus(); }
    if (draft.id) {
      const k = S.kids.find(x => x.id === draft.id); k.name = name; k.age = draft.age;
      if (k.id === S.kidId) { if (S.char !== draft.char) { S.char = draft.char; preview = null; } } else S.prog[k.id].char = draft.char;
      save(); render(true); sfx('pop');
      return draft.from === 'parent' ? openParent('settings') : (closeModal(), renderKids());
    }
    const id = 'k' + Date.now().toString(36);
    S.kids.push({ id, name, age: draft.age }); S.prog[id] = FRESH_P(draft.char); save();
    if (draft.from === 'parent') { sfx('pop'); return openParent('settings'); }
    closeModal(); pickKid(id);
  }

  function fly(fromEl, toEl) {
    const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
    const img = document.createElement('img'); img.src = fromEl.src; img.className = 'fly';
    Object.assign(img.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
    document.getElementById('app').appendChild(img);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      img.style.transform = `translate(${b.left + b.width * .5 - (a.left + a.width / 2)}px, ${b.top + b.height * .4 - (a.top + a.height / 2)}px) scale(.4)`; img.style.opacity = '.3';
    }));
    setTimeout(() => img.remove(), 900);
  }
  function toast(html, ms) { const t = $('#toast'); t.innerHTML = html; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, ms || 1600); }
  function closeLayers() {
    closeModal(); $('#surprise').hidden = true; $('#onb').hidden = true;
    if (FullPlay.isOpen) { FullPlay.dismiss(); playing = null; playFrom = null; clearTimeout(remindT); }
  }

  /* ── events (delegated; no matching attributes live on <body>/<html>) ── */
  const SEL = '[data-go],[data-char],[data-game],[data-open],[data-tab],[data-item],[data-word],[data-act],[data-say],[data-per],[data-toggle],[data-set],' +
    '[data-kid],[data-login],[data-onb],[data-ptab],[data-pgame],[data-try],[data-faq],[data-remind],[data-kedit],[data-kdel],[data-kadd],[data-age],[data-kchar]';
  document.addEventListener('click', e => {
    const el = e.target.closest(SEL);
    if (!el || !document.getElementById('app').contains(el) || el.disabled) return;
    const d = el.dataset;
    if (d.go) { sfx('tap'); return go(d.go); }
    if (d.login) return login();
    if (d.kid) return pickKid(d.kid);
    if (d.onb) {
      if (d.onb === 'skip' || onbI >= ONB.length - 1) { sfx('pop'); return closeOnb(); }
      onbI += 1; sfx('tap'); return renderOnb();
    }
    if (d.char) return pickChar(d.char);
    if (d.game) return startGame(d.game);
    if (d.open) return openSheet(d.open);
    if (d.tab) { S.tab = d.tab; if (d.tab === 'stickers') S.newSticker = null; save(); sfx('tap'); return renderPack(); }
    if (d.item) { S.sel = d.item; if (S.newItem === d.item) S.newItem = null; save(); sfx('tap'); return renderPack(); }
    if (d.word) { if (!S.stickers.includes(d.word)) { sfx('no'); el.classList.add('shake'); return setTimeout(() => el.classList.remove('shake'), 320); } S.selWord = d.word; save(); renderPack(); return say(d.word); }
    if (d.say) { sfx('tap'); return say(d.say); }
    // parent center
    if (d.ptab) { sfx('tap'); return openParent(d.ptab); }
    if (d.pgame) { sfx('tap'); return openParent('games', d.pgame); }
    if (d.try) return startGame(d.try, 'parent');
    if (d.faq) { const i = +d.faq; faqOpen = faqOpen === i ? -1 : i; sfx('tap'); return refresh(); }
    if (d.per) { S.perDay = +d.per; save(); render(); sfx('tap'); return refresh(); }
    if (d.remind) { S.remind = +d.remind; save(); sfx('tap'); return refresh(); }
    if (d.toggle) { const i = S.off.indexOf(d.toggle); i >= 0 ? S.off.splice(i, 1) : S.off.push(d.toggle); save(); render(); sfx('tap'); return refresh(); }
    if (d.set) { S[d.set] = !S[d.set]; save(); return el.classList.toggle('on', S[d.set]); }
    if (d.kedit) { sfx('tap'); return openAddKid(d.kedit, 'parent'); }
    if (d.kadd) { sfx('tap'); return openAddKid(null, 'parent'); }
    if (d.kdel) {
      if (S.kids.length < 2) return;
      if (delArm !== d.kdel) { delArm = d.kdel; sfx('tap'); return refresh(); }
      const id = d.kdel; delArm = null;
      if (id === S.kidId) { S.kidId = null; useKid(S.kids.find(k => k.id !== id).id); }
      S.kids = S.kids.filter(k => k.id !== id); delete S.prog[id]; save(); render(true); sfx('pop'); return refresh();
    }
    if (d.age) { draft.name = $('#kname').value; draft.age = +d.age; sfx('tap'); return refresh(); }
    if (d.kchar) { draft.name = $('#kname').value; draft.char = d.kchar; sfx('pop'); return refresh(); }
    const a = d.act;
    if (a === 'buy') buy(); else if (a === 'wear') wear(); else if (a === 'off') takeOff(); else if (a === 'try') tryOn();
    else if (a === 'playnext') onPlay();
    else if (a === 'pback') { sfx('tap'); openParent('games'); }
    else if (a === 'replay') openOnb();
    else if (a === 'logout') logout();
    else if (a === 'kidsave') saveKid();
  });
  $('#loginForm').addEventListener('submit', e => { e.preventDefault(); login(); });
  function onPlay() { const n = nextGame(); if (n) startGame(n); else openSheet('games'); }
  $('#btnCollect').addEventListener('click', collect);
  $('#btnClose').addEventListener('click', closeSheet);
  $('#dim').addEventListener('click', closeSheet);
  { const rb = $('#rbody');
    rb.addEventListener('pointerdown', dragStart); rb.addEventListener('pointermove', dragMove);
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => rb.addEventListener(ev, dragEnd));
    $('#mvReset').addEventListener('click', resetPos); }
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('#onb').hidden) closeOnb(); else if (FullPlay.isOpen) FullPlay.close(); else if (!$('#surprise').hidden) collect();
    else if (!$('#modal').hidden) closeSheet(); else if ((scr === 'room' || scr === 'kids') && S.kidId) show('home');
  });

  /* ── boot + screenshot hooks ──────────────────────── */
  function ensureIn() { S.loggedIn = true; if (!S.kidId) useKid(S.kids[0].id); }
  function go(name, arg) {
    const n = String(name || 'home');
    if (n === 'login') { closeLayers(); return show('login'); }
    if (n === 'kids') { S.loggedIn = true; closeLayers(); return show('kids'); }
    if (n === 'addkid') { S.loggedIn = true; closeLayers(); show('kids'); return openAddKid(null, 'kids'); }
    ensureIn();
    if (n === 'onboard') { closeLayers(); show('home'); return openOnb(); }
    $('#onb').hidden = true;
    if (n === 'home') { closeLayers(); return show('home'); }
    if (['room', 'char', 'tab', 'item', 'wear', 'try'].includes(n)) {
      closeLayers();
      if (n === 'tab' || (n === 'room' && arg)) S.tab = arg;
      if (n === 'item' || n === 'wear' || n === 'try') { S.tab = 'items'; S.sel = arg; }
      show('room');
      if (n === 'char') return pickChar(arg);
      if (n === 'wear') { if (!S.owned.includes(arg)) S.owned.push(arg); return wear(); }
      if (n === 'try') return tryOn();
      return;
    }
    if (n === 'surprise') { closeLayers(); show('home'); const id = arg || nextGame() || 'puzzle'; if (!S.done.includes(id)) S.done.push(id); return surprise(id); }
    if (n === 'player') { closeLayers(); show('home'); return startGame(arg || nextGame() || 'puzzle'); }
    if (n.startsWith('parent')) {
      if (scr !== 'home' && scr !== 'room') show('home');
      $('#surprise').hidden = true;
      if (n === 'parent' || n === 'parent-settings') return openParent('settings');
      if (n === 'parent-guide') return openParent('guide');
      if (n === 'parent-games') return openParent('games');
      if (n === 'parent-faq') return openParent('faq');
      if (n.startsWith('parent-game')) return openParent('games', arg || n.slice(12) || 'croco');
    }
    if (scr !== 'home') show('home');
    openSheet(n);
  }
  // first visit (or ?login) → login · logged in without a kid → WHO'S PLAYING? · first time → guide
  if (!S.loggedIn || qs.has('login')) show('login');
  else if (!S.kidId) show('kids');
  else { show('home'); if (!S.onboarded) openOnb(); }
  if (qs.get('go')) setTimeout(() => go(qs.get('go'), qs.get('arg')), 60);
  window.go = go;
  window.demo = { state: () => JSON.parse(JSON.stringify(S)), reset() { S = clone(RESET); loadProg(S.kids[0].id); save(); show('login'); } };
})();
