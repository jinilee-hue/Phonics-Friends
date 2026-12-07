/* 시안 E — Family. 부모 앱(세로)이 오늘의 놀이를 정하고 기록 → '아이에게 넘겨주기'로 가로 아이 모드.
   window.go(name, arg):
     'login' | 'kids' | 'addkid' | 'onboard'                     — 로그인 · 아이 선택/추가 · 첫 안내(탭바 없음)
     'home' | 'together' | 'together-detail' [id] | 'report' | 'settings'
     'guide' | 'games-guide' | 'game-guide' [id] | 'faq' [i]    — 부모 가이드(홈 카드 · 설정에서)
     'kid' [id] | 'play' [id]                                    — 아이 모드(id 주면 그 게임 하나만) · 게임 바로 열기
   주소: ?reset = 처음 상태(로그인·아이·첫 안내까지), ?login = 로그인 화면부터.
   저장: localStorage 'phonics-home.family' (loggedIn·kids[]·kidId·onboarded …). 비밀번호는 읽지도 저장하지도 않는다.
   리포트 수치·샘플 아이(소라·준)는 시안용 예시. 안내 문구는 js/guide.js(PARENT_GUIDE). */
(() => {
  const KEY = 'phonics-home.family';
  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);
  const G = window.GAME;
  const PG = window.PARENT_GUIDE;
  const clone = o => JSON.parse(JSON.stringify(o));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ── 상태 ── */
  const SAMPLE_KIDS = [
    { id: 'sora', name: '소라', age: 5, char: 'nunu', plan: ['phonics-run', 'puzzle', 'phonics-match'], done: ['phonics-run'] },
    { id: 'jun', name: '준', age: 7, char: 'tata', plan: ['toy-catch', 'phonics-match', 'word-mashup'], done: ['toy-catch', 'phonics-match'] },
  ];
  const FRESH = { loggedIn: false, guest: false, account: '', onboarded: false, kids: SAMPLE_KIDS, kidId: 'sora',
    minutes: 10, off: [], voice: 'ko', mic: null, week: 'this' };
  let S = clone(FRESH);
  try {
    if (/[?&]reset\b/.test(location.search)) localStorage.removeItem(KEY);
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) {
      if (!Array.isArray(saved.kids) || !saved.kids.length) { // 옛 저장(아이 1명 · done/plan 최상위) → 첫 아이 기록으로
        saved.kids = clone(SAMPLE_KIDS);
        if (Array.isArray(saved.plan)) saved.kids[0].plan = saved.plan;
        if (Array.isArray(saved.done)) saved.kids[0].done = saved.done;
      }
      delete saved.plan; delete saved.done;
      S = Object.assign(S, saved);
    }
  } catch (e) { /* storage 막힘 — 기본값으로 */ }
  if (/[?&]login\b/.test(location.search)) S.loggedIn = false;
  if (!S.kids.some(k => k.id === S.kidId)) S.kidId = S.kids[0].id;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const K = () => S.kids.find(k => k.id === S.kidId) || S.kids[0];

  /* ── 캐릭터 ── */
  const CH = {
    bobo: { name: 'Bobo', face: 'assets/chars/bobo-face.webp', jump: 'assets/chars/bobo-jump.webp' },
    tata: { name: 'Tata', face: 'assets/chars/tata-face.webp', jump: 'assets/chars/tata-jump.webp' },
    nunu: { name: 'Nunu', face: 'assets/chars/nunu-face.webp', jump: 'assets/chars/nunu-jump.webp' },
  };
  const av = (k, cls = '') => `<span class="av ${cls}"><img src="${CH[k.char]?.face || CH.bobo.face}" alt=""></span>`;
  /* 받침에 맞춘 조사: 소라로 / 준으로 */
  const jong = s => { const c = s.charCodeAt(s.length - 1); return c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 : 0; };
  const ro = s => s + (jong(s) && jong(s) !== 8 ? '으로' : '로');

  /* ── 아이콘 (24 · 1.5px 라인) ── */
  const P = {
    home: '<path d="M3.5 10.2 12 3.5l8.5 6.7V19.5a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z"/>',
    together: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.6-3.3 3-5.2 6-5.2s5.4 1.9 6 5.2"/><circle cx="17.2" cy="9" r="2.5"/><path d="M15.8 14.3c2.5-.3 4.6 1.2 5.2 4.2"/>',
    report: '<path d="M3.5 20.5h17"/><rect x="5" y="11" width="3.2" height="6.5" rx="1"/><rect x="10.4" y="5.5" width="3.2" height="12" rx="1"/><rect x="15.8" y="13" width="3.2" height="4.5" rx="1"/>',
    settings: '<path d="M4 7h9.5M18.5 7H20M4 17h3.5M12.5 17H20"/><circle cx="16" cy="7" r="2.3"/><circle cx="10" cy="17" r="2.3"/>',
    bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    chevR: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>', chevL: '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>', chevD: '<path d="m6.5 9.5 5.5 5.5 5.5-5.5"/>',
    play: '<path d="M8 5.3v13.4l10.6-6.7z"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    ear: '<path d="M7 9.5a5 5 0 0 1 10 0c0 3.2-3 4-3 7a3 3 0 0 1-5.6 1.4"/><path d="M10 9.8a2 2 0 0 1 4 0c0 1.2-1 1.6-1 2.6"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6"/>',
    micOff: '<path d="M15 9.5V6a3 3 0 0 0-5.6-1.5M9 9v2a3 3 0 0 0 4.6 2.5"/><path d="M5.5 11a6.5 6.5 0 0 0 10.7 5M18.5 11c0 .8-.1 1.5-.4 2.2M12 17.5V21M9 21h6M4 4l16 16"/>',
    letter: '<path d="M3.5 18 8 6l4.5 12M5.2 14h5.6"/><circle cx="17.3" cy="15.2" r="2.8"/><path d="M20.1 12.2V18"/>',
    handoff: '<rect x="2.5" y="8" width="15" height="10" rx="2.2"/><path d="M6 13h.01"/><path d="M14.5 3.5a6 6 0 0 1 6.5 6"/><path d="m21 9.5-2.2-.3M21 9.5l.4-2.2"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2"/>',
    swap: '<path d="M4.5 9.5A8 8 0 0 1 18.4 7M19.5 3.5V7.5h-4M19.5 14.5A8 8 0 0 1 5.6 17M4.5 20.5v-4h4"/>',
    arrowL: '<path d="M19 12H5.5M11 6l-6 6 6 6"/>',
    arrowR: '<path d="M5 12h13.5M13 6l6 6-6 6"/>',
    tablet: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M11 16h2"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    sofa: '<path d="M5 11V8.5A2.5 2.5 0 0 1 7.5 6h9A2.5 2.5 0 0 1 19 8.5V11"/><path d="M3.5 13a1.5 1.5 0 0 1 3 0v1h11v-1a1.5 1.5 0 0 1 3 0v4.5h-17zM5.5 17.5V19M18.5 17.5V19"/>',
    book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 1 1.5 1.5z"/>',
    voice: '<path d="M4.5 9.5H8l4.5-3.5v12L8 14.5H4.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    star: '<path d="m12 3.3 2.7 5.5 6 .9-4.4 4.2 1.1 6L12 17l-5.4 2.9 1.1-6-4.4-4.2 6-.9z"/>',
    gift: '<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7M12 8.5v12M12 8.5C10.5 5 7 4.5 7 6.8 7 8.5 12 8.5 12 8.5zM12 8.5c1.5-3.5 5-4 5-1.7 0 1.7-5 1.7-5 1.7z"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
    user: '<circle cx="12" cy="8.3" r="3.8"/><path d="M4.5 20c.9-3.7 3.8-5.8 7.5-5.8s6.6 2.1 7.5 5.8"/>',
    login: '<path d="M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14"/><path d="M4 12h10.5M10.5 8l4 4-4 4"/>',
    logout: '<path d="M10 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H10"/><path d="M9.5 12H20M16 8l4 4-4 4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2-2.4 3.6M12 16.8h.01"/>',
    gamepad: '<path d="M7 7.5h10a4.5 4.5 0 0 1 4.4 5.5l-.9 4a2.4 2.4 0 0 1-4 1.2L14 16h-4l-2.5 2.2a2.4 2.4 0 0 1-4-1.2l-.9-4A4.5 4.5 0 0 1 7 7.5z"/><path d="M8 10.5v3M6.5 12h3M15.5 11h.01M17.5 13h.01"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01"/>',
    bulb: '<path d="M9.5 17.5h5M10.5 20.5h3"/><path d="M8.3 14.4a6 6 0 1 1 7.4 0c-.6.5-.9 1.2-.9 1.9v1.2H9.2v-1.2c0-.7-.3-1.4-.9-1.9z"/>',
    image: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m4 17.5 5-4.5 3.5 3 3-2.5 4.5 3.8"/>',
    smile: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14a4 4 0 0 0 7 0M9.5 9.5h.01M14.5 9.5h.01"/>',
    kakao: '<ellipse cx="12" cy="11.5" rx="8.5" ry="6.8"/>',
    apple: '<path d="M16.4 12.7c0-2.2 1.8-3.3 1.9-3.4-1-1.5-2.6-1.7-3.2-1.7-1.4-.1-2.6.8-3.3.8s-1.7-.8-2.9-.8c-1.5 0-2.9.9-3.6 2.2-1.6 2.7-.4 6.8 1.1 9 .8 1.1 1.7 2.3 2.9 2.3 1.1 0 1.6-.7 2.9-.7 1.4 0 1.8.7 3 .7 1.2 0 2-1.1 2.7-2.2.9-1.3 1.2-2.5 1.2-2.6 0 0-2.3-.9-2.7-3.6z"/><path d="M14.3 5.9c.6-.8 1.1-1.8.9-2.9-.9.1-2 .6-2.6 1.4-.6.7-1.1 1.7-.9 2.7 1 .1 2-.5 2.6-1.2z"/>',
  };
  const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
  const SKILL = { listen: ['ear', '듣기'], speak: ['mic', '말하기'] };
  const skillChips = g => g.skills.map(s => `<span class="chip-s">${ic(SKILL[s][0])}${SKILL[s][1]}</span>`).join('');
  /* 게임 기본 정보 칩: 1인/2인 · 시간 · 마이크 */
  const infoChips = (g, cls = 'chip-s', size = '') => {
    const gd = PG.games[g.id], mic = gd ? gd.mic : g.skills.includes('speak');
    return `<span class="${cls}">${ic(g.players === 2 ? 'together' : 'user', size)}${g.players}인</span>`
      + `<span class="${cls}">${ic('clock', size)}${cls === 'chip-s' ? g.mins + '분' : (gd ? gd.time : g.mins + '분')}</span>`
      + `<span class="${cls}">${ic(mic ? 'mic' : 'micOff', size)}마이크 ${mic ? '필요' : '없음'}</span>`;
  };

  /* ── 날짜 (이번 주 월~금) ── */
  const WEEK = [['월', 7], ['화', 8], ['수', 9], ['목', 10], ['금', 11]];
  const LAST = [['월', 30], ['화', 1], ['수', 2], ['목', 3], ['금', 4]];
  const TODAY = 0; // 2026-12-07 월

  /* ── 샘플 리포트 ── */
  const GAUGE = [
    { k: 'listen', ic: 'ear', t: '첫소리 듣기', d: '그림 듣고 /m/ 고르기', v: 82, dv: 6 },
    { k: 'speak', ic: 'mic', t: '단어 말하기', d: '단어를 소리 내어 말하기', v: 64, dv: 9 },
    { k: 'letter', ic: 'letter', t: '글자 알기', d: 'Mm 글자와 소리 잇기', v: 71, dv: 4 },
  ];
  const SAID = [
    ['moon', 'ok', 'Phonics Run', '오늘'], ['mouse', 'ok', 'Phonics Run', '오늘'], ['milk', 'retry', 'Phonics Run', '오늘'],
    ['monkey', 'ok', 'Phonics Match', '12.4 금'], ['map', 'ok', 'Phonics Puzzle', '12.4 금'], ['mat', 'retry', 'Phonics Puzzle', '12.4 금'],
    ['mop', 'ok', 'Croco Phonics', '12.3 목'], ['man', 'ok', 'Croco Phonics', '12.3 목'], ['mitt', 'retry', 'Eye Catch', '12.2 수'],
    ['mirror', 'ok', 'Eye Catch', '12.2 수'], ['meat', 'ok', 'Phonics Match', '12.1 화'], ['mushroom', 'ok', 'Phonics Match', '11.30 월'],
  ];
  const MINS_LAST = [12, 9, 15, 10, 13];
  let wordFilter = 'all';

  const doneOf = k => k.plan.filter(id => k.done.includes(id));
  const doneMins = (k = K()) => doneOf(k).reduce((a, id) => a + G(id).mins, 0);
  const planMins = (k = K()) => k.plan.reduce((a, id) => a + G(id).mins, 0);
  const doneCount = (k = K()) => doneOf(k).length;
  const segs = n => `<span class="segs">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;

  /* ── 화면: 로그인 ── */
  function renderLogin() {
    $('#vLogin').innerHTML = `
      <div class="lg">
        <div class="lg-art"><img src="assets/chars/friends.webp" alt="Bobo, Tata, Nunu"></div>
        <h1 class="lg-brand">${window.Brand ? Brand.word(32, 'light') : 'Phonics Friends'}</h1>
        <p class="lg-sub">부모님과 함께하는 파닉스 홈러닝</p>
        <div class="lg-form">
          <label class="field">${ic('user', 's20')}<input id="lgId" type="text" placeholder="학부모 아이디" aria-label="학부모 아이디" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40"></label>
          <label class="field">${ic('lock', 's20')}<input id="lgPw" type="password" placeholder="비밀번호" aria-label="비밀번호" autocomplete="off"></label>
          <button class="cta" data-login="id">${ic('login')}로그인</button>
        </div>
        <div class="lg-links"><button data-login="signup">회원가입</button><i></i><button data-login="find">아이디·비밀번호 찾기</button></div>
        <div class="lg-or"><span>간편 로그인</span></div>
        <button class="sso kakao" data-login="kakao">${ic('kakao', 's20')}카카오로 시작하기</button>
        <button class="sso apple" data-login="apple">${ic('apple', 's20')}Apple로 계속하기</button>
        <button class="lg-guest" data-login="guest">${ic('eye', 's20')}둘러보기</button>
      </div>`;
  }
  /* 시안: 무엇을 누르거나 적어도 들어간다. 비밀번호 칸은 값을 읽지 않고 비우기만 한다. */
  function doLogin(how) {
    const idEl = $('#lgId'), pwEl = $('#lgPw');
    const typed = how === 'id' && idEl ? idEl.value.trim().slice(0, 20) : '';
    if (pwEl) pwEl.value = '';
    if (idEl) idEl.value = '';
    S.loggedIn = true; S.guest = how === 'guest';
    S.account = { kakao: '카카오 계정', apple: 'Apple 계정', guest: '' }[how] ?? (typed || '학부모 계정');
    save();
    if (how === 'signup' || how === 'find') toast('시안이라 바로 들어가요');
    stack = [];
    if (S.guest) return go(S.onboarded ? 'home' : 'onboard');
    go('kids');
  }

  /* ── 화면: 아이 선택 ── */
  function renderKids() {
    const prev = stack[stack.length - 2];
    $('#vKids').innerHTML = `
      <div class="topbar">${prev && prev !== 'login' ? `<button class="icon-btn" data-back aria-label="뒤로">${ic('chevL')}</button>` : '<span></span>'}<span></span></div>
      <div class="hello"><div class="eyebrow">${esc(S.guest ? '둘러보기' : S.account || '학부모 계정')}</div><div class="h1">오늘 누가 놀까요?</div>
        <p class="sub">아이마다 놀이 기록이 따로 남아요</p></div>
      <div class="klist">
        ${S.kids.map(k => {
          const n = doneCount(k), on = k.id === S.kidId;
          return `<button class="kcard ${on ? 'on' : ''}" data-kid="${k.id}">${av(k, 's60')}
            <span class="km"><b>${esc(k.name)}<span>${k.age}세</span></b><small>오늘 ${n}/3 · ${doneMins(k)}분 놀았어요</small>${segs(n)}</span>
            ${on ? `<span class="sel">${ic('check', 's16')}</span>` : ic('chevR', 'cv-ic')}</button>`;
        }).join('')}
        <button class="kcard add" data-go="addkid"><span class="av s60 plus">${ic('plus')}</span>
          <span class="km"><b>아이 추가</b><small>이름 · 나이 · 캐릭터만 정하면 돼요</small></span>${ic('chevR', 'cv-ic')}</button>
      </div>`;
  }
  function pickKid(id, how) {
    if (!S.kids.some(k => k.id === id)) return;
    const changed = S.kidId !== id;
    S.kidId = id; save();
    if (how === 'sheet' || how === 'settings') {
      closeSheet();
      if (how === 'settings') renderSettings(); else renderHome();
      return changed && toast(`${ro(K().name)} 바꿨어요`);
    }
    go(S.onboarded ? 'home' : 'onboard');
    if (S.onboarded) toast(`${K().name}의 오늘 놀이예요`);
  }

  /* ── 화면: 아이 추가 ── */
  let draft = { age: 5, char: 'bobo' };
  const PLAN_BY_AGE = { 5: ['phonics-run', 'puzzle', 'toy-catch'], 6: ['phonics-run', 'phonics-match', 'toy-catch'], 7: ['phonics-match', 'word-mashup', 'ring-ding-dong'] };
  function renderAddKid() {
    $('#vAddkid').innerHTML = `
      <div class="dtop"><button class="icon-btn" data-back aria-label="뒤로">${ic('chevL')}</button><b>아이 추가</b></div>
      <div class="ak-prev"><span class="av s96" id="akAv"><img src="${CH[draft.char].face}" alt=""></span><b id="akPrev" class="empty">새 친구</b><small id="akAge">${draft.age}세 · ${CH[draft.char].name}</small></div>
      <label class="form-l" for="akName">이름</label>
      <label class="field white">${ic('smile', 's20')}<input id="akName" type="text" placeholder="아이 이름 (예: 소라)" maxlength="8" autocomplete="off" spellcheck="false"></label>
      <div class="form-l">나이</div>
      <div class="opt-chips bare">${[5, 6, 7].map(a => `<button data-age="${a}" class="${draft.age === a ? 'on' : ''}">${a}세</button>`).join('')}</div>
      <div class="form-l">캐릭터 고르기</div>
      <div class="char-pick">${Object.entries(CH).map(([k, c]) => `
        <button data-char="${k}" class="${draft.char === k ? 'on' : ''}"><span class="ck">${ic('check', 's16')}</span><span class="av s64"><img src="${c.face}" alt=""></span>${c.name}</button>`).join('')}</div>
      <div class="cta-wrap"><button class="cta" data-addsave>${ic('plus')}추가하기</button></div>`;
  }
  function saveKid() {
    const name = ($('#akName')?.value || '').trim().slice(0, 8) || `아이 ${S.kids.length + 1}`;
    const plan = PLAN_BY_AGE[draft.age].map(id => S.off.includes(id) ? (window.GAMES.find(g => g.players === 1 && !S.off.includes(g.id) && !PLAN_BY_AGE[draft.age].includes(g.id)) || G(id)).id : id);
    const kid = { id: 'k' + Date.now().toString(36), name, age: draft.age, char: draft.char, plan, done: [] };
    S.kids.push(kid); S.kidId = kid.id; save();
    toast(`${name} 프로필을 만들었어요`);
    const prev = stack[stack.length - 2];
    if (!S.onboarded) return go('onboard');
    if (prev === 'settings') return go('settings');
    go('home');
  }

  /* ── 첫 안내 (온보딩) — PARENT_GUIDE.appSteps 를 E의 실제 흐름으로 고쳐 씀 ── */
  const OB = [
    { t: '오늘의 추천을 확인해요', d: '부모 홈에서 아이에게 맞춘 1인 게임 3판(약 10분)을 골라 줘요. 마음에 안 들면 바꿀 수 있어요.' },
    { t: '아이에게 넘겨주세요', d: '준비되면 파란 ‘아이에게 넘겨주기’ 버튼을 누르고 폰을 아이에게 건네주세요.' },
    { t: '가로 화면은 아이 모드', d: '아이는 영어 화면에서 오늘의 게임을 차례로 해요. 말하기 게임은 처음 한 번 마이크를 허용해 주세요.' },
    { t: '잠금 2초 꾹, 부모 화면으로', d: '오른쪽 위 잠금 버튼을 2초 동안 누르면 돌아와요. 아이가 실수로 나오지 않아요.' },
    { t: '리포트로 확인해요', d: '말한 단어, 소리 실력, 놀이 시간을 아이마다 따로 볼 수 있어요.' },
  ];
  const STEPS_MORE = {
    first: { t: '아이를 골라요', d: '홈 왼쪽 위 이름을 누르면 바꿀 수 있어요. 기록은 아이마다 따로 남아요.' },
    last: { t: '함께 하는 게임', d: PG.appSteps[4].d + ' ‘함께’ 탭에서 시작해요.' },
  };
  let obIdx = 0, obFirst = false;
  function obVis(i) {
    const k = K(), plan = k.plan.map(G);
    const phone = (hl) => `<div class="mk-phone">
        <span class="mk-t"></span><span class="mk-s"></span>
        <div class="mk-card ${hl === 'list' ? 'mk-hl' : ''}">${plan.map(g => `<span class="mk-row"><img src="${g.img}" alt=""><span><i></i><i></i></span></span>`).join('')}</div>
        <span class="mk-cta ${hl === 'cta' ? 'mk-hl' : ''}">${ic('handoff')}아이에게 넘겨주기</span>
        <span class="mk-tab"><i></i><i></i><i></i><i></i></span></div>`;
    if (i === 0) return `<div class="mk-wrap">${phone('list')}<span class="mk-badge">${ic('clock', 's16')}3판 · 약 10분</span></div>`;
    if (i === 1) return `<div class="mk-hand">${phone('cta')}<span class="mk-arrow">${ic('arrowR')}</span>${av(k, 's76 ring')}</div>`;
    if (i === 2) return `<div class="mk-col"><div class="mk-land"><span class="mk-ring"></span><b>Today's Games</b><span class="mk-lock">${ic('lock')}</span>
        <div class="mk-tiles">${plan.map(g => `<span><img src="${g.img}" alt=""></span>`).join('')}</div></div>
        <span class="pill white">${ic('mic', 's16')}마이크 허용</span></div>`;
    if (i === 3) return `<div class="mk-col"><div class="mk-lockbig"><svg class="ring" viewBox="0 0 120 120"><circle class="t" cx="60" cy="60" r="54"/><circle class="v" cx="60" cy="60" r="54"/></svg>${ic('lock')}</div>
        <div class="mk-flow">${ic('tablet')}${ic('arrowR', 's20')}${ic('phone')}<span class="pill white">${ic('clock', 's16')}2초 꾹</span></div></div>`;
    return `<div class="mk-rep">${GAUGE.map(g => `<span class="mk-g"><span class="gi">${ic(g.ic, 's16')}</span><span class="tr"><i style="width:${g.v}%"></i></span><b>${g.v}</b></span>`).join('')}
        <span class="mk-words">${['moon', 'mouse', 'milk', 'map', 'monkey'].map(w => `<span><img src="assets/words/${w}.webp" alt=""></span>`).join('')}</span></div>`;
  }
  function renderOnboard() {
    $('#vOnboard').innerHTML = `
      <div class="ob">
        <div class="ob-top"><span class="ob-count" id="obCount"></span><button class="ob-skip" data-ob="skip">${obFirst ? '건너뛰기' : '닫기'}</button></div>
        <div class="ob-vp" id="obVp"><div class="ob-track" id="obTrack">${OB.map((s, i) => `
          <div class="ob-slide" aria-hidden="${i !== obIdx}"><div class="ob-vis">${obVis(i)}</div><h2>${s.t}</h2><p>${s.d}</p></div>`).join('')}</div></div>
        <div class="ob-dots" id="obDots">${OB.map(() => '<i></i>').join('')}</div>
        <div class="ob-nav" id="obNav"><button class="cta ghost" data-ob="prev">${ic('chevL')}이전</button><button class="cta" data-ob="next" id="obNext"></button></div>
      </div>`;
    obSync();
  }
  function obSync() {
    const last = obIdx === OB.length - 1;
    $('#obTrack').style.transform = `translateX(${-obIdx * 100}%)`;
    $$('#obTrack .ob-slide').forEach((el, i) => el.setAttribute('aria-hidden', i !== obIdx));
    $$('#obDots i').forEach((d, i) => d.classList.toggle('on', i === obIdx));
    $('#obCount').textContent = `${obIdx + 1} / ${OB.length}`;
    $('#obNav').classList.toggle('first', obIdx === 0);
    $('#obNext').innerHTML = last ? `${ic('check')}시작하기` : `다음${ic('arrowR')}`;
  }
  function obGo(step) {
    if (step === 'skip' || (step === 'next' && obIdx === OB.length - 1)) return obDone(step === 'skip');
    obIdx = Math.max(0, Math.min(OB.length - 1, obIdx + (step === 'prev' ? -1 : 1)));
    obSync();
  }
  function obDone(skipped) {
    const first = obFirst;
    S.onboarded = true; save(); obFirst = false;
    if (first) { go('home'); return toast(skipped ? '가이드는 홈 아래에서 다시 볼 수 있어요' : '준비 끝! 오늘의 놀이예요'); }
    back();
  }

  /* ── 화면: 홈 ── */
  let lastFresh = null;
  function renderHome() {
    const fresh = lastFresh; lastFresh = null;
    const k = K(), n = doneCount();
    const ring = (frac) => {
      const C = 2 * Math.PI * 18.5;
      return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18.5" fill="none" stroke="var(--brand-100)" stroke-width="2.5"/>
        <circle cx="20" cy="20" r="18.5" fill="none" stroke="var(--brand)" stroke-width="2.5" stroke-linecap="round"
        stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - frac)}"/></svg>`;
    };
    const days = WEEK.map(([d, n2], i) => {
      const today = i === TODAY, done = today && n === 3;
      return `<div class="day ${today ? 'today' : ''} ${done ? 'done' : ''}">${d}<span class="dc">${today && !done ? ring(n / 3) : ''}${done ? ic('check', 's20') : n2}</span></div>`;
    }).join('');
    const words = ['moon', 'monkey', 'mouse', 'milk', 'map'].map(w =>
      `<button class="word" data-say="${w}"><span class="wp"><img src="assets/words/${w}.webp" alt=""></span>${w}</button>`).join('');
    const nextId = k.plan.find(id => !k.done.includes(id));
    const rows = k.plan.map(id => {
      const g = G(id), done = k.done.includes(id);
      return `<div class="grow ${done ? 'done' : ''}">
        <span class="cv"><img src="${g.img}" alt="">${id === nextId ? '<span class="next-tag">다음</span>' : ''}</span>
        <span class="gm"><b>${g.title}</b><small>${g.ko}</small><span class="chips">${skillChips(g)}<span class="chip-s">${ic('clock')}${g.mins}분</span></span></span>
        ${done ? `<span class="st done ${fresh === id ? 'fresh' : ''}">${ic('check')}</span>`
               : `<button class="st swap" data-swap="${id}" aria-label="다른 게임으로 바꾸기">${ic('swap', 's20')}</button>`}
      </div>`;
    }).join('');
    $('#vHome').innerHTML = `
      <div class="topbar">
        <button class="kid-chip" data-sheet="kids" aria-label="아이 바꾸기">${av(k)}<b>${esc(k.name)}</b><span>${k.age}세</span>${ic('chevD')}</button>
        <button class="icon-btn dot-badge" aria-label="알림">${ic('bell')}</button>
      </div>
      <div class="hello"><div class="eyebrow">12월 7일 월요일</div><div class="h1">오늘의 놀이</div></div>
      <div class="card week-card"><div class="week">${days}</div></div>
      <div class="sec"><h2>오늘의 추천</h2><span class="meta">1인 · 약 ${planMins()}분</span></div>
      <div class="card">
        <div class="prog"><b>오늘 <em>${n}</em>/3</b>${segs(n)}</div>
        <div class="rows">${rows}</div>
      </div>
      <div class="sec"><h2>이번 주 수업</h2><span class="meta">FPR K · Unit 1</span></div>
      <div class="card">
        <div class="lesson-top"><div class="ltile">Mm</div><div><h4>Lesson 1 · Mm</h4><p>/m/ 으로 시작하는 단어 18개 · 추천 게임에 나와요</p></div></div>
        <div class="words">${words}<span class="word"><span class="wp more">+13</span>더 보기</span></div>
      </div>
      <div class="sec"><h2>부모 가이드</h2><span class="meta">게임 ${window.GAMES.length}개 · 질문 ${PG.faq.length}개</span></div>
      <div class="card gcard">
        <div class="gc-top"><img src="assets/chars/bobo-point.webp" alt=""><div><h4>처음이라면 여기부터</h4><p>노는 법과 부모님 팁을 모았어요</p></div></div>
        <div class="gc-btns">
          <button data-go="guide">${ic('book')}사용 가이드</button>
          <button data-go="games-guide">${ic('gamepad')}게임 설명</button>
          <button data-go="faq">${ic('help')}자주 묻는 질문</button>
        </div>
      </div>
      <div class="cta-wrap"><button class="cta" data-go="kid">${ic('handoff')}아이에게 넘겨주기 <small>${Math.max(0, S.minutes - doneMins())}분 남음</small></button></div>`;
  }

  /* ── 아이 바꾸기 시트 ── */
  function openSheet() {
    $('#sheet').innerHTML = `
      <button class="sheet-scrim" data-sheet-close aria-label="닫기" tabindex="-1"></button>
      <div class="sheet-panel" role="dialog" aria-label="아이 바꾸기">
        <span class="grab"></span>
        <div class="sheet-h"><h3>아이 바꾸기</h3><button class="icon-btn" data-sheet-close aria-label="닫기">${ic('x')}</button></div>
        ${S.kids.map(k => {
          const n = doneCount(k), on = k.id === S.kidId;
          return `<button class="krow ${on ? 'on' : ''}" data-switch="${k.id}">${av(k, 's44')}
            <span class="km"><b>${esc(k.name)}<span>${k.age}세</span></b><small>오늘 ${n}/3</small></span>${segs(n)}
            <span class="sel ${on ? '' : 'off'}">${ic('check', 's16')}</span></button>`;
        }).join('')}
        <button class="krow add" data-go="addkid"><span class="av s44 plus">${ic('plus', 's20')}</span><span class="km"><b>아이 추가</b></span>${ic('chevR', 'cv-ic')}</button>
      </div>`;
    requestAnimationFrame(() => requestAnimationFrame(() => $('#sheet').classList.add('on')));
    $('#sheet').setAttribute('aria-hidden', 'false');
  }
  function closeSheet() {
    const sh = $('#sheet'); if (!sh.classList.contains('on')) return;
    sh.classList.remove('on'); sh.setAttribute('aria-hidden', 'true');
  }

  /* ── 게임 설명 블록 (가이드 상세 · 함께 상세가 같이 씀) ── */
  const TOGETHER = ['eye-catch', 'croco', 'magic-block'];
  const HOWTO = { // 안내 사진(assets/family)에 맞춘 짧은 설명
    'eye-catch': [['두 카드 함께 보기', '마주 앉아 가운데 두 카드를 봐요'], ['같은 그림 먼저 찾기', '찾으면 내 버튼을 눌러요'], ['그림 이름 말하기', '말해야 카드를 가져가요']],
    'croco': [['번갈아 이빨 누르기', '한 사람씩 이빨을 하나 골라요'], ['나온 단어 듣기', '그림 카드와 /m/ 소리를 들어요'], ['따라 말하기', '말하면 다음 사람 차례']],
    'magic-block': [['캐릭터 고르기', 'Player 1 · Player 2 를 정해요'], ['m 블럭 빼기', '친구와 번갈아 m 단어 블럭을 빼요'], ['단어 소리 내어 읽기', '마이크를 보고 말해요']],
  };
  const gameHead = g => `
      <div class="dhero"><img src="${g.img}" alt=""></div>
      <div class="dhead"><h2>${g.title}<span>${g.ko}</span></h2><p>${g.tagline}</p>
        <div class="chips">${infoChips(g, 'pill grey', 's16')}</div></div>`;
  function gameInfo(id) {
    const gd = PG.games[id]; if (!gd) return '';
    return `
      <div class="card info-c"><div class="ih"><span class="gi">${ic('target', 's20')}</span><h3>배우는 것</h3></div><p>${gd.learn}</p></div>
      <div class="sec"><h2>이렇게 놀아요</h2><span class="meta">${gd.how.length}단계</span></div>
      <div class="card"><ol class="usteps">${gd.how.map((t, i) => `<li><span class="n">${i + 1}</span><p>${t}</p></li>`).join('')}</ol></div>
      ${HOWTO[id] ? `<div class="sec"><h2>화면으로 보기</h2><span class="meta">실제 게임 화면</span></div>
      <div class="card"><div class="steps">${HOWTO[id].map(([t, d], i) => `
        <div class="step"><span class="si"><img src="assets/family/${id}-${i + 1}.webp" alt=""><span class="no">${i + 1}</span></span>
        <span><b>${t}</b><small>${d}</small></span></div>`).join('')}</div></div>` : ''}
      <div class="card info-c tip-c"><div class="ih"><span class="gi">${ic('bulb', 's20')}</span><h3>부모님 팁</h3></div><p>${gd.tip}</p></div>`;
  }

  /* ── 화면: 함께 ── */
  function renderTogether() {
    $('#vTogether').innerHTML = `
      <div class="topbar"><span></span><button class="icon-btn" aria-label="알림">${ic('bell')}</button></div>
      <div class="hello" style="padding-top:0"><div class="eyebrow">부모님과 함께</div><div class="h1">함께 놀아요</div></div>
      <div class="tg-ready"><span class="pill white">${ic('tablet', 's16')}태블릿 1대</span><span class="pill white">${ic('sofa', 's16')}나란히 앉기</span><span class="pill white">${ic('together', 's16')}2인</span></div>
      ${TOGETHER.map(id => {
        const g = G(id);
        return `<button class="tcard" data-detail="${id}">
          <span class="cv"><img src="${g.img}" alt=""><span class="pill white">${ic('together', 's16')}부모님과 함께</span></span>
          <span class="tb"><div><h4>${g.title}<span>${g.ko}</span></h4><p>${g.tagline}</p>
            <span class="chips" style="gap:10px">${skillChips(g)}<span class="chip-s">${ic('clock')}${g.mins}분</span></span></div>${ic('chevR')}</span>
        </button>`;
      }).join('')}`;
  }
  let detailId = 'eye-catch';
  function renderDetail() {
    const g = G(detailId);
    $('#vDetail').innerHTML = `
      <div class="dtop"><button class="icon-btn" data-go="together" aria-label="뒤로">${ic('chevL')}</button><b>함께 놀아요</b></div>
      ${gameHead(g)}
      ${gameInfo(detailId)}
      <div class="cta-wrap"><button class="cta" data-play="${g.id}">${ic('play')}함께 시작하기</button></div>`;
  }

  /* ── 화면: 가이드 ── */
  function renderGuide() {
    const steps = [STEPS_MORE.first, ...OB, STEPS_MORE.last];
    $('#vGuide').innerHTML = `
      <div class="dtop"><button class="icon-btn" data-back aria-label="뒤로">${ic('chevL')}</button><b>부모 가이드</b></div>
      <button class="replay" data-go="onboard"><span class="rp-thumb">${ic('phone')}</span>
        <span class="rp-m"><b>처음 안내 다시 보기</b><small>그림으로 보는 ${OB.length}장</small></span><span class="rp-play">${ic('play', 's20')}</span></button>
      <div class="sec"><h2>사용 가이드</h2><span class="meta">${steps.length}단계</span></div>
      <div class="card"><ol class="usteps">${steps.map((s, i) => `<li><span class="n">${i + 1}</span><span><b>${s.t}</b><small>${s.d}</small></span></li>`).join('')}</ol></div>
      <div class="sec"><h2>게임 설명</h2><button class="sec-link" data-go="games-guide">전체 ${window.GAMES.length}개${ic('chevR')}</button></div>
      <div class="card"><div class="gg-grid">${window.GAMES.map(g => `
        <button data-gguide="${g.id}"><span class="cv"><img src="${g.img}" alt=""></span><b>${g.title}</b><small>${g.players}인 · ${g.mins}분</small></button>`).join('')}</div></div>
      <div class="sec"><h2>자주 묻는 질문</h2><button class="sec-link" data-go="faq">전체 ${PG.faq.length}개${ic('chevR')}</button></div>
      <div class="card list">${PG.faq.slice(0, 3).map((f, i) => `
        <button class="srow" data-faq="${i}"><span class="qmark">Q</span><span class="sm"><b>${f.q}</b></span>${ic('chevR', 'cv-ic')}</button>`).join('')}</div>`;
  }
  let ggFilter = 'all';
  function renderGamesGuide() {
    const list = window.GAMES.filter(g => ggFilter === 'all' || g.players === +ggFilter);
    const cnt = p => window.GAMES.filter(g => g.players === p).length;
    $('#vGamesGuide').innerHTML = `
      <div class="dtop"><button class="icon-btn" data-back aria-label="뒤로">${ic('chevL')}</button><b>게임 설명</b></div>
      <div class="wfilter gg-f">
        <button data-gf="all" class="${ggFilter === 'all' ? 'on' : ''}">전체 ${window.GAMES.length}</button>
        <button data-gf="1" class="${ggFilter === '1' ? 'on' : ''}">${ic('user', 's16')}혼자 ${cnt(1)}</button>
        <button data-gf="2" class="${ggFilter === '2' ? 'on' : ''}">${ic('together', 's16')}함께 ${cnt(2)}</button>
      </div>
      <div class="card">${list.map(g => `
        <button class="grow gg-row" data-gguide="${g.id}"><span class="cv"><img src="${g.img}" alt=""></span>
          <span class="gm"><b>${g.title}</b><small>${g.ko}</small><span class="chips">${infoChips(g)}</span></span>${ic('chevR', 'cv-ic')}</button>`).join('')}
      </div>`;
  }
  let guideId = 'phonics-run';
  function renderGameGuide() {
    const g = G(guideId);
    $('#vGameGuide').innerHTML = `
      <div class="dtop"><button class="icon-btn" data-back aria-label="뒤로">${ic('chevL')}</button><b>게임 설명</b></div>
      ${gameHead(g)}
      ${gameInfo(g.id)}
      <div class="cta-wrap"><button class="cta" data-handoff="${g.id}">${ic('handoff')}아이에게 넘겨서 시작</button></div>`;
  }
  let faqOpen = 0;
  function renderFaq() {
    $('#vFaq').innerHTML = `
      <div class="dtop"><button class="icon-btn" data-back aria-label="뒤로">${ic('chevL')}</button><b>자주 묻는 질문</b></div>
      <div class="card acc">${PG.faq.map((f, i) => `
        <div class="acc-i ${faqOpen === i ? 'on' : ''}">
          <button class="acc-q" data-acc="${i}" aria-expanded="${faqOpen === i}"><span class="qmark">Q</span><b>${f.q}</b>${ic('chevD')}</button>
          <div class="acc-a"><div><p>${f.a.replace(/\(([^)]*정책 확정[^)]*)\)/, '<span class="ph">($1)</span>')}</p></div></div>
        </div>`).join('')}
      </div>
      <button class="replay faq-more" data-go="games-guide"><span class="rp-thumb soft">${ic('gamepad')}</span>
        <span class="rp-m"><b>게임마다 노는 법이 궁금하면</b><small>게임 설명 ${window.GAMES.length}개</small></span>${ic('chevR', 'cv-ic')}</button>`;
  }

  /* ── 화면: 리포트 ── */
  function renderReport() {
    const list = SAID.filter(w => wordFilter === 'all' || w[1] === wordFilter);
    const cnt = k => SAID.filter(w => w[1] === k).length;
    const isThis = S.week === 'this';
    const mins = isThis ? [doneMins() + 1, null, null, null, null] : MINS_LAST;
    const days = isThis ? WEEK : LAST;
    const max = 20, goal = S.minutes;
    const total = mins.reduce((a, m) => a + (m || 0), 0), played = mins.filter(m => m).length;
    $('#vReport').innerHTML = `
      <div class="topbar"><span></span><button class="icon-btn" aria-label="알림">${ic('bell')}</button></div>
      <div class="hello" style="padding-top:0"><div class="eyebrow">Lesson 1 · Mm</div><div class="h1">${esc(K().name)} 리포트</div></div>
      <div class="card">
        <div class="card-h"><h3>소리 실력</h3><span class="meta">항목마다 0–100</span></div>
        <div class="gauges">${GAUGE.map(g => `
          <div class="gauge"><span class="gi">${ic(g.ic)}</span><b>${g.t}<small>${g.d}</small></b>
            <span class="gv">${g.v}<small>+${g.dv}</small></span><span class="track"><i data-w="${g.v}"></i></span></div>`).join('')}
        </div>
        <div class="g-scale"><span>0</span><span>50</span><span>100</span></div>
      </div>
      <div class="card">
        <div class="card-h"><h3>말한 단어</h3><span class="meta">이번 주 · ${SAID.length}개</span></div>
        <div class="wfilter">
          <button data-wf="all" class="${wordFilter === 'all' ? 'on' : ''}">전체 ${SAID.length}</button>
          <button data-wf="ok" class="${wordFilter === 'ok' ? 'on' : ''}">잘했어요 ${cnt('ok')}</button>
          <button data-wf="retry" class="${wordFilter === 'retry' ? 'on' : ''}">다시 해 봐요 ${cnt('retry')}</button>
        </div>
        ${list.map(([w, st, game, when]) => `
          <div class="wrow"><span class="wp"><img src="assets/words/${w}.webp" alt=""></span>
            <span class="wm"><b>${w}</b><small>${game} · ${when}</small></span>
            <span class="badge ${st}">${st === 'ok' ? '잘했어요' : '다시 해 봐요'}</span>
            <button class="playbtn" data-say="${w}" aria-label="다시 듣기">${ic('play')}</button></div>`).join('')}
      </div>
      <div class="card">
        <div class="card-h"><h3>놀이 시간</h3>
          <span class="seg"><button data-wk="last" class="${!isThis ? 'on' : ''}">지난 주</button><button data-wk="this" class="${isThis ? 'on' : ''}">이번 주</button></span></div>
        <div class="bars-sum"><b>${total}분</b><span>${isThis ? '12.7 – 12.11' : '11.30 – 12.4'} · ${played}일 놀았어요</span></div>
        <div class="bars"><div class="goal" style="bottom:${goal / max * 130}px"><span>목표 ${goal}분</span></div>
          ${mins.map((m, i) => `<div class="bar ${m == null ? 'empty' : ''} ${isThis && i === TODAY ? 'today' : ''}"><em>${m == null ? '–' : m}</em><i data-h="${m == null ? 0 : m / max * 130}"></i></div>`).join('')}</div>
        <div class="bar-days">${days.map(([d, n], i) => `<span class="${isThis && i === TODAY ? 'today' : ''}">${d} ${n}</span>`).join('')}</div>
      </div>`;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      $$('#vReport .track i').forEach(i => i.style.width = i.dataset.w + '%');
      $$('#vReport .bar i').forEach(i => i.style.height = i.dataset.h + 'px');
    }));
  }

  /* ── 화면: 설정 ── */
  function renderSettings() {
    $('#vSettings').innerHTML = `
      <div class="topbar"><span></span></div>
      <div class="hello" style="padding-top:0"><div class="h1">설정</div></div>
      <div class="set-g"><h3>아이 프로필 관리 · ${S.kids.length}명</h3><div class="card">
        ${S.kids.map(k => {
          const on = k.id === S.kidId;
          return `<button class="srow" data-set-kid="${k.id}">${av(k, 's44')}
            <span class="sm"><b>${esc(k.name)} <span class="age">${k.age}세 · ${CH[k.char]?.name || ''}</span></b><small>오늘 ${doneCount(k)}/3 · ${doneMins(k)}분</small></span>
            ${on ? '<span class="pill brand">지금 선택</span>' : `<span class="pill grey">선택</span>`}</button>`;
        }).join('')}
        <button class="srow" data-go="addkid"><span class="av s44 plus">${ic('plus', 's20')}</span><span class="sm"><b>아이 추가</b><small>이름 · 나이 · 캐릭터</small></span>${ic('chevR', 'cv-ic')}</button>
      </div></div>
      <div class="set-g"><h3>하루 놀이 시간</h3><div class="card"><div class="opt-chips">
        ${[10, 15, 20].map(m => `<button data-min="${m}" class="${S.minutes === m ? 'on' : ''}">${ic('clock', 's20')}${m}분</button>`).join('')}
      </div></div></div>
      <div class="set-g"><h3>게임 · ${window.GAMES.length - S.off.length}개 켜짐</h3><div class="card">
        ${window.GAMES.map(g => {
          const on = !S.off.includes(g.id);
          return `<button class="srow ${on ? '' : 'off'}" data-toggle="${g.id}"><span class="cv"><img src="${g.img}" alt=""></span>
            <span class="sm"><b>${g.title}</b><small>${g.ko} · ${g.players}인 · ${g.mins}분</small></span><span class="sw ${on ? 'on' : ''}" role="switch" aria-checked="${on}"></span></button>`;
        }).join('')}
      </div></div>
      <div class="set-g"><h3>튜터 목소리</h3><div class="card"><div class="opt-chips">
        <button data-voice="ko" class="${S.voice === 'ko' ? 'on' : ''}">한국어</button><button data-voice="en" class="${S.voice === 'en' ? 'on' : ''}">English</button>
      </div></div></div>
      <div class="set-g"><h3>아이 모드</h3><div class="card">
        <div class="srow"><span class="si-ic">${ic('mic', 's20')}</span><span class="sm"><b>마이크</b><small>말하기 놀이에 필요해요</small></span>
          <button class="mini-btn ${S.mic === 'granted' ? 'ok' : ''}" data-mic>${S.mic === 'granted' ? ic('check', 's16') + '허용됨' : S.mic === 'denied' ? '막혀 있음' : '확인하기'}</button></div>
        <div class="srow"><span class="lock-demo"><svg class="ring" viewBox="0 0 36 36"><circle cx="18" cy="18" r="16" stroke="var(--line)"/><circle cx="18" cy="18" r="16" stroke="var(--brand)" stroke-dasharray="100.5" stroke-dashoffset="35" stroke-linecap="round"/></svg>${ic('lock', 's16')}</span>
          <span class="sm"><b>나가기</b><small>잠금 버튼 2초 꾹</small></span></div>
      </div></div>
      <div class="set-g"><h3>가이드</h3><div class="card">
        <button class="srow" data-go="guide"><span class="si-ic">${ic('book', 's20')}</span><span class="sm"><b>사용 가이드</b><small>앱 쓰는 순서 ${OB.length + 2}단계</small></span>${ic('chevR', 'cv-ic')}</button>
        <button class="srow" data-go="games-guide"><span class="si-ic">${ic('gamepad', 's20')}</span><span class="sm"><b>게임 설명</b><small>배우는 것 · 노는 법 · 부모님 팁</small></span>${ic('chevR', 'cv-ic')}</button>
        <button class="srow" data-go="faq"><span class="si-ic">${ic('help', 's20')}</span><span class="sm"><b>자주 묻는 질문</b><small>${PG.faq.length}개</small></span>${ic('chevR', 'cv-ic')}</button>
        <button class="srow" data-go="onboard"><span class="si-ic">${ic('play', 's20')}</span><span class="sm"><b>처음 안내 다시 보기</b><small>그림으로 보는 ${OB.length}장</small></span>${ic('chevR', 'cv-ic')}</button>
      </div></div>
      <div class="set-g"><h3>계정</h3><div class="card">
        <div class="srow"><span class="si-ic">${ic('user', 's20')}</span><span class="sm"><b>${S.guest ? '둘러보기 중' : '학부모 계정'}</b><small>${S.guest ? '로그인하면 기록이 저장돼요' : S.account && S.account !== '학부모 계정' ? esc(S.account) : '아이디로 로그인했어요'}</small></span></div>
        <button class="srow" data-logout><span class="si-ic">${ic(S.guest ? 'login' : 'logout', 's20')}</span><span class="sm"><b>${S.guest ? '로그인하기' : '로그아웃'}</b></span>${ic('chevR', 'cv-ic')}</button>
      </div></div>`;
  }
  function logout() {
    const wasGuest = S.guest;
    S.loggedIn = false; S.guest = false; S.account = ''; save();
    stack = []; go('login');
    if (!wasGuest) toast('로그아웃했어요');
  }

  /* ── 아이 모드 ── */
  let kidPick = null, pickDone = false, kidFrom = 'home';
  function renderKid() {
    const k = K();
    const left = Math.max(0, S.minutes - doneMins()), C = 2 * Math.PI * 22;
    const ids = kidPick ? [kidPick] : k.plan;
    const nextId = kidPick ? (pickDone ? null : kidPick) : k.plan.find(id => !k.done.includes(id));
    const n = doneCount();
    $('#kid').innerHTML = `
      <span class="cloud c3"></span><span class="cloud c1"></span><span class="cloud c2"></span><span class="ground"></span>
      <div class="k-top">
        <div class="k-ring" aria-label="${left} minutes left"><svg viewBox="0 0 52 52"><circle class="rt" cx="26" cy="26" r="22"/>
          <circle class="rv" cx="26" cy="26" r="22" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - left / S.minutes)}"/></svg><b>${left}</b><small>min</small></div>
        <div class="k-title"><h1>${kidPick ? 'Let\'s Play!' : 'Today\'s Games'}</h1></div>
        <button class="k-lock" id="kLock" aria-label="Hold to exit"><svg class="ring" viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/></svg>${ic('lock')}</button>
      </div>
      <div class="k-tiles">${ids.map((id, i) => {
        const g = G(id), done = kidPick ? pickDone : k.done.includes(id);
        return `<button class="k-tile ${kidPick ? 'solo' : ''} ${done ? 'done' : ''} ${id === nextId ? 'next' : ''}" data-kplay="${id}">
          ${kidPick ? '' : `<span class="num">${done ? ic('check') : i + 1}</span>`}
          <span class="cv"><img src="${g.img}" alt=""><span class="go"><span>${done ? `<svg viewBox="0 0 24 24">${P.swap}</svg>` : `<svg viewBox="0 0 24 24">${P.play}</svg>`}</span></span></span>
          <span class="tn">${g.title}${g.skills.map(s => ic(SKILL[s][0])).join('')}${g.players === 2 ? ic('together') : ''}</span></button>`;
      }).join('')}</div>
      <img class="k-nunu" src="${CH[k.char]?.jump || CH.nunu.jump}" alt="">
      ${kidPick ? '' : `<div class="k-track">${[0, 1, 2].map(i => `<span class="ks ${i < n ? 'on' : ''}"><svg viewBox="0 0 24 24">${P.star}</svg></span><span class="kl ${i < n - 1 || (i === 2 && n === 3) ? 'on' : ''}"></span>`).join('')}
        <span class="ks gift ${n === 3 ? 'on' : ''}"><svg viewBox="0 0 24 24">${P.gift}</svg></span></div>`}`;
    bindLock();
  }
  let lockTimer = null;
  function bindLock() {
    const b = $('#kLock');
    const start = e => { e.preventDefault(); b.classList.add('holding'); clearTimeout(lockTimer); lockTimer = setTimeout(() => { b.classList.remove('holding'); exitKid(); }, 2000); };
    const stop = () => { b.classList.remove('holding'); clearTimeout(lockTimer); };
    b.addEventListener('pointerdown', start);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => b.addEventListener(t, stop));
  }

  /* ── 기기 회전 ── */
  const device = $('#device'), screen = $('#screen'), holder = $('#holder');
  const isPhone = () => matchMedia('(max-width: 500px), (pointer: coarse) and (max-height: 500px)').matches;
  let mode = 'parent'; // parent | kid | play
  let playFrom = null;
  function fit() {
    document.body.classList.toggle('phone', isPhone());
    if (isPhone()) { holder.style.setProperty('--s', 1); return; }
    const land = device.classList.contains('land');
    const w = land ? 868 : 414, h = land ? 414 : 868;
    const s = Math.min(1, (innerHeight - 56) / h, (innerWidth - 40) / w);
    holder.style.setProperty('--s', s.toFixed(3));
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function toLand(show) {
    if (device.classList.contains('land')) { show(); return; }
    if (isPhone()) { device.classList.add('land'); show(); return; }
    screen.classList.add('veil');
    await wait(120);
    device.classList.add('turning');
    await wait(640);
    device.style.transition = 'none';
    device.classList.remove('turning'); device.classList.add('land');
    void device.offsetWidth; device.style.transition = '';
    show(); fit();
    await wait(60); screen.classList.remove('veil');
  }
  async function toPortrait(show) {
    if (!device.classList.contains('land')) { show(); return; }
    if (isPhone()) { device.classList.remove('land'); show(); return; }
    screen.classList.add('veil');
    await wait(200);
    device.style.transition = 'none';
    device.classList.remove('land'); device.classList.add('turning');
    show();
    void device.offsetWidth; device.style.transition = '';
    device.classList.remove('turning');
    await wait(640); fit();
    screen.classList.remove('veil');
  }
  function showParent(view) {
    mode = 'parent';
    document.body.classList.remove('kidmode');
    $('#kid').classList.remove('on'); $('#player').classList.remove('on'); $('#parent').style.display = '';
    showView(view);
  }
  function enterKid(pick) {
    if (mode === 'kid') return;
    closeSheet();
    kidPick = pick && G(pick) ? pick : null; pickDone = false;
    kidFrom = cur() || 'home';
    toLand(() => {
      mode = 'kid'; document.body.classList.add('kidmode');
      $('#parent').style.display = 'none'; $('#player').classList.remove('on');
      renderKid(); $('#kid').classList.add('on');
    });
  }
  function exitKid() {
    const to = kidFrom || 'home';
    toPortrait(() => { kidPick = null; showParent(to); });
  }

  /* ── 게임 (iframe) ── */
  let curGame = null;
  function openGame(id, from) {
    const g = G(id); playFrom = from; curGame = id;
    if (from === 'kid' && mode !== 'kid' && mode !== 'play') kidFrom = cur() || 'home';
    const pl = $('#player');
    const go = () => {
      mode = 'play'; document.body.classList.add('kidmode');
      $('#parent').style.display = 'none';
      FullPlay.open(g.url, closeGame, { host: pl.parentElement });   // fills the phone screen, no back button or bar (shared js/fullplay.js)
    };
    toLand(go);
  }
  function closeGame() {
    const id = curGame; curGame = null;
    const k = K();
    FullPlay.dismiss(); $('#gameFrame').src = 'about:blank';
    $('#player').classList.remove('on');
    let fresh = null;
    if (id && k.plan.includes(id) && !k.done.includes(id)) { k.done.push(id); save(); fresh = id; }
    if (playFrom === 'kid') {
      if (kidPick && id === kidPick) pickDone = true;
      mode = 'kid'; renderKid(); $('#kid').classList.add('on');
      lastFresh = fresh;
    } else {
      toPortrait(() => { showParent('together-detail'); });
    }
  }
  $('#playerBack').innerHTML = ic('arrowL');
  $('#playerBack').addEventListener('click', closeGame);

  /* ── 뷰 전환 (탭 4개 + 그 아래로 쌓이는 하위 화면) ── */
  const TABS = [['home', 'home', '홈'], ['together', 'together', '함께'], ['report', 'report', '리포트'], ['settings', 'settings', '설정']];
  const MAIN = TABS.map(t => t[0]);
  const FULL = ['login', 'kids', 'addkid', 'onboard']; // 탭바 없는 화면
  const WHITE = ['login', 'onboard'];
  const RENDER = {
    login: renderLogin, kids: renderKids, addkid: renderAddKid, onboard: renderOnboard,
    home: renderHome, together: renderTogether, 'together-detail': renderDetail, report: renderReport, settings: renderSettings,
    guide: renderGuide, 'games-guide': renderGamesGuide, 'game-guide': renderGameGuide, faq: renderFaq,
  };
  let stack = [];
  const cur = () => stack[stack.length - 1];
  function push(v) {
    if (MAIN.includes(v) || v === 'login') stack = [v];
    else if (stack.length > 1 && stack[stack.length - 2] === v) stack.pop();
    else if (cur() !== v) stack.push(v);
  }
  function back() {
    if (stack.length > 1) stack.pop(); else stack = [S.loggedIn ? 'home' : 'login'];
    showView(cur());
  }
  function showView(v) {
    if (!RENDER[v]) v = 'home';
    RENDER[v]();
    $$('.view').forEach(el => el.classList.toggle('on', el.dataset.view === v));
    const full = FULL.includes(v);
    $('#parent').classList.toggle('notab', full);
    $('#parent').classList.toggle('white', WHITE.includes(v));
    const tab = v === 'together-detail' ? 'together' : ([...stack].reverse().find(x => MAIN.includes(x)) || 'home');
    $('#tabbar').innerHTML = full ? '' : TABS.map(([k, icn, label]) => `<button class="tab ${k === tab ? 'on' : ''}" data-go="${k}">${ic(icn)}${label}</button>`).join('');
    const el = document.querySelector(`.view[data-view="${v}"]`); if (el) el.scrollTop = 0;
  }

  /* ── 소리 (시안: 기기 TTS로 단어 읽기) ── */
  function say(word, btn) {
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(word); u.lang = 'en-US'; u.rate = .8;
      if (btn) { btn.classList.add('on'); u.onend = () => btn.classList.remove('on'); }
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  let toastT;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1800); }

  /* ── 클릭 (버튼에만 — body/html 에는 data-* 를 두지 않는다) ── */
  document.addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t) return;
    const d = t.dataset;
    if (d.go) { if (d.go !== 'kid') closeSheet(); return window.go(d.go); }
    if ('back' in d) return back();
    if (d.login) return doLogin(d.login);
    if (d.kid) return pickKid(d.kid, 'page');
    if (d.switch) return pickKid(d.switch, 'sheet');
    if (d.setKid) return pickKid(d.setKid, 'settings');
    if (d.sheet) return openSheet();
    if ('sheetClose' in d) return closeSheet();
    if (d.age) { draft.age = +d.age; $$('#vAddkid [data-age]').forEach(b => b.classList.toggle('on', b === t)); $('#akAge').textContent = `${draft.age}세 · ${CH[draft.char].name}`; return; }
    if (d.char) {
      draft.char = d.char; $$('#vAddkid [data-char]').forEach(b => b.classList.toggle('on', b === t));
      $('#akAv img').src = CH[draft.char].face; $('#akAge').textContent = `${draft.age}세 · ${CH[draft.char].name}`; return;
    }
    if ('addsave' in d) return saveKid();
    if (d.ob) return obGo(d.ob);
    if (d.gguide) return window.go('game-guide', d.gguide);
    if (d.gf) { ggFilter = d.gf; return renderGamesGuide(); }
    if (d.faq) return window.go('faq', d.faq);
    if (d.acc) {
      const i = +d.acc; faqOpen = faqOpen === i ? -1 : i;
      $$('#vFaq .acc-i').forEach((el, j) => { el.classList.toggle('on', j === faqOpen); el.querySelector('.acc-q').setAttribute('aria-expanded', j === faqOpen); });
      return;
    }
    if (d.handoff) return enterKid(d.handoff);
    if ('logout' in d) return logout();
    if (d.detail) { detailId = d.detail; return window.go('together-detail', d.detail); }
    if (d.play) return openGame(d.play, 'parent');
    if (d.kplay) return openGame(d.kplay, 'kid');
    if (d.say) return say(d.say, t.classList.contains('playbtn') ? t : null);
    if (d.swap) {
      const k = K();
      const pool = window.GAMES.filter(g => g.players === 1 && !k.plan.includes(g.id) && !S.off.includes(g.id));
      if (!pool.length) return toast('바꿀 1인 게임이 없어요');
      const pick = pool[Math.floor(Math.random() * pool.length)];
      k.plan[k.plan.indexOf(d.swap)] = pick.id; save(); renderHome(); return toast(`${pick.title}(으)로 바꿨어요`);
    }
    if (d.wf) { wordFilter = d.wf; return renderReport(); }
    if (d.wk) { S.week = d.wk; save(); return renderReport(); }
    if (d.min) { S.minutes = +d.min; save(); renderSettings(); return; }
    if (d.voice) { S.voice = d.voice; save(); renderSettings(); return toast(d.voice === 'ko' ? '튜터가 한국어로 안내해요' : 'Tutor speaks English'); }
    if (d.toggle) {
      const i = S.off.indexOf(d.toggle);
      if (i >= 0) S.off.splice(i, 1); else S.off.push(d.toggle);
      save(); return renderSettings();
    }
    if ('mic' in d) {
      try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }); st.getTracks().forEach(x => x.stop()); S.mic = 'granted'; }
      catch (err) { S.mic = 'denied'; }
      save(); return renderSettings();
    }
  });
  /* 로그인 칸에서 Enter → 로그인, 아이 이름 → 미리보기 */
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing) return;
    if (e.target.closest && e.target.closest('#vLogin')) { e.preventDefault(); doLogin('id'); }
    else if (e.target.id === 'akName') { e.preventDefault(); e.target.blur(); }
  });
  document.addEventListener('input', e => {
    if (e.target.id !== 'akName') return;
    const v = e.target.value.trim(), p = $('#akPrev');
    p.textContent = v || '새 친구'; p.classList.toggle('empty', !v);
  });
  /* 첫 안내 — 밀어서 넘기기 */
  let swX = null;
  document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('#obVp')) swX = e.clientX; });
  document.addEventListener('pointerup', e => {
    if (swX == null) return;
    const dx = e.clientX - swX; swX = null;
    if (Math.abs(dx) < 40 || cur() !== 'onboard') return;
    if (dx < 0 && obIdx < OB.length - 1) obGo('next'); else if (dx > 0 && obIdx > 0) obGo('prev');
  });

  /* ── 공개 ── */
  function go(name, arg) {
    if (name === 'kid') return enterKid(arg || null);
    if (name === 'play') return openGame(arg || K().plan.find(id => !K().done.includes(id)) || K().plan[0], 'kid');
    if (name === 'together-detail' && arg) detailId = arg;
    if (name === 'game-guide' && arg && G(arg)) guideId = arg;
    if (name === 'faq') faqOpen = arg != null ? +arg : (cur() === 'faq' ? faqOpen : 0);
    if (name === 'onboard') { obIdx = 0; obFirst = !S.onboarded; }
    if (name === 'addkid') draft = { age: 5, char: ['bobo', 'tata', 'nunu'][S.kids.length % 3] };
    if (!RENDER[name]) name = 'home';
    push(name);
    if (mode !== 'parent') return toPortrait(() => showParent(name));
    showView(name);
  }
  window.go = go;

  $('#sbIcons').innerHTML = `
    <svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>
    <svg viewBox="0 0 16 12"><path d="M8 2.2c2.4 0 4.6.9 6.2 2.5l1.3-1.3A10.6 10.6 0 0 0 8 .3 10.6 10.6 0 0 0 .5 3.4l1.3 1.3A8.7 8.7 0 0 1 8 2.2zm0 3.7c1.4 0 2.7.5 3.6 1.4l1.3-1.3A7 7 0 0 0 8 4a7 7 0 0 0-4.9 2l1.3 1.3c.9-.9 2.2-1.4 3.6-1.4zM8 9.5l2-2a2.8 2.8 0 0 0-4 0z"/></svg>
    <svg viewBox="0 0 27 12"><rect x=".5" y=".5" width="23" height="11" rx="3.2" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="18" height="8" rx="2"/><path d="M25 4v4a2 2 0 0 0 0-4z" opacity=".5"/></svg>`;

  { const q = new URLSearchParams(location.search), g = q.get('go');      // deep link for the flow page: ?go=kids | addkid | onboard | game-guide&arg=croco | kid
    if (g) { if (!S.loggedIn) { S.loggedIn = true; } go(g, q.get('arg') || undefined); } else go(S.loggedIn ? 'home' : 'login'); }
  fit();
  addEventListener('resize', fit);
})();
