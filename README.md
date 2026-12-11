# Phonics Friends · 가정학습 앱 시안

파닉스 게임 9개를 집에서 하는 가정학습 앱 시안(앱 이름 Phonics Friends — 폴더·저장소 이름도 Phonics-Friends, 2026-12-11까지 폴더는 Phonics-Home). 빌드 없음.
`python3 tools/serve.py` (캐시 안 쓰는 서버, 127.0.0.1:5320) → http://127.0.0.1:5320/ (`file://` 은 게임 iframe·폰트가 막힐 수 있음).
파일을 고치거나 이름을 바꾸면 `python3 tools/bump.py` — 모든 css/js/페이지/썸네일 링크에 `?v=<md5>`를 다시 붙인다
(기본 http.server는 Cache-Control을 안 보내서, 이름을 바꾼 뒤 크롬이 캐시된 옛 페이지를 보여 준 적이 있음).

## 페이지
- `index.html` 시안 비교 5종 → 런처형 `a.html` Character Cards · `b.html` Neon Arcade · `c.html` Glass Playlist · `d.html` Character Room(노랑 단색 바탕)
  / 구조가 다른 안 `e.html` Family(부모 폰 → 아이 모드, 안내 사진 `assets/family/`)
- `flows.html` 다섯 시안을 로그인 → 아이 선택 → 아이 추가 → 첫 가이드 → 홈 → 학부모 센터 → 게임 순서로 (`tools/flows.py`로 캡처)
- `mobile.html` 게임 런처형 A~D의 폰 화면(844×390 가로, 같은 7단계 + 세로로 들었을 때) — `tools/mobile.py`로 캡처
- `alogin.html` A 로그인 배치·모션 시안 6종(1번 = 실제 A 화면 iframe, 3번 3D 회전 캐러셀을 A에 적용 — 비교 페이지 링크는 뺌)
- 로고: `brand.html` 확정 로고 · `symbols.html` 심볼 후보 · `logos.html` 모션 로고 후보 · `titles.html` 타이틀 후보
- 뺀 시안: `_archive/a-v1` · `_archive/a-v2`(게임 로비) · `_archive/b-v1`(Sound Shelf) — `<base>`로 그대로 열림

## 공용 파일
- `js/games.js` 게임 9개(런처 순서 = 최근 만든 게임 먼저, 캐릭터 누끼 `assets/heroes`, 로고 `assets/logos`, 대표색)
- `js/guide.js` 학부모용 문구(게임별 배우는 것·이렇게 놀아요·부모님 팁·시간·마이크, 사용 순서, FAQ — 음성 데이터 문구는 정책 확정 후 채울 자리)
- `js/brand.js` 공통 로고 `<pf-brand kind="lock|sym|word" size tone="light|dark|pop">` — Shadow DOM이라 페이지 CSS가 못 건드림.
  심볼 = 보보 → 타타 → 누누가 차례로 틀에서 솟아오르고 틀 색이 그 친구 색 톤으로 바뀜(9초 주기). 글자 = Fredoka, Phonics 남색 + Friends 주황.
  친구 머리가 심볼 크기의 약 30 %(튈 때 50 %) 위로 나오니 위쪽 여유를 둘 것. 점검 `tools/brandcheck.py`.
- `js/fullplay.js` + `blank.html` 게임을 상단바 없이 화면 전체로. 게임 자체 나가기(history.back)·브라우저 뒤로 → 앱 복귀, Run·Word Mashup은 위 가운데 손잡이 → HOME.
  주의: blank.html 로드 이벤트 안에서 게임으로 넘기면 history가 replace 되어 뒤로 가기가 앱을 떠남 → 60 ms 뒤에 넘김.

## 공통 흐름
로그인(모의 — 아무 값이나 통과, 비밀번호는 저장 안 함) → 아이 선택·추가(아이마다 기록 따로) → 첫 사용 가이드 → 홈.
학부모 센터(2초 잠금) = 설정 · 사용 가이드 · 게임 설명 · 자주 묻는 질문. '바로 해 보기' 후엔 아이 홈으로(잠금 다시).
주소: `?reset` 로그인부터 · `?login` 로그인 화면 · `?go=<화면>&arg=<값>` 바로 열기. 시안별 저장 키 `phonics-home.cards|neon|glass|room|family`.
D만: `?ground=<hex>` 바탕색 바꿔 보기, 꾸미기 방에서 입은 아이템을 끌어 옮김(아이·캐릭터별 저장).

## 에셋 출처
게임 타이틀 화면·캐릭터·로고 = 각 게임 저장소 · Classmate Friends 캐릭터 = 공통이미지자료 · 단어 그림 = 레슨팩 FP.K.U1L1 ·
3D 아이콘 `assets/icons` = Microsoft Fluent Emoji 3D(MIT) · 글꼴 Lilita One·Baloo 2(OFL), Fredoka·Pretendard(웹 로드).

## 확인 도구
`tools/shots.py`(화면 캡처) · `tools/thumbs.py`(비교 페이지 썸네일) · `tools/flows.py`(흐름 캡처) · `tools/mobile.py`(폰 화면 캡처) · `tools/brandcheck.py`(로고 잘림·넘침) — 출력은 `~/.cache/agent-scratch/phonics-home/`.

## 남은 것
- 게임 기록 연결: 게임은 각자 github.io 에 `phonics.progress` 로 저장 → 앱이 읽으려면 같은 출처에 배포하거나 postMessage 필요. 지금 진도·리포트 숫자는 샘플.
- 실제 로그인·아이 프로필, 수업 진도(Constella) 연동, 카카오·Apple 공식 로고.
