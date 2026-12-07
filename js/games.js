/* Phonics Home — shared game list for all three concepts (시안 A/B/C).
   Order = launcher order (newest first). Source: Phonics-Launcher/js/data.js (TRD front matter).
   mins = 한 판 시간 추정(TRD 기준, 실측 아님). sounds = 이 게임이 다루는 소리.
   hero = 게임 캐릭터 누끼(투명 배경, 각 게임 저장소에서 복사 — Run은 타타, Word Mashup은 해바라기 카드), logo = 게임 로고, color = 카드 대표색. */
window.GAMES = [
  { id: 'phonics-run',    title: 'Phonics Run',    ko: '파닉스 런',    url: 'https://jinilee-hue.github.io/Phonics-Run/',
    img: 'assets/games/phonics-run.webp', hero: 'assets/heroes/phonics-run.webp', logo: 'assets/logos/phonics-run.webp', color: '#3f9cf2', players: 1, skills: ['listen', 'speak'], sounds: ['m'], mins: 3,
    tagline: '타타와 하늘섬을 달리며 m 그림만 먹고, 문 앞에서 단어를 말해요', hue: 'sky' },
  { id: 'puzzle',         title: 'Phonics Puzzle', ko: '파닉스 퍼즐',  url: 'https://jinilee-hue.github.io/Phonics-Puzzle/',
    img: 'assets/games/puzzle.webp', hero: 'assets/heroes/puzzle.webp', logo: 'assets/logos/puzzle.webp', color: '#8b5cf0', players: 1, skills: ['speak'], sounds: ['m'], mins: 3,
    tagline: 'm 단어 그림 퍼즐을 맞추고, 완성되면 단어를 듣고 따라 말해요', hue: 'grape' },
  { id: 'eye-catch',      title: 'Eye Catch',      ko: '아이캐치',     url: 'https://jinilee-hue.github.io/Eye-Catch/',
    img: 'assets/games/eye-catch.webp', hero: 'assets/heroes/eye-catch.webp', logo: 'assets/logos/eye-catch.webp', color: '#2db7a4', players: 2, skills: ['speak'], sounds: ['m'], mins: 4,
    tagline: '두 카드에 함께 있는 그림을 먼저 찾아 버튼을 누르고 말해요', hue: 'mint' },
  { id: 'toy-catch',      title: 'Toy Catch',      ko: '토이캐치',     url: 'https://jinilee-hue.github.io/Toy-Catch/',
    img: 'assets/games/toy-catch.webp', hero: 'assets/heroes/toy-catch.webp', logo: 'assets/logos/toy-catch.webp', color: '#ff5f9c', players: 1, skills: ['listen'], sounds: ['m', 'a', 's', 't'], mins: 3,
    tagline: '첫소리를 듣고 그 소리로 시작하는 인형을 집게로 뽑아요', hue: 'pink' },
  { id: 'croco',          title: 'Croco Phonics',  ko: '크로코 파닉스', url: 'https://jinilee-hue.github.io/Croco-Phonics/',
    img: 'assets/games/croco.webp', hero: 'assets/heroes/croco.webp', logo: 'assets/logos/croco.webp', color: '#45b062', players: 2, skills: ['listen', 'speak'], sounds: ['m', 'a', 's', 't', 'p'], mins: 4,
    tagline: '악어 이빨을 번갈아 누르고, 튀어나온 그림 단어를 따라 말해요', hue: 'leaf' },
  { id: 'phonics-match',  title: 'Phonics Match',  ko: '파닉스 매치',  url: 'https://jinilee-hue.github.io/Phonics-Match/',
    img: 'assets/games/phonics-match.webp', hero: 'assets/heroes/phonics-match.webp', logo: 'assets/logos/phonics-match.webp', color: '#ff9330', players: 1, skills: ['speak'], sounds: ['m', 'a', 's', 't', 'p'], mins: 4,
    tagline: '같은 그림 3개를 맞추고 첫소리와 단어를 따라 말해 코인을 모아요', hue: 'sun' },
  { id: 'magic-block',    title: 'Magic Block',    ko: '매직 블록',    url: 'https://jinilee-hue.github.io/Magic-Block/',
    img: 'assets/games/magic-block.webp', hero: 'assets/heroes/magic-block.webp', logo: 'assets/logos/magic-block.webp', color: '#c063dd', players: 2, skills: ['listen', 'speak'], sounds: ['m'], mins: 5,
    tagline: '친구와 번갈아 m 블럭을 빼고 그 단어를 소리 내어 읽는 3D 젠가', hue: 'violet' },
  { id: 'ring-ding-dong', title: 'Ring Ding Dong', ko: '링딩동',       url: 'https://jinilee-hue.github.io/Phonics-Halli-Galli-3D/',
    img: 'assets/games/ring-ding-dong.webp', hero: 'assets/heroes/ring-ding-dong.webp', logo: 'assets/logos/ring-ding-dong.webp', color: '#ff7a5c', players: 1, skills: ['listen'], sounds: ['-s'], mins: 3,
    tagline: '카드에 그림이 여러 개면 Coco보다 먼저 종을 쳐요 (단수·복수 -s)', hue: 'lemon' },
  { id: 'word-mashup',    title: 'Word Mashup',    ko: '워드 매시업',  url: 'https://jinilee-hue.github.io/phonics-wordmashup-3D/',
    img: 'assets/games/word-mashup.webp', hero: 'assets/heroes/word-mashup.webp', logo: 'assets/logos/word-mashup.webp', color: '#3f74f5', players: 1, skills: ['speak'], sounds: ['compound'], mins: 4,
    tagline: '그림카드 두 장을 부딪쳐 합성어를 만들고 따라 말해요', hue: 'ocean' },
];

/* 레슨팩 FP.K.U1L1 m 단어 그림(assets/words/<w>.webp) — 리포트·도감용 */
window.M_WORDS = ['moon', 'monkey', 'mouse', 'milk', 'map', 'mop', 'man', 'mat', 'meat', 'mitt', 'mirror', 'mushroom'];
window.GAME = id => window.GAMES.find(g => g.id === id);
