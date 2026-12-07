/* Phonics Home — 시안 B "Neon Arcade": dark game-store bento. Today's game hero card (fixed order) + free choice
   from POPULAR and the ALL GAMES rail.
   Flow: login (first visit / ?login) → SELECT PLAYER (kids) → first-run parent guide (once) → lobby.
   Parents: hold-2s gate → tabbed parent center (설정 · 사용 가이드 · 게임 설명 · 자주 묻는 질문).
   State: localStorage 'phonics-home.neon' (+ loggedIn, account{via,id}, kids[], kidId, onboarded, alertMin).
   Each kid keeps own progress in kids[i].p; the active kid's progress lives at the top level of S (render code reads S).
   The password is never read, stored or logged — the field is cleared on submit.
   URL: ?reset (also resets login) · ?login · ?done=N · ?go=<screen>&arg=<id> */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const G = id => window.GAME(id);
  const GUIDE = window.PARENT_GUIDE || { games: {}, appSteps: [], faq: [] };
  const KEY = 'phonics-home.neon';
  const POOL = ['toy-catch', 'puzzle', 'phonics-run', 'phonics-match'];
  const POPULAR = ['croco', 'eye-catch', 'magic-block', 'phonics-match', 'ring-ding-dong', 'word-mashup'];
  const CHARS = ['bobo', 'tata', 'nunu'];
  const CHAR_NAME = { bobo: 'Bobo', tata: 'Tata', nunu: 'Nunu' };
  const MAX_KIDS = 4;
  const qs = new URLSearchParams(location.search);
  const PROG = ['done', 'stars', 'xp', 'lv', 'stickers', 'newSticker', 'seen'];
  const FP = () => ({ done: [], stars: 0, xp: 0, lv: 1, stickers: [], newSticker: null, seen: true });
  const SAMPLE = fresh => [
    { id: 'sora', name: 'Sora', age: 5, char: 'bobo',
      p: fresh ? FP() : { done: ['toy-catch'], stars: 120, xp: 12, lv: 3, stickers: ['monkey', 'mouse', 'map'], newSticker: 'map', seen: false } },
    { id: 'jun', name: 'Jun', age: 7, char: 'tata',
      p: fresh ? FP() : { done: ['toy-catch', 'puzzle'], stars: 340, xp: 6, lv: 6, stickers: ['moon', 'monkey', 'mouse', 'milk', 'map', 'mop'], newSticker: null, seen: true } },
  ];
  const HOUSE = { perDay: 3, off: [], sound: true, alertMin: 15, loggedIn: false, account: null, kidId: null, onboarded: false };
  const DEMO = { done: ['toy-catch'], stars: 120, xp: 12, lv: 3, stickers: ['monkey', 'mouse', 'map'], newSticker: 'map', seen: false, ...HOUSE, kids: SAMPLE(false) };
  const FRESH = { ...FP(), ...HOUSE, kids: SAMPLE(true) };
  const clone = o => JSON.parse(JSON.stringify(o));
  let S;
  try { S = qs.has('reset') ? null : JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  S = Object.assign(clone(qs.has('reset') ? FRESH : DEMO), S || {});
  if (!Array.isArray(S.kids) || !S.kids.length) S.kids = SAMPLE(qs.has('reset'));
  const kid = () => S.kids.find(k => k.id === S.kidId) || null;
  const prog = k => (k && k.id === S.kidId ? S : (k && k.p) || FP());
  const save = () => {
    const k = kid(); if (k) k.p = clone(Object.fromEntries(PROG.map(f => [f, S[f]])));
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ }
  };
  const quest = () => POOL.filter(id => !S.off.includes(id)).slice(0, S.perDay);
  const current = () => quest().find(id => !S.done.includes(id));
  const allDone = () => quest().every(id => S.done.includes(id));
  if (qs.has('done')) { S.done = quest().slice(0, +qs.get('done') || 0); }
  const todayIdx = (() => { const d = new Date().getDay(); return d >= 1 && d <= 5 ? d - 1 : -1; })();
  const icon = (id, cls = '') => `<svg class="ic ${cls}"><use href="#i-${id}"/></svg>`;
  const skillIcons = g => g.skills.map(s => icon(s === 'listen' ? 'ear' : 'mic')).join('');
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const face = c => `assets/chars/${CHARS.includes(c) ? c : 'bobo'}-face.webp`;

  /* ── sound ───────────────────────────────────────── */
  let AC;
  function sfx(kind) {
    if (!S.sound) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const seq = { tap: [[880, .05]], open: [[440, .06], [660, .08]], win: [[523, .09], [784, .09], [1047, .09], [1568, .28]], no: [[220, .12]], swap: [[660, .06], [990, .1]], start: [[392, .07], [523, .07], [659, .07], [784, .2]] }[kind] || [[700, .05]];
      let t = AC.currentTime;
      for (const [f, d] of seq) {
        const o = AC.createOscillator(), g = AC.createGain();
        o.type = kind === 'no' ? 'sawtooth' : 'square'; o.frequency.value = f;
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.06, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); t += d * .85;
      }
    } catch (e) { /* blocked */ }
  }
  function say(text) {
    try { if (!('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = .9; speechSynthesis.speak(u); } catch (e) { }
  }

  /* ── render (lobby) ──────────────────────────────── */
  function segs(cls) {
    return quest().map(id => `<i class="${S.done.includes(id) ? 'on' : id === current() ? 'now' : ''}${cls && id === cls ? ' fill' : ''}"></i>`).join('');
  }
  function renderTop() {
    const k = kid() || S.kids[0];
    $('#starCount').textContent = S.stars;
    $('#lv').textContent = S.lv;
    $('#xpFill').style.width = `${Math.max(6, S.xp / 20 * 100)}%`;
    $('#lvRing').style.strokeDashoffset = 283 * (1 - Math.max(.04, S.xp / 20));
    $('#btnSound use').setAttribute('href', S.sound ? '#i-sound' : '#i-mute');
    $('#pName').textContent = k.name;
    $('#pFace').src = face(k.char); $('#kidBtnImg').src = face(k.char); $('#btnKid').className = `ibtn kidbtn c-${k.char}`;
    $('#pAva').className = `ava c-${k.char}`;
  }
  function renderMine() {
    const q = quest(), cur = current(), n = q.filter(id => S.done.includes(id)).length;
    $('#mineDone').textContent = `${n} DONE`; $('#mineLeft').textContent = `${q.length - n} TO GO`;
    $('#mFill').style.width = `${Math.max(8, n / q.length * 100)}%`; $('#mText').textContent = n === q.length ? 'STICKER WON!' : `${n} / ${q.length}`;
    $('#mreward').classList.toggle('ready', n === q.length);
    $('#mlist').innerHTML = q.map(id => {
      const g = G(id), st = S.done.includes(id) ? 'done' : id === cur ? 'now' : 'next';
      const wk = [0, 1, 2, 3, 4].map(i => `<i class="${i === todayIdx && S.done.includes(id) ? 'on' : ''}"></i>`).join('');
      const ic = st === 'done' ? icon('check') : st === 'now' ? icon('play', 'fill') : icon('lock');
      return `<li class="mrow ${st}" data-mine="${id}" style="--c:${g.color}"><span class="th"><img class="cov" src="${g.img}" alt=""></span><div><b>${g.title}</b><span class="wk">${wk}</span></div><span class="st">${ic}</span></li>`;
    }).join('');
  }
  let shownId = null;
  function renderToday(animate) {
    const cur = current(), today = $('#today');
    const clear = !cur;
    today.classList.toggle('clear', clear);
    const g = cur ? G(cur) : null;
    const hero = $('#tHero'), title = $('#tTitle');
    const nextShown = cur || 'clear';
    if (nextShown !== shownId) {
      hero.src = g ? g.hero : 'assets/icons/trophy.webp';
      hero.classList.toggle('wide', !!g && ['eye-catch', 'croco', 'ring-ding-dong'].includes(g.id));
      title.textContent = g ? g.title : 'All Clear!';
      $('#coreGlow').style.setProperty('--c', g ? g.color : 'var(--gold)');
      if (animate) { [hero, title].forEach(el => { el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); }); }
      shownId = nextShown;
    }
    $('#tChip').innerHTML = clear ? `${icon('check')}TODAY DONE` : `${icon('fire')}TODAY'S GAME`;
    $('#tMeta').innerHTML = g
      ? `<span>${icon(g.players === 2 ? 'two' : 'one')}${g.players}P</span><span>${skillIcons(g)}</span><span>${icon('clock')}${g.mins} min</span>`
      : `<span><img src="assets/icons/star.webp" alt="" style="width:1.4em;height:1.4em">+${quest().length * 10}</span><span>${icon('grid')}FREE PLAY</span>`;
    $('#segs').innerHTML = segs();
    $('#playLabel').textContent = clear ? 'FREE PLAY' : 'PLAY';
  }
  function renderNote() {
    const w = S.newSticker;
    $('#noteImg').src = w ? `assets/words/${w}.webp` : 'assets/icons/gift.webp';
    $('#noteTitle').textContent = w ? 'New sticker!' : 'Sticker gift';
    $('#noteSub').textContent = w ? `${w} · ${S.stickers.length} / ${window.M_WORDS.length}` : `finish ${quest().length} games`;
    $('#note').classList.toggle('seen', !!S.seen);
  }
  function renderPopular() {
    $('#plist').innerHTML = POPULAR.filter(id => !S.off.includes(id)).map(id => {
      const g = G(id);
      return `<li class="prow" data-game="${id}"><span class="pth"><img src="${g.img}" alt=""></span><div><b>${g.title}</b><span class="pm"><span class="${g.players === 2 ? 'two' : ''}">${icon(g.players === 2 ? 'two' : 'one')}</span>${g.players}P ${skillIcons(g)}</span></div><span class="ppill">${icon('play', 'fill')}</span></li>`;
    }).join('');
  }
  function renderRail() {
    const q = quest();
    $('#rail').innerHTML = window.GAMES.map(g => {
      const inQ = q.includes(g.id), done = S.done.includes(g.id);
      const td = inQ ? `<span class="td ${done ? 'ok' : ''}">${done ? icon('check') : icon('fire')}${done ? 'DONE' : 'TODAY'}</span>` : '';
      return `<button class="rcard ${S.off.includes(g.id) ? 'off' : ''}" data-game="${g.id}" style="--c:${g.color}"><span class="cv"><img src="${g.img}" alt="" loading="lazy"></span>${td}<span class="bdg ${g.players === 2 ? 'two' : ''}">${icon(g.players === 2 ? 'two' : 'one')}${g.players}P</span><span class="nm">${g.title}</span></button>`;
    }).join('');
  }
  function render(animate) { renderTop(); renderMine(); renderToday(animate); renderNote(); renderPopular(); renderRail(); }

  /* ── rail tilt ───────────────────────────────────── */
  const rail = $('#rail');
  rail.addEventListener('pointermove', e => {
    const c = e.target.closest('.rcard'); if (!c || e.pointerType === 'touch') return;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    c.style.transform = `rotate(-6deg) rotateX(${(-y * 14).toFixed(1)}deg) rotateY(${(x * 18).toFixed(1)}deg) translateY(calc(var(--u) * -1.2)) scale(1.05)`;
  });
  rail.addEventListener('pointerout', e => { const c = e.target.closest('.rcard'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });
  const railStep = dir => rail.scrollBy({ left: dir * rail.clientWidth * .7, behavior: 'smooth' });
  $('#railPrev').addEventListener('click', () => { sfx('tap'); railStep(-1); });
  $('#railNext').addEventListener('click', () => { sfx('tap'); railStep(1); });

  /* ── player ──────────────────────────────────────── */
  let playing = null, playFrom = null, alertT = 0;
  function startGame(id, from) {
    const g = G(id); if (!g || (S.off.includes(id) && from !== 'parent')) { sfx('no'); return; }
    closeSheet(); playing = id; playFrom = from || null;
    $('#homeLabel').textContent = from === 'parent' ? 'BACK' : 'HOME';
    $('#pThumb').src = g.img; $('#pTitle').textContent = g.title;
    $('#pSegs').innerHTML = from === 'parent' ? '' : quest().map(x => `<i class="${S.done.includes(x) ? 'on' : x === id ? 'now' : ''}"></i>`).join('');
    FullPlay.open(g.url, endGame); sfx('open');      // full screen, no app bar (shared js/fullplay.js)
    clearTimeout(alertT);                  // 놀이 시간 알림 (설정 10·15·20분)
    alertT = setTimeout(() => { if (playing) toast(`${icon('clock')}${S.alertMin} MIN`); }, S.alertMin * 60000);
  }
  function endGame() {
    const id = playing, from = playFrom; playing = null; playFrom = null; clearTimeout(alertT);
    FullPlay.dismiss(); $('#frame').src = 'about:blank'; $('#player').hidden = true;
    if (from === 'parent') { ptab = 'games'; pgame = id; render(); return; }   // parent "바로 해 보기" → back to the lobby (the 2-s lock guards the parent center again); the detail reopens after the gate, no stars
    if (id && quest().includes(id) && !S.done.includes(id)) {
      S.done.push(id); S.stars += 10; S.xp += 4;
      if (S.xp >= 20) { S.xp -= 20; S.lv += 1; }
      if (allDone()) {                     // whole set done → sticker reward lands in the NEW card
        const w = window.M_WORDS.find(x => !S.stickers.includes(x));
        if (w) { S.stickers.push(w); S.newSticker = w; S.seen = false; }
      }
      save(); showBurst(id);
    } else render();
  }

  /* ── neon burst ──────────────────────────────────── */
  let burstT = 0;
  function showBurst(id) {
    const g = G(id);
    $('#bHero').src = g.hero;
    $('#bSegs').innerHTML = segs(id);
    const cols = ['var(--cyan)', 'var(--violet)', 'var(--pink)', 'var(--gold)', 'var(--mint)'];
    let s = '';
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * Math.PI * 2, d = 18 + Math.random() * 26;
      s += `<i style="--sc:${cols[i % cols.length]};--dx:calc(var(--u) * ${(Math.cos(a) * d).toFixed(1)});--dy:calc(var(--u) * ${(Math.sin(a) * d).toFixed(1)});animation-delay:${(Math.random() * .2).toFixed(2)}s"></i>`;
    }
    $('#sparks').innerHTML = s;
    const b = $('#burst'); b.hidden = false; sfx('win');
    clearTimeout(burstT); burstT = setTimeout(hideBurst, 2600);
  }
  function hideBurst() {
    clearTimeout(burstT);
    if ($('#burst').hidden) return;
    $('#burst').hidden = true;
    render(true); sfx('swap');
    if (allDone() && S.newSticker && !S.seen) { const n = $('#note'); n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); toast(`<img src="assets/words/${S.newSticker}.webp" alt="" style="border-radius:8px">New sticker · ${S.newSticker}`); }
  }
  $('#burst').addEventListener('click', hideBurst);

  /* ── login + select player ───────────────────────── */
  let authView = null, authT = 0, pickT = 0, newKidId = null;
  function syncFloorCards() {
    const ring = $('#lring'); if (!ring) return;
    const u = Math.min(innerHeight / 100, innerWidth / 177.78), speed = 10 * u / .65;            // px per second along the floor (= .floor .plane floorrun: 10u per .65 s)
    const plane = ring.parentElement.offsetHeight || innerHeight * .4 * 4.2;   // the plane is 420 % of the 40 %-high floor box (0 while the login is hidden)
    const dur = (plane + 14 * u) / speed, cards = ring.children;
    ring.style.setProperty('--ph', plane + 'px');
    [...cards].forEach((c, i) => { c.style.animationDuration = dur.toFixed(2) + 's'; c.style.animationDelay = (-(i / cards.length) * dur).toFixed(2) + 's'; });
  }
  addEventListener('resize', () => syncFloorCards());
  function renderLoginRow() {
    const ids = ['phonics-run', 'eye-catch', 'magic-block', 'croco', 'toy-catch', 'puzzle', 'phonics-match', 'ring-ding-dong'];
    { const ring = $('#lring');   // game cards lying ON the moving grid floor, riding it toward the viewer at the grid's own speed
      const LANES = [9, 24, 76, 91, 38, 62, 16, 84, 50, 31, 69], N = 22;   // lane = screen x %; the floor plane is 220 % wide (-60 % … 160 %)
      if (ring) ring.innerHTML = Array.from({ length: N }, (_, i) => { const g = window.GAMES[(i * 5) % window.GAMES.length], x = 27.27 + LANES[i % LANES.length] * .4545;
        return `<span class="rc" style="--x:${x.toFixed(2)}%;--c:${g.color};--k:${i}"><span class="rf"><img src="${g.hero}" alt=""><b>${g.title}</b></span></span>`; }).join('');
      syncFloorCards(); }
    { const lr = $('#lrow'); if (lr) lr.innerHTML = ids.map((id, i) => `<span class="lh ${i % 2 ? 'b' : ''}" style="--i:${i};--c:${G(id).color}"><img src="${G(id).hero}" alt=""></span>`).join(''); }   // the login character row was removed (user 2026-12-07)
  }
  function showAuth(view) {
    clearTimeout(authT); sheetName = null; closeSheet();   // plain close: no onboarding side effects
    authView = view;
    const a = $('#auth'); a.classList.remove('out'); a.hidden = false;
    $('#app').classList.add('authing');
    $('#vLogin').hidden = view !== 'login'; $('#vKids').hidden = view !== 'kids';
    if (view === 'kids') renderKids();
    if (view === 'login') { $('#lpw').value = ''; }
  }
  function hideAuth(fade) {
    clearTimeout(authT);
    const a = $('#auth'); authView = null;
    $('#app').classList.remove('authing');
    if (!fade || a.hidden) { a.hidden = true; return; }
    a.classList.add('out');
    authT = setTimeout(() => { a.hidden = true; a.classList.remove('out'); }, 380);
  }
  function doLogin(via) {
    if (authView !== 'login') return;
    $('#lpw').value = '';                  // mock login: the password is never read, stored or logged
    const id = via === 'id' ? $('#lid').value.trim().slice(0, 40) : '';
    S.loggedIn = true; S.kidId = null; S.account = { via, id: id || null }; save();
    sfx('start');
    const v = $('#vLogin'); v.classList.add('go');
    authT = setTimeout(() => { v.classList.remove('go'); showAuth('kids'); }, 420);
  }
  function kidCard(k, i) {
    const p = prog(k), cur = k.id === S.kidId, nw = k.id === newKidId;
    return `<button class="kcard c-${k.char} ${cur ? 'cur' : ''} ${nw ? 'new' : ''}" data-act="kid" data-v="${k.id}" style="--i:${i}" aria-label="${esc(k.name)}">
      ${cur ? `<span class="ktag">${icon('play', 'fill')}NOW</span>` : nw ? `<span class="ktag">NEW</span>` : ''}
      <span class="kring"><i class="kr"></i><span class="kface"><img src="${face(k.char)}" alt=""></span></span>
      <b class="kname">${esc(k.name)}<em> · ${k.age}</em></b>
      <span class="klv"><em>LV ${p.lv}</em><span class="kst"><img src="assets/icons/star.webp" alt="">${p.stars}</span></span>
    </button>`;
  }
  function renderKids() {
    const add = S.kids.length < MAX_KIDS
      ? `<button class="kcard add" data-act="addkid" style="--i:${S.kids.length}" aria-label="Add player"><span class="kring"><i class="kr"></i><span class="kface">${icon('plus')}</span></span><b class="kname">ADD PLAYER</b><span class="klv"><em class="ghost">NEW</em></span></button>` : '';
    $('#kgrid').innerHTML = S.kids.map(kidCard).join('') + add;
    $('#kBack').hidden = !kid();
  }
  function selectKid(id) {
    const k = S.kids.find(x => x.id === id); if (!k) return;
    const cur = kid(); if (cur) save();    // stash the active kid's progress into kids[i].p
    Object.assign(S, clone(Object.assign(FP(), k.p || {})));
    S.kidId = id; save();
  }
  function enterLobby() {
    shownId = null; render(true);
    hideAuth(true);
    if (!S.onboarded) setTimeout(() => { if (!authView && !playing) openOnboard('first', 0); }, 520);
  }
  function pickKid(id, el) {
    if (pickT) return;
    sfx('win'); say(`Hi, ${(S.kids.find(k => k.id === id) || {}).name || ''}!`);
    el.classList.add('pick'); $$('#kgrid .kcard').forEach(c => c !== el && c.classList.add('dim'));
    pickT = setTimeout(() => { pickT = 0; newKidId = null; selectKid(id); enterLobby(); }, 560);
  }
  function ensureSession() {                // screenshot / ?go= hooks jump straight past login
    if (!S.loggedIn) { S.loggedIn = true; S.account = S.account || { via: 'guest', id: null }; }
    if (!kid()) selectKid(S.kids[0].id);
    if (authView) { hideAuth(false); render(false); }
    save();
  }
  function logout() {
    save(); S.loggedIn = false; S.kidId = null; S.account = null; save();
    sfx('swap'); showAuth('login');
  }

  /* ── first-run parent guide (slides) ─────────────── */
  const qMins = () => quest().reduce((a, id) => a + G(id).mins, 0);
  const STEPS = [
    { t: '아이를 골라요', ic: 'busts', vis: visPlayers,
      d: () => `로그인하면 SELECT PLAYER가 나와요. 아이 카드를 누르면 시작하고, 아이마다 기록이 따로 남아요. 로비 왼쪽 위 프로필을 누르면 아이를 바꿀 수 있어요.` },
    { t: 'TODAY\'S GAME → PLAY', ic: 'joystick', vis: visToday,
      d: () => `가운데 큰 카드가 오늘 할 게임이에요. PLAY를 누르면 바로 시작해요. 하루 ${quest().length}판(약 ${qMins()}분)을 순서대로 끝내면 스티커를 받아요.` },
    { t: 'POPULAR · ALL GAMES', ic: 'star', vis: visMore,
      d: () => '더 놀고 싶으면 오른쪽 POPULAR나 아래 ALL GAMES에서 골라요. 2P 표시는 둘이 함께 하는 게임이에요. 부모님이 상대가 되어 주세요.' },
    { t: '마이크를 허용해 주세요', ic: 'mic', vis: visMic,
      d: () => '말하기 게임은 처음 한 번 마이크 권한을 물어요. 허용해야 아이 발음을 확인할 수 있어요.' },
    { t: 'Parents는 2초 꾹', ic: 'lock', vis: visLock,
      d: () => '오른쪽 위 Parents를 누르고 자물쇠를 2초 동안 꾹 눌러야 부모님 화면이 열려요. 설정·게임 설명·자주 묻는 질문이 여기 있어요.' },
  ];
  const ring = (c, inner) => `<span class="oring c-${c}"><span class="oface">${inner || `<img src="${face(c)}" alt="">`}</span></span>`;
  function visPlayers() {
    const ks = S.kids.slice(0, 2);
    return `<div class="ov ov-players"><b class="otag">SELECT PLAYER</b><div class="ocards">
      ${ks.map((k, i) => `<span class="ocard ${i === 0 ? 'hot' : ''}">${ring(k.char)}<b>${esc(k.name)}</b><small>LV ${prog(k).lv}</small>${i === 0 ? '<i class="tap"></i>' : ''}</span>`).join('')}
      <span class="ocard add">${ring('add', icon('plus'))}<b>ADD</b><small>&nbsp;</small></span></div></div>`;
  }
  function visToday() {
    const g = G(current() || quest()[0] || 'puzzle');
    const rows = quest().slice(0, 3).map(id => `<span class="orow ${S.done.includes(id) ? 'done' : id === current() ? 'now' : ''}"><img src="${G(id).img}" alt=""><i></i></span>`).join('');
    return `<div class="ov ov-today"><span class="omine"><b class="ohd">MY GAMES</b>${rows}</span>
      <span class="ohero"><i class="oglow"></i><i class="oringc"></i><img class="oh" src="${g.hero}" alt="">
        <span class="ochip">${icon('fire')}TODAY'S GAME</span><b class="otitle">${g.title}</b>
        <span class="oplay"><span class="pc">${icon('play', 'fill')}</span>PLAY<i class="tap"></i></span></span></div>`;
  }
  function visMore() {
    const pop = ['croco', 'eye-catch', 'magic-block'].map(id => `<span class="oprow"><img src="${G(id).img}" alt=""><b>${G(id).title}</b><em>${icon('play', 'fill')}</em></span>`).join('');
    const cards = ['phonics-run', 'eye-catch', 'toy-catch', 'croco'].map((id, i) => `<span class="orc ${i === 1 ? 'hot' : ''}"><img src="${G(id).img}" alt=""><em class="${G(id).players === 2 ? 'two' : ''}">${icon(G(id).players === 2 ? 'two' : 'one')}${G(id).players}P</em>${i === 1 ? '<i class="tap"></i>' : ''}</span>`).join('');
    const g = G(current() || quest()[0] || 'puzzle');
    return `<div class="ov ov-more"><span class="otop"><span class="oghost"><img src="${g.hero}" alt=""><b>${icon('fire')}TODAY</b></span><span class="opop"><b class="ohd">POPULAR</b>${pop}</span></span><span class="orail"><b class="ohd">${icon('grid')}ALL GAMES</b><span class="orcs">${cards}</span></span></div>`;
  }
  function visMic() {
    const mics = window.GAMES.filter(g => (GUIDE.games[g.id] || {}).mic).slice(0, 4).map(g => `<img src="${g.img}" alt="">`).join('');
    return `<div class="ov ov-mic"><span class="omic"><i class="wave"></i><i class="wave w2"></i><i class="wave w3"></i><img src="assets/icons/mic.webp" alt=""></span>
      <span class="operm"><span class="oq">${icon('mic')}<b>마이크를 사용할까요?</b></span><span class="obtns"><em>안 함</em><em class="ok">허용<i class="tap"></i></em></span><span class="othumbs">${mics}</span></span></div>`;
  }
  function visLock() {
    return `<div class="ov ov-lock"><span class="obar"><span class="ostar"><img src="assets/icons/star.webp" alt="">120</span><span class="olock">${icon('lock')}Parents<i class="tap"></i></span></span>
      <span class="ohold"><svg class="hr" viewBox="0 0 104 104"><circle class="bg2" cx="52" cy="52" r="48"/><circle class="fg" cx="52" cy="52" r="48"/></svg>${icon('lock')}<b>2s</b></span></div>`;
  }
  let obIdx = 0, obFrom = 'first';
  function openOnboard(from, i) { obFrom = from; obIdx = Math.max(0, Math.min(STEPS.length - 1, i || 0)); openSheet('onboard'); }
  function obGo(i) {
    if (i >= STEPS.length) { finishOnboard(); return; }
    obIdx = Math.max(0, i); sfx('tap');
    $('#sheetBody').innerHTML = SHEETS.onboard.html();
  }
  function finishOnboard() {
    S.onboarded = true; save();
    const back = obFrom === 'guide';
    sheetName = null; closeSheet();
    if (back) { ptab = 'guide'; pgame = null; openSheet('panel'); } else { sfx('win'); }
  }

  /* ── parent center (tabs) ─────────────────────────── */
  let ptab = 'settings', pgame = null;
  const TABS = [['settings', 'sliders', '설정'], ['guide', 'book', '사용 가이드'], ['games', 'pad', '게임 설명'], ['faq', 'help', '자주 묻는 질문']];
  const ACCT = { id: ['one', '아이디로 로그인'], kakao: ['kakao', '카카오 계정'], apple: ['apple', 'Apple 계정'], guest: ['compass', '둘러보기 중'] };
  function tabSettings() {
    const k = kid() || S.kids[0], q = quest(), n = q.filter(id => S.done.includes(id)).length;
    const days = ['월', '화', '수', '목', '금'].map((d, i) => {
      const t = i === todayIdx;
      return `<div class="day ${t ? 'today' : ''}"><b>${d}</b><span class="dd">${t ? n : '–'}</span><small>${t ? `/ ${q.length}` : ''}</small></div>`;
    }).join('');
    const lv = S.lv;
    const gauges = [['ear', '첫소리 듣기', Math.min(92, 42 + lv * 12)], ['mic', '단어 말하기', Math.min(88, 28 + lv * 11)], ['layers', '글자 알기', Math.min(84, 22 + lv * 10)]]
      .map(([ic, l, v]) => `<div class="gauge"><span>${icon(ic)}${l}</span><div class="gt"><i style="width:${v}%"></i></div><b>${v}</b></div>`).join('');
    const kids = S.kids.map(x => {
      const p = prog(x), cur = x.id === S.kidId;
      return `<div class="krow c-${x.char} ${cur ? 'cur' : ''}"><span class="pface"><img src="${face(x.char)}" alt=""></span>
        <span class="kt"><b>${esc(x.name)}<em>${x.age}세</em></b><small>LV ${p.lv} · 별 ${p.stars}개</small></span>
        ${cur ? '<span class="now">지금</span>' : ''}<button class="sqbtn" data-act="editkid" data-v="${x.id}" aria-label="${esc(x.name)} 수정">${icon('pencil')}</button></div>`;
    }).join('');
    const ac = S.account || { via: 'guest' }, [aic, alabel] = ACCT[ac.via] || ACCT.guest;
    return `<div class="phead"><h4 class="ptitle">${icon('sliders')}설정</h4></div>
      <div class="pgrid"><div class="pcol">
        <div class="psec"><h4>${icon('two')}아이 프로필<small>${S.kids.length}명</small></h4><div class="klist">${kids}</div>
          ${S.kids.length < MAX_KIDS ? `<button class="addrow" data-act="addkid">${icon('plus')}아이 추가</button>` : ''}</div>
        <div class="psec"><h4>${icon('cal')}이번 주<small>${esc(k.name)} · 오늘 ${n}/${q.length}</small></h4><div class="days5">${days}</div></div>
        <div class="psec"><h4>${icon('chart')}소리 실력<small>${esc(k.name)} · 항목마다 0–100 · 샘플</small></h4>${gauges}</div>
        <div class="psec acct"><span class="aic">${icon(aic)}</span><span class="kt"><b>${alabel}</b><small>${ac.id ? esc(ac.id) : ac.via === 'guest' ? '기록은 이 기기에만 남아요' : '간편 로그인'}</small></span>
          <button class="nbtn" data-act="logout">${icon(ac.via === 'guest' ? 'enter' : 'logout')}${ac.via === 'guest' ? '로그인하기' : '로그아웃'}</button></div>
      </div><div class="pcol">
        <div class="psec"><h4>${icon('layers')}하루 놀이 수</h4><div class="chips3">${[2, 3, 4].map(x => `<button class="${S.perDay === x ? 'on' : ''}" data-per="${x}">${x}개</button>`).join('')}</div></div>
        <div class="psec"><h4>${icon('clock')}놀이 시간 알림</h4><div class="chips3">${[10, 15, 20].map(x => `<button class="${S.alertMin === x ? 'on' : ''}" data-act="alert" data-v="${x}">${x}분</button>`).join('')}</div></div>
        <div class="psec"><h4>${icon('pad')}게임 켜기·끄기<small>${window.GAMES.length - S.off.length}개 켜짐</small></h4><div class="glist">${window.GAMES.map(g => `<div class="gl ${S.off.includes(g.id) ? 'off' : ''}"><img src="${g.img}" alt=""><div><b>${g.title}</b><small>${g.ko} · ${g.players}인${q.includes(g.id) ? ' · 오늘' : ''}</small></div><button class="tgl ${S.off.includes(g.id) ? '' : 'on'}" data-toggle="${g.id}" aria-label="${g.ko}"></button></div>`).join('')}</div></div>
      </div></div>`;
  }
  function tabGuide() {
    const steps = STEPS.map((s, i) => `<li><button class="step" data-act="replay" data-v="${i}"><span class="sn">${i + 1}</span><span class="si"><img src="assets/icons/${s.ic}.webp" alt=""></span><span class="kt"><b>${s.t}</b><small>${s.d()}</small></span>${icon('next')}</button></li>`).join('');
    const two = window.GAMES.filter(g => g.players === 2);
    return `<div class="phead"><h4 class="ptitle">${icon('book')}사용 가이드</h4><button class="gpill sm" data-act="replay" data-v="0">${icon('play', 'fill')}슬라이드로 다시 보기</button></div>
      <ol class="steps">${steps}</ol>
      <div class="psec duo"><h4>${icon('two')}둘이 하는 게임<small>${two.length}개 · 한 기기에서 번갈아</small></h4>
        <div class="duos">${two.map(g => `<button class="duo1" data-act="pgame" data-v="${g.id}"><img src="${g.img}" alt=""><span class="kt"><b>${g.title}</b><small>${g.ko}</small></span>${icon('next')}</button>`).join('')}</div></div>`;
  }
  function tabGames() {
    if (pgame && G(pgame)) return gameDetail(pgame);
    return `<div class="phead"><h4 class="ptitle">${icon('pad')}게임 설명</h4><small class="pcount">${window.GAMES.length}개</small></div>
      <div class="ggrid">${window.GAMES.map(g => {
        const gd = GUIDE.games[g.id] || {};
        return `<button class="gcard" data-act="pgame" data-v="${g.id}" style="--c:${g.color}"><span class="gcv"><img class="cv" src="${g.img}" alt="" loading="lazy"></span>
          <span class="gtx"><b>${g.title}</b><small>${g.ko}</small></span>
          <span class="gchips"><em class="${g.players === 2 ? 'two' : ''}">${icon(g.players === 2 ? 'two' : 'one')}${g.players}인</em><em>${icon(gd.mic ? 'mic' : 'nomic')}${gd.mic ? '말하기' : '듣기만'}</em><em>${icon('clock')}${g.mins}분</em></span></button>`;
      }).join('')}</div>`;
  }
  function gameDetail(id) {
    const g = G(id), gd = GUIDE.games[id] || { how: [] };
    return `<div class="phead"><button class="backbtn" data-act="pgames">${icon('back')}게임 목록</button></div>
      <div class="gdetail" style="--c:${g.color}">
        <div class="gshow">
          <div class="gstage"><i class="gring"></i><img class="gh" src="${g.hero}" alt=""><img class="glogo" src="${g.logo}" alt="${g.title}"><img class="gthumb" src="${g.img}" alt=""></div>
          <h3><b>${g.title}</b><small>${g.ko}</small></h3>
          <div class="gchips big"><em class="${g.players === 2 ? 'two' : ''}">${icon(g.players === 2 ? 'two' : 'one')}${g.players}인${g.players === 2 ? ' · 함께' : ''}</em><em>${icon('clock')}${gd.time || `${g.mins}분`}</em><em class="${gd.mic ? 'mic' : 'off'}">${icon(gd.mic ? 'mic' : 'nomic')}마이크 ${gd.mic ? '필요' : '없음'}</em></div>
          <button class="gpill" data-act="try" data-v="${id}">${icon('play', 'fill')}바로 해 보기</button>
        </div>
        <div class="ginfo">
          <div class="psec"><h4>${icon('target')}배우는 것</h4><p>${gd.learn || g.tagline}</p></div>
          <div class="psec"><h4>${icon('pad')}이렇게 놀아요</h4><ol class="how">${gd.how.map((h, i) => `<li><span class="sn">${i + 1}</span><p>${h}</p></li>`).join('')}</ol></div>
          ${gd.tip ? `<div class="psec tip"><h4>${icon('bulb')}부모님 팁</h4><p>${gd.tip}</p></div>` : ''}
        </div>
      </div>`;
  }
  function tabFaq() {
    const fmt = a => esc(a).replace(/\(([^()]*자리)\)/, '<span class="ph">($1)</span>');
    return `<div class="phead"><h4 class="ptitle">${icon('help')}자주 묻는 질문</h4><small class="pcount">${GUIDE.faq.length}개</small></div>
      <div class="faq">${GUIDE.faq.map((f, i) => `<details class="fq" name="faq"${i === 0 ? ' open' : ''}><summary><span class="qn">Q</span><b>${esc(f.q)}</b>${icon('chev')}</summary><div class="fa"><span class="qn a">A</span><p>${fmt(f.a)}</p></div></details>`).join('')}</div>`;
  }
  function panelHTML() {
    const k = kid() || S.kids[0];
    const body = { settings: tabSettings, guide: tabGuide, games: tabGames, faq: tabFaq }[ptab] || tabSettings;
    return `<aside class="pside">
        <h3 class="sh-title ko">부모님 <span class="tag">PARENTS</span></h3>
        <button class="pkid c-${k.char}" data-act="switch"><span class="pface"><img src="${face(k.char)}" alt=""></span><span class="kt"><b>${esc(k.name)}</b><small>${k.age}세 · LV ${S.lv}</small></span>${icon('swap')}</button>
        <nav class="ptabs">${TABS.map(([id, ic, l]) => `<button class="ptab ${ptab === id ? 'on' : ''}" data-act="tab" data-v="${id}">${icon(ic)}<span>${l}</span></button>`).join('')}</nav>
      </aside><div class="pmain" id="pmain"><div class="pin ${ptab}">${body()}</div></div>`;
  }
  function renderPanel(keep) {
    if (sheetName !== 'panel') { openSheet('panel'); return; }
    const m = $('#pmain'), st = keep && m ? m.scrollTop : 0;
    $('#sheetBody').innerHTML = panelHTML();
    if (keep) { $('#pmain').scrollTop = st; $('#pmain .pin').classList.add('still'); }
  }

  /* ── kid profile sheet (add / edit) ──────────────── */
  let kf = null;
  function openKidSheet(mode, id, from) {
    const k = id && S.kids.find(x => x.id === id);
    const used = S.kids.map(x => x.char);
    kf = { mode: k ? 'edit' : 'add', id: k ? k.id : null, from, del: false,
      name: k ? k.name : '', age: k ? k.age : 5, char: k ? k.char : (CHARS.find(c => !used.includes(c)) || 'nunu') };
    openSheet('kid');
  }
  function kidSheetHTML() {
    const edit = kf.mode === 'edit';
    return `<h3 class="sh-title ko">${edit ? '아이 프로필 수정' : '아이 프로필 만들기'} <span class="tag">${edit ? 'PLAYER' : 'NEW PLAYER'}</span></h3>
      <div class="kform">
        <div class="kprev c-${kf.char}" id="kPrev"><span class="kring"><i class="kr"></i><span class="kface"><img id="kpImg" src="${face(kf.char)}" alt=""></span></span>
          <b class="kname" id="kpName">${esc(kf.name.trim() || CHAR_NAME[kf.char])}</b><span class="klv"><em>LV ${edit ? prog(S.kids.find(x => x.id === kf.id)).lv : 1}</em><em class="ghost" id="kpAge">${kf.age}세</em></span></div>
        <div class="kfields">
          <label class="fld"><span>이름</span><span class="inp"><svg class="ic"><use href="#i-one"/></svg><input id="kName" type="text" maxlength="8" autocomplete="off" spellcheck="false" placeholder="예: Sora" value="${esc(kf.name)}"></span></label>
          <div class="fld"><span>나이</span><div class="chips3" id="kAges">${[5, 6, 7].map(a => `<button class="${a === kf.age ? 'on' : ''}" data-act="kage" data-v="${a}">${a}세</button>`).join('')}</div></div>
          <div class="fld"><span>캐릭터 고르기</span><div class="kchars" id="kChars">${CHARS.map(c => `<button class="kch c-${c} ${c === kf.char ? 'on' : ''}" data-act="kchar" data-v="${c}" aria-label="${CHAR_NAME[c]}"><span class="kface"><img src="${face(c)}" alt=""></span><b>${CHAR_NAME[c]}</b></button>`).join('')}</div></div>
          <div class="kact">${edit && S.kids.length > 1 ? `<button class="nbtn" id="kDel" data-act="kdel">${icon('trash')}삭제</button>` : ''}<button class="gpill" data-act="ksave">${icon('check')}${edit ? '저장' : '만들기'}</button></div>
        </div>
      </div>`;
  }
  function kidSheetAfter() {
    const n = $('#kName');
    n.addEventListener('input', () => { kf.name = n.value; $('#kpName').textContent = n.value.trim() || CHAR_NAME[kf.char]; });
    n.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); saveKid(); } });
  }
  function saveKid() {
    const name = (kf.name.trim() || CHAR_NAME[kf.char]).slice(0, 8);
    if (kf.mode === 'add') {
      if (S.kids.length >= MAX_KIDS) { sfx('no'); return; }
      const k = { id: 'k' + Date.now().toString(36), name, age: kf.age, char: kf.char, p: FP() };
      S.kids.push(k); newKidId = k.id;
    } else {
      const k = S.kids.find(x => x.id === kf.id); if (k) Object.assign(k, { name, age: kf.age, char: kf.char });
    }
    save(); sfx('win');
    const from = kf.from; kf = null; closeSheet();
    renderTop();
    if (from === 'parent') { ptab = 'settings'; openSheet('panel'); } else if (authView === 'kids') renderKids();
  }
  function deleteKid(el) {
    if (!kf.del) { kf.del = true; el.classList.add('warn'); el.innerHTML = `${icon('trash')}한 번 더 누르면 삭제`; sfx('no'); return; }
    const id = kf.id, wasCur = id === S.kidId;
    S.kids = S.kids.filter(x => x.id !== id);
    if (wasCur) { S.kidId = null; selectKid(S.kids[0].id); render(false); }
    save(); const from = kf.from; kf = null; closeSheet(); renderTop();
    toast(`${icon('trash')}삭제했어요`);
    if (from === 'parent') { ptab = 'settings'; openSheet('panel'); } else if (authView === 'kids') renderKids();
  }

  /* ── sheets ──────────────────────────────────────── */
  let sheetName = null;
  function openSheet(name) {
    if (name === 'parent') name = 'panel';
    const P = SHEETS[name]; if (!P) return;
    const same = sheetName === name;
    sheetName = name;
    $('#sheet').className = 'sheet ' + (P.cls || '');
    $('#sheetBody').innerHTML = P.html();
    $('#scrim').hidden = false; $('#modal').hidden = false;
    P.after && P.after(); if (!same) sfx('open');
  }
  function closeSheet() {
    const was = sheetName;
    $('#scrim').hidden = true; $('#modal').hidden = true; sheetName = null;
    if (was === 'onboard') { S.onboarded = true; save(); if (obFrom === 'guide') { ptab = 'guide'; pgame = null; openSheet('panel'); } }
  }
  const SHEETS = {
    gate: {
      cls: 'narrow',
      html: () => `<h3 class="sh-title">${icon('lock')}PARENTS</h3><div class="gate"><button class="hold" id="hold" aria-label="Hold">
        <svg class="ringp" viewBox="0 0 104 104"><circle class="bg2" cx="52" cy="52" r="48"/><circle class="fg" id="holdRing" cx="52" cy="52" r="48"/></svg>${icon('lock')}</button>
        <p>2초 동안 꾹 눌러 주세요</p></div>`,
      after: holdGate,
    },
    panel: { cls: 'panel', html: panelHTML },
    kid: { cls: 'kidsheet', html: kidSheetHTML, after: kidSheetAfter },
    onboard: {
      cls: 'onboard',
      html: () => {
        const s = STEPS[obIdx], last = obIdx === STEPS.length - 1, pad = n => String(n).padStart(2, '0');
        return `<div class="obhead"><span class="tag">PARENT GUIDE</span><b>${obFrom === 'guide' ? '사용 가이드' : '처음 오셨네요! 이렇게 놀아요'}</b></div>
          <div class="ob" style="--k:${obIdx}">
            <div class="ostage">${s.vis()}</div>
            <div class="otext"><span class="onum">${pad(obIdx + 1)}<i> / ${pad(STEPS.length)}</i></span><h3>${s.t}</h3><p>${s.d()}</p></div>
          </div>
          <div class="ofoot">
            <button class="obskip" data-act="ob-skip">${icon('skip')}건너뛰기</button>
            <div class="odots">${STEPS.map((x, i) => `<button class="${i === obIdx ? 'on' : ''}" data-act="ob-dot" data-v="${i}" aria-label="${i + 1}"><i></i></button>`).join('')}</div>
            <button class="gpill" data-act="ob-next">${last ? `${icon('check')}${obFrom === 'guide' ? '다 봤어요' : '시작하기'}` : `다음${icon('next')}`}</button>
          </div>`;
      },
    },
    stickers: {
      html: () => `<h3 class="sh-title">${icon('grid')}STICKERS <span class="tag">${S.stickers.length} / ${window.M_WORDS.length}</span></h3>
        <div class="sgrid">${window.M_WORDS.map((w, i) => S.stickers.includes(w)
          ? `<div class="slot got" style="--r:${(i * 37 % 7) - 3}deg"><img src="assets/words/${w}.webp" alt=""><b>${w}</b>${w === S.newSticker ? '<span class="nw">NEW</span>' : ''}</div>`
          : `<div class="slot empty"><img src="assets/words/${w}.webp" alt=""></div>`).join('')}</div>`,
      after: () => { S.seen = true; save(); renderNote(); },
    },
  };
  function holdGate() {
    const btn = $('#hold'), ring = $('#holdRing'), L = 302; let t0 = 0, raf = 0;
    const stop = () => { cancelAnimationFrame(raf); t0 = 0; ring.style.transition = 'stroke-dashoffset .25s'; ring.style.strokeDashoffset = L; };
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / 2000);
      ring.style.strokeDashoffset = L * (1 - p);
      if (p >= 1) { t0 = 0; sfx('win'); pgame = null; openSheet('panel'); return; }
      raf = requestAnimationFrame(tick);
    };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); ring.style.transition = 'none'; t0 = performance.now(); sfx('tap'); tick(); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, () => { if (t0) stop(); }));
  }

  function toast(html) { const t = $('#toast'); t.innerHTML = html; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2000); }
  function flashRail() { const rb = $('.railbox'); rb.classList.remove('flash'); void rb.offsetWidth; rb.classList.add('flash'); rail.scrollTo({ left: 0, behavior: 'smooth' }); }

  /* ── events (delegated; no data-* on <body>/<html>) ── */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-game],[data-mine],[data-per],[data-toggle]');
    if (!el) return;
    if (el.dataset.game) { startGame(el.dataset.game); return; }
    if (el.dataset.mine) {
      const id = el.dataset.mine;
      if (el.classList.contains('next')) { sfx('no'); el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], 240); return; }
      startGame(id); return;
    }
    if (el.dataset.per) { S.perDay = +el.dataset.per; save(); render(); renderPanel(true); sfx('tap'); return; }
    if (el.dataset.toggle) { const id = el.dataset.toggle, i = S.off.indexOf(id); i >= 0 ? S.off.splice(i, 1) : S.off.push(id); save(); render(); renderPanel(true); sfx('tap'); }
  });
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const v = el.dataset.v;
    switch (el.dataset.act) {
      case 'login': doLogin(v); break;
      case 'kid': pickKid(v, el); break;
      case 'kback': if (kid()) { sfx('tap'); enterLobby(); } break;
      case 'addkid': openKidSheet('add', null, authView === 'kids' ? 'kids' : 'parent'); break;
      case 'editkid': openKidSheet('edit', v, 'parent'); break;
      case 'kage': kf.age = +v; $$('#kAges button').forEach(b => b.classList.toggle('on', b === el)); $('#kpAge').textContent = `${v}세`; sfx('tap'); break;
      case 'kchar':
        kf.char = v; $$('#kChars .kch').forEach(b => b.classList.toggle('on', b === el));
        $('#kPrev').className = `kprev c-${v}`; $('#kpImg').src = face(v);
        if (!kf.name.trim()) $('#kpName').textContent = CHAR_NAME[v];
        sfx('tap'); break;
      case 'ksave': saveKid(); break;
      case 'kdel': deleteKid(el); break;
      case 'switch': sfx('tap'); showAuth('kids'); break;
      case 'tab': ptab = v; pgame = null; sfx('tap'); renderPanel(false); break;
      case 'pgame': ptab = 'games'; pgame = v; sfx('tap'); renderPanel(false); break;
      case 'pgames': pgame = null; sfx('tap'); renderPanel(false); break;
      case 'try': startGame(v, 'parent'); break;
      case 'alert': S.alertMin = +v; save(); sfx('tap'); renderPanel(true); break;
      case 'logout': logout(); break;
      case 'replay': openOnboard('guide', +v || 0); break;
      case 'ob-next': obGo(obIdx + 1); break;
      case 'ob-dot': obGo(+v); break;
      case 'ob-skip': finishOnboard(); break;
    }
  });
  $('#loginForm').addEventListener('submit', e => { e.preventDefault(); doLogin('id'); });
  function onPlay() { const c = current(); if (c) startGame(c); else { sfx('swap'); flashRail(); } }
  $('#btnPlay').addEventListener('click', onPlay);
  $('#btnHear').addEventListener('click', () => { const c = current(); say(c ? G(c).title : 'All clear! Free play!'); sfx('tap'); });
  $('#btnMore').addEventListener('click', () => { sfx('tap'); flashRail(); });
  $('#btnSeeAll').addEventListener('click', () => { sfx('tap'); flashRail(); });
  $('#note').addEventListener('click', () => openSheet('stickers'));
  $('#mreward').addEventListener('click', () => openSheet('stickers'));
  $('#btnLock').addEventListener('click', () => openSheet('gate'));
  $('#btnProfile').addEventListener('click', () => { sfx('tap'); showAuth('kids'); });
  $('#btnKid').addEventListener('click', () => { sfx('tap'); showAuth('kids'); });
  $('#btnSound').addEventListener('click', () => { S.sound = !S.sound; save(); renderTop(); sfx('tap'); });
  $('#btnClose').addEventListener('click', closeSheet);
  $('#scrim').addEventListener('click', closeSheet);
  $('#btnHome').addEventListener('click', endGame);
  document.addEventListener('keydown', e => {
    if (sheetName === 'onboard' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { obGo(obIdx + (e.key === 'ArrowRight' ? 1 : -1)); return; }
    if (e.key !== 'Escape') return;
    if (!$('#player').hidden) endGame(); else if (!$('#burst').hidden) hideBurst(); else if (sheetName) closeSheet(); else if (authView === 'kids' && kid()) enterLobby();
  });

  /* ── boot + screenshot hooks ─────────────────────── */
  renderLoginRow();
  if (S.kidId && !kid()) S.kidId = null;
  render(false);
  if (qs.has('login') || !S.loggedIn) showAuth('login');
  else if (!kid()) showAuth('kids');
  else { $('#app').classList.remove('authing'); if (!S.onboarded && !qs.get('go')) setTimeout(() => openOnboard('first', 0), 400); }

  const PTAB = { parent: 'settings', 'parent-settings': 'settings', 'parent-guide': 'guide', 'parent-games': 'games', 'parent-faq': 'faq' };
  function go(name, arg) {
    name = String(name || '');
    if (name === 'login') { showAuth('login'); return; }
    if (name === 'kids') { showAuth('kids'); return; }
    if (name === 'addkid') { showAuth('kids'); openKidSheet('add', null, 'kids'); return; }
    if (name === 'editkid') { ensureSession(); openKidSheet('edit', arg || S.kidId, 'parent'); return; }
    ensureSession();
    if (name === 'onboard') { openOnboard('first', +arg || 0); return; }
    if (PTAB[name]) { ptab = PTAB[name]; pgame = null; closeSheet(); openSheet('panel'); return; }
    if (name.startsWith('parent-game')) { ptab = 'games'; pgame = arg || name.slice(11).replace(/^[:\-_]/, '') || 'croco'; closeSheet(); openSheet('panel'); return; }
    if (name === 'home') { closeSheet(); hideBurst(); return; }
    if (name === 'player') { startGame(arg || current() || 'croco'); return; }
    if (name === 'burst') { showBurst(arg || current() || 'puzzle'); clearTimeout(burstT); return; }
    if (name === 'clear') { S.done = quest().slice(); const w = window.M_WORDS.find(x => !S.stickers.includes(x)); if (w) { S.stickers.push(w); S.newSticker = w; S.seen = false; } save(); render(true); return; }
    if (name === 'rail') { rail.scrollTo({ left: rail.scrollWidth, behavior: 'auto' }); return; }
    openSheet(name);
  }
  window.go = go;
  window.demo = {
    finish() { const c = current(); if (c) { playing = c; endGame(); } },
    reset() { Object.assign(S, FP()); save(); render(true); },
  };
  if (qs.get('go')) setTimeout(() => go(qs.get('go'), qs.get('arg')), 60);
})();
