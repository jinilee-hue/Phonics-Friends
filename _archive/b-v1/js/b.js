/* 시안 B — Sound Shelf (소리 중심 탐색 + 단어 모으기). Risograph / paper print skin.
   Screens: home · letter(sound) · wordbook · parent · newword(sound). window.go(screen, arg) for screenshots.
   State: localStorage 'phonics-home.b' (try/catch). ?reset = fresh (nothing collected), ?demo = demo state. */
(() => {
  'use strict';
  const KEY = 'phonics-home.b';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- line icons (stroke 2) ---------- */
  const IC = {
    back: '<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>',
    speaker: '<path d="M4 9.5v5h3.5L13 19V5L7.5 9.5H4z"/><path d="M16.5 8.8a4.6 4.6 0 0 1 0 6.4"/><path d="M19 6.3a8.3 8.3 0 0 1 0 11.4"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>',
    book: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13.5C7 18 10 18.5 12 20c2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z"/><path d="M12 6.5V20"/>',
    shelf: '<path d="M3 20.5h18"/><path d="M3 12.5h18"/><path d="M5.5 12.5V6h4.5v6.5"/><path d="M12.5 12.5V8h3.5v4.5"/><path d="M6 20.5v-5h5v5"/><path d="M14 20.5l1.5-5.5 3.5 1-1.2 4.5"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><path d="M12 14.5v2.5"/>',
    close: '<path d="M6 6l12 12"/><path d="M18 6L6 18"/>',
    check: '<path d="M4.5 12.5l5 5L19.5 7"/>',
    ear: '<path d="M6.5 9.5a5.5 5.5 0 0 1 11 0c0 3.2-3.2 4.2-3.2 7.2a3 3 0 0 1-5.6 1.4"/><path d="M9.6 10a2.4 2.4 0 0 1 4.8 0c0 1.2-1 1.6-1.6 2.3"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/>',
    one: '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 21c0-4 3.1-7 7-7s7 3 7 7"/>',
    two: '<circle cx="8.5" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.6"/><path d="M2.5 20.5c0-3.6 2.6-6.2 6-6.2s6 2.6 6 6.2"/><path d="M15.5 14.4c3.2 0 6 2.2 6 5.6"/>',
    star: '<path d="M12 3.2l2.7 5.5 6 .9-4.4 4.2 1 6-5.3-2.8-5.4 2.8 1-6L3.3 9.6l6-.9z"/>',
    pad: '<rect x="2.5" y="7" width="19" height="11" rx="5"/><path d="M7.5 10.8v3.4"/><path d="M5.8 12.5h3.4"/><circle cx="15.8" cy="11.3" r=".6"/><circle cx="17.8" cy="13.7" r=".6"/>',
    sticker: '<path d="M20 12a8 8 0 1 1-8-8"/><path d="M20 12h-4.5A3.5 3.5 0 0 1 12 8.5V4"/><path d="M12 4l8 8"/>',
  };
  const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
  const paintIcons = (root = document) => $$('i[data-ic]', root).forEach(i => { i.outerHTML = icon(i.dataset.ic); });

  /* ---------- content ---------- */
  const W = (list, dir = '_archive/b-v1/assets-b/words') => list.map(w => typeof w === 'string' ? { w, src: [`${dir}/${w}.webp`] } : w);
  const SETS = {
    m: { label: 'Mm', ink: 'orange', sh: 'blue', ph: 'mmm', pic: 'monkey', week: true,
      words: window.M_WORDS.map(w => ({ w, src: [`assets/words/${w}.webp`], sq: w === 'moon' })) },
    a: { label: 'Aa', ink: 'blue', sh: 'pink', ph: 'ah', pic: 'apple', words: W(['ant', 'apple', 'ax']) },
    s: { label: 'Ss', ink: 'pink', sh: 'blue', ph: 'sss', pic: 'sun', words: W(['sun', 'seal', 'sock', 'soap', 'soup', 'six', 'seven', 'sandwich']) },
    t: { label: 'Tt', ink: 'blue', sh: 'orange', ph: 'tuh', pic: 'tiger', words: W(['tiger', 'turtle', 'tent', 'ten', 'tooth', 'top', 'tie', 'toast']) },
    p: { label: 'Pp', ink: 'orange', sh: 'pink', ph: 'puh', pic: 'pumpkin', words: W(['pumpkin', 'pan', 'pencil', 'pie', 'popcorn', 'peach', 'pot', 'puzzle']) },
    '-s': { label: '-s', bonus: true, ink: 'pink', sh: 'yellow', ph: 'cats', pic: 'cats', words: W(['cats', 'caps', 'maps', 'mats', 'pans', 'fans', 'seeds', 'toys']) },
    compound: { label: '+', bonus: true, ink: 'blue', sh: 'yellow', ph: 'sunflower', pic: 'sunflower',
      words: [['sunflower', 'sun', 'flower'], ['cupcake', 'cup', 'cake'], ['football', 'foot', 'ball'], ['pancake', 'pan', 'cake'], ['popcorn', 'popcorn']]
        .map(([w, ...p]) => ({ w, src: p.map(x => `_archive/b-v1/assets-b/words/${x}.webp`) })) },
  };
  const LETTERS = ['m', 'a', 's', 't', 'p'];
  const LOCKED = ['Ii', 'Nn', 'Cc', 'Oo', 'Dd'];
  const BONUS = ['-s', 'compound'];
  const wordOf = (k, w) => SETS[k].words.find(x => x.w === w);

  /* ---------- state ---------- */
  const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const DEMO = () => ({
    got: { m: ['moon', 'monkey', 'mouse', 'milk', 'map'], a: ['apple'] },
    base: { m: { l: 46, s: 34, t: 28 }, a: { l: 18, s: 6, t: 12 }, s: { l: 8, s: 0, t: 4 } },
    off: [], days: { [todayKey()]: 2 }, plays: { 'phonics-run': 1, 'toy-catch': 1 },
  });
  const FRESH = () => ({ got: {}, base: {}, off: [], days: {}, plays: {} });
  const qs = new URLSearchParams(location.search);
  let S;
  try {
    if (qs.has('reset')) { S = FRESH(); localStorage.setItem(KEY, JSON.stringify(S)); }
    else if (qs.has('demo')) { S = DEMO(); localStorage.setItem(KEY, JSON.stringify(S)); }
    else S = JSON.parse(localStorage.getItem(KEY) || 'null') || DEMO();
  } catch (e) { S = qs.has('reset') ? FRESH() : DEMO(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode: keep in memory */ } };
  const got = k => S.got[k] || [];
  const has = (k, w) => got(k).includes(w);

  /* skills: three independent 0–100 gauges per sound (듣기 / 말하기 / 글자) */
  const skill = k => {
    const b = (S.base && S.base[k]) || { l: 0, s: 0, t: 0 }, n = got(k).length;
    const c = v => Math.max(0, Math.min(100, Math.round(v)));
    return { l: c(b.l + n * 5), s: c(b.s + n * 4), t: c(b.t + n * 3) };
  };

  /* ---------- print helpers ---------- */
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const hash = s => [...String(s)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
  /* cut-paper edge: jittered polygon, px amplitude so it reads the same at every size */
  function deckle(seed, amp = 3.2, n = 16) {
    const r = rng(hash(seed)), j = () => (r() * amp).toFixed(1), p = [];
    for (let i = 0; i < n; i++) p.push(`${(i / n * 100).toFixed(2)}% ${j()}px`);
    for (let i = 0; i < n; i++) p.push(`calc(100% - ${j()}px) ${(i / n * 100).toFixed(2)}%`);
    for (let i = 0; i < n; i++) p.push(`${(100 - i / n * 100).toFixed(2)}% calc(100% - ${j()}px)`);
    for (let i = 0; i < n; i++) p.push(`${j()}px ${(100 - i / n * 100).toFixed(2)}%`);
    return `polygon(${p.join(',')})`;
  }
  const tilt = (seed, max = 2.2) => ((rng(hash(seed))() * 2 - 1) * max).toFixed(2);
  /* paper piece = misregistered ink shadow + face, both with the same cut edge */
  const paper = (seed, inner, cls = '', style = '') =>
    `<div class="pp ${cls}" style="--deckle:${deckle(seed)};${style}"><i class="pp-sh"></i><div class="pp-face">${inner}</div></div>`;
  const ov = (txt, cls = '') => `<span class="ov ${cls}"><span class="ov-b">${txt}</span><span class="ov-a">${txt}</span></span>`;
  /* ink splat: blob + droplets */
  function splat(seed, color = 'var(--pink)') {
    const r = rng(hash(seed)), n = 18, pts = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, rad = 34 + r() * 12 + (i % 3 === 0 ? r() * 12 : 0);
      pts.push([50 + Math.cos(a) * rad, 50 + Math.sin(a) * rad]);
    }
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < n; i++) {
      const p = pts[(i + 1) % n], q = pts[i], mx = (q[0] + p[0]) / 2, my = (q[1] + p[1]) / 2;
      d += ` Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }
    let drops = '';
    for (let i = 0; i < 9; i++) {
      const a = r() * Math.PI * 2, rad = 50 + r() * 16;
      drops += `<circle cx="${(50 + Math.cos(a) * rad).toFixed(1)}" cy="${(50 + Math.sin(a) * rad).toFixed(1)}" r="${(1.2 + r() * 3.6).toFixed(1)}"/>`;
    }
    return `<svg class="splat" viewBox="-20 -20 140 140" aria-hidden="true"><g fill="${color}"><path d="${d} Z"/>${drops}</g></svg>`;
  }

  /* ---------- pieces ---------- */
  const imgs = (wd, cls = '') => wd.src.map(s => `<img class="${cls}" src="${s}" alt="" draggable="false">`).join(wd.src.length > 1 ? '<b class="plus">+</b>' : '');
  const masks = wd => wd.sq
    ? '<i class="ht ht-round"></i>'
    : wd.src.map(s => `<i class="ht" style="-webkit-mask-image:url(${s});mask-image:url(${s})"></i>`).join('<b class="plus">+</b>');
  function sticker(k, wd, opts = {}) {
    const on = has(k, wd.w), r = tilt(wd.w, 6);
    return `<button class="stk ${on ? 'on' : 'off'} ${wd.sq ? 'sq' : ''} ${wd.src.length > 1 ? 'pair' : ''}" data-word="${wd.w}" data-k="${k}" style="--r:${r}deg" aria-label="${on ? wd.w : 'not yet'}">
      <span class="stk-art">${on ? imgs(wd) : masks(wd)}</span>${on || opts.label ? `<span class="stk-w">${on ? wd.w : ''}</span>` : ''}</button>`;
  }
  const dots = k => `<span class="dots" style="--n:${Math.min(6, SETS[k].words.length)}">${SETS[k].words.map(wd => `<i class="${has(k, wd.w) ? 'on' : ''}"></i>`).join('')}</span>`;
  const gamesFor = k => window.GAMES.filter(g => g.sounds.includes(k) && !S.off.includes(g.id));
  const people = g => `<span class="pict" title="${g.players}P">${icon(g.players === 2 ? 'two' : 'one')}</span>`;
  const skills = g => g.skills.map(s => `<span class="pict">${icon(s === 'listen' ? 'ear' : 'mic')}</span>`).join('');
  const HUE_INK = { sky: 'blue', grape: 'pink', mint: 'blue', pink: 'pink', leaf: 'orange', sun: 'orange', violet: 'pink', lemon: 'yellow', ocean: 'blue' };
  function gameCard(g, k) {
    return `<button class="gcard sh-${HUE_INK[g.hue] || 'pink'}" data-play="${g.id}" data-k="${k}" style="--r:${tilt(g.id, 1.8)}deg" aria-label="Play ${g.title}">
      ${paper('g' + g.id, `<span class="gc-img"><img src="${g.img}" alt="" draggable="false"></span>
        <span class="gc-meta"><b class="gc-t">${g.title}</b><span class="gc-ic">${people(g)}${skills(g)}</span><span class="gc-go">${icon('play')}</span></span>`)}
    </button>`;
  }

  /* ---------- screens ---------- */
  const view = $('#view');
  let cur = { screen: 'home', arg: null };

  function homeHTML() {
    const block = k => {
      const st = SETS[k], pic = wordOf(k, st.pic) || st.words[0];
      return `<button class="block ink-${st.ink} sh-${st.sh}" data-go="letter" data-arg="${k}" style="--r:${tilt('b' + k, 2.4)}deg" aria-label="${st.label}">
        ${paper('blk' + k, `<span class="halftone"></span>${ov(st.label, 'blk-l')}${dots(k)}`)}
        <span class="blk-pic">${imgs(pic)}</span>
        ${st.week ? '<span class="tape">This week</span>' : ''}
      </button>`;
    };
    const locked = l => `<div class="block locked" style="--r:${tilt('L' + l, 2)}deg" aria-label="${l} locked">
        ${paper('lk' + l, `<span class="halftone"></span><span class="blk-l lk">${l}</span><span class="blk-lock">${icon('lock')}</span>`)}</div>`;
    const bonus = k => {
      const st = SETS[k], pic = wordOf(k, st.pic);
      return `<button class="bblock ink-${st.ink} sh-${st.sh}" data-go="letter" data-arg="${k}" style="--r:${tilt('bb' + k, 1.6)}deg" aria-label="${k}">
        ${paper('bb' + k, `<span class="halftone"></span>${ov(k === 'compound' ? 'a+b' : st.label, 'bb-l')}${dots(k)}<span class="bb-pic">${imgs(pic)}</span>`)}</button>`;
    };
    return `<section class="home">
      <div class="host" aria-hidden="true"><span class="sun-dots"></span>
        <img class="host-b" src="assets/chars/tata-jump.webp" alt=""><img class="host-a" src="assets/chars/tata-jump.webp" alt=""></div>
      <div class="shelf-row">
        <div class="shelf-scroll" id="shelfScroll">${LETTERS.map(block).join('')}${LOCKED.map(locked).join('')}</div>
        <div class="plank"></div>
      </div>
      <div class="bonus-row">
        <span class="bonus-tag">${icon('star')}<b>Bonus</b></span>
        <div class="bonus-blocks">${BONUS.map(bonus).join('')}</div>
        <div class="plank"></div>
      </div>
    </section>`;
  }

  function letterHTML(k) {
    const st = SETS[k], gs = gamesFor(k);
    const big = k === 'compound' ? 'a+b' : st.label;
    return `<section class="letter ink-${st.ink} sh-${st.sh} ${st.bonus ? 'is-bonus' : ''}">
      <div class="lt-left">
        <button class="pbtn back" data-go="home" aria-label="Back">${icon('back')}</button>
        ${paper('big' + k, `<span class="halftone"></span>${ov(big, 'giant')}
          <button class="say" data-say="${k}" aria-label="Hear the sound">${icon('speaker')}<b>${st.bonus ? st.ph : '/' + k + '/'}</b></button>
          ${dots(k)}`, 'bigcard')}
        <div class="lt-host" aria-hidden="true"><img class="host-b" src="assets/chars/${k === 'm' ? 'tata-book' : 'tata'}.webp" alt=""><img class="host-a" src="assets/chars/${k === 'm' ? 'tata-book' : 'tata'}.webp" alt=""></div>
      </div>
      <div class="lt-right">
        <div class="sec-h">${icon('book')}<b>Words</b></div>
        <div class="stk-grid" style="--cols:${Math.min(6, st.words.length > 6 ? Math.ceil(st.words.length / 2) : st.words.length)}">${st.words.map(wd => sticker(k, wd)).join('')}</div>
        <div class="sec-h">${icon('pad')}<b>Play</b></div>
        <div class="gstrip">${gs.length ? gs.map(g => gameCard(g, k)).join('') : `<div class="empty">${icon('lock')}</div>`}</div>
      </div>
    </section>`;
  }

  function bookHTML() {
    const keys = [...LETTERS, ...BONUS];
    const total = keys.reduce((n, k) => n + got(k).length, 0);
    const page = k => {
      const st = SETS[k];
      return `<div class="page ink-${st.ink} sh-${st.sh}" style="--r:${tilt('pg' + k, 1.2)}deg">
        ${paper('pg' + k, `<span class="holes"></span><span class="pg-tab">${ov(k === 'compound' ? 'a+b' : st.label)}</span>
          <div class="stamps">${st.words.map(wd => {
            const on = has(k, wd.w);
            return `<button class="stamp ${on ? 'on' : 'off'} ${wd.sq ? 'sq' : ''} ${wd.src.length > 1 ? 'pair' : ''}" data-word="${wd.w}" data-k="${k}" style="--r:${tilt('s' + wd.w, 3)}deg">
              ${on ? '<span class="stamp-bg"></span>' : ''}<span class="stamp-art">${on ? imgs(wd) : masks(wd)}</span><span class="stamp-w">${on ? wd.w : ''}</span></button>`;
          }).join('')}</div>`, 'pg')}
      </div>`;
    };
    return `<section class="book">
      <div class="book-head"><span class="count">${icon('star')}${ov(String(total), 'cnt')}</span></div>
      <div class="album" id="album">${keys.map(page).join('')}</div>
    </section>`;
  }

  function parentHTML() {
    const days = ['월', '화', '수', '목', '금'], now = new Date(), dow = (now.getDay() + 6) % 7;
    const mon = new Date(now); mon.setDate(now.getDate() - Math.min(dow, 4) - (dow > 4 ? dow - 4 : 0));
    const week = days.map((d, i) => {
      const dt = new Date(mon); dt.setDate(mon.getDate() + i);
      const n = S.days[todayKey(dt)] || 0, isToday = todayKey(dt) === todayKey(now);
      return `<div class="day ${n ? 'done' : ''} ${isToday ? 'today' : ''}"><span class="d-name">${d}</span>
        <span class="d-stamp">${n ? `<img src="assets/chars/tata-face.webp" alt="">` : ''}</span>
        <span class="d-date">${dt.getMonth() + 1}/${dt.getDate()}</span><span class="d-n">${n ? n + '번' : isToday ? '오늘' : ''}</span></div>`;
    }).join('');
    const recent = [...LETTERS, ...BONUS].flatMap(k => got(k).map(w => ({ k, wd: wordOf(k, w) }))).slice(-8);
    const gauge = (label, v, lvl) => `<div class="gauge g${lvl}"><span class="g-l">${label}</span><span class="g-bar"><i style="width:${v}%"></i></span><b class="g-v">${v}</b></div>`;
    const rows = LETTERS.map(k => {
      const s = skill(k), st = SETS[k];
      return `<div class="sk-row ink-${st.ink}"><span class="sk-chip">${st.label}</span><div class="sk-g">
        ${gauge('듣기', s.l, 1)}${gauge('말하기', s.s, 2)}${gauge('글자', s.t, 3)}</div></div>`;
    }).join('');
    const games = window.GAMES.map(g => {
      const on = !S.off.includes(g.id);
      return `<div class="pg-game ${on ? '' : 'is-off'}"><img src="${g.img}" alt=""><span class="pgg-t"><b>${g.title}</b><small>${g.ko} · ${g.players === 2 ? '2인' : '1인'} · ${g.sounds.map(s => s === 'compound' ? '합성어' : s).join(' ')}</small></span>
        <button class="sw ${on ? 'on' : ''}" data-toggle="${g.id}" role="switch" aria-checked="${on}" aria-label="${g.ko} ${on ? '켜짐' : '꺼짐'}"><i></i></button></div>`;
    }).join('');
    return `<section class="parent">
      <header class="p-head">
        <div class="p-title"><b>부모님</b><span>Sound Shelf</span></div>
        <button class="pbtn p-close" data-go="home" aria-label="아이 화면으로">${icon('close')}</button>
      </header>
      <div class="p-cols">
        ${paper('pc1', `<h2>이번 주</h2><div class="week">${week}</div>
          <div class="p-lesson"><span class="tape sm">This week</span><b>수업 FP.K.U1L1</b><span class="sk-chip ink-orange">Mm</span></div>
          <h3>최근 모은 단어</h3><div class="recent">${recent.map(x => `<span class="rc">${imgs(x.wd)}</span>`).join('') || '<span class="none">아직 없어요</span>'}</div>`, 'pcol')}
        ${paper('pc2', `<h2>소리별 <small>항목마다 0–100</small></h2><div class="legend"><span class="g1">듣기</span><span class="g2">말하기</span><span class="g3">글자</span></div><div class="sk">${rows}</div>`, 'pcol')}
        ${paper('pc3', `<h2>게임 <small>끄면 아이 화면에서 숨겨요</small></h2><div class="pg-list">${games}</div>`, 'pcol')}
      </div>
    </section>`;
  }

  function render(screen, arg) {
    cur = { screen, arg };
    document.body.dataset.screen = screen;
    $('#tabHome').classList.toggle('on', screen === 'home' || screen === 'letter');
    $('#tabBook').classList.toggle('on', screen === 'wordbook');
    view.innerHTML = screen === 'letter' ? letterHTML(arg)
      : screen === 'wordbook' ? bookHTML()
      : screen === 'parent' ? parentHTML()
      : homeHTML();
    view.scrollTop = 0;
  }

  /* ---------- go ---------- */
  function go(screen, arg, opts = {}) {
    if (screen === 'newword') { if (cur.screen !== 'letter' || cur.arg !== (arg || 'm')) render('letter', arg || 'm'); celebrate(arg || 'm'); return; }
    if (screen === 'play') { openPlayer(arg, opts.k || 'm'); return; }
    closeCelebrate();
    if (screen === 'letter' && !SETS[arg]) arg = 'm';
    render(['home', 'letter', 'wordbook', 'parent'].includes(screen) ? screen : 'home', arg);
    if (opts.stamp) requestAnimationFrame(() => stampIn(opts.k, opts.stamp));
  }
  window.go = go;

  /* ---------- sound ---------- */
  function speak(text) {
    try {
      if (!('speechSynthesis' in window)) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = 0.78; u.pitch = 1.15;
      speechSynthesis.speak(u);
    } catch (e) { /* no voice */ }
  }
  const wiggle = el => { el.classList.remove('wig'); void el.offsetWidth; el.classList.add('wig'); };

  /* ---------- player ---------- */
  const player = $('#player'), frame = $('#playerFrame');
  let playing = null;
  function openPlayer(id, k) {
    const g = window.GAME(id); if (!g) return;
    playing = { id, k };
    $('#playerCover').src = g.img; $('#playerTitle').textContent = g.title;
    frame.src = g.url; player.hidden = false;
    requestAnimationFrame(() => player.classList.add('in'));
  }
  function closePlayer() {
    if (!playing) return;
    const { id, k } = playing; playing = null;
    player.classList.remove('in'); frame.src = 'about:blank';
    setTimeout(() => { player.hidden = true; }, 260);
    S.days[todayKey()] = (S.days[todayKey()] || 0) + 1;
    S.plays[id] = (S.plays[id] || 0) + 1; save();
    if (cur.screen !== 'letter' || cur.arg !== k) render('letter', k);
    setTimeout(() => celebrate(k), 300);
  }
  $('#playerBack').addEventListener('click', closePlayer);

  /* ---------- new word celebration ---------- */
  const cel = $('#celebrate');
  function celebrate(k) {
    const st = SETS[k], next = st.words.find(wd => !has(k, wd.w));
    cel.innerHTML = `<div class="cel-burst"></div>
      <div class="cel-host" aria-hidden="true"><img class="host-b" src="assets/chars/tata-jump.webp" alt=""><img class="host-a" src="assets/chars/tata-jump.webp" alt=""></div>
      <div class="cel-card">
        ${ov(next ? 'New word!' : 'Great job!', 'cel-t')}
        <div class="cel-stk">${splat('cel' + (next ? next.w : k))}
          ${next ? `<span class="cel-art ${next.sq ? 'sq' : ''} ${next.src.length > 1 ? 'pair' : ''}">${imgs(next)}</span>` : `<span class="cel-star">${icon('star')}</span>`}</div>
        ${next ? `<div class="cel-w"><b>${next.w}</b><button class="say sm" data-sayw="${next.w}" aria-label="Hear">${icon('speaker')}</button></div>` : ''}
        <button class="ok" id="celOk" aria-label="OK">${icon('check')}</button>
      </div>`;
    cel.hidden = false; cel.dataset.k = k; cel.dataset.w = next ? next.w : '';
    requestAnimationFrame(() => cel.classList.add('in'));
    if (next) setTimeout(() => speak(next.w), 650);
  }
  function closeCelebrate() { cel.classList.remove('in'); cel.hidden = true; cel.innerHTML = ''; }
  cel.addEventListener('click', e => {
    const s = e.target.closest('[data-sayw]'); if (s) { speak(s.dataset.sayw); return; }
    if (!e.target.closest('#celOk')) return;
    const k = cel.dataset.k, w = cel.dataset.w;
    closeCelebrate();
    if (w) {
      S.got[k] = [...got(k), w];
      if (!S.base[k]) S.base[k] = { l: 0, s: 0, t: 0 };
      save();
      go('letter', k, { k, stamp: w });
    }
  });
  function stampIn(k, w) {
    const el = $(`.stk[data-word="${w}"][data-k="${k}"]`); if (!el) return;
    el.insertAdjacentHTML('afterbegin', splat('st' + w, `var(--${SETS[k].sh})`));
    el.classList.add('stamping');
    setTimeout(() => el.classList.remove('stamping'), 1400);
  }

  /* ---------- parent gate: hold 2 s ---------- */
  const gate = $('#gate'); let holdT = 0, raf = 0;
  const toast = (t) => { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 1800); };
  function holdStart(e) {
    e.preventDefault(); holdT = performance.now(); gate.classList.add('holding');
    const step = t => {
      const p = Math.min(1, (t - holdT) / 2000); gate.style.setProperty('--p', p);
      if (p >= 1) { holdEnd(true); go('parent'); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function holdEnd(done) {
    if (!holdT) return;
    cancelAnimationFrame(raf);
    const short = performance.now() - holdT < 2000 && done !== true; holdT = 0;
    gate.classList.remove('holding'); gate.style.setProperty('--p', 0);
    if (short) { wiggle(gate); toast('부모님: 2초 동안 눌러 주세요'); }
  }
  gate.addEventListener('pointerdown', holdStart);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => gate.addEventListener(ev, () => holdEnd(false)));
  gate.addEventListener('contextmenu', e => e.preventDefault());

  /* ---------- clicks ---------- */
  document.addEventListener('click', e => {
    const t = e.target;
    const goEl = t.closest('[data-go]');
    if (goEl && !goEl.closest('#gate')) { e.preventDefault(); go(goEl.dataset.go, goEl.dataset.arg); return; }
    const play = t.closest('[data-play]');
    if (play) { const card = play; card.classList.add('press'); setTimeout(() => openPlayer(card.dataset.play, card.dataset.k), 160); return; }
    const say = t.closest('[data-say]');
    if (say) { const st = SETS[say.dataset.say]; const w = st.words[0].w; speak(st.bonus ? st.ph : `${st.ph}. ${st.ph}. ${w}`); wiggle(say); return; }
    const stk = t.closest('.stk, .stamp');
    if (stk) { wiggle(stk); if (stk.classList.contains('on')) speak(stk.dataset.word); return; }
    const sw = t.closest('[data-toggle]');
    if (sw) {
      const id = sw.dataset.toggle, on = S.off.includes(id);
      S.off = on ? S.off.filter(x => x !== id) : [...S.off, id]; save();
      sw.classList.toggle('on', on); sw.setAttribute('aria-checked', on);
      sw.closest('.pg-game').classList.toggle('is-off', !on);
      return;
    }
    const locked = t.closest('.block.locked');
    if (locked) wiggle(locked);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (playing) closePlayer(); else if (cur.screen !== 'home') go('home'); } });

  /* drag-to-scroll for shelf / strips / album with a mouse */
  document.addEventListener('pointerdown', e => {
    const sc = e.target.closest('.shelf-scroll, .gstrip, .album'); if (!sc || e.pointerType !== 'mouse') return;
    const x0 = e.clientX, s0 = sc.scrollLeft; let moved = false;
    const mv = ev => { const dx = ev.clientX - x0; if (Math.abs(dx) > 6) moved = true; sc.scrollLeft = s0 - dx; };
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
      if (moved) { const kill = ev => { ev.stopPropagation(); ev.preventDefault(); }; window.addEventListener('click', kill, { capture: true, once: true }); setTimeout(() => window.removeEventListener('click', kill, { capture: true }), 50); } };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  });

  paintIcons();
  render('home');
})();
