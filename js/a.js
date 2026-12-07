/* Phonics Home — 시안 A "Character Cards". One card per game; the game's own character pops out of a card in the
   game's colour. Drag / Prev·Next / filter chips; tap a card → its face grows into the detail panel → PLAY.
   Accounts (mock): login → Who's playing? (kid cards) → first-run parent guide → home; hold-2s gate → parent center
   (설정 · 사용 가이드 · 게임 설명 · 자주 묻는 질문). The password is never read, stored or logged. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const canvas = $('#canvas'), stage = $('#stage');
  const G = id => window.GAME(id);

  /* per-game hero fit inside the card face (% of face width / height) */
  const HERO = {
    'phonics-run': { w: 92, b: 33 }, puzzle: { w: 76, b: 33 }, 'eye-catch': { w: 118, b: 44, r: -3 }, 'toy-catch': { w: 88, b: 33 },
    croco: { w: 110, b: 40 }, 'phonics-match': { w: 100, b: 34 }, 'magic-block': { w: 88, b: 33 }, 'ring-ding-dong': { w: 98, b: 40 },
    'word-mashup': { w: 70, b: 40, r: -8 },
  };
  const STAG = [0, 2.6, .8, 3.2, 1.2, 2.8, .4, 3, 1.6];     // card heights wander a little (u), per game
  const POOL = ['toy-catch', 'puzzle', 'phonics-run', 'phonics-match'];
  const FILTERS = {
    all: () => true, '1p': g => g.players === 1, '2p': g => g.players === 2,
    listen: g => g.skills.includes('listen'), speak: g => g.skills.includes('speak'),
  };

  /* ── state ─────────────────────────────────────────── */
  const KEY = 'phonics-home.cards';
  const qs = new URLSearchParams(location.search);
  /* Classmate Friends a kid can pick. Card colour = the friend's complement (tokens --kid-*) so the friend pops off the card. */
  const FR = {
    bobo: { name: 'Bobo', face: 'assets/chars/bobo-face.webp', body: 'assets/chars/bobo-jump.webp', c: 'var(--kid-bobo)' },
    tata: { name: 'Tata', face: 'assets/chars/tata-face.webp', body: 'assets/chars/tata-jump.webp', c: 'var(--kid-tata)' },
    nunu: { name: 'Nunu', face: 'assets/chars/nunu-face.webp', body: 'assets/chars/nunu-jump.webp', c: 'var(--kid-nunu)' },
  };
  /* fictional sample kids; each kid keeps their own TODAY record (kid.done) */
  const fresh = clear => ({
    done: [], perDay: 3, off: [], filter: 'all',
    loggedIn: false, account: null, kidId: null, onboarded: false, alertMin: 15,
    kids: [{ id: 'sora', name: 'Sora', age: 5, ch: 'nunu', done: clear ? [] : ['toy-catch'] },
      { id: 'jun', name: 'Jun', age: 7, ch: 'tata', done: clear ? [] : ['toy-catch', 'puzzle'] }],
  });
  let S;
  try { S = qs.has('reset') ? null : JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  S = Object.assign(fresh(qs.has('reset')), S || {});
  if (!Array.isArray(S.kids) || !S.kids.length) S.kids = fresh().kids;
  S.kids.forEach(k => { if (!FR[k.ch]) k.ch = 'bobo'; if (!Array.isArray(k.done)) k.done = []; });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } };
  const kid = () => S.kids.find(k => k.id === S.kidId) || null;
  function linkKid() { const k = kid(); if (!k) { S.kidId = null; S.done = []; return; } S.done = k.done; }   // S.done IS the current kid's list
  linkKid();
  if (qs.has('reset')) save();                       // ?reset = first visit again (login, kids, guide, records)
  const quest = () => POOL.filter(id => !S.off.includes(id)).slice(0, S.perDay);
  const nextToday = () => quest().find(id => !S.done.includes(id));
  const list = () => window.GAMES.filter(g => !S.off.includes(g.id) && FILTERS[S.filter](g));
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = (id, cls = '') => `<svg class="ic ${cls}"><use href="#d-${id}"/></svg>`;
  const todayOf = k => { const q = quest(); return [q.filter(id => (k.done || []).includes(id)).length, q.length]; };

  /* ── geometry ──────────────────────────────────────── */
  const probe = document.createElement('i');
  probe.style.cssText = 'position:absolute;visibility:hidden;width:calc(var(--u)*100);height:0';
  canvas.appendChild(probe);
  let U = 7, CW = 0, CH = 0, STEP = 0, X0 = 0, BOTTOM = 0;
  let K = 1;
  function measure() {
    U = probe.getBoundingClientRect().width / 100;
    const h = canvas.clientHeight;
    K = Math.max(.82, Math.min(1.28, h / U / 95));          // taller screens (4:3) get bigger cards, short phones smaller
    CW = 36 * U * K; CH = 38 * U * K; STEP = CW + 4.4 * U * K; X0 = 6 * U;
    BOTTOM = Math.min(h - 16 * U, h / 2 + 28 * U * K);
    canvas.style.setProperty('--cw', CW + 'px'); canvas.style.setProperty('--ch', CH + 'px');
  }

  /* ── card faces ────────────────────────────────────── */
  const pad = n => String(n).padStart(2, '0');
  function nameParts(g) {
    if (g.title.startsWith('Phonics ')) return ['PHONICS', g.title.slice(8)];
    if (g.title.endsWith(' Phonics')) return ['PHONICS', g.title.slice(0, -8)];
    return ['', g.title];
  }
  function faceVars(el, g) {
    const h = HERO[g.id] || { w: 90, b: 34 }, [, name] = nameParts(g);
    el.style.setProperty('--c', g.color);
    el.style.setProperty('--hw', h.w + '%'); el.style.setProperty('--hb', h.b + '%'); el.style.setProperty('--hr', (h.r || 0) + 'deg');
    el.style.setProperty('--fs', Math.min(14, 84 / (name.length * .56)).toFixed(2) + 'cqw');
    el.classList.toggle('isdone', S.done.includes(g.id) && quest().includes(g.id));
  }
  function faceHTML(g) {
    const [eb, name] = nameParts(g), q = quest(), n = q.indexOf(g.id);
    const skills = g.skills.map(s => `<svg class="ic"><use href="#d-${s === 'listen' ? 'ear' : 'mic'}"/></svg>`).join('');
    return `<img class="hero" src="${g.hero}" alt="" draggable="false"><span class="shine"></span>` +
      (n >= 0 ? `<span class="tag">TODAY<i>${n + 1}</i></span>` : '') +
      `<span class="done"><svg class="ic"><use href="#d-check"/></svg></span>` +
      `<div class="ctext">${eb ? `<small>${eb}</small>` : ''}<b>${name}</b>` +
      `<div class="meta"><span><svg class="ic"><use href="#d-${g.players === 2 ? 'two' : 'one'}"/></svg><b>${g.players}P</b></span><span>${skills}</span><span><svg class="ic"><use href="#d-clock"/></svg><b>${g.mins}</b>&nbsp;min</span></div></div>`;
  }
  const cards = {};
  function buildCards() {
    stage.innerHTML = '';
    window.GAMES.forEach((g, i) => {
      const c = document.createElement('div');
      c.className = 'card'; c.dataset.card = g.id; c.style.setProperty('--stag', STAG[i % STAG.length]);
      c.innerHTML = `<div class="face"></div>`;
      const f = c.firstChild; faceVars(f, g); f.innerHTML = faceHTML(g);
      stage.appendChild(c); cards[g.id] = c;
    });
  }
  function refreshFaces() {
    window.GAMES.forEach(g => { const f = cards[g.id].firstChild; faceVars(f, g); f.innerHTML = faceHTML(g); });
  }

  /* ── carousel motion ───────────────────────────────── */
  let pos = 0, target = 0, dirty = true, hideId = null;
  const L = () => list();
  function clampIdx(i) { return Math.max(0, Math.min(L().length - 1, i)); }
  function layout() {
    const vis = L(), max = vis.length - 1;
    const ids = new Set(vis.map(g => g.id));
    window.GAMES.forEach(g => { const c = cards[g.id]; if (!ids.has(g.id)) { c.classList.add('gone'); c.style.opacity = 0; } });
    vis.forEach((g, k) => {
      const c = cards[g.id], d = k - pos, ad = Math.abs(d), f = Math.max(0, 1 - ad);
      const x = X0 + d * STEP * (d < 0 ? 1.08 : 1);
      const y = BOTTOM - CH + (+c.style.getPropertyValue('--stag') || 0) * U * K * (1 - f * .7) - f * 1.6 * U * K;
      const s = .9 + .1 * f;
      let op = d < -.4 ? Math.max(0, 1 + (d + .4) * 1.7) : 1;
      if (g.id === hideId) op = 0;
      c.classList.remove('gone');
      c.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${s.toFixed(4)})`;
      c.style.opacity = op.toFixed(3);
      c.style.zIndex = 100 - Math.round(ad * 10);
      c.style.setProperty('--f', f.toFixed(3));
      c.classList.toggle('focus', ad < .5);
    });
    const idx = clampIdx(Math.round(pos));
    if (vis[idx] && canvas.dataset.wc !== vis[idx].id) { canvas.dataset.wc = vis[idx].id; canvas.style.setProperty('--wc', vis[idx].color); }
    $('#cNow').textContent = pad(idx + 1); $('#cAll').textContent = '/ ' + pad(vis.length);
    const w = 100 / Math.max(1, vis.length);
    $('#cThumb').style.width = w + '%';
    $('#cThumb').style.left = (max > 0 ? Math.max(0, Math.min(1, pos / max)) * (100 - w) : 0) + '%';
    $('#btnPrev').disabled = target <= 0; $('#btnNext').disabled = target >= max;
  }
  function tick() {
    if (!dragging) {
      const dx = target - pos;
      if (Math.abs(dx) > .0008) { pos += dx * .15; dirty = true; } else if (pos !== target) { pos = target; dirty = true; }
    }
    if (dirty) { layout(); dirty = false; }
    requestAnimationFrame(tick);
  }
  function goTo(i) { target = clampIdx(i); dirty = true; }
  function focusId(id) {
    if (!L().some(g => g.id === id)) setFilter('all', true);
    goTo(L().findIndex(g => g.id === id));
  }

  /* drag / tap */
  let dragging = false, down = null;
  stage.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    down = { x: e.clientX, y: e.clientY, pos0: pos, t: performance.now(), card: e.target.closest('.card'), moved: false, hist: [[e.clientX, performance.now()]] };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - down.x;
    if (!down.moved && Math.abs(dx) > 7) { down.moved = true; dragging = true; stage.classList.add('drag'); }
    if (!down.moved) return;
    const max = L().length - 1;
    let p = down.pos0 - dx / STEP;
    if (p < 0) p *= .35; else if (p > max) p = max + (p - max) * .35;
    pos = p; dirty = true;
    down.hist.push([e.clientX, performance.now()]); if (down.hist.length > 6) down.hist.shift();
  });
  const up = e => {
    if (!down) return;
    const d = down; down = null; stage.classList.remove('drag');
    if (!d.moved) { dragging = false; if (d.card && !d.card.classList.contains('gone')) openDetail(d.card.dataset.card); return; }
    const [x0, t0] = d.hist[0], v = (e.clientX - x0) / Math.max(16, performance.now() - t0);   // px/ms
    dragging = false;
    goTo(Math.round(pos - v * 140 / STEP));
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  let wheelLock = 0;
  stage.addEventListener('wheel', e => {
    e.preventDefault();
    const dv = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(dv) < 4 || performance.now() < wheelLock) return;
    wheelLock = performance.now() + 280; goTo(target + Math.sign(dv));
  }, { passive: false });
  $('#btnPrev').addEventListener('click', () => goTo(target - 1));
  $('#btnNext').addEventListener('click', () => goTo(target + 1));

  /* filters */
  function setFilter(name, quiet) {
    const keep = L()[clampIdx(Math.round(target))];
    S.filter = name; save();
    document.querySelectorAll('.fchip').forEach(b => b.classList.toggle('on', b.dataset.filter === name));
    const vis = L(), i = keep ? vis.findIndex(g => g.id === keep.id) : -1;
    pos = target = i >= 0 ? i : 0; dirty = true; layout();
    if (!quiet) vis.forEach((g, k) => cards[g.id].firstChild.animate(
      [{ transform: `translateY(${5 * U}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 520, delay: Math.max(0, k - pos) * 55, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
  }
  document.querySelectorAll('.fchip').forEach(b => b.addEventListener('click', () => setFilter(b.dataset.filter)));

  /* today strip */
  function renderToday() {
    const q = quest(), cur = nextToday();
    $('#today').innerHTML = '<small>TODAY</small>' + q.map((id, i) => {
      const g = G(id), st = S.done.includes(id) ? 'done' : id === cur ? 'now' : 'next';
      return (i ? `<i class="link ${S.done.includes(q[i - 1]) ? 'on' : ''}"></i>` : '') +
        `<button class="tface ${st}" data-today="${id}" style="--c:${g.color}" aria-label="${g.title}"><img src="${g.hero}" alt="">${st === 'done' ? '<span class="ok"><svg class="ic"><use href="#d-check"/></svg></span>' : ''}</button>`;
    }).join('');
  }
  $('#today').addEventListener('click', e => { const b = e.target.closest('[data-today]'); if (b) focusId(b.dataset.today); });

  /* ── detail (shared-element morph) ─────────────────── */
  const dface = $('#dface'), detail = $('#detail');
  let openId = null;
  function relRect(el) {
    const a = el.getBoundingClientRect(), c = canvas.getBoundingClientRect();
    return { left: a.left - c.left, top: a.top - c.top, width: a.width, height: a.height };
  }
  function setRect(el, r) { for (const k of ['left', 'top', 'width', 'height']) el.style[k] = r[k] + 'px'; }
  function bigRect() {
    const h = Math.min(canvas.clientHeight - 35 * U, 70 * U), w = Math.min(60 * U, h);
    $('#dright').style.left = (12 * U + w) + 'px';
    return { left: 6 * U, top: (canvas.clientHeight - h) / 2 + 5 * U, width: w, height: h };
  }
  function openDetail(id) {
    if (openId) return;
    const g = G(id); openId = id;
    const src = relRect(cards[id].firstChild);
    faceVars(dface, g); dface.innerHTML = faceHTML(g);
    dface.classList.remove('settled'); dface.style.transition = 'none'; setRect(dface, src);
    hideId = id; dirty = true;
    renderRight(g);
    detail.hidden = false; detail.classList.remove('open', 'closing');
    const big = bigRect(); fitFrame();
    canvas.classList.add('is-detail');
    goTo(L().findIndex(x => x.id === id));
    void dface.offsetWidth;
    dface.style.transition = '';
    requestAnimationFrame(() => { setRect(dface, big); dface.classList.add('settled'); detail.classList.add('open'); });
  }
  function fitFrame() {               // title-screen frame = as wide as the column allows, but never taller than the space left
    const R = $('#dright'), head = R.querySelector('.dhead'), row = R.querySelector('.drow');
    if (!head || !row || !R.clientHeight) return;
    const gap = parseFloat(getComputedStyle(R).rowGap) || 0;
    const availH = R.clientHeight - head.offsetHeight - row.offsetHeight - gap * 2;
    R.style.setProperty('--fw', Math.max(30 * U, Math.min(R.clientWidth, availH * 16 / 9)) + 'px');
  }
  function renderRight(g) {
    const q = quest(), n = q.indexOf(g.id), done = S.done.includes(g.id);
    $('#dright').style.setProperty('--c', g.color);
    $('#dright').innerHTML =
      `<div class="dhead"><img class="dlogo" src="${g.logo}" alt="${g.title}">${n >= 0 ? `<span class="dtag">${done ? '<svg class="ic"><use href="#d-check"/></svg>' : ''}TODAY ${n + 1}/${q.length}</span>` : ''}</div>` +
      `<div class="dframe" data-play="${g.id}"><img src="${g.img}" alt=""></div>` +
      `<div class="drow"><button class="dplay" data-play="${g.id}"><i><svg class="ic fill"><use href="#d-play"/></svg></i>PLAY</button>` +
      `<div class="dchips"><span><svg class="ic"><use href="#d-${g.players === 2 ? 'two' : 'one'}"/></svg>${g.players}P</span>` +
      g.skills.map(s => `<span><svg class="ic"><use href="#d-${s === 'listen' ? 'ear' : 'mic'}"/></svg>${s === 'listen' ? 'Listen' : 'Speak'}</span>`).join('') +
      `<span><svg class="ic"><use href="#d-clock"/></svg>${g.mins} min</span></div></div>`;
  }
  function closeDetail(then) {
    if (!openId) { then && then(); return; }
    const id = openId;
    detail.classList.remove('open'); detail.classList.add('closing');
    canvas.classList.remove('is-detail');
    pos = target; layout();
    const back = relRect(cards[id].firstChild);
    dface.classList.remove('settled'); setRect(dface, back);
    setTimeout(() => {
      detail.hidden = true; detail.classList.remove('closing');
      hideId = null; openId = null; dirty = true;
      then && then();
    }, 640);
  }
  $('#btnBack').addEventListener('click', () => closeDetail());
  $('#dright').addEventListener('click', e => { const b = e.target.closest('[data-play]'); if (b) startGame(b.dataset.play); });

  /* ── player: shared full-screen FullPlay (js/fullplay.js) — the game fills the screen, no app bar ── */
  let playing = null, playFrom = 'home';
  function startGame(id, from) {
    const g = G(id); playing = id; playFrom = from || 'home';      // 'parent' = a parent trying it from 게임 설명
    window.FullPlay.open(g.url, endGame);
  }
  function endGame() {                              // FullPlay closed (game's exit / browser back / HOME handle)
    const id = playing, from = playFrom; playing = null; playFrom = 'home';
    if (!id) return;
    if (from === 'parent') { closeOverlays(); if (openId) closeDetail(); return; }   // back to the kid side: gate again, no reward
    const fresh = quest().includes(id) && !S.done.includes(id);
    if (fresh) { S.done.push(id); save(); }
    closeDetail(() => { if (fresh) celebrate(id); });
  }
  function stopGame() { if (window.FullPlay.isOpen) window.FullPlay.dismiss(); playing = null; playFrom = 'home'; }   // no callback
  const color = (hex, mixWhite) => `color-mix(in srgb, var(--white) ${Math.round(mixWhite * 100)}%, ${hex})`;

  function celebrate(id) {
    focusId(id); pos = target; layout();
    refreshFaces(); renderToday();
    const face = cards[id].firstChild, done = face.querySelector('.done');
    done.animate([{ transform: 'scale(2.6) rotate(-30deg)', opacity: 0 }, { transform: 'scale(.88) rotate(6deg)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }],
      { duration: 620, easing: 'cubic-bezier(.3,1.4,.5,1)' });
    face.animate([{ transform: 'none' }, { transform: 'translateY(-3%) scale(1.03)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
    const r = relRect(face); confetti(r.left + r.width / 2, r.top + r.height * .3);
    const nxt = nextToday();
    if (nxt) setTimeout(() => focusId(nxt), 1100);
    else setTimeout(() => toast('<img src="assets/icons/party.webp" alt="">Today done!'), 700);
  }
  function confetti(x, y) {
    const box = $('#confetti'), cols = window.GAMES.map(g => g.color).concat(['#ffd34d', '#ffffff']);
    for (let i = 0; i < 90; i++) {
      const p = document.createElement('i'), a = Math.random() * Math.PI * 2, sp = (14 + Math.random() * 30) * U;
      p.style.cssText = `left:${x}px;top:${y}px;--w:${(.8 + Math.random() * 1.2) * U}px;--h:${(1.4 + Math.random() * 1.8) * U}px;--k:${cols[i % cols.length]}`;
      box.appendChild(p);
      const dx = Math.cos(a) * sp, dy = Math.sin(a) * sp * .7 - 14 * U, rot = (Math.random() - .5) * 900;
      p.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${dx * .7}px, ${dy}px) rotate(${rot / 2}deg)`, opacity: 1, offset: .4 },
        { transform: `translate(${dx}px, ${dy + 46 * U}px) rotate(${rot}deg)`, opacity: 0 }],
      { duration: 1400 + Math.random() * 700, easing: 'cubic-bezier(.15,.7,.4,1)' }).onfinish = () => p.remove();
    }
  }
  function toast(html) { const t = $('#toast'); t.innerHTML = html; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2200); }

  /* ── parents: hold-2s gate ─────────────────────────── */
  function showGate() { $('#scrim').hidden = false; $('#gate').hidden = false; $('#holdRing').style.strokeDashoffset = 302; }
  function closeOverlays() { $('#scrim').hidden = true; $('#gate').hidden = true; $('#sheet').hidden = true; pDel = null; }
  $('#btnParents').addEventListener('click', showGate);
  $('#scrim').addEventListener('click', closeOverlays);
  (() => {
    const btn = $('#hold'), ring = $('#holdRing'); let t0 = 0, raf = 0;
    const stop = () => { cancelAnimationFrame(raf); t0 = 0; ring.style.transition = 'stroke-dashoffset .25s'; ring.style.strokeDashoffset = 302; };
    const run = () => {
      const p = Math.min(1, (performance.now() - t0) / 2000); ring.style.strokeDashoffset = 302 * (1 - p);
      if (p >= 1) { t0 = 0; $('#gate').hidden = true; openParent('settings'); return; }
      raf = requestAnimationFrame(run);
    };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); ring.style.transition = 'none'; t0 = performance.now(); run(); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, () => { if (t0) stop(); }));
  })();
  const todayIdx = (() => { const d = new Date().getDay(); return d >= 1 && d <= 5 ? d - 1 : -1; })();
  function weekDates() {
    const now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    return [0, 1, 2, 3, 4].map(i => { const d = new Date(mon); d.setDate(mon.getDate() + i); return `${d.getMonth() + 1}/${d.getDate()}`; });
  }

  /* ── parent center: 설정 · 사용 가이드 · 게임 설명 · 자주 묻는 질문 ── */
  const PG = window.PARENT_GUIDE || { games: {}, appSteps: [], faq: [] };
  const TABS = [['settings', 'sliders', '설정'], ['guide', 'book', '사용 가이드'], ['games', 'pad', '게임 설명'], ['faq', 'help', '자주 묻는 질문']];
  const VIA = { id: '학부모 아이디로 로그인했어요', kakao: '카카오로 로그인했어요', apple: 'Apple로 로그인했어요', guest: '둘러보기 중이에요' };
  let ptab = 'settings', pgame = null, pDel = null, faqOpen = 0;
  function openParent(tab, arg) {
    $('#gate').hidden = true; $('#scrim').hidden = false;
    const sh = $('#sheet');
    if (sh.hidden || !sh.firstElementChild) {
      sh.innerHTML = `<div class="ph"><h2><small>PARENTS</small>부모님</h2><nav class="ptabs" aria-label="부모님 메뉴">${TABS.map(([id, i, t]) => `<button class="ptab" data-tab="${id}">${ic(i)}<span>${t}</span></button>`).join('')}</nav>` +
        `<button class="x" data-close aria-label="닫기">${ic('x')}</button></div><div class="pb" id="pbody"></div>`;
      sh.hidden = false;
    }
    setTab(tab || 'settings', arg);
  }
  function setTab(tab, arg, keep) {
    ptab = TABS.some(t => t[0] === tab) ? tab : 'settings'; pgame = ptab === 'games' && arg && G(arg) ? arg : null;
    document.querySelectorAll('#sheet .ptab').forEach(b => b.classList.toggle('on', b.dataset.tab === ptab));
    const pb = $('#pbody'), top = keep ? pb.scrollTop : 0;
    pb.classList.toggle('swap', !keep);
    pb.innerHTML = ptab === 'guide' ? rGuide() : ptab === 'games' ? (pgame ? rGame(pgame) : rGames()) : ptab === 'faq' ? rFaq() : rSettings();
    pb.scrollTop = top;
  }
  const rerender = () => { if (!$('#sheet').hidden) setTab(ptab, pgame, true); };
  function rSettings() {
    const q = quest(), dates = weekDates(), k = kid(), via = (S.account && S.account.via) || 'guest';
    const kids = S.kids.map(x => {
      const [d, n] = todayOf(x), cur = x.id === S.kidId, del = pDel === x.id;
      const act = del
        ? `<button class="mbtn" data-kidkeep>${ic('x')}취소</button><button class="mbtn" data-kiddel="${x.id}" data-sure>${ic('trash')}삭제</button>`
        : (cur ? `<span class="now">${ic('check')}지금</span>` : `<button class="mbtn" data-kidsel="${x.id}">${ic('swap')}바꾸기</button>`) +
          (S.kids.length > 1 ? `<button class="mbtn sq" data-kiddel="${x.id}" aria-label="${esc(x.name)} 삭제">${ic('trash')}</button>` : '');
      return `<div class="kl" style="--c:${FR[x.ch].c}"><span class="kav"><img src="${FR[x.ch].face}" alt=""></span><div><b>${esc(x.name)}</b>` +
        `<small>${del ? '삭제하면 기록도 함께 지워져요' : `${x.age}세 · 오늘 ${d}/${n}`}</small></div><div class="kla">${act}</div></div>`;
    }).join('');
    const week = ['월', '화', '수', '목', '금'].map((d, i) => {
      const isT = i === todayIdx;
      return `<div class="wd ${isT ? 'today' : ''}"><b>${d}</b><small>${dates[i]}</small><div class="heads">${isT ? q.map(id => S.done.includes(id) ? `<img src="${G(id).hero}" alt="" style="background:${color(G(id).color, .8)}">` : '<i></i>').join('') : ''}</div><small>${isT ? `${q.filter(id => S.done.includes(id)).length}/${q.length}` : '–'}</small></div>`;
    }).join('');
    const games = window.GAMES.map(g => `<div class="gl ${S.off.includes(g.id) ? 'off' : ''}" style="--c:${color(g.color, .3)}"><span class="th"><img src="${g.hero}" alt=""></span><div><b>${g.title}</b><small>${g.ko} · ${g.players}인${q.includes(g.id) ? ' · 오늘' : ''}</small></div><button class="tog ${S.off.includes(g.id) ? '' : 'on'}" data-toggle="${g.id}" aria-label="${g.ko}"></button></div>`).join('');
    return `<div class="pgrid"><div class="pcol">
      <div class="ss"><h3>${ic('one')}아이 프로필<em>${S.kids.length}/4명</em></h3><div class="klist">${kids}</div>${S.kids.length < 4 ? `<button class="addrow" data-addkid>${ic('plus')}아이 추가</button>` : ''}</div>
      <div class="ss"><h3>${ic('layers')}하루 놀이 수</h3><div class="seg">${[2, 3, 4].map(n => `<button class="${S.perDay === n ? 'on' : ''}" data-per="${n}">${n}개</button>`).join('')}</div></div>
      <div class="ss"><h3>${ic('bell')}놀이 시간 알림</h3><div class="seg">${[10, 15, 20].map(n => `<button class="${S.alertMin === n ? 'on' : ''}" data-alert="${n}">${n}분</button>`).join('')}</div></div>
      <div class="ss"><h3>${ic('user')}계정</h3><div class="acct"><i>${ic(via === 'guest' ? 'eye' : 'user')}</i><div><b>${VIA[via] || VIA.guest}</b>${S.account && S.account.id ? `<small>${esc(S.account.id)}</small>` : ''}</div><button class="mbtn" data-logout>${ic('logout')}로그아웃</button></div></div>
    </div><div class="pcol">
      <div class="ss"><h3>${ic('cal')}이번 주${k ? `<em>${esc(k.name)}</em>` : ''}</h3><div class="week">${week}</div></div>
      <div class="ss"><h3>${ic('pad')}게임 켜기·끄기</h3><div class="glist">${games}</div></div>
    </div></div>`;
  }
  /* first-run guide steps — written for THIS screen (cards, chips, TODAY row, PLAY, 2-second lock) */
  function obSteps() {
    const q = quest(), mins = q.reduce((a, id) => a + G(id).mins, 0);
    return [
      { k: 'kids', icon: 'busts', c: 'var(--kid-tata)', t: '아이를 고르면 시작해요', d: '오늘 놀 아이의 카드를 눌러요. 아이마다 기록이 따로 남고, 위쪽 이름을 누르면 바꿀 수 있어요.' },
      { k: 'cards', icon: 'gamepad', c: G('eye-catch').color, t: '카드를 넘겨 게임을 골라요', d: '옆으로 밀거나 Prev·Next로 넘겨요. 2P 칩을 누르면 부모님과 함께 하는 게임만 보여요.' },
      { k: 'today', icon: 'calendar', c: G(q[0] || 'toy-catch').color, t: `TODAY ${q.length}판을 차례로 해요`, d: `아래 TODAY 줄이 오늘 할 1인 게임 ${q.length}판(약 ${mins}분)이에요. 한 판을 마치면 체크가 붙어요.` },
      { k: 'play', icon: 'mic', c: G('puzzle').color, t: '카드를 누르고 PLAY', d: '게임 화면이 크게 열리면 PLAY를 눌러요. 말하기 게임은 처음에 마이크 허용을 물어요.' },
      { k: 'lock', icon: 'lock', c: 'var(--ink)', t: '부모님 메뉴는 2초 꾹', d: '오른쪽 위 Parents를 누르고 자물쇠를 2초 동안 누르면 설정과 가이드가 열려요.' },
    ];
  }
  function rGuide() {
    const steps = obSteps().concat([{ icon: 'handshake', t: '함께 하는 게임', d: '아이캐치·크로코·매직 블록은 두 명이 한 기기에서 번갈아 해요. 부모님이 상대가 되어 주세요.' }]);
    return `<div class="gbanner"><span class="faces"><img src="assets/chars/bobo-face.webp" alt=""><img src="assets/chars/tata-face.webp" alt=""><img src="assets/chars/nunu-face.webp" alt=""></span>` +
      `<div><b>처음 사용 가이드</b><p>앱 화면을 ${obSteps().length}장으로 다시 볼 수 있어요.</p></div><button class="lbtn primary" data-replay>${ic('replay')}가이드 다시 보기</button></div>` +
      `<ol class="gsteps">${steps.map((s, i) => `<li class="gstep"><span class="n">${i + 1}</span><img src="assets/icons/${s.icon}.webp" alt=""><div><b>${s.t}</b><p>${s.d}</p></div></li>`).join('')}</ol>`;
  }
  const micChip = (pg, long) => `<span class="tchip">${ic(pg.mic ? 'mic' : 'micoff')}${pg.mic ? (long ? '마이크 필요' : '마이크') : '마이크 없음'}</span>`;
  function rGames() {
    return `<div class="ggrid">${window.GAMES.map(g => {
      const pg = PG.games[g.id] || {};
      return `<button class="gt" data-pg="${g.id}" style="--c:${g.color}"><img class="cv" src="${g.img}" alt=""><div class="gtt"><span class="tf"><img src="${g.hero}" alt=""></span><div><b>${g.title}</b><small>${g.ko}</small></div></div>` +
        `<div class="tchips"><span class="tchip">${ic(g.players === 2 ? 'two' : 'one')}${g.players}인</span>${micChip(pg)}<span class="tchip">${ic('clock')}${g.mins}분</span></div></button>`;
    }).join('')}</div>`;
  }
  function rGame(id) {
    const g = G(id), pg = PG.games[id] || { how: [] }, all = window.GAMES, i = all.indexOf(g), n = all.length;
    return `<div class="gd" style="--c:${g.color}"><div class="gdtop"><button class="mbtn" data-pgback>${ic('back')}게임 목록</button>` +
      `<div class="gdnav"><button class="mbtn sq" data-pg="${all[(i + n - 1) % n].id}" aria-label="이전 게임">${ic('left')}</button><button class="mbtn sq" data-pg="${all[(i + 1) % n].id}" aria-label="다음 게임">${ic('right')}</button></div></div>` +
      `<div class="gdgrid"><div class="gdl"><div class="gdc"><img class="cv" src="${g.img}" alt=""><img class="hr" src="${g.hero}" alt=""></div>` +
      `<div class="tchips"><span class="tchip">${ic(g.players === 2 ? 'two' : 'one')}${g.players}인${g.players === 2 ? ' · 함께' : ''}</span><span class="tchip">${ic('clock')}${esc(pg.time || g.mins + '분')}</span>${micChip(pg, true)}</div>` +
      `<button class="gtry" data-try="${id}"><i>${ic('play', 'fill')}</i>바로 해 보기</button></div>` +
      `<div class="gdr"><div class="gdh"><img src="${g.logo}" alt="${g.title}"><div><b>${g.ko}</b><small>${esc(g.tagline || '')}</small></div></div>` +
      `<section><h3>${ic('target')}배우는 것</h3><p>${esc(pg.learn || '')}</p></section>` +
      `<section><h3>${ic('list')}이렇게 놀아요</h3><ol class="how3">${(pg.how || []).map((t, k) => `<li><i>${k + 1}</i><span>${esc(t)}</span></li>`).join('')}</ol></section>` +
      `<section class="tip"><h3>${ic('bulb')}부모님 팁</h3><p>${esc(pg.tip || '')}</p></section></div></div></div>`;
  }
  function rFaq() {
    return `<div class="faq">${(PG.faq || []).map((f, i) => `<div class="fq ${i === faqOpen ? 'open' : ''}"><button data-fq="${i}" aria-expanded="${i === faqOpen}"><i>Q</i><span>${esc(f.q)}</span>${ic('chev')}</button>` +
      `<div class="fa"><div><p>${esc(f.a)}</p></div></div></div>`).join('')}</div>`;
  }
  $('#sheet').addEventListener('click', e => {
    const t = e.target.closest('[data-close],[data-tab],[data-per],[data-alert],[data-toggle],[data-kidsel],[data-kiddel],[data-kidkeep],[data-addkid],[data-logout],[data-replay],[data-pg],[data-pgback],[data-try],[data-fq]');
    if (!t) return;
    const d = t.dataset;
    if ('close' in d) { closeOverlays(); return; }
    if (d.tab) { setTab(d.tab); return; }
    if (d.per) { S.perDay = +d.per; save(); refreshAll(); rerender(); return; }
    if (d.alert) { S.alertMin = +d.alert; save(); rerender(); return; }
    if (d.toggle) {
      const id = d.toggle, i = S.off.indexOf(id);
      if (i >= 0) S.off.splice(i, 1); else if (window.GAMES.length - S.off.length > 1) S.off.push(id);
      save(); refreshAll(); rerender(); return;
    }
    if (d.kidsel) { switchKid(d.kidsel); rerender(); return; }
    if ('kidkeep' in d) { pDel = null; rerender(); return; }
    if (d.kiddel) { if (pDel === d.kiddel && 'sure' in d) { deleteKid(d.kiddel); pDel = null; } else pDel = d.kiddel; rerender(); return; }
    if ('addkid' in d) { openAddKid('parent'); return; }
    if ('logout' in d) { logout(); return; }
    if ('replay' in d) { showOnboard('parent'); return; }
    if (d.pg) { setTab('games', d.pg); return; }
    if ('pgback' in d) { setTab('games'); return; }
    if (d.try) { closeOverlays(); startGame(d.try, 'parent'); return; }
    if (d.fq) {                                   // accordion: one open at a time, animated in place
      const i = +d.fq; faqOpen = faqOpen === i ? -1 : i;
      document.querySelectorAll('#sheet .fq').forEach((el, k) => { el.classList.toggle('open', k === faqOpen); el.firstElementChild.setAttribute('aria-expanded', k === faqOpen); });
    }
  });
  $('#gate').addEventListener('click', e => { if (e.target.closest('[data-close]')) closeOverlays(); });
  function refreshAll() { refreshFaces(); renderToday(); pos = target = clampIdx(target); dirty = true; }

  /* ── kids ──────────────────────────────────────────── */
  const wlen = s => [...s].reduce((a, c) => a + (/[ᄀ-ᇿ㄰-㆏가-힯]/.test(c) ? 1 : .58), 0);
  function kidFace(k) {
    const [d, n] = todayOf(k), c = FR[k.ch];
    return `<div class="face" style="--c:${c.c};--hw:80%;--hb:42%;--fs:${Math.min(15, 84 / Math.max(2, wlen(k.name))).toFixed(2)}cqw"><img class="hero" src="${c.body}" alt="" draggable="false"><span class="shine"></span>` +
      `<div class="ctext"><small>AGE ${k.age}</small><b>${esc(k.name)}</b><div class="meta"><span>${ic('check')}<b>${d}/${n}</b>&nbsp;today</span></div></div></div>`;
  }
  function switchKid(id) {
    if (!S.kids.some(k => k.id === id)) return;
    S.kidId = id; linkKid(); save();
    renderKidChip(); refreshAll();
    const nx = nextToday(), i = nx ? L().findIndex(g => g.id === nx) : -1;
    if (i >= 0) { pos = target = i; dirty = true; }
  }
  function deleteKid(id) {
    if (S.kids.length < 2) return;
    S.kids = S.kids.filter(k => k.id !== id);
    if (S.kidId === id) switchKid(S.kids[0].id); else save();
  }
  function renderKidChip() {
    const k = kid(), b = $('#btnKid'); b.hidden = !k; if (!k) return;
    b.style.setProperty('--c', FR[k.ch].c);
    b.innerHTML = `<span class="kav"><img src="${FR[k.ch].face}" alt=""></span><b>${esc(k.name)}</b>${ic('swap')}`;
  }
  $('#btnKid').addEventListener('click', () => showKids('home'));

  /* screens (login / kids) cover the home row on the same white canvas */
  let screen = null, kidsFrom = 'login', picking = false;
  function showScreen(name) {
    ['login', 'kids'].forEach(n => {
      const el = $('#' + n), on = n === name;
      if (on && el.hidden) { el.hidden = false; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); }
      else if (!on) el.hidden = true;
    });
    screen = name || null;
  }
  function showKids(from) {
    kidsFrom = from || 'login'; picking = false;
    renderKids(); showScreen('kids');
    $('#kids [data-kback]').hidden = kidsFrom !== 'home';
  }
  function renderKids() {
    const row = $('#krow'), add = S.kids.length < 4;
    row.style.setProperty('--n', S.kids.length + (add ? 1 : 0));
    row.innerHTML = S.kids.map((k, i) => `<button class="kcard" data-kid="${k.id}" style="--i:${i}" aria-label="${esc(k.name)}, ${k.age}">${kidFace(k)}</button>`).join('') +
      (add ? `<button class="kcard add" data-addkid aria-label="Add"><i>${ic('plus')}</i><b>Add</b></button>` : '');
    $('#kids').style.setProperty('--wc', FR[(kid() || S.kids[0]).ch].c);
  }
  $('#kids').addEventListener('click', e => {
    const t = e.target.closest('[data-kid],[data-addkid],[data-kback],[data-kgate]'); if (!t) return;
    if (t.dataset.kid) { pickKid(t.dataset.kid, t); return; }
    if ('addkid' in t.dataset) { openAddKid('kids'); return; }
    if ('kback' in t.dataset) { enterHome(false); return; }
    if ('kgate' in t.dataset) showGate();
  });
  $('#krow').addEventListener('pointerover', e => {
    const c = e.target.closest('[data-kid]'), k = c && S.kids.find(x => x.id === c.dataset.kid);
    if (k) $('#kids').style.setProperty('--wc', FR[k.ch].c);
  });
  function pickKid(id, el) {
    if (picking) return; picking = true;
    el.classList.add('picked');
    el.animate([{ transform: 'none' }, { transform: 'translateY(-4%) scale(1.06)', offset: .55 }, { transform: 'scale(1.03)' }], { duration: 440, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'forwards' });
    switchKid(id);
    setTimeout(() => { picking = false; if (!S.onboarded) showOnboard('first'); else enterHome(true); }, 460);
  }
  function enterHome(greet) {
    $('#addkid').hidden = true; $('#onboard').hidden = true; showScreen(null);
    if (!kid()) switchKid(S.kids[0].id);
    renderKidChip(); refreshAll();
    const nx = nextToday(), i = nx ? L().findIndex(g => g.id === nx) : -1;
    if (i >= 0) pos = target = i;
    dirty = true; layout();
    L().forEach((g, k) => cards[g.id].firstChild.animate([{ transform: `translateY(${7 * U}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 700, delay: 80 + Math.max(0, k - pos) * 70, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
    const k = kid();
    if (greet && k) setTimeout(() => toast(`<img src="${FR[k.ch].face}" alt="">Hi, ${esc(k.name)}!`), 380);
  }

  /* ── add kid ───────────────────────────────────────── */
  let ak = { age: 5, ch: 'bobo', from: 'kids' };
  function openAddKid(from) {
    if (S.kids.length >= 4) return;
    const used = S.kids.map(k => k.ch);
    ak = { age: 5, ch: Object.keys(FR).find(c => !used.includes(c)) || 'bobo', from: from || 'kids' };
    $('#akName').value = ''; renderAK(); $('#addkid').hidden = false;
    if (matchMedia('(pointer: fine)').matches) setTimeout(() => $('#akName').focus({ preventScroll: true }), 60);
  }
  const closeAddKid = () => { $('#addkid').hidden = true; };
  function renderAK() {
    $('#akCard').innerHTML = kidFace({ name: $('#akName').value.trim() || FR[ak.ch].name, age: ak.age, ch: ak.ch, done: [] });
    $('#akAge').innerHTML = [5, 6, 7].map(n => `<button class="${ak.age === n ? 'on' : ''}" data-age="${n}">${n}세</button>`).join('');
    $('#akChars').innerHTML = Object.keys(FR).map(c => `<button class="${ak.ch === c ? 'on' : ''}" data-ch="${c}" style="--c:${FR[c].c}" aria-label="${FR[c].name}"><img src="${FR[c].face}" alt=""><i>${ic('check')}</i></button>`).join('');
  }
  $('#akName').addEventListener('input', () => {
    const name = $('#akName').value.trim() || FR[ak.ch].name, f = $('#akCard .face');
    f.querySelector('.ctext b').textContent = name;
    f.style.setProperty('--fs', Math.min(15, 84 / Math.max(2, wlen(name))).toFixed(2) + 'cqw');
  });
  $('#akName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); createKid(); } });
  $('#addkid').addEventListener('click', e => {
    if (e.target === $('#addkid')) { closeAddKid(); return; }            // backdrop
    const t = e.target.closest('[data-age],[data-ch],[data-akclose],[data-akok]'); if (!t) return;
    if (t.dataset.age) { ak.age = +t.dataset.age; renderAK(); return; }
    if (t.dataset.ch) { ak.ch = t.dataset.ch; renderAK(); return; }
    if ('akclose' in t.dataset) { closeAddKid(); return; }
    if ('akok' in t.dataset) createKid();
  });
  function createKid() {
    if (S.kids.length >= 4) { closeAddKid(); return; }
    const k = { id: 'k' + Date.now().toString(36), name: $('#akName').value.trim().slice(0, 12) || FR[ak.ch].name, age: ak.age, ch: ak.ch, done: [] };
    S.kids.push(k); save(); closeAddKid();
    if (ak.from === 'parent') { rerender(); return; }
    renderKids();
    const el = document.querySelector(`#krow [data-kid="${k.id}"]`); if (el) el.classList.add('new');
  }

  /* ── first-run parent guide (slides) ───────────────── */
  let ob = { i: 0, from: 'first' };
  function faceStyle(g) {
    const h = HERO[g.id] || { w: 90, b: 34 }, [, name] = nameParts(g);
    return `--c:${g.color};--hw:${h.w}%;--hb:${h.b}%;--hr:${h.r || 0}deg;--fs:${Math.min(14, 84 / (name.length * .56)).toFixed(2)}cqw`;
  }
  const miniCard = (id, cls = '') => { const g = G(id); return `<div class="mc ${cls}"><div class="face ${/\bdone\b/.test(cls) ? 'isdone' : ''}" style="${faceStyle(g)}">${faceHTML(g)}</div></div>`; };
  function scene(k) {
    const q = quest();
    if (k === 'kids') return `<div class="ms"><b class="mt">Who's playing?</b><div class="mrow">${S.kids.slice(0, 2).map(x => `<div class="mc">${kidFace(x)}</div>`).join('')}<div class="mc add"><span>${ic('plus')}</span></div></div><i class="tap"></i></div>`;
    if (k === 'cards') return `<div class="ms"><div class="mchips">${[['all', 'All'], ['one', '1P'], ['two', '2P'], ['ear', 'Listen'], ['mic', 'Speak']].map(([i, t]) => `<span class="${t === '2P' ? 'on' : ''}">${ic(i)}${t}</span>`).join('')}</div>` +
      `<div class="mcards">${['eye-catch', 'croco', 'magic-block'].map((id, i) => miniCard(id, i ? '' : 'f')).join('')}</div><div class="mnav"><span>${ic('left')}</span><span>${ic('right')}</span></div><i class="swipe"></i></div>`;
    if (k === 'today') return `<div class="ms"><div class="mcards up">${miniCard(q[0], 'done')}${q[1] ? miniCard(q[1], 'f') : ''}</div><div class="mtoday"><small>TODAY</small>${q.map((id, i) => (i ? `<i class="link ${i === 1 ? 'on' : ''}"></i>` : '') +
      `<span class="tface ${i === 0 ? 'done' : i === 1 ? 'now' : 'next'}" style="--c:${G(id).color}"><img src="${G(id).hero}" alt="">${i === 0 ? `<span class="ok">${ic('check')}</span>` : ''}</span>`).join('')}</div></div>`;
    if (k === 'play') {
      const g = G('puzzle');
      return `<div class="ms"><div class="mbig"><div class="face" style="${faceStyle(g)};--hk:.8">${faceHTML(g)}</div></div><div class="mright" style="--c:${g.color}"><img class="mlogo" src="${g.logo}" alt=""><div class="mframe"><img src="${g.img}" alt=""></div>` +
        `<div class="mprow"><span class="mplay"><i>${ic('play', 'fill')}</i>PLAY</span><span class="mchip">${ic('mic')}Speak</span></div></div><div class="mperm"><i>${ic('mic')}</i>마이크 사용<b>허용</b></div></div>`;
    }
    return `<div class="ms dim"><div class="mbg">${['toy-catch', 'croco', 'phonics-match'].map(id => miniCard(id)).join('')}</div><span class="mpar">Parents${ic('dots')}</span>` +
      `<div class="mgate"><div class="mhold"><svg class="ring" viewBox="0 0 104 104"><circle class="bg" cx="52" cy="52" r="48"/><circle class="fg" cx="52" cy="52" r="48"/></svg>${ic('lock')}</div><b>2초 동안 꾹</b></div></div>`;
  }
  function showOnboard(from) {
    ob = { i: 0, from: from || 'first' };
    const el = $('#onboard'); el.hidden = false; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
    renderOb();
  }
  function renderOb() {
    const st = obSteps(), s = st[ob.i], last = ob.i === st.length - 1;
    $('#ovis').innerHTML = scene(s.k); $('#ovis').style.setProperty('--wc', s.c);
    $('#ostep').textContent = `STEP ${pad(ob.i + 1)} / ${pad(st.length)}`;
    $('#otitle').textContent = s.t; $('#odesc').textContent = s.d;
    const tx = $('#onboard .otext'); tx.classList.remove('swap'); void tx.offsetWidth; tx.classList.add('swap');
    $('#odots').innerHTML = st.map((x, i) => `<button class="${i === ob.i ? 'on' : ''}" data-odot="${i}" aria-label="${i + 1}"></button>`).join('');
    $('#onext').innerHTML = last ? (ob.from === 'parent' ? `${ic('check')}다 봤어요` : `${ic('play', 'fill')}시작하기`) : `다음${ic('right')}`;
    $('#onboard [data-oprev]').disabled = ob.i === 0;
    $('#onboard [data-oskip]').style.visibility = last ? 'hidden' : '';
  }
  const obStep = d => { const n = obSteps().length, i = ob.i + d; if (i >= n) { finishOb(); return; } if (i >= 0) { ob.i = i; renderOb(); } };
  function finishOb() {
    $('#onboard').hidden = true;
    S.onboarded = true; save();
    if (ob.from !== 'parent') enterHome(true);
  }
  $('#onboard').addEventListener('click', e => {
    const t = e.target.closest('[data-onext],[data-oprev],[data-oskip],[data-odot]'); if (!t) return;
    if ('onext' in t.dataset) obStep(1);
    else if ('oprev' in t.dataset) obStep(-1);
    else if ('oskip' in t.dataset) finishOb();
    else { ob.i = +t.dataset.odot; renderOb(); }
  });
  (() => {                                         // swipe the visual
    let x0 = null;
    $('#ovis').addEventListener('pointerdown', e => { x0 = e.clientX; });
    $('#ovis').addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) obStep(dx < 0 ? 1 : -1); });
  })();

  /* ── login (mock) ──────────────────────────────────── */
  const FAN = [['phonics-run', -51], ['toy-catch', -39], ['croco', -27], ['puzzle', -15], ['eye-catch', 15], ['phonics-match', 27], ['magic-block', 39], ['ring-ding-dong', 51]];
  function renderFan() {
    $('#fan').innerHTML = FAN.map(([id, a], i) => {
      const g = G(id), [, name] = nameParts(g);
      return `<div class="fcard" data-a="${a}" style="--d:${i}"><div class="flip"><div class="face" style="${faceStyle(g)}"><img class="hero" src="${g.hero}" alt="" draggable="false"><span class="shine"></span><div class="ctext"><b>${name}</b></div></div>`
        + `<div class="face back" style="${faceStyle(g)}"><img class="shot" src="${g.img}" alt="" draggable="false"><div class="ctext"><b>${name}</b></div></div></div></div>`;
    }).join('');
    layoutFan();
  }
  // touch: a tap on a fan card turns it (hover does it with a mouse)
  document.addEventListener('pointerup', e => { const c = e.target.closest && e.target.closest('.fcard'); if (!c || e.pointerType === 'mouse') return;
    c.classList.toggle('turned'); });   // fcard-tap
  function layoutFan() {                           // cards on an arc around a pivot below the login card, outer cards on top, kept inside the canvas
    const W = canvas.clientWidth / U, H = canvas.clientHeight / U, k = Math.max(.7, Math.min(1.12, H / 100)), R = 94, P = 84;
    const amax = Math.max(...FAN.map(f => Math.abs(f[1]))) * Math.PI / 180;
    const half = (24 * Math.cos(amax * .8) + 25.4 * Math.sin(amax * .8)) / 2 * k;          // rotated outer card's half width (u)
    const sx = Math.min(1, (W / 2 - 3 - half) / (Math.sin(amax) * R));
    $('#fan').style.setProperty('--fu', (U * k).toFixed(2) + 'px');
    document.querySelectorAll('.fcard').forEach(el => {
      const a = +el.dataset.a, r = a * Math.PI / 180;
      el.style.setProperty('--x', (Math.sin(r) * R * sx * U).toFixed(1) + 'px');
      el.style.setProperty('--y', ((P - Math.cos(r) * R) * U * k).toFixed(1) + 'px');
      el.style.setProperty('--r', (a * .8).toFixed(1)); el.style.zIndex = Math.abs(a);
    });
  }
  function doLogin(via) {
    const id = via === 'id' ? $('#lid').value.trim().slice(0, 40) : '';
    $('#lpw').value = ''; $('#lid').value = '';      // mock: the password is never read, kept or logged
    S.loggedIn = true; S.account = via === 'id' ? { via, id } : { via }; save();
    showKids('login');
  }
  $('#loginForm').addEventListener('submit', e => { e.preventDefault(); doLogin('id'); });
  $('#login').addEventListener('click', e => { const b = e.target.closest('[data-login]'); if (b) doLogin(b.dataset.login); });
  function logout() {
    S.loggedIn = false; S.account = null; save();
    closeOverlays(); closeAddKid(); $('#onboard').hidden = true;
    if (openId) closeDetail();
    showScreen('login');
  }

  /* keyboard */
  document.addEventListener('keydown', e => {
    if (window.FullPlay.isOpen) { if (e.key === 'Escape') window.FullPlay.close(); return; }
    if (!$('#onboard').hidden) { if (e.key === 'ArrowRight') obStep(1); else if (e.key === 'ArrowLeft') obStep(-1); else if (e.key === 'Escape') finishOb(); return; }
    if (!$('#addkid').hidden) { if (e.key === 'Escape') closeAddKid(); return; }
    if (e.key === 'Escape') { if (!$('#scrim').hidden) closeOverlays(); else if (!screen) closeDetail(); return; }
    if (screen || openId || !$('#scrim').hidden) return;
    if (e.key === 'ArrowRight') goTo(target + 1);
    else if (e.key === 'ArrowLeft') goTo(target - 1);
    else if (e.key === 'Enter') { const g = L()[clampIdx(Math.round(target))]; g && openDetail(g.id); }
  });

  /* ── boot ──────────────────────────────────────────── */
  buildCards(); measure();
  document.querySelectorAll('.fchip').forEach(b => b.classList.toggle('on', b.dataset.filter === S.filter));
  { const nx = nextToday(); const i = nx ? L().findIndex(g => g.id === nx) : 0; pos = target = i >= 0 ? i : 0; }
  renderToday(); layout(); renderFan(); renderKidChip();
  L().forEach((g, k) => cards[g.id].firstChild.animate([{ transform: `translateY(${7 * U}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
    { duration: 700, delay: 80 + Math.max(0, k - pos) * 70, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
  requestAnimationFrame(tick);
  addEventListener('resize', () => { measure(); layoutFan(); dirty = true; if (openId) { setRect(dface, bigRect()); fitFrame(); } });
  if (qs.has('login') || !S.loggedIn) showScreen('login');
  else if (!kid()) showKids('login');

  /* demo hooks: go('login'|'kids'|'addkid'|'onboard'|'home'|'detail'|'player'|'gate'|'parent-settings'|'parent-guide'|'parent-games'|'parent-game' id|'parent-faq'|…) */
  function closeAll() {
    stopGame();
    closeOverlays(); closeAddKid(); $('#onboard').hidden = true; if (openId) closeDetail();
  }
  function ensureIn() {                            // home-side hooks skip login / kid select (screenshots, ?go=)
    if (!S.loggedIn) { S.loggedIn = true; S.account = S.account || { via: 'guest' }; }
    if (!kid()) switchKid(S.kids[0].id);
    closeAddKid(); $('#onboard').hidden = true; showScreen(null); renderKidChip(); save();
  }
  function go(name, arg) {
    if (name === 'login') { closeAll(); showScreen('login'); return; }
    if (name === 'kids') { closeAll(); showKids(S.loggedIn && kid() ? 'home' : 'login'); return; }
    if (name === 'addkid') { closeAll(); showKids(S.loggedIn && kid() ? 'home' : 'login'); openAddKid('kids'); return; }
    if (name === 'onboard') { closeOverlays(); showOnboard('demo'); return; }
    if (name === 'parent' || name.startsWith('parent-')) {
      ensureIn();
      const tab = name === 'parent' ? 'settings' : name.slice(7);
      openParent(tab === 'game' ? 'games' : tab, tab === 'game' ? (arg || 'croco') : null); return;
    }
    ensureIn();
    if (name === 'home') { stopGame(); closeOverlays(); closeDetail(); return; }
    if (name === 'detail') { closeOverlays(); openDetail(arg || L()[clampIdx(Math.round(target))].id); return; }
    if (name === 'gate') { showGate(); return; }
    if (name === 'filter') { setFilter(arg || 'all'); return; }
    if (name === 'focus') { focusId(arg); return; }
    if (name === 'player') { startGame(arg || nextToday() || 'puzzle'); return; }
    if (name === 'stamp') { const id = arg || nextToday(); if (id && !S.done.includes(id)) { S.done.push(id); save(); } celebrate(id); }
  }
  window.go = go;
  window.demo = {
    state: () => JSON.parse(JSON.stringify(S)),
    reset() { closeAll(); S = fresh(true); linkKid(); save(); refreshAll(); renderKidChip(); showScreen('login'); },
  };
  if (qs.get('go')) setTimeout(() => go(qs.get('go'), qs.get('arg')), 120);
})();
