/* Phonics Home — full-screen game player shared by every 시안 (user 2026-12-07: "게임으로 들어가면 풀화면 다 써야해.
   상단바는 나오면 안되는데").
   FullPlay.open(url, onClose, { host }) — the game fills the whole viewport (or `host`, e.g. E's phone mock) with no app bar.
   Ways back to the app:
     1. the game's own exit button — 7 of 9 games call history.back(); the frame first loads blank.html and then steps into
        the game, so that back() lands on blank.html, which posts a message → the player closes;
     2. the browser back button / gesture (same path);
     3. a small handle at the top centre (for Phonics Run and Word Mashup, which have no exit) → tap → HOME for 3 s.
   The iframe is created per play and removed on close, so its history entries leave with it. */
window.FullPlay = (() => {
  let wrap = null, frame = null, done = null, stepped = false, inGame = false, hideT = 0;
  const style = `
    .fp-wrap { position: fixed; inset: 0; z-index: 2147483000; background: #0d0f1a; }
    .fp-wrap.fp-in { position: absolute; border-radius: inherit; overflow: hidden; }
    .fp-frame { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; display: block; background: #0d0f1a; }
    .fp-handle { position: absolute; top: 0; left: 50%; transform: translateX(-50%); width: 64px; height: 22px; padding: 0; border: 0;
      border-radius: 0 0 14px 14px; background: rgba(0, 0, 0, .22); cursor: pointer; display: grid; place-items: center; opacity: .55;
      transition: opacity .2s, height .2s; -webkit-tap-highlight-color: transparent; }
    .fp-handle:hover { opacity: 1; height: 26px; }
    .fp-handle svg { width: 18px; height: 18px; fill: none; stroke: #fff; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
    .fp-home { position: absolute; top: 10px; left: 50%; transform: translateX(-50%); height: 52px; padding: 0 22px 0 16px; border: 0;
      border-radius: 26px; background: rgba(255, 255, 255, .96); color: #1b2140; font: 700 18px/1 'Fredoka', 'Pretendard', system-ui, sans-serif;
      display: flex; align-items: center; gap: 8px; box-shadow: 0 6px 20px rgba(0, 0, 0, .3); cursor: pointer; animation: fpIn .2s ease; }
    .fp-home svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
    .fp-home[hidden] { display: none; }
    @keyframes fpIn { from { opacity: 0; transform: translate(-50%, -8px); } }`;
  function ensureStyle() {
    if (document.getElementById('fp-style')) return;
    const s = document.createElement('style'); s.id = 'fp-style'; s.textContent = style; document.head.appendChild(s);
  }
  const blankUrl = () => new URL('blank.html', document.baseURI).href;
  function isBlank() { try { return frame && frame.contentWindow.location.href.split('?')[0] === blankUrl(); } catch (e) { return false; } }
  function onBlank(url) {
    if (!frame) return;
    if (!stepped) {                             // step into the game AFTER blank.html has fully loaded: a navigation started
      stepped = true;                           // inside the load event is turned into a history *replace* (HTML spec), and then
      setTimeout(() => {                        // the game's history.back() would leave the app instead of landing on blank.html
        if (!frame) return; try { frame.contentWindow.location.assign(url); } catch (e) { frame.src = url; }
      }, 60);
      return;
    }
    if (inGame) finish();                       // came back from the game
  }
  function open(url, onClose, opts = {}) {
    remove(); ensureStyle();
    done = onClose || null; stepped = false; inGame = false;
    const host = opts.host || document.body;
    wrap = document.createElement('div'); wrap.className = 'fp-wrap' + (host === document.body ? '' : ' fp-in');
    wrap.innerHTML = `<iframe class="fp-frame" title="game" allow="microphone; autoplay; fullscreen; accelerometer; gyroscope" allowfullscreen></iframe>
      <button class="fp-handle" type="button" aria-label="Home"><svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg></button>
      <button class="fp-home" type="button" hidden><svg viewBox="0 0 24 24"><path d="M3.5 10.8 12 3.8l8.5 7"/><path d="M5.8 9.4V20h4.4v-5.6h3.6V20h4.4V9.4"/></svg>HOME</button>`;
    host.appendChild(wrap);
    frame = wrap.querySelector('.fp-frame');
    const home = wrap.querySelector('.fp-home');
    wrap.querySelector('.fp-handle').addEventListener('click', e => {
      e.stopPropagation(); home.hidden = false; clearTimeout(hideT); hideT = setTimeout(() => { home.hidden = true; }, 3000);
    });
    home.addEventListener('click', e => { e.stopPropagation(); finish(); });
    frame.addEventListener('load', () => { if (isBlank()) onBlank(url); else if (stepped) inGame = true; });   // a cross-origin load after the step = the game page
    frame.src = blankUrl();
  }
  function onMessage(e) {
    if (!frame || e.source !== frame.contentWindow || !e.data || e.data.fullplay !== 'blank') return;
    if (inGame) finish();                       // only a return from the game counts — the first blank load also posts this
  }
  addEventListener('message', onMessage);
  function remove() { clearTimeout(hideT); if (wrap) wrap.remove(); wrap = null; frame = null; }
  function finish() { if (!wrap) return; const cb = done; done = null; remove(); if (cb) cb(); }
  return { open, close: finish, dismiss: remove, get isOpen() { return !!wrap; } };
})();
