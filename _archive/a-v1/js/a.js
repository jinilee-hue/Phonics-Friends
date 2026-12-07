/* 시안 A — Today's Play (guided). The child never chooses: today's games run in a fixed order 1→2→3 → chest → sticker.
   State: localStorage 'phonics-home.a'. URL: ?reset (fresh day) · ?done=N (N games finished) · ?go=album|parent|freeplay|together|gate|celebration
   Console / screenshots: go('parent') · demo.finish() · demo.finishAll() · demo.reset() */
(() => {
  'use strict';
  const KEY = 'phonics-home.a';
  const PREF = ['toy-catch', 'puzzle', 'phonics-run', 'phonics-match', 'word-mashup', 'ring-ding-dong']; // daily = 1인 games, this order
  const TOGETHER = ['eye-catch', 'croco', 'magic-block'];
  const DAY_KO = ['월', '화', '수', '목', '금'];
  const DAY_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const $ = s => document.querySelector(s);
  const q = new URLSearchParams(location.search);
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const NOW = new Date();
  const TODAY = iso(NOW);
  const MONDAY = new Date(NOW); MONDAY.setDate(NOW.getDate() - ((NOW.getDay() + 6) % 7));
  const WEEK = DAY_EN.map((_, k) => { const d = new Date(MONDAY); d.setDate(MONDAY.getDate() + k); return d; });
  const ic = (id, cls = '') => `<svg class="ic ${cls}"><use href="#i-${id}"/></svg>`;

  /* ---------- state ---------- */
  function fresh(demo) {
    return { v: 1, day: TODAY, done: demo ? 1 : 0, stars: demo ? [3] : [], count: 3, alertMin: 15, off: [], picks: [],
      stickers: ['monkey', 'mouse', 'map'], todaySticker: null, sound: true, freeOpen: false,
      week: demo ? { [TODAY]: ['toy-catch'] } : {} };
  }
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (q.has('reset')) S = fresh(false);
  if (!S || S.v !== 1) S = fresh(true);
  if (S.day !== TODAY) { Object.assign(S, { day: TODAY, done: 0, stars: [], picks: [], todaySticker: null, freeOpen: false }); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode: state lives in memory */ } }

  function computePicks() {
    S.done = Math.min(S.done, S.count);
    const keep = (S.picks || []).slice(0, S.done);
    const pool = PREF.filter(id => !S.off.includes(id) && GAME(id).players === 1 && !keep.includes(id));
    S.picks = keep.concat(pool).slice(0, S.count);
    S.done = Math.min(S.done, S.picks.length);
  }
  computePicks();
  if (q.has('done')) {
    const n = Math.max(0, Math.min(S.picks.length, +q.get('done') || 0));
    S.done = n; S.stars = S.picks.slice(0, n).map(() => 3); S.week[TODAY] = S.picks.slice(0, n);
  }
  save();

  /* ---------- sound (tiny synth, no files) ---------- */
  let AC = null;
  function tone(f, dur, when = 0, type = 'sine', vol = .14) {
    if (!S.sound) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02);
    } catch (e) { /* no audio */ }
  }
  const sfx = {
    tap: () => { tone(620, .09); tone(930, .1, .04); },
    stamp: () => { tone(140, .18, 0, 'triangle', .22); [784, 988, 1319].forEach((f, k) => tone(f, .22, .12 + k * .08)); },
    fanfare: () => [523, 659, 784, 1047, 1319].forEach((f, k) => tone(f, .32, k * .11, 'triangle', .12)),
    whoosh: () => [880, 1175, 1568].forEach((f, k) => tone(f, .16, k * .06)),
    nope: () => { tone(300, .12, 0, 'square', .05); tone(240, .14, .1, 'square', .05); },
  };

  /* ---------- art ---------- */
  let uid = 0;
  function chestSVG() {
    const k = ++uid;
    return `<svg viewBox="0 0 120 104" aria-hidden="true">
      <defs>
        <linearGradient id="cb${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--chest-hi)"/><stop offset=".55" style="stop-color:var(--chest)"/><stop offset="1" style="stop-color:var(--chest-dk)"/></linearGradient>
        <linearGradient id="cl${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--chest-hi)"/><stop offset="1" style="stop-color:var(--chest)"/></linearGradient>
        <linearGradient id="cg${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--gold-hi)"/><stop offset="1" style="stop-color:var(--gold)"/></linearGradient>
        <radialGradient id="cw${k}"><stop offset="0" style="stop-color:var(--gold-hi)"/><stop offset="1" style="stop-color:var(--gold-hi);stop-opacity:0"/></radialGradient>
      </defs>
      <ellipse class="glow" cx="60" cy="44" rx="58" ry="36" fill="url(#cw${k})"/>
      <rect x="12" y="50" width="96" height="48" rx="15" fill="url(#cb${k})"/>
      <rect x="26" y="50" width="11" height="48" fill="url(#cg${k})"/><rect x="83" y="50" width="11" height="48" fill="url(#cg${k})"/>
      <rect x="20" y="56" width="80" height="5" rx="2.5" fill="var(--hl-soft)"/>
      <rect x="49" y="58" width="22" height="24" rx="7" fill="url(#cg${k})" stroke="var(--gold-dk)" stroke-width="1.5"/>
      <circle cx="60" cy="67" r="3.4" fill="var(--chest-in)"/><rect x="58.4" y="68" width="3.2" height="7" rx="1.6" fill="var(--chest-in)"/>
      <ellipse class="glow" cx="60" cy="51" rx="44" ry="6" fill="var(--gold-hi)"/>
      <g class="lid">
        <path d="M9 54V38C9 22 30 12 60 12s51 10 51 26v16z" fill="url(#cl${k})"/>
        <path d="M26 54V20.5c3.4-1.6 7-2.8 11-3.8V54z" fill="url(#cg${k})"/><path d="M83 54V16.7c4 1 7.6 2.2 11 3.8V54z" fill="url(#cg${k})"/>
        <path d="M22 30c8-8 22-12 38-12" fill="none" stroke="var(--hl)" stroke-width="4" stroke-linecap="round"/>
        <rect x="6" y="47" width="108" height="11" rx="5.5" fill="url(#cg${k})" stroke="var(--gold-dk)" stroke-width="1.2"/>
      </g>
    </svg>`;
  }
  function stampSVG(i) {
    return `<svg class="stamp" viewBox="0 0 100 100" aria-hidden="true">
      <circle class="disc" cx="50" cy="50" r="46"/>
      <circle cx="50" cy="50" r="43" fill="none" stroke="currentColor" stroke-width="5"/>
      <circle cx="50" cy="50" r="33.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-dasharray=".1 5.2" stroke-linecap="round"/>
      <path id="arc${i}" d="M19 55a31 31 0 0 1 62 0" fill="none"/>
      <text font-size="16.5"><textPath href="#arc${i}" startOffset="50%" text-anchor="middle">GREAT</textPath></text>
      <path transform="translate(34.5 44) scale(1.3)" fill="currentColor" d="M12 2.6l2.9 6 6.5.8-4.8 4.5 1.2 6.5L12 17.2l-5.8 3.2 1.2-6.5-4.8-4.5 6.5-.8z"/>
    </svg>`;
  }
  const skillIc = s => s === 'listen' ? `<span class="skill" title="Listen">${ic('ear')}</span>` : `<span class="skill" title="Say">${ic('mic')}</span>`;

  /* ---------- home ---------- */
  function renderWeek(popToday) {
    const n = S.picks.length;
    $('#week').innerHTML = WEEK.map((d, k) => {
      const id = iso(d), isToday = id === TODAY, list = S.week[id] || [];
      const stamped = isToday ? S.done >= n && n > 0 : list.length > 0 && id < TODAY;
      const cls = ['day', isToday && 'today', stamped && 'stamped', isToday && popToday && 'pop'].filter(Boolean).join(' ');
      const inner = stamped ? ic('star') : isToday ? '<img src="assets/chars/bobo-face.webp" alt="">' : '';
      return `<div class="${cls}" style="--p:${n ? S.done / n : 0}"><b>${DAY_EN[k]}</b><span class="dot">${inner}</span></div>`;
    }).join('');
  }

  function renderTrack(fx = {}) {
    const n = S.picks.length;
    const tr = $('#track');
    tr.dataset.n = n;
    tr.innerHTML = S.picks.map((id, i) => {
      const g = GAME(id);
      const st = i < S.done ? 'done' : i === S.done ? 'now' : 'next';
      const stars = st === 'done' ? `<div class="stars">${[0, 1, 2].map(k => ic('star', k < (S.stars[i] || 3) ? '' : 'off')).join('')}</div>` : '';
      const extra = st === 'now' ? `<button class="play puffy" data-play="${id}">${ic('play')}PLAY</button>`
        : st === 'next' ? `<span class="lockbadge">${ic('lock')}</span>` : '';
      const cls = ['card', 's-' + st, fx.justDone === i && 'stamp-in', fx.arrive === i && 'arrive'].filter(Boolean).join(' ');
      return `<div class="slot" data-i="${i}"><article class="${cls}" style="--c:var(--hue-${g.hue})">
        <span class="step">${i + 1}</span>
        ${st === 'done' ? stampSVG(i) : ''}
        <div class="cover"><img src="${g.img}" alt=""><div class="skills">${g.skills.map(skillIc).join('')}</div></div>
        <div class="row"><h3 class="name">${g.title}</h3></div>
        ${stars}${extra}
      </article></div>`;
    }).join('') + `<div class="chestslot"><div class="chest ${S.done >= n && n && S.stickers.includes(S.todaySticker) ? 'open' : ''}" id="chest">${chestSVG()}</div><i class="chest-shadow"></i></div>`;
  }

  /* dotted path card1 → … → chest; lit up to the current card */
  let litDone = null;
  function drawPath(animateFrom) {
    const svg = $('#trackline'), main = $('#main');
    const box = main.getBoundingClientRect();
    const slots = [...document.querySelectorAll('#track .slot, #track .chestslot')];
    if (!slots.length) return;
    const P = slots.map(el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]; });
    let d = `M${P[0][0]} ${P[0][1]}`;
    const segs = [];
    for (let i = 1; i < P.length; i++) {
      const [x0, y0] = P[i - 1], [x1, y1] = P[i], dx = (x1 - x0) / 2;
      const seg = `C${x0 + dx} ${y0} ${x1 - dx} ${y1} ${x1} ${y1}`;
      d += seg; segs.push(`M${x0} ${y0}` + seg);
    }
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    svg.innerHTML = `<path id="tp" d="${d}" fill="none"/>`;
    const tp = svg.querySelector('#tp');
    const total = tp.getTotalLength();
    const cum = [0];
    segs.forEach(s => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', s); svg.appendChild(p); cum.push(cum[cum.length - 1] + p.getTotalLength()); p.remove(); });
    const unit = (document.querySelector('.card') ? document.querySelector('.card').getBoundingClientRect().width / 32 : 7);
    const step = Math.max(10, unit * 2.6), r = Math.max(3.2, unit * .62);
    const litTo = cum[Math.min(S.done, cum.length - 1)];
    const fromLen = animateFrom == null ? litTo : cum[Math.min(animateFrom, cum.length - 1)];
    let html = '', k = 0;
    for (let L = step / 2; L < total; L += step) {
      const pt = tp.getPointAtLength(L);
      const lit = L <= fromLen + 1;
      const later = !lit && L <= litTo + 1;
      html += `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${r.toFixed(1)}" class="${lit ? 'lit' : ''}" ${later ? `data-later="${k++}"` : ''}/>`;
    }
    svg.innerHTML = html;
    if (k) requestAnimationFrame(() => requestAnimationFrame(() => svg.querySelectorAll('[data-later]').forEach(c => {
      c.style.transitionDelay = (+c.dataset.later * 0.07) + 's'; c.classList.add('lit');
    })));
    litDone = S.done;
  }

  function renderBottom(bump) {
    const have = S.stickers.filter(w => M_WORDS.includes(w)).length;
    const c = $('#albumCount'); c.textContent = have;
    if (bump) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
    const fb = $('#btnFree');
    fb.classList.toggle('open', !!S.freeOpen);
    fb.querySelector('.pill-ic').innerHTML = S.freeOpen ? ic('grid') : ic('lock');
    $('#freeDots').innerHTML = S.freeOpen ? '' : S.picks.map((_, i) => `<i class="${i < S.done ? 'on' : ''}"></i>`).join('');
    $('#btnTogether').hidden = TOGETHER.every(id => S.off.includes(id));
    $('#btnSound use').setAttribute('href', S.sound ? '#i-sound' : '#i-mute');
    $('#btnSound').classList.toggle('off', !S.sound);
  }

  function render(fx = {}) {
    renderWeek(fx.popToday);
    renderTrack(fx);
    renderBottom(fx.bump);
    requestAnimationFrame(() => drawPath(fx.animateFrom));
  }

  /* ---------- play ---------- */
  let playing = null;
  function openPlay(id, daily) {
    const g = GAME(id);
    playing = { id, daily };
    $('#playName').textContent = g.title;
    $('#playDots').innerHTML = daily ? S.picks.map((_, i) => `<i class="${i < S.done ? 'on' : i === S.done ? 'cur' : ''}"></i>`).join('') : '';
    $('#gameFrame').src = g.url;
    show('layerPlay');
  }
  function closePlay() {
    const p = playing; playing = null;
    $('#gameFrame').src = 'about:blank';
    hide('layerPlay');
    if (p && p.daily) setTimeout(finishCurrent, 250);
  }

  function finishCurrent() {
    const n = S.picks.length;
    if (S.done >= n) return;
    const i = S.done, id = S.picks[i];
    S.done++; S.stars[i] = 3;
    S.week[TODAY] = [...new Set([...(S.week[TODAY] || []), id])];
    save();
    render({ justDone: i, animateFrom: i, popToday: S.done >= n });
    sfx.stamp();
    setTimeout(() => burstAt(document.querySelector(`.slot[data-i="${i}"] .stamp`)), 380);
    if (S.done < n) {
      setTimeout(() => { const c = document.querySelector(`.slot[data-i="${S.done}"] .card`); if (c) { c.classList.add('arrive'); } }, 900);
    } else {
      setTimeout(() => { const ch = $('#chest'); ch.classList.add('ready'); }, 1100);
      setTimeout(() => openCele(true), 2900);
    }
  }

  function burstAt(el) {
    if (!el) return;
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let k = 0; k < 12; k++) {
      const s = document.createElement('span'); s.className = 'burst'; s.innerHTML = ic('star');
      document.body.appendChild(s);
      const sz = s.getBoundingClientRect().width;
      s.style.left = (cx - sz / 2) + 'px'; s.style.top = (cy - sz / 2) + 'px';
      const a = (k / 12) * Math.PI * 2 + Math.random() * .3, dist = r.width * (0.9 + Math.random() * .6);
      s.animate([{ transform: 'translate(0,0) scale(.3)', opacity: 1 },
        { transform: `translate(${Math.cos(a) * dist}px, ${Math.sin(a) * dist}px) scale(${.7 + Math.random() * .5}) rotate(${Math.random() * 180}deg)`, opacity: 0 }],
        { duration: 750 + Math.random() * 250, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => s.remove();
    }
  }

  /* ---------- celebration: chest → sticker → album ---------- */
  let celeTimer = 0, collecting = false;
  function nextSticker() { return M_WORDS.find(w => !S.stickers.includes(w)) || M_WORDS[0]; }
  function openCele(auto) {
    S.todaySticker = S.todaySticker || nextSticker(); save();
    const w = S.todaySticker;
    $('#celeChest').innerHTML = `<div class="chest">${chestSVG()}</div>`;
    const st = $('#celeSticker');
    st.style.visibility = '';
    st.querySelector('img').src = `assets/words/${w}.webp`;
    st.querySelector('b').textContent = w;
    const cf = $('#confetti'); cf.innerHTML = '';
    const cols = ['--hue-pink', '--hue-lemon', '--hue-mint', '--hue-sky', '--hue-grape', '--coral', '--gold'];
    for (let k = 0; k < 70; k++) {
      const i = document.createElement('i');
      i.style.left = Math.random() * 100 + '%';
      i.style.background = `var(${cols[k % cols.length]})`;
      i.style.animationDuration = (2.6 + Math.random() * 2.4) + 's';
      i.style.animationDelay = (Math.random() * 1.6) + 's';
      i.style.transform = `rotate(${Math.random() * 180}deg)`;
      cf.appendChild(i);
    }
    collecting = false;
    show('layerCele');
    setTimeout(() => { const c = document.querySelector('#celeChest .chest'); if (c) c.classList.add('open'); sfx.fanfare(); }, 200);
    clearTimeout(celeTimer);
    if (auto) celeTimer = setTimeout(collect, 4600);
  }
  function collect() {
    if (collecting || $('#layerCele').hidden) return;
    collecting = true; clearTimeout(celeTimer);
    const st = $('#celeSticker'), r = st.getBoundingClientRect();
    const target = $('#btnAlbum .pill-ic').getBoundingClientRect();
    const fl = st.cloneNode(true);
    fl.className = 'flyer sticker-card';
    Object.assign(fl.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', margin: 0, animation: 'none' });
    document.body.appendChild(fl);
    st.style.visibility = 'hidden';
    hide('layerCele');
    const dx = target.left + target.width / 2 - (r.left + r.width / 2), dy = target.top + target.height / 2 - (r.top + r.height / 2);
    sfx.whoosh();
    fl.animate([
      { transform: 'translate(0,0) rotate(-6deg) scale(1)' },
      { transform: `translate(${dx * .45}px, ${dy * .2 - r.height * .5}px) rotate(8deg) scale(.7)`, offset: .45 },
      { transform: `translate(${dx}px, ${dy}px) rotate(20deg) scale(.14)`, opacity: .9 },
    ], { duration: 950, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'forwards' }).onfinish = () => {
      fl.remove();
      if (!S.stickers.includes(S.todaySticker)) S.stickers.push(S.todaySticker);
      S.freeOpen = true; save();
      renderBottom(true);
      const ch = $('#chest'); if (ch && S.done >= S.picks.length) ch.classList.add('open');
      sfx.tap();
    };
  }

  /* ---------- sheets ---------- */
  function tile(g, two) {
    return `<button class="tile" data-tile="${g.id}" style="--c:var(--hue-${g.hue})">
      ${two ? `<span class="t-two">${ic('family')}2</span>` : ''}
      <div class="cover"><img src="${g.img}" alt=""></div>
      <div class="t-row"><span class="t-name">${g.title}</span><span class="t-go">${ic('play')}</span></div>
    </button>`;
  }
  function renderAlbum() {
    const have = S.stickers.filter(w => M_WORDS.includes(w)).length;
    $('#albumHeadCount').textContent = `${have} / ${M_WORDS.length}`;
    $('#album').innerHTML = M_WORDS.map((w, k) => S.stickers.includes(w)
      ? `<div class="sticker-card" style="--r:${[-4, 3, -2, 5, -5, 2][k % 6]}deg"><img src="assets/words/${w}.webp" alt=""><b>${w}</b>${w === S.todaySticker ? '<span class="new-flag">NEW</span>' : ''}</div>`
      : `<div class="slot-empty"><img src="assets/words/${w}.webp" alt=""><b></b></div>`).join('');
  }
  function renderTogether() {
    $('#togetherRow').innerHTML = TOGETHER.filter(id => !S.off.includes(id)).map(id => tile(GAME(id), true)).join('');
  }
  function renderFree() {
    const list = GAMES.filter(g => !S.off.includes(g.id));
    const rows = [list.slice(0, 5), list.slice(5)];
    const sh = $('#shelves');
    sh.classList.toggle('locked', !S.freeOpen);
    sh.innerHTML = rows.filter(r => r.length).map(r => `<div class="shelf">${r.map(g => tile(g, g.players === 2)).join('')}</div>`).join('')
      + (S.freeOpen ? '' : `<div class="lockcard"><div><span class="big">${ic('lock')}</span><span class="dots">${S.picks.map((_, i) => `<i class="${i < S.done ? 'on' : ''}"></i>`).join('')}</span></div></div>`);
  }

  /* ---------- parent area ---------- */
  function renderParent() {
    const n = S.picks.length;
    $('#pToday').innerHTML = `오늘 <span class="dots">${S.picks.map((_, i) => `<i class="${i < S.done ? 'on' : ''}"></i>`).join('')}</span> ${S.done}/${n}`;
    $('#chipCount').innerHTML = [2, 3, 4].map(c => `<button class="chip ${S.count === c ? 'on' : ''}" data-count="${c}"><span class="minicards">${'<i></i>'.repeat(c)}</span>${c}개</button>`).join('');
    $('#chipAlert').innerHTML = [10, 15, 20].map(m => `<button class="chip ${S.alertMin === m ? 'on' : ''}" data-alert="${m}">${ic('clock')}${m}분</button>`).join('');
    $('#pWeek').innerHTML = WEEK.map((d, k) => {
      const id = iso(d), isToday = id === TODAY, list = S.week[id] || [];
      let body;
      if (isToday) {
        body = S.picks.map((gid, i) => `<div class="wthumb ${i < S.done ? '' : 'todo'}"><img src="${GAME(gid).img}" alt="">${i < S.done ? `<span class="ok">${ic('check')}</span>` : ''}</div>`).join('');
      } else if (id < TODAY) {
        body = list.length ? list.map(gid => `<div class="wthumb"><img src="${GAME(gid).img}" alt=""><span class="ok">${ic('check')}</span></div>`).join('') : '<div class="wempty"></div>';
      } else body = '<div class="wempty"></div>';
      return `<div class="wcol ${isToday ? 'today' : ''}"><div class="wd">${DAY_KO[k]}<small>${d.getMonth() + 1}/${d.getDate()}</small></div><div class="w-list">${body}</div></div>`;
    }).join('');
    $('#pGames').innerHTML = GAMES.map(g => {
      const on = !S.off.includes(g.id);
      return `<div class="grow-row ${on ? '' : 'off'}">
        <div class="g-th"><img src="${g.img}" alt=""></div>
        <div class="g-nm"><b>${g.title}</b><span>${g.ko}<i class="tag ${g.players === 2 ? 'two' : ''}">${g.players}인</i>${S.picks.includes(g.id) ? '<i class="tag today">오늘</i>' : ''}</span></div>
        <button class="switch ${on ? 'on' : ''}" data-toggle="${g.id}" aria-label="${g.ko} ${on ? '끄기' : '켜기'}"></button>
      </div>`;
    }).join('');
  }

  /* ---------- layers / navigation ---------- */
  const LAYERS = { album: 'layerAlbum', together: 'layerTogether', freeplay: 'layerFree', celebration: 'layerCele', gate: 'layerGate', parent: 'layerParent', play: 'layerPlay' };
  function show(id) { $('#' + id).hidden = false; }
  function hide(id) { $('#' + id).hidden = true; }
  function hideAll() {
    Object.values(LAYERS).forEach(hide);
    if (playing) { playing = null; $('#gameFrame').src = 'about:blank'; }
    clearTimeout(celeTimer);
  }
  function go(screen, arg) {
    hideAll();
    switch (screen) {
      case 'album': renderAlbum(); show('layerAlbum'); break;
      case 'together': renderTogether(); show('layerTogether'); break;
      case 'freeplay': renderFree(); show('layerFree'); break;
      case 'gate': resetGate(); show('layerGate'); break;
      case 'parent': renderParent(); show('layerParent'); break;
      case 'celebration': openCele(false); break;
      case 'play': openPlay(arg || S.picks[S.done] || S.picks[0], !arg); break;
      default: render();
    }
  }
  window.go = go;
  window.demo = {
    finish: finishCurrent,
    finishAll() { while (S.done < S.picks.length - 1) { S.done++; S.stars[S.done - 1] = 3; S.week[TODAY] = S.picks.slice(0, S.done); } save(); render(); finishCurrent(); },
    reset() { S = fresh(false); computePicks(); save(); go('home'); },
    celebrate: () => openCele(false),
    state: () => JSON.parse(JSON.stringify(S)),
  };

  /* ---------- gate: hold 2 s ---------- */
  const C = 326.73;
  let gateT0 = 0, gateRaf = 0;
  function resetGate() { cancelAnimationFrame(gateRaf); $('#gateRing').style.strokeDashoffset = C; $('#gateBtn').classList.remove('holding'); }
  function gateTick(t) {
    const p = Math.min(1, (t - gateT0) / 2000);
    $('#gateRing').style.strokeDashoffset = C * (1 - p);
    if (p >= 1) { sfx.tap(); setTimeout(() => go('parent'), 120); return; }
    gateRaf = requestAnimationFrame(gateTick);
  }
  const gb = $('#gateBtn');
  gb.addEventListener('pointerdown', e => { e.preventDefault(); gb.setPointerCapture && gb.setPointerCapture(e.pointerId); gb.classList.add('holding'); gateT0 = performance.now(); gateRaf = requestAnimationFrame(gateTick); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => gb.addEventListener(ev, () => {
    if (!gb.classList.contains('holding')) return;
    gb.classList.remove('holding'); cancelAnimationFrame(gateRaf);
    const ring = $('#gateRing'); ring.style.transition = 'stroke-dashoffset .35s ease'; ring.style.strokeDashoffset = C;
    setTimeout(() => { ring.style.transition = ''; }, 380);
  }));
  gb.addEventListener('contextmenu', e => e.preventDefault());

  /* ---------- events ---------- */
  document.addEventListener('click', e => {
    const t = e.target.closest('button, [data-tile], #layerCele');
    if (!t) return;
    if (t.id === 'layerCele') { collect(); return; }
    if (t.dataset.play) { sfx.tap(); openPlay(t.dataset.play, true); return; }
    if (t.dataset.tile) { sfx.tap(); openPlay(t.dataset.tile, false); return; }
    if (t.id === 'btnHome') { closePlay(); return; }
    if (t.id === 'btnSound') { S.sound = !S.sound; save(); renderBottom(); sfx.tap(); return; }
    if (t.id === 'btnParent') { sfx.tap(); go('gate'); return; }
    if (t.id === 'btnFree') {
      if (!S.freeOpen) { t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake'); sfx.nope(); }
      else sfx.tap();
      go('freeplay'); return;
    }
    if (t.dataset.go) { sfx.tap(); go(t.dataset.go); return; }
    if (t.dataset.count) { S.count = +t.dataset.count; computePicks(); save(); renderParent(); render(); return; }
    if (t.dataset.alert) { S.alertMin = +t.dataset.alert; save(); renderParent(); return; }
    if (t.dataset.toggle) {
      const id = t.dataset.toggle;
      S.off = S.off.includes(id) ? S.off.filter(x => x !== id) : [...S.off, id];
      computePicks(); save(); renderParent(); render(); return;
    }
  });
  // tapping a locked "next" card: wiggle it, point back at the current one
  document.getElementById('track').addEventListener('click', e => {
    const c = e.target.closest('.card.s-next');
    if (!c) return;
    c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); sfx.nope();
    const now = document.querySelector('.card.s-now');
    if (now) { now.classList.remove('arrive'); void now.offsetWidth; now.classList.add('arrive'); }
  });

  let rz = 0;
  const redraw = () => { clearTimeout(rz); rz = setTimeout(() => drawPath(), 60); };
  window.addEventListener('resize', redraw);
  if ('ResizeObserver' in window) new ResizeObserver(redraw).observe(document.getElementById('main'));

  render();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => drawPath());
  const g0 = q.get('go');
  if (g0) go(g0);
})();
