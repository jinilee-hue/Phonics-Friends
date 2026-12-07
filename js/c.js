/* Phonics Home — 시안 C "Glass Playlist". Music-app metaphor: today's 3 one-player games = "Today's Mix".
   Now Playing (prev / play / next), Today's Pick carousel, Categories → Explore filters, Recently Played, Stickers.
   Login (mock — nothing typed is stored) → Who's playing? (kids, each with own progress) → first-run parent guide → Home.
   Parent center (behind 2-s hold): 설정 · 사용 가이드 · 게임 설명 · 자주 묻는 질문 (copy from js/guide.js).
   State: localStorage 'phonics-home.glass' · URL ?reset (also logs out) · ?login · window.go(screen, arg) for screenshots. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const G = id => window.GAME(id);

  /* ── state ─────────────────────────────────────────── */
  const KEY = 'phonics-home.glass';
  const MIXPOOL = ['toy-catch', 'puzzle', 'phonics-run', 'phonics-match'];
  const PICKS = ['croco', 'phonics-match', 'ring-ding-dong'];
  const qs = new URLSearchParams(location.search);
  const PG = window.PARENT_GUIDE;
  /* two fictional sample kids; each kid keeps its own progress (PF fields) in S.prog[kidId] */
  const KIDS0 = [{ id: 'sora', name: 'Sora', age: 5, ch: 'nunu' }, { id: 'jun', name: 'Jun', age: 7, ch: 'tata' }];
  const CHARS = ['bobo', 'tata', 'nunu'];
  const PF = ['done', 'cur', 'fav', 'recent', 'stickers', 'newSticker'];
  const BLANK = { done: [], cur: 0, fav: [], recent: [], stickers: [], newSticker: null };
  const JUN = { done: ['toy-catch', 'puzzle'], cur: 2, fav: ['croco'], newSticker: null,
    recent: [{ id: 'puzzle', when: 'Today' }, { id: 'toy-catch', when: 'Today' }, { id: 'magic-block', when: 'Yesterday' }, { id: 'word-mashup', when: 'Thu' }],
    stickers: ['monkey', 'mouse', 'map', 'moon', 'milk', 'mop', 'man'] };
  const DEMO = {
    done: ['toy-catch'], cur: 1, fav: ['phonics-match'],
    recent: [{ id: 'toy-catch', when: 'Today' }, { id: 'phonics-match', when: 'Yesterday' }, { id: 'croco', when: 'Yesterday' }, { id: 'eye-catch', when: 'Fri' }],
    stickers: ['monkey', 'mouse', 'map', 'moon'], newSticker: null, perDay: 3, alert: 15, off: [], sfx: true,
    loggedIn: false, via: null, kids: KIDS0, kidId: null, onboarded: false, prog: { jun: JUN },
  };
  const FRESH = { ...DEMO, ...BLANK, prog: {} };
  let S;
  try { S = qs.has('reset') ? null : JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  S = JSON.parse(JSON.stringify(Object.assign({}, qs.has('reset') ? FRESH : DEMO, S || {})));
  if (!Array.isArray(S.kids) || !S.kids.length) S.kids = JSON.parse(JSON.stringify(KIDS0));
  if (!S.kids.some(k => k.id === S.kidId)) S.kidId = null;
  const snap = () => JSON.parse(JSON.stringify(Object.fromEntries(PF.map(k => [k, S[k]]))));
  /* no kid chosen yet → the progress on top level belongs to the first kid (demo / fresh / older saves) */
  if (!S.kidId && !S.prog[S.kids[0].id]) S.prog[S.kids[0].id] = snap();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } };
  const kid = () => S.kids.find(k => k.id === S.kidId) || S.kids[0];
  const face = ch => `assets/chars/${ch}-face.webp`;
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const mix = () => MIXPOOL.filter(id => !S.off.includes(id)).slice(0, S.perDay);
  const nDone = () => mix().filter(id => S.done.includes(id)).length;
  const allDone = () => mix().every(id => S.done.includes(id));
  if (S.cur >= mix().length) S.cur = 0;
  let showClear = false, tab = 'home', unlocked = false, pickIdx = 0, playing = null;
  let authOn = null, ptab = 'settings', pgame = null, faqOpen = 0, delArm = null, ak = null, ob = { i: 0, mode: 'first' };

  const CATS = [
    { k: 'listen', label: 'Listen', icon: 'f-ear', c: 'var(--orb2)', test: g => g.skills.includes('listen') },
    { k: 'speak', label: 'Speak', icon: 'f-mic', c: 'var(--orb1)', test: g => g.skills.includes('speak') },
    { k: 'together', label: 'Together', icon: 'f-two', c: 'var(--mint)', test: g => g.players === 2 },
    { k: 'words', label: 'Words', icon: 'f-abc', c: 'var(--orb4)', test: g => g.sounds.some(s => s.length === 1) },
    { k: 'grammar', label: 'Grammar', icon: 'f-puzzle', c: 'var(--orb3)', test: g => g.sounds.some(s => s.length > 1) },
  ];
  const ic = (id, cls = '') => `<svg class="ic ${cls}"><use href="#${id}"/></svg>`;
  const meta = g => g.skills.map(s => `<span>${ic(s === 'listen' ? 'f-ear' : 'f-mic')}</span>`).join('') + `<span>${ic('f-clock')}${g.mins} min</span>` + (g.players === 2 ? `<span>${ic('f-two')}2P</span>` : '');

  /* ── sound ─────────────────────────────────────────── */
  let AC;
  function sfx(kind) {
    if (!S.sfx) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const seq = { tap: [[880, .05]], soft: [[660, .06], [990, .08]], win: [[659, .09], [784, .09], [988, .09], [1319, .24]], no: [[300, .1]] }[kind] || [[700, .05]];
      let t = AC.currentTime;
      for (const [f, d] of seq) {
        const o = AC.createOscillator(), g = AC.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.14, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); t += d * .8;
      }
    } catch (e) { /* audio blocked */ }
  }

  /* ── render: header + home ─────────────────────────── */
  function renderHead() {
    const h = new Date().getHours();
    const k = kid();
    $('#greet').textContent = tab === 'parent' ? 'Parents' : `${h < 12 ? 'Good Morning' : h < 18 ? 'Good Afternoon' : 'Good Evening'}, ${k.name}`;
    $('#headTitle').textContent = { home: allDone() ? 'You did it!' : "Let's play!", explore: 'Explore', stickers: 'Stickers', parent: '부모님 센터' }[tab];
    $('#btnAvatar').className = `avatar ch-${k.ch}`; $('#avImg').src = face(k.ch); $('#avName').textContent = k.name;
    $('#headTitle').parentElement.style.fontFamily = tab === 'parent' ? 'var(--ko)' : '';
    $('#mixChipText').textContent = `${nDone()}/${mix().length}`;
    $('#mixChip').hidden = tab === 'parent';
    $('#btnLock').hidden = tab !== 'parent';
    $('#navStickers').textContent = S.stickers.length;
    $('#btnSound').classList.toggle('off', !S.sfx);
    $$('.nav[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  }
  function renderNP() {
    const m = mix(), id = m[S.cur], g = G(id), done = S.done.includes(id), n = nDone();
    $('#art').style.setProperty('--gc', g.color);
    $('#artImg').src = g.img; $('#artHero').src = g.hero;
    $('#trackNo').textContent = S.cur + 1;
    $('#doneBadge').hidden = !done;
    $('#allClear').hidden = !(showClear && allDone());
    $('#artHero').hidden = showClear && allDone();
    $('#npTitle').textContent = g.title;
    $('#npMeta').innerHTML = meta(g);
    $('#npSub').textContent = `${m.length} games · ${m.reduce((a, x) => a + G(x).mins, 0)} min`;
    $('#btnFav').classList.toggle('on', S.fav.includes(id));
    $('#btnFav use').setAttribute('href', S.fav.includes(id) ? '#f-heartf' : '#f-heart');
    $('#segs').innerHTML = m.map((x, i) => `<i class="seg ${S.done.includes(x) ? 'done' : i === S.cur ? 'now' : ''}"></i>`).join('');
    $('#mixLeft').textContent = `${n}/${m.length}`;
    $('#mixRight').innerHTML = `${ic('f-clock')}${m.reduce((a, x) => a + G(x).mins, 0)} min`;
    $('#btnPrev').disabled = S.cur === 0; $('#btnNext').disabled = S.cur === m.length - 1;
    $('#btnPlay use').setAttribute('href', done ? '#f-replay' : '#f-play');
    $('#btnPlay .ic').style.transform = done ? 'none' : '';
    $('#queue').style.setProperty('--n', m.length);
    $('#queue').innerHTML = m.map((x, i) => {
      const gx = G(x), d = S.done.includes(x), now = i === S.cur && !d;
      return `<button class="qi ${d ? 'done' : ''} ${i === S.cur ? 'sel' : ''} ${now ? 'now' : ''}" data-q="${i}"><img src="${gx.img}" alt=""><b>${gx.title}</b><span class="qs">${d ? ic('f-check') : now ? '<span class="eq"><i></i><i></i><i></i></span>' : i + 1}</span></button>`;
    }).join('');
  }
  function renderPick() {
    const p = PICKS.filter(id => !S.off.includes(id));
    if (!p.length) { $('#pick').hidden = true; return; }
    $('#pick').hidden = false;
    pickIdx = pickIdx % p.length;
    const g = G(p[pickIdx]);
    if (!$('#pickImgs').children.length || $('#pickImgs').dataset.ids !== p.join()) {
      $('#pickImgs').innerHTML = p.map(id => `<img src="${G(id).img}" alt="">`).join(''); $('#pickImgs').dataset.ids = p.join();
    }
    [...$('#pickImgs').children].forEach((im, i) => im.classList.toggle('on', i === pickIdx));
    $('#pickTitle').textContent = g.title;
    $('#pickSub').innerHTML = g.players === 2 ? `${ic('f-two')}Play together` : meta(g);
    const hero = $('#pickHero');
    if (hero.getAttribute('src') !== g.hero) { hero.classList.add('out'); setTimeout(() => { hero.src = g.hero; hero.classList.remove('out'); }, 260); }
    $('#btnPick').dataset.play = g.id;
    $('#pickDots').innerHTML = p.map((_, i) => `<i class="${i === pickIdx ? 'on' : ''}"></i>`).join('');
  }
  function renderSide() {
    $('#cats').innerHTML = CATS.map(c => `<button class="cat" data-filter="${c.k}" style="--c:${c.c}"><span>${ic(c.icon)}</span>${c.label}</button>`).join('');
    const rec = S.recent.filter(r => G(r.id) && !S.off.includes(r.id)).slice(0, 3);
    $('#recent').innerHTML = rec.length ? rec.map(r => {
      const g = G(r.id);
      return `<div class="rrow"><img src="${g.img}" alt=""><div><b>${g.title}</b><small><img src="assets/icons/star.webp" alt="">${r.when}${S.fav.includes(g.id) ? ' · ♥' : ''}</small></div><button class="rplay" data-play="${g.id}" aria-label="Play">${ic('f-play')}</button><button class="rmore" data-fav="${g.id}" aria-label="Favourite">${ic('f-more')}</button></div>`;
    }).join('') : `<div class="none"><img src="assets/icons/sparkles.webp" alt="">Play your first game!</div>`;
    renderPick();
  }

  /* ── explore / stickers / parent ───────────────────── */
  let filter = 'all';
  function renderExplore() {
    const chips = [{ k: 'all', label: 'All', icon: 'f-compass', c: 'var(--acc1)' }, { k: 'fav', label: 'Hearts', icon: 'f-heart', c: 'var(--pink)' }, ...CATS];
    $('#chips').innerHTML = chips.map(c => `<button class="chip ${filter === c.k ? 'on' : ''}" data-filter="${c.k}" style="--c:${c.c}"><span>${ic(c.icon)}</span>${c.label}</button>`).join('');
    const cat = CATS.find(c => c.k === filter);
    const list = window.GAMES.filter(g => !S.off.includes(g.id) && (filter === 'all' || (filter === 'fav' ? S.fav.includes(g.id) : cat.test(g))));
    $('#egrid').innerHTML = list.length ? list.map((g, i) => `<div class="ec" style="--gc:${g.color};animation-delay:${i * 40}ms">
        <div class="cov"><img src="${g.img}" alt=""></div><img class="eh" src="${g.hero}" alt="">
        <button class="efav ${S.fav.includes(g.id) ? 'on' : ''}" data-fav="${g.id}" aria-label="Heart">${ic(S.fav.includes(g.id) ? 'f-heartf' : 'f-heart')}</button>
        <div class="eb"><div><b>${g.title}</b><div class="tags"><span class="${g.players === 2 ? 'p2' : ''}">${g.players}P</span>${g.skills.map(s => `<span>${ic(s === 'listen' ? 'f-ear' : 'f-mic')}</span>`).join('')}</div></div>
        <button class="rplay" data-play="${g.id}" aria-label="Play">${ic('f-play')}</button></div></div>`).join('')
      : `<div class="none"><img src="assets/icons/sparkles.webp" alt="">${filter === 'fav' ? 'Tap ♥ on a game' : 'No games'}</div>`;
  }
  function renderStickers() {
    const W = window.M_WORDS;
    $('#stCount').textContent = `${S.stickers.length} / ${W.length}`;
    $('#sgrid').innerHTML = W.map((w, i) => S.stickers.includes(w)
      ? `<div class="slot got ${w === S.newSticker ? 'new' : ''}" style="--r:${(i * 37 % 7) - 3}deg"><img src="assets/words/${w}.webp" alt=""><b>${w}</b></div>`
      : `<div class="slot empty"><img src="assets/words/${w}.webp" alt=""><b></b></div>`).join('');
  }
  /* ── parent center (Korean) ────────────────────────── */
  /* C's real UI, step by step (from PARENT_GUIDE.appSteps, rewritten for the Glass Playlist screens).
     {prev} {play} {next} → inline transport glyphs. First 5 = first-run slides; KIDSTEP is listed in 사용 가이드 only. */
  const STEPS = [
    { k: 'mix', icon: 'f-list', tag: '오늘의 믹스', t: '오늘의 믹스는 플레이리스트예요', d: '앱이 고른 1인 게임 3판(약 10분)이 음악 목록처럼 이어져요. 한 판을 끝내면 다음 게임이 자동으로 올라와요.' },
    { k: 'play', icon: 'f-play', tag: '재생 버튼', t: '{play} 누르면 바로 시작해요', d: '{prev} {next} 로 앞뒤 게임을 고르고 {play} 로 열어요. 말하기 게임은 처음 한 번 마이크를 허용해 주세요.' },
    { k: 'explore', icon: 'f-compass', tag: 'Explore', t: '동그라미로 골라 놀아요', d: '듣기·말하기·함께·단어·문법으로 9개 게임을 나눠 봐요. 함께 하는 게임은 부모님이 상대가 되어 주세요.' },
    { k: 'stickers', icon: 'f-sticker', tag: 'Stickers', t: '한 판마다 스티커 한 장', d: '오늘의 믹스를 한 판 끝낼 때마다 m 단어 스티커가 한 장씩 모여요. 12장을 다 모아 봐요.' },
    { k: 'lock', icon: 'f-lock', tag: '부모님 잠금', t: '부모님 영역은 2초 꾹', d: 'Parents 를 누르고 자물쇠를 2초 동안 꾹 누르면 열려요. 아이가 실수로 설정을 바꾸지 않아요.' },
  ];
  const KIDSTEP = { icon: 'f-swap', t: '아이마다 기록이 따로', d: '오른쪽 위 얼굴을 누르면 노는 아이를 바꿔요. 스티커와 놀이 기록이 아이마다 따로 남아요.' };
  const KB = { prev: 'f-prev', play: 'f-play', next: 'f-next' };
  const keys = t => t.replace(/\{(prev|play|next)\}/g, (_, k) => `<i class="kb ${k === 'play' ? 'w' : ''}">${ic(KB[k])}</i>`);
  const plain = t => t.replace(/\{play\}/g, '재생').replace(/\{prev\} \{next\}/g, '앞뒤 버튼').replace(/\{(prev|next)\}/g, '');
  const VIA = { id: ['f-user', '학부모 아이디로 로그인했어요'], kakao: ['f-kakao', '카카오 계정으로 로그인했어요'], apple: ['f-apple', 'Apple 계정으로 로그인했어요'], guest: ['f-compass', '로그인 없이 둘러보는 중이에요'] };
  const mic = id => !!(PG.games[id] || {}).mic;
  const gchips = (g, long) => `<span class="pchip ${g.players === 2 ? 'p2' : ''}">${ic(g.players === 2 ? 'f-two' : 'f-user')}${g.players}인</span>`
    + `<span class="pchip">${ic('f-clock')}${long ? PG.games[g.id].time : `약 ${g.mins}분`}</span>`
    + `<span class="pchip ${mic(g.id) ? '' : 'off'}">${ic(mic(g.id) ? 'f-mic' : 'f-micoff')}${mic(g.id) ? '마이크 필요' : '마이크 없음'}</span>`;

  function pSettings() {
    const m = mix(), today = (() => { const d = new Date().getDay(); return d >= 1 && d <= 5 ? d - 1 : -1; })();
    const todayMin = m.filter(id => S.done.includes(id)).reduce((a, x) => a + G(x).mins, 0);
    const mins = [0, 1, 2, 3, 4].map(i => i === today ? todayMin : 0);
    const max = Math.max(20, ...mins);
    const gauges = [['첫소리 듣기', 'f-ear', 82], ['단어 말하기', 'f-mic', 64], ['글자 알기', 'f-abc', 71]];
    const k = kid(), via = VIA[S.via] || VIA.guest;
    return `<div class="pset"><div class="pcol">
        <div class="pc"><h4>${ic('f-cal')}이번 주 · ${esc(k.name)}<small>12/7 – 12/11 · 월~금</small></h4>
          <div class="wk">${['월', '화', '수', '목', '금'].map((d, i) => `<div class="wd ${i === today ? 'today' : ''}"><span>${mins[i] ? mins[i] + '분' : '–'}</span><i class="bar ${mins[i] ? 'has' : ''}" style="height:${Math.max(6, mins[i] / max * 100)}%"></i><b>${d}</b></div>`).join('')}</div></div>
        <div class="pc"><h4>${ic('f-chart')}소리 실력<small>항목마다 0–100 · 샘플</small></h4>
          ${gauges.map(([l, i, v]) => `<div class="gauge"><span class="gi">${ic(i)}</span><div><div class="gl">${l}</div><div class="gt"><i style="width:${v}%"></i></div></div><span class="gv">${v}</span></div>`).join('')}</div>
        <div class="pc grow"><h4>${ic('f-list')}오늘의 믹스<small>${nDone()}/${m.length} 완료</small></h4>
          <div class="tlist">${m.map((id, n) => { const g = G(id), d = S.done.includes(id), w = d ? S.stickers[Math.max(0, S.stickers.length - nDone() + m.filter(x => S.done.includes(x)).indexOf(id))] : null;
            return `<div class="trow"><img src="${g.img}" alt=""><div><b>${n + 1}. ${g.title}</b><small>${g.ko} · ${g.mins}분</small></div><span class="tst ${d ? 'ok' : ''}">${d ? `${ic('f-check')}완료${w ? `<img src="assets/words/${w}.webp" alt="">` : ''}` : '아직'}</span></div>`; }).join('')}</div></div>
      </div><div class="pcol">
        <div class="pc grow kidc"><h4>${ic('f-user')}아이 프로필<small>아이마다 기록 따로</small></h4>
          <div class="klist">${S.kids.map(x => `<div class="krow2 ${x.id === S.kidId ? 'on' : ''}"><span class="kf ch-${x.ch}"><img src="${face(x.ch)}" alt=""></span><div><b>${esc(x.name)}</b><small>${x.age}세 · 스티커 ${(x.id === S.kidId ? S.stickers : ((S.prog[x.id] || {}).stickers || [])).length}장</small></div>
            ${x.id === S.kidId ? `<span class="know">${ic('f-check')}지금</span>` : `<button class="pbtn sm" data-kswitch="${x.id}" aria-label="${esc(x.name)}(으)로 바꾸기">${ic('f-swap')}<span class="t">바꾸기</span></button>`}
            <button class="pbtn sm ${delArm === x.id ? 'arm' : 'icon'}" data-kdel="${x.id}" ${S.kids.length < 2 ? 'disabled' : ''} aria-label="${esc(x.name)} 삭제">${ic('f-trash')}${delArm === x.id ? '삭제할까요?' : ''}</button></div>`).join('')}
            ${S.kids.length < 4 ? `<button class="kadd" data-do="addkid-p">${ic('f-plus')}아이 추가</button>` : ''}</div></div>
        <div class="pc play"><h4>${ic('f-layers')}놀이 설정</h4>
          <div class="prow"><span>하루 놀이 수</span><div class="seg2">${[2, 3, 4].map(n => `<button class="${S.perDay === n ? 'on' : ''}" data-per="${n}">${n}개</button>`).join('')}</div></div>
          <div class="prow"><span>${ic('f-bell')}놀이 시간 알림</span><div class="seg2">${[10, 15, 20].map(n => `<button class="${S.alert === n ? 'on' : ''}" data-alert="${n}">${n}분</button>`).join('')}</div></div></div>
        <div class="pc acct"><span class="via ${S.via || 'guest'}">${ic(via[0])}</span><div><b>${via[1]}</b><small>이 기기에 아이 ${S.kids.length}명</small></div><button class="pbtn sm" data-do="logout">${ic('f-logout')}로그아웃</button></div>
      </div><div class="pcol">
        <div class="pc grow"><h4>${ic('f-pad')}게임 켜기·끄기<small>${window.GAMES.length - S.off.length}개 켜짐</small></h4>
          <div class="glist">${window.GAMES.map(g => `<div class="gl2 ${S.off.includes(g.id) ? 'off' : ''}"><img src="${g.img}" alt=""><div><b>${g.title}</b><small>${g.ko} · ${g.players}인${m.includes(g.id) ? ' · 오늘의 믹스' : ''}</small></div><button class="sw ${S.off.includes(g.id) ? '' : 'on'}" data-toggle="${g.id}" aria-label="${g.ko}"></button></div>`).join('')}</div></div>
      </div></div>`;
  }
  function pGuide() {
    const list = [KIDSTEP, ...STEPS];
    return `<div class="pguide"><div class="pc gsteps"><h4>${ic('f-book')}이렇게 써요<small>${list.length}가지</small></h4>
        <ol class="gsl">${list.map((s, i) => `<li class="gs"><span class="gi">${ic(s.icon)}<em>${i + 1}</em></span><div><b>${keys(s.t)}</b><small>${keys(s.d)}</small></div></li>`).join('')}</ol></div>
      <div class="pc greplay"><div class="grv">${obVisual('mix')}</div>
        <div class="grt"><div><b>슬라이드로 다시 보기</b><small>처음 로그인할 때 본 안내 · ${STEPS.length}장</small></div><button class="pbtn main" data-do="replay" data-arg="0">${ic('f-play')}다시 보기</button></div>
        <div class="gjump">${STEPS.map((s, i) => `<button data-do="replay" data-arg="${i}" aria-label="${i + 1}. ${plain(s.t)}">${ic(s.icon)}</button>`).join('')}</div></div></div>`;
  }
  function pGames() {
    return `<div class="pgrid">${window.GAMES.map((g, i) => `<button class="pg" data-gd="${g.id}" style="--gc:${g.color};animation-delay:${i * 35}ms" aria-label="${g.ko} 설명">
        <span class="pgc"><img src="${g.img}" alt=""></span><img class="pgh" src="${g.hero}" alt="">
        <span class="pgb"><b>${g.title}</b><small>${g.ko}</small><span class="pchips">${gchips(g)}</span></span></button>`).join('')}</div>`;
  }
  function pGame() {
    const L = window.GAMES, g = G(pgame), gd = PG.games[g.id], i = L.indexOf(g), prev = L[(i + L.length - 1) % L.length], next = L[(i + 1) % L.length];
    const snd = { compound: '합성어' };
    return `<div class="pgd"><div class="pc gdl" style="--gc:${g.color}">
        <div class="gdtop"><button class="pbtn sm" data-do="gback">${ic('f-back')}게임 목록</button><button class="pbtn icon" data-gd="${prev.id}" aria-label="이전 게임">${ic('f-back')}</button><span>${i + 1} / ${L.length}</span><button class="pbtn icon" data-gd="${next.id}" aria-label="다음 게임">${ic('f-fwd')}</button></div>
        <div class="gdart"><div class="gimg"><img src="${g.img}" alt=""><i class="glare"></i></div><img class="hero" src="${g.hero}" alt=""></div>
        <div class="gdname"><b>${g.title}</b><small>${g.ko}</small></div>
        <button class="pbtn main" data-try="${g.id}">${ic('f-play')}바로 해 보기</button></div>
      <div class="gdr">
        <div class="gfacts">
          <div class="pc gfact ${g.players === 2 ? 'hi' : ''}"><span>${ic(g.players === 2 ? 'f-two' : 'f-user')}</span><div><small>인원</small><b>${g.players}인 · ${g.players === 2 ? '둘이 함께' : '혼자서'}</b></div></div>
          <div class="pc gfact"><span>${ic('f-clock')}</span><div><small>시간</small><b>${gd.time}</b></div></div>
          <div class="pc gfact ${gd.mic ? '' : 'no'}"><span>${ic(gd.mic ? 'f-mic' : 'f-micoff')}</span><div><small>마이크</small><b>${gd.mic ? '필요해요' : '없어도 돼요'}</b></div></div>
        </div>
        <div class="pc"><h4>${ic('f-target')}배우는 것</h4><p>${gd.learn}</p><div class="snd">다루는 소리 ${g.sounds.map(s => `<b>${snd[s] || s}</b>`).join('')}</div></div>
        <div class="pc"><h4>${ic('f-list')}이렇게 놀아요</h4><ol class="how">${gd.how.map((h, n) => `<li><span>${n + 1}</span><p>${h}</p></li>`).join('')}</ol></div>
        <div class="pc tip"><h4>${ic('f-bulb')}부모님 팁</h4><p>${gd.tip}</p></div>
      </div></div>`;
  }
  function pFaq() {
    const L = window.GAMES, th = ids => `<div class="gthumbs">${ids.map(id => `<button data-gd="${id}" aria-label="${G(id).ko} 설명"><img src="${G(id).img}" alt=""></button>`).join('')}</div>`;
    const groups = [['f-mic', '마이크가 필요해요', L.filter(g => mic(g.id))], ['f-micoff', '마이크 없이 해요', L.filter(g => !mic(g.id))], ['f-two', '둘이 함께 해요', L.filter(g => g.players === 2)]];
    return `<div class="pfaq"><div class="pc faq"><h4>${ic('f-help')}자주 묻는 질문<small>${PG.faq.length}개</small></h4>
        <div class="fql">${PG.faq.map((f, i) => `<div class="fq ${faqOpen === i ? 'open' : ''}"><button data-faq="${i}" aria-expanded="${faqOpen === i}"><span class="qn">Q</span><b>${f.q}</b>${ic('f-down', 'chev')}</button><div class="qa"><div><p>${f.a}</p></div></div></div>`).join('')}</div></div>
      <div class="pc glance"><h4>${ic('f-layers')}한눈에 보기</h4>
        <div class="gla rec"><span class="gi2">${ic('f-clock')}</span><div><b>하루 3판 · 10분 안팎</b><small>설정 탭에서 놀이 수와 시간 알림을 바꿔요</small></div></div>
        ${groups.map(([i, l, gs]) => `<div class="gla"><span>${ic(i)}${l}<em>${gs.length}개</em></span>${th(gs.map(g => g.id))}</div>`).join('')}</div></div>`;
  }
  function renderParent() {
    const tabs = [['settings', 'f-sliders', '설정'], ['guide', 'f-book', '사용 가이드'], ['games', 'f-pad', '게임 설명'], ['faq', 'f-help', '자주 묻는 질문']];
    const k = kid();
    const body = ptab === 'guide' ? pGuide() : ptab === 'games' ? (pgame ? pGame() : pGames()) : ptab === 'faq' ? pFaq() : pSettings();
    $('#vParent').innerHTML = `<div class="ptabs" role="tablist">${tabs.map(([t, i, l]) => `<button class="ptab ${ptab === t ? 'on' : ''}" data-ptab="${t}" role="tab" aria-selected="${ptab === t}">${ic(i)}${l}</button>`).join('')}
        <span class="pkid"><span class="kf ch-${k.ch}"><img src="${face(k.ch)}" alt=""></span><span>지금 노는 아이 <b>${esc(k.name)}</b> · ${k.age}세</span></span></div>
      <div class="pbody">${body}</div>`;
  }
  function render() {
    renderHead();
    if (tab === 'home') { renderNP(); renderSide(); }
    if (tab === 'explore') renderExplore();
    if (tab === 'stickers') renderStickers();
    if (tab === 'parent') renderParent();
  }
  function setTab(t) {
    if (t === 'parent' && !unlocked) { openGate(); return; }
    if (t !== 'parent') { unlocked = false; pgame = null; delArm = null; }
    tab = t;
    $('#vHome').hidden = t !== 'home'; $('#vExplore').hidden = t !== 'explore'; $('#vStickers').hidden = t !== 'stickers'; $('#vParent').hidden = t !== 'parent';
    render();
  }

  /* ── now-playing actions ───────────────────────────── */
  function swapTo(i) {
    if (i < 0 || i >= mix().length) return;
    const art = $('#art'); art.classList.add('swap'); showClear = false; sfx('tap');
    setTimeout(() => { S.cur = i; save(); renderNP(); requestAnimationFrame(() => requestAnimationFrame(() => art.classList.remove('swap'))); }, 320);
  }
  function startGame(id, fromMix, from) {
    const g = G(id); if (!g) return;
    playing = { id, fromMix, from };
    $('#pThumb').src = g.img; $('#pTitle').textContent = g.title;
    const m = mix();
    $('#pDots').innerHTML = fromMix ? m.map(x => `<i class="${S.done.includes(x) ? 'done' : x === id ? 'now' : ''}"></i>`).join('') : '';
    FullPlay.open(g.url, endGame); sfx('soft');      // full screen, no app bar (shared js/fullplay.js)
  }
  function endGame() {
    if (!playing) return;
    const { id, fromMix, from } = playing; playing = null;
    FullPlay.dismiss(); $('#frame').src = 'about:blank'; $('#player').hidden = true;
    if (from === 'parent') { unlocked = false; setTab('home'); return; }      /* parent's 바로 해 보기 → back to Home, parent center locked again (a child may be holding the device); kid's record untouched */
    S.recent = [{ id, when: 'Today' }, ...S.recent.filter(r => r.id !== id)].slice(0, 6);
    if (fromMix && mix().includes(id) && !S.done.includes(id)) {
      S.done.push(id);
      const w = window.M_WORDS.find(x => !S.stickers.includes(x));
      if (w) { S.stickers.push(w); S.newSticker = w; }
      save(); setTab('home'); sfx('win');
      if (w) reward(w);
      const m = mix(), next = m.findIndex(x => !S.done.includes(x));
      if (next >= 0) setTimeout(() => swapTo(next), 900);
      else { showClear = true; setTimeout(renderNP, 50); }
    } else { save(); render(); }
  }
  function reward(w) {
    const t = $('#toast');
    t.innerHTML = `<img src="assets/words/${w}.webp" alt=""><div>New sticker!<small>${w}</small></div>`;
    t.hidden = false; clearTimeout(reward.t);
    reward.t = setTimeout(() => {
      const from = t.querySelector('img'), to = $('.nav[data-tab="stickers"] .ni');
      if (from && to) fly(from, to);
      t.hidden = true;
    }, 1600);
  }
  function fly(fromEl, toEl) {
    const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
    const img = document.createElement('img'); img.src = fromEl.src; img.className = 'fly';
    Object.assign(img.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
    document.body.appendChild(img);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      img.style.transform = `translate(${b.left + b.width / 2 - (a.left + a.width / 2)}px, ${b.top + b.height / 2 - (a.top + a.height / 2)}px) scale(.4)`; img.style.opacity = '.2';
    }));
    setTimeout(() => { img.remove(); const n = $('#navStickers'); n.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], 400); }, 920);
  }
  function toast(html, ms = 1600) { const t = $('#toast'); t.innerHTML = html; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, ms); }

  /* ── parent gate ───────────────────────────────────── */
  function openGate() { $('#veil').hidden = false; $('#gate').hidden = false; sfx('tap'); }
  function closeGate() { $('#veil').hidden = true; $('#gate').hidden = true; }
  (() => {
    const btn = $('#hold'), ring = $('#holdRing'), L = 302; let t0 = 0, raf = 0;
    const stop = () => { cancelAnimationFrame(raf); t0 = 0; ring.style.transition = 'stroke-dashoffset .25s'; ring.style.strokeDashoffset = L; };
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / 2000);
      ring.style.strokeDashoffset = L * (1 - p);
      if (p >= 1) { stop(); closeGate(); unlocked = true; sfx('win'); setTab('parent'); return; }
      raf = requestAnimationFrame(tick);
    };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); ring.style.transition = 'none'; t0 = performance.now(); tick(); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, () => { if (t0) stop(); }));
  })();

  /* ── login · who's playing · add kid ───────────────── */
  const TILES = [[3, 7, 20, -8], [19, 31, 14, 6, 1], [5, 57, 22, 5], [22, 79, 14, -10, 1], [79, 5, 21, 7], [71, 33, 14, -6, 1], [82, 51, 22, -5], [66, 77, 16, 9], [44, -3, 13, -4, 2]];
  function renderTiles() {
    $('#tiles').innerHTML = window.GAMES.map((g, i) => {
      const [x, y, sz, r, far] = TILES[i % TILES.length];
      return `<div class="tile ${far ? (far === 2 ? 'far2' : 'far') : ''}" style="--x:${x}%;--y:${y}%;--s:${sz};--r:${r}deg;--d:${11 + (i % 4) * 2.2}s;--dl:${-i * 2.6}s;--gc:${g.color}">
        <div class="tc"><img src="${g.img}" alt=""><i class="glare"></i></div>${!far && i % 2 === 0 ? `<img class="th" src="${g.hero}" alt="">` : ''}</div>`;
    }).join('');
  }
  function stopPlayer() { if (playing) { playing = null; $('#frame').src = 'about:blank'; $('#player').hidden = true; } }
  function showAuth(which) {
    closeGate(); closeModal('#onboard'); closeModal('#addkid'); stopPlayer();
    authOn = which;
    if (!$('#tiles').children.length) renderTiles();
    $('#auth').hidden = false; $('#app').hidden = true;
    $('#login').hidden = which !== 'login'; $('#kids').hidden = which !== 'kids';
    if (which === 'login') { $('#lid').value = ''; $('#lpw').value = ''; }
    if (which === 'kids') renderKids();
  }
  function hideAuth() { authOn = null; $('#auth').hidden = true; $('#app').hidden = false; closeModal('#addkid'); }
  function login(via) {
    $('#lpw').value = ''; $('#lid').value = '';      /* mock: never read, store or log what was typed */
    S.loggedIn = true; S.via = via; save(); sfx('soft');
    $('#login').classList.add('out');
    setTimeout(() => { $('#login').classList.remove('out'); showAuth('kids'); }, 260);
  }
  function renderKids() {
    $('#krow').innerHTML = S.kids.map((k, i) => `<button class="kid ch-${k.ch} ${k.id === S.kidId ? 'on' : ''}" data-kid="${k.id}" style="animation-delay:${i * 70}ms" aria-label="${esc(k.name)}, ${k.age}">
        <span class="kface"><img src="${face(k.ch)}" alt=""></span><b>${esc(k.name)}<em> · ${k.age}</em></b></button>`).join('')
      + (S.kids.length < 4 ? `<button class="kid add" data-do="addkid" style="animation-delay:${S.kids.length * 70}ms" aria-label="Add"><span class="kface">${ic('f-plus')}</span><b>Add</b></button>` : '');
  }
  function useKid(id) {
    if (S.kidId === id) return;
    if (S.kidId) S.prog[S.kidId] = snap();
    S.kidId = id;
    const p = Object.assign({}, BLANK, S.prog[id] || {});
    PF.forEach(k => { S[k] = JSON.parse(JSON.stringify(p[k])); });
    if (S.cur >= mix().length) S.cur = 0;
    showClear = false; pickIdx = 0; save();
  }
  function pickKid(id) {
    useKid(id); sfx('soft');
    $('#kids').classList.add('out');
    setTimeout(() => {
      $('#kids').classList.remove('out'); hideAuth(); setTab('home');
      if (!S.onboarded) openOnboard(0, 'first');
    }, 240);
  }
  const openModal = s => { $(s).hidden = false; };
  const closeModal = s => { $(s).hidden = true; };
  function openAddKid(from) {
    ak = { from, age: 5, ch: CHARS.find(c => !S.kids.some(k => k.ch === c)) || 'bobo' };
    $('#akIn').value = ''; renderAK(); openModal('#addkid');
  }
  function renderAK() {
    const name = $('#akIn').value.trim();
    $('#akFace').className = `kface ch-${ak.ch}`; $('#akFace img').src = face(ak.ch);
    $('#akName').textContent = name || 'Name'; $('#akName').classList.toggle('ph', !name);
    $('#akAge').textContent = `${ak.age}세`;
    $('#akAges').innerHTML = [5, 6, 7].map(a => `<button class="opt ${ak.age === a ? 'on' : ''}" data-age="${a}">${a}세</button>`).join('');
    $('#akChs').innerHTML = CHARS.map(c => `<button class="chf ${ak.ch === c ? 'on' : ''}" data-ch="${c}" aria-label="${c}"><span class="kface ch-${c}"><img src="${face(c)}" alt=""></span><span class="ok">${ic('f-check')}</span></button>`).join('');
  }
  function saveKid() {
    const name = $('#akIn').value.trim().slice(0, 10);
    if (!name) { const f = $('#akIn').closest('.field'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); $('#akIn').focus(); sfx('no'); return; }
    const id = 'k' + Date.now().toString(36);
    S.kids.push({ id, name, age: ak.age, ch: ak.ch }); save(); closeModal('#addkid'); sfx('win');
    if (ak.from === 'kids') pickKid(id);
    else { renderParent(); toast(`<img src="${face(ak.ch)}" alt="">${esc(name)}<small style="margin-left:6px">프로필을 만들었어요</small>`); }
  }
  function logout() {
    S.loggedIn = false; S.via = null; save(); unlocked = false; ptab = 'settings'; pgame = null; delArm = null; sfx('tap');
    showAuth('login');
  }

  /* ── first-run parent guide (slides) ───────────────── */
  function obVisual(k) {
    const m = mix().slice(0, 3);
    if (k === 'mix') return `<div class="mv"><div class="mvcard"><div class="mvh"><b>Today's Mix</b><small>${m.length} games · ${m.reduce((a, x) => a + G(x).mins, 0)} min</small></div>
        ${m.map((id, i) => `<div class="mvq ${i === 0 ? 'done' : i === 1 ? 'sel' : ''}"><img src="${G(id).img}" alt=""><b>${G(id).title}</b><span class="qs">${i === 0 ? ic('f-check') : i === 1 ? '<span class="eq"><i></i><i></i><i></i></span>' : i + 1}</span></div>`).join('')}
        <div class="mvseg"><i class="d"></i><i class="n"></i><i></i></div></div></div>`;
    if (k === 'play') { const g = G(m[1] || m[0]); return `<div class="mv"><div class="mvart" style="--gc:${g.color}"><div class="gimg"><img src="${g.img}" alt=""><i class="glare"></i></div><img class="h" src="${g.hero}" alt=""><span class="mvmic">${ic('f-mic')}마이크 허용</span></div>
        <div class="mvt"><span>${ic('f-prev')}</span><span class="big">${ic('f-play')}</span><span>${ic('f-next')}</span></div></div>`; }
    if (k === 'explore') return `<div class="mv"><div class="mvc">${CATS.map(c => `<span class="${c.k === 'together' ? 'on' : ''}" style="--c:${c.c}"><i>${ic(c.icon)}</i>${c.label}</span>`).join('')}</div>
        <div class="mvcards">${window.GAMES.filter(g => g.players === 2).slice(0, 3).map((g, i) => `<span style="animation-delay:${i * 80}ms"><img src="${g.img}" alt=""><em>${ic('f-two')}2P</em></span>`).join('')}</div></div>`;
    if (k === 'stickers') { const W = window.M_WORDS; return `<div class="mv"><div class="mvs">${W.slice(0, 6).map((w, i) => i < 4 ? `<div class="slot got ${i === 3 ? 'new' : ''}" style="--r:${(i * 37 % 7) - 3}deg"><img src="assets/words/${w}.webp" alt=""><b>${w}</b></div>` : `<div class="slot empty"><img src="assets/words/${w}.webp" alt=""><b></b></div>`).join('')}</div></div>`; }
    return `<div class="mv mvlock"><span class="mvnav"><i>${ic('f-lock')}</i>Parents</span>${ic('f-fwd')}<span class="mvhold"><span class="hold"><svg class="ringp" viewBox="0 0 104 104"><circle class="bg" cx="52" cy="52" r="48"/><circle class="fg" cx="52" cy="52" r="48"/></svg>${ic('f-lock')}</span><small>${ic('f-clock')}2초 꾹</small></span></div>`;
  }
  function openOnboard(i = 0, mode = 'first') { ob = { i: Math.max(0, Math.min(STEPS.length - 1, i)), mode }; renderOB(); openModal('#onboard'); }
  function renderOB(dir = 0) {
    const s = STEPS[ob.i], last = ob.i === STEPS.length - 1;
    $('#obVis').innerHTML = obVisual(s.k);
    $('#obTag').innerHTML = `${ic(s.icon)}${s.tag} · ${ob.i + 1}/${STEPS.length}`;
    $('#obCopy').innerHTML = `<h3>${keys(s.t)}</h3><p>${keys(s.d)}</p>`;
    $('#obDots').innerHTML = STEPS.map((x, i) => `<button class="${i === ob.i ? 'on' : ''}" data-dot="${i}" aria-label="${i + 1}"><i></i></button>`).join('');
    $('#obSkip').innerHTML = `${ic(ob.mode === 'first' ? 'f-skip' : 'f-x')}${ob.mode === 'first' ? '건너뛰기' : '닫기'}`;
    $('#obSkip').hidden = last && ob.mode === 'first';
    $('#obNext').innerHTML = last ? (ob.mode === 'first' ? `${ic('f-play')}시작하기` : `${ic('f-check')}다 봤어요`) : `다음${ic('f-arrow')}`;
    if (dir) [$('#obVis .mv'), $('#obCopy')].forEach(el => el && el.animate([{ opacity: 0, transform: `translateX(${dir * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.9,.3,1)' }));
  }
  function closeOnboard() { S.onboarded = true; save(); closeModal('#onboard'); sfx('soft'); }

  /* ── events ────────────────────────────────────────── */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-tab],[data-act],[data-q],[data-play],[data-fav],[data-filter],[data-per],[data-alert],[data-toggle],[data-login],[data-kid],[data-do],[data-age],[data-ch],[data-ptab],[data-gd],[data-try],[data-faq],[data-dot],[data-kswitch],[data-kdel]');
    if (!el || el.disabled) return;
    const d = el.dataset;
    if (d.login) { login(d.login); return; }
    if (d.kid) { pickKid(d.kid); return; }
    if (d.age) { ak.age = +d.age; renderAK(); sfx('tap'); return; }
    if (d.ch) { ak.ch = d.ch; renderAK(); sfx('tap'); return; }
    if (d.ptab) { ptab = d.ptab; pgame = null; delArm = null; renderParent(); sfx('tap'); return; }
    if (d.gd) { ptab = 'games'; pgame = d.gd; renderParent(); $('.pbody').scrollTop = 0; sfx('tap'); return; }
    if (d.try) { startGame(d.try, false, 'parent'); return; }
    if (d.faq) {
      const i = +d.faq; faqOpen = faqOpen === i ? -1 : i; sfx('tap');
      $$('.fq').forEach((q, n) => { q.classList.toggle('open', n === faqOpen); q.firstElementChild.setAttribute('aria-expanded', n === faqOpen); }); return;
    }
    if (d.dot) { const n = +d.dot; const dir = Math.sign(n - ob.i); ob.i = n; renderOB(dir); sfx('tap'); return; }
    if (d.kswitch) { useKid(d.kswitch); delArm = null; renderParent(); renderHead(); sfx('soft'); return; }
    if (d.kdel) {
      if (S.kids.length < 2) return;
      if (delArm !== d.kdel) { delArm = d.kdel; renderParent(); clearTimeout(renderParent.t); renderParent.t = setTimeout(() => { if (delArm === d.kdel) { delArm = null; if (tab === 'parent' && ptab === 'settings' && !pgame) renderParent(); } }, 3500); return; }
      const wasCur = S.kidId === d.kdel;
      S.kids = S.kids.filter(k => k.id !== d.kdel); delete S.prog[d.kdel]; delArm = null;
      if (wasCur) { S.kidId = null; useKid(S.kids[0].id); }
      save(); renderParent(); renderHead(); sfx('tap'); return;
    }
    if (d.do) {
      const a = d.do;
      if (a === 'addkid') openAddKid('kids');
      else if (a === 'addkid-p') openAddKid('parent');
      else if (a === 'closeadd') closeModal('#addkid');
      else if (a === 'savekid') saveKid();
      else if (a === 'logout') logout();
      else if (a === 'gback') { pgame = null; renderParent(); }
      else if (a === 'replay') openOnboard(+d.arg || 0, 'replay');
      else if (a === 'obskip') closeOnboard();
      else if (a === 'obnext') { if (ob.i >= STEPS.length - 1) closeOnboard(); else { ob.i++; renderOB(1); } }
      sfx('tap'); return;
    }
    if (d.tab) { setTab(d.tab); sfx('tap'); return; }
    if (d.q) { swapTo(+d.q); return; }
    if (d.play) { startGame(d.play, mix().includes(d.play)); return; }
    if (d.fav) {
      const i = S.fav.indexOf(d.fav); i >= 0 ? S.fav.splice(i, 1) : S.fav.push(d.fav); save(); render(); sfx('soft');
      if (i < 0) toast(`<img src="${G(d.fav).img}" alt="" style="object-fit:cover">♥ ${G(d.fav).title}`); return;
    }
    if (d.filter) { filter = d.filter; if (tab !== 'explore') setTab('explore'); else renderExplore(); sfx('tap'); return; }
    if (d.per) { S.perDay = +d.per; if (S.cur >= mix().length) S.cur = 0; save(); renderParent(); renderHead(); return; }
    if (d.alert) { S.alert = +d.alert; save(); renderParent(); return; }
    if (d.toggle) {
      const i = S.off.indexOf(d.toggle); i >= 0 ? S.off.splice(i, 1) : S.off.push(d.toggle);
      if (S.cur >= mix().length) S.cur = 0; save(); renderParent(); renderHead(); return;
    }
    if (d.act === 'queue') { $('#queue').animate([{ boxShadow: '0 0 0 0 rgba(255,255,255,0)' }, { boxShadow: '0 0 0 6px rgba(255,255,255,.5)' }, { boxShadow: '0 0 0 0 rgba(255,255,255,0)' }], 700); sfx('tap'); }
  });
  $('#btnPlay').addEventListener('click', () => startGame(mix()[S.cur], true));
  $('#btnPrev').addEventListener('click', () => swapTo(S.cur - 1));
  $('#btnNext').addEventListener('click', () => swapTo(S.cur + 1));
  $('#btnFav').addEventListener('click', () => { const id = mix()[S.cur], i = S.fav.indexOf(id); i >= 0 ? S.fav.splice(i, 1) : S.fav.push(id); save(); renderNP(); renderSide(); sfx('soft'); });
  $('#btnBack').addEventListener('click', endGame);
  $('#gateClose').addEventListener('click', closeGate);
  $('#veil').addEventListener('click', closeGate);
  $('#btnLock').addEventListener('click', () => setTab('home'));
  $('#btnSound').addEventListener('click', () => { S.sfx = !S.sfx; save(); renderHead(); sfx('tap'); });
  $('#btnBell').addEventListener('click', () => toast(`<img src="assets/icons/gift.webp" alt="">${nDone()}/${mix().length}<small style="margin-left:4px">Today's Mix</small>`));
  $('#btnAvatar').addEventListener('click', () => { sfx('tap'); showAuth('kids'); });
  $('#addkid').addEventListener('click', e => { if (e.target === e.currentTarget) closeModal('#addkid'); });
  $('#akIn').addEventListener('input', () => { const v = $('#akIn').value.trim(); $('#akName').textContent = v || 'Name'; $('#akName').classList.toggle('ph', !v); });
  [['#lid', () => $('#lpw').focus()], ['#lpw', () => login('id')], ['#akIn', saveKid]].forEach(([s, fn]) => $(s).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); fn(); } }));
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('#player').hidden) endGame();
    else if (!$('#addkid').hidden) closeModal('#addkid');
    else if (!$('#onboard').hidden) closeOnboard();
    else closeGate();
  });
  setInterval(() => { if (tab === 'home' && !authOn && !FullPlay.isOpen && $('#gate').hidden && $('#onboard').hidden) { pickIdx++; renderPick(); } }, 6000);

  /* ── boot + screenshot hooks ───────────────────────── */
  setTab('home');
  if (qs.has('login') || !S.loggedIn) showAuth('login');
  else if (!S.kidId) showAuth('kids');
  /* app screens skip the login for screenshots (marks the mock as logged in, first kid) */
  function ensureIn() {
    if (!S.loggedIn) { S.loggedIn = true; S.via = S.via || 'guest'; }
    if (!S.kidId) useKid(S.kids[0].id);
    hideAuth(); closeModal('#onboard');
  }
  function go(name, arg) {
    closeGate(); closeModal('#addkid');
    if (name === 'login') { showAuth('login'); return; }
    if (name === 'kids') { S.loggedIn = true; S.via = S.via || 'guest'; showAuth('kids'); return; }
    if (name === 'addkid') { go('kids'); openAddKid('kids'); return; }
    ensureIn();
    if (name === 'onboard') { setTab('home'); openOnboard(+arg || 0, 'first'); return; }
    if (name === 'parent' || name.startsWith('parent-')) {
      let sub = name.slice(7) || 'settings', id = arg;
      if (sub.startsWith('game-')) { id = sub.slice(5); sub = 'game'; }
      ptab = sub === 'game' ? 'games' : ['settings', 'guide', 'games', 'faq'].includes(sub) ? sub : 'settings';
      pgame = sub === 'game' ? (G(id) ? id : 'croco') : null;
      unlocked = true; setTab('parent'); return;
    }
    if (name === 'home' || name === 'explore' || name === 'stickers') { if (name === 'explore' && arg) filter = arg; setTab(name); return; }
    if (name === 'gate') { setTab('home'); openGate(); return; }
    if (name === 'player') { startGame(arg || mix()[S.cur], true); return; }
    if (name === 'finish') { playing = { id: mix()[S.cur], fromMix: true }; endGame(); return; }
    if (name === 'clear') { S.done = mix().slice(); S.cur = mix().length - 1; showClear = true; save(); setTab('home'); return; }
    if (name === 'pick') { pickIdx = +arg || 0; renderPick(); }
  }
  window.go = go;
  if (qs.get('go')) setTimeout(() => go(qs.get('go'), qs.get('arg')), 60);
})();
