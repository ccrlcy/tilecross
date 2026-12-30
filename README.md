# FaithPip Play — Daily Browser Puzzle Hub

설치와 회원가입 없이 브라우저에서 바로 즐기는 무료 HTML5 게임 허브 **FaithPip Play** 저장소입니다. 현재 **14개 게임**이 라이브 서비스 중이며, 모든 게임이 한국어·영어·일본어(EN / KO / JA)와 라이트·다크 테마를 지원합니다.

- **메인 허브**: https://faithpip.com/
- **TileCross** (색깔 타일 매칭 · 120초): https://faithpip.com/tilecross/
- **SumTen** (합 10 숫자 드래그 퍼즐 · 120초): https://faithpip.com/sumten/
- **Omok** (15×15 오목 · AI 3단계 · 2인 대전 · 렌주 금수): https://faithpip.com/omok/
- **Sudoku 50** (50단계 스도쿠 · 유일해 보장 · 메모 · 힌트): https://faithpip.com/sudoku/
- **Sword Enhance** (검 강화하기 +0 → +30 · 파편 조합 · 도감): https://faithpip.com/sword/
- **HueIt** (휴잇 · 색 기억·조색 테스트 · CIELAB ΔE): https://faithpip.com/hueit/
- **BombCut** (밤컷 · 운빨 0% 논리 지뢰찾기 · 데일리 + 4난이도): https://faithpip.com/bombcut/
- **Subak Pop** (수박팡 · 과일 합치기 물리 퍼즐 · 클래식/90초 어택): https://faithpip.com/subak-pop/
- **SandPop** (모래팡 · 낙하 모래 벽잇기 퍼즐 · 연습/데일리): https://faithpip.com/sandpop/
- **BlockPop** (블록팝 · 8×8 점토 블록 퍼즐 · 콤보 배수): https://faithpip.com/blockpop/
- **Merge 2048** (2048 머지 · 4×4 숫자 슬라이드 · 무르기/데일리 시드): https://faithpip.com/2048/
- **WordPop** (워드팝 · 5글자 단어 퍼즐 · 데일리/무한 · 뜻 힌트): https://faithpip.com/wordpop/
- **NonoGrid** (네모로직 · 노노그램 25개 픽셀 아트 · 편안히/하트 3개): https://faithpip.com/nonogram/
- **StackTower** (스택타워 · 한 손가락 타이밍 타워 쌓기 · PERFECT 확장): https://faithpip.com/stacktower/
- **이전 주소 (`/v2.html`)**: `/tilecross/`로 자동 리다이렉트
- **문의 이메일**: `faithpip1212@gmail.com`

---

## 디렉터리 구조

```text
/
├── index.html             # FaithPip Play 아케이드 허브 (14 Live · EN/KO/JA · 다크모드)
├── tilecross/index.html   # TileCross 게임 본체 + 실시간 랭킹 UI + SEO 본문
├── sumten/index.html      # SumTen 게임 본체 + 드래그 솔버 + 실시간 랭킹 UI
├── omok/index.html        # 15×15 오목 (AI 3단계 · 2인 대전 · 렌주 금수 · 전적 로컬 저장)
├── sudoku/index.html      # 스도쿠 50단계 (유일해 검증 · 메모 · 힌트 · 클리어 기록 로컬 저장)
├── sword/index.html       # 검 강화하기 (+0~+30 · 조합소 · 워프권 · 보관함 · 도감)
├── hueit/index.html       # HueIt 색 기억·조색 테스트 (슬라이더 · 물감 감산혼합 · 컬러 휠)
├── bombcut/index.html     # BombCut 지뢰찾기 (날짜 시드 데일리 · 논리 검증 보드 · 내 기록)
├── subak-pop/
│   ├── index.html         # Subak Pop 과일 합치기 퍼즐 (HTML5 캔버스 물리)
│   └── assets/*.png       # 과일 스프라이트 11종 (체리~수박)
├── sandpop/index.html     # SandPop 낙하 모래 퍼즐 (120×184 샌드박스 · 연습/데일리)
├── blockpop/index.html    # BlockPop 8×8 블록 퍼즐 (3블록 웨이브 · 줄 클리어 콤보)
├── 2048/index.html        # Merge 2048 숫자 슬라이드 (무르기 · 데일리 시드)
├── wordpop/index.html     # WordPop 5글자 단어 퍼즐 (149 정답 · 데일리/무한 · 뜻 힌트)
├── nonogram/index.html    # NonoGrid 노노그램 (25개 픽셀 아트 · 유일해 검증 · 하트 3개)
├── stacktower/index.html  # StackTower 한 손가락 타워 쌓기 (캔버스 · PERFECT 확장)
├── api/leaderboard.js     # Upstash Redis REST 기반 실시간 랭킹 API (TileCross·SumTen 레거시 6모드 + 게임별 board 21종)
├── api/event.js           # 무쿠키 익명 일일 이벤트 카운터 (POST 204 · GET 최근 7일 합산, fp:stat:* 30일 TTL)
├── fp-rank.js             # 공용 랭킹 위젯 (🏆 TOP 10 보기 · 랭킹 등록 · 자랑하기/카드 저장 · EN/KO/JA)
├── fp-track.js            # 허브·게임 공용 이벤트 전송 (sendBeacon → fetch keepalive, 쿠키·식별자 없음)
├── v2.html                # /tilecross/ 자동 리다이렉트
├── favicon.svg            # 공통 4타일 브랜드 파비콘
├── manifest.json          # PWA 매니페스트 (홈 화면 추가 · standalone · 테마/배경색)
├── icons/                 # PWA 아이콘 (icon-192 / icon-512 / apple-touch-icon 180 PNG)
├── og-image.png           # OpenGraph / Twitter 공유 이미지 (1200×630)
├── about.html             # 사이트 소개 및 문의처 (faithpip1212@gmail.com)
├── privacy.html           # 개인정보처리방침 (AdSense · 익명 Redis 랭킹 · 익명 일일 집계 · 로컬 기록 안내)
├── terms.html             # 이용약관
├── google479513769bae7f54.html  # Google Search Console 소유권 확인 파일
├── ads.txt                # Google AdSense 퍼블리셔 ID 등록 파일
├── robots.txt             # 검색·광고 크롤러 허용 규칙
├── sitemap.xml            # 14개 게임 + 안내 페이지 사이트맵 (18 URL)
├── docs/cloudflare-migration-plan.md  # AdSense 승인 후 Cloudflare Pages/Workers 이전 체크리스트
└── README.md              # 프로젝트 문서
```

---

## 주요 게임 및 기능

### 허브 (`/`)
- **14개 게임 라이브 카드** (TileCross, Subak Pop, SandPop, SumTen, HueIt, BlockPop, Omok, Sudoku 50, Sword Enhance, BombCut, Merge 2048, WordPop, NonoGrid, StackTower) · 데스크톱 4열 / 태블릿 2열 / 모바일 1열 벤토 모자이크 그리드
- 한국어·영어·일본어(EN / KO / JA) 즉시 전환 (`fp_lang` 키 전 페이지 동기화)
- 라이트/다크 테마 전환 (`fp_theme` 키 허브·게임·안내 페이지 전체 동기화, 기본값 `prefers-color-scheme`)
- **리텐션 플레이 스트립**: 허브 상단에 `오늘 N판 · 연속 N일` 스트릭, `방금 플레이한 게임` 이어가기 칩, `추천 다음 게임` 칩 표시(카드 클릭 시 `fp_play_log` 로컬 기록). 5개 신규 게임의 종료/승리 화면에는 `다른 게임 바로 하기` 링크 3개 포함
  - `fp_play_log` 스키마: `{ last: 게임 slug, lastDay: "YYYY-MM-DD", count: 오늘 판 수, streak: 연속 일수, recent: 최근 플레이 slug[] }` — 하루 이상 건너뛰면 연속 기록은 다시 1부터 시작합니다.
- `Bricolage Grotesque` + `Plus Jakarta Sans` 타이포그래피, `favicon.svg`, `og-image.png`, canonical·OpenGraph/Twitter 메타태그

### 1. TileCross (`/tilecross/`)
- **3가지 모드**: 오늘의 도전(UTC 날짜 시드 고정 · 연승, **한국 시간 오전 9시 리셋**), 빠름 `10×14`, 클래식 `16×12`
- **규칙**: 빈 칸 클릭 → 상하좌우 가장 가까운 같은 색 타일 제거 (120초 제한, 미스 `-10초`, 힌트 `+5초` · 중복 차감 방지)
- **정확한 시간 측정**: `elapsedSec + missCount * 10 + hintsUsed * 5`
- **편의·접근성**: 색약용 도형 모드, 인라인 `#nickModal`(로그인 없음), 친구 도전 링크, PC(`>= 768px`) 타일 최대 `34px`
- **실시간 랭킹**: `/api/leaderboard` (일간·주간 글로벌 Top 10, 내 Top 5 로컬 기록)

### 2. SumTen (`/sumten/`)
- **3가지 모드**: 오늘의 도전 `10×10`(UTC 시드 · 전체 합 10의 배수 · 첫 판 공식 배지·연승), 빠름 `10×10`, 클래식 `17×10`(모바일 세로 화면 `10×17` 자동 회전)
- **드래그 엔진**: 통합 Pointer Events(`touch-action: none`), 드래그 중 경계 캐싱 및 단일 오버레이 `#selBox` + 실시간 합계 배지(`10 ✓`), 드래그 취소 페널티 없음
- **2D 누적합 솔버**: 초기 유효 수 `14개+` 보장, 교착(데드락) 감지, 힌트(`+5초`, 중복 차감 방지)
- **공통 연동**: `fp_lang`, `fp_theme`, `tc_nick`, `tc_uid`, 친구 도전 링크

### 3. Omok (`/omok/`)
- 15×15 표준 오목 · **AI 3단계**(쉬움·보통·어려움, 어려움은 상대 최선 응수 탐색) · **2인 대전**
- **렌주 금수 규칙** ON/OFF (흑 3-3 · 4-4 · 장목)
- 무르기, 수순 번호 표시, 마지막 착수 표시, 착수/승리 효과음, 승패 전적 로컬 저장 (`fp_omok_record_v1`)

### 4. Sudoku 50 (`/sudoku/`)
- **50단계** (입문 1~10 · 초급 11~20 · 중급 21~30 · 고급 31~40 · 마스터 41~50), 단계마다 빈 칸 수 증가
- 모든 퍼즐 **유일해 검증**(`countSolutions(puzzle, 2) === 1`) 후 생성, 같은 난이도 새 퍼즐(변형 시드) 지원
- **메모 모드**(정답 입력 시 같은 행·열·박스 후보 자동 정리), 힌트, 실행취소, 실수·시간 기록, 클리어 기록 로컬 저장 (`fp_sudoku50_progress_v1`), 키보드 조작

### 5. Sword Enhance (`/sword/`)
- **+0 녹슨 쇠검 → +30 창세의 신검** · 7등급(일반·고급·희귀·영웅·전설·신화·창세) · 등급별 SVG 검 외형·오라 7단계 진화
- 성공·유지·파괴 확률, 판매, 보관함(최대 6자루), **파괴 방지권**, 파편 4종(철조각·마력의 핵·용의 비늘·신성의 파편)과 **조합소**(방지권 · +10/+15/+20 검), **워프권**(+5/+10/+15), 31종 검 도감, 알바(+250G)
- 진행 상황 로컬 저장 (`fp_sword_enhance_v1`)

### 6. HueIt (`/hueit/`)
- 5라운드 색 기억·조색 테스트 (라운드당 4초 암기 · 색당 10점 · 총 50점)
- **조색 도구 3종**: HSB 슬라이더, 9색 물감 **감산혼합**(Kubelka-Munk — 파랑+노랑=초록), 360° 컬러 휠
- **CIELAB ΔE** 기반 채점, 데일리 5색(UTC 날짜 시드 · 모든 플레이어 동일 문제) / 연습(난이도 3단계 · 친구 코드 4~8자리), 결과 카드 PNG 저장·공유 텍스트
- 기록 로컬 저장 (`hi_*` 키)

### 7. BombCut (`/bombcut/`)
- **운빨 0% 지뢰찾기**: 보드 생성 시 제약 전파 + 결합 부분집합 논리 솔버(`solveNoGuess`)로 **찍기 없이 풀리는지 검증**, 실패한 보드는 재생성
- **데일리**(10×14 · 지뢰 26개 · UTC 날짜 시드 `ms-${todayKey()}` — 모든 플레이어 동일, 첫 탭 안전 구역은 최소 스왑으로 보장) + 쉬움(9×9/10) · 보통(12×16/32) · 어려움(16×20/56) · 지옥(18×24/90)
- 열기(플러드 필)·깃발(우클릭/길게 누르기)·코드(Chord)·힌트·타이머, **내 기록**(기기 로컬 기록만 표시 — 서버 랭킹 아님), 결과 카드 캔버스 생성, 공유 텍스트
- 기록 로컬 저장 (`ms_best_*`, `ms_rec:*`, `ms_daily_*`) · 닉네임은 `sessionStorage`에만 저장, 목록 렌더링 시 HTML 이스케이프 처리

### 8. Subak Pop (`/subak-pop/`)
- **과일 합치기 물리 퍼즐**: 체리 → 딸기 → 포도 → 귤 → 감 → 사과 → 배 → 복숭아 → 파인애플 → 멜론 → 수박 (11단계, `assets/*.png` 3D 스프라이트)
- 자체 강체 물리 솔버(속도 4회·위치 6회 반복, 마찰·회전·반발 계수 단계별 적용), 콤보 배율, 한 판 1회 **흔들기**, 위험선 2.2초 초과 시 종료
- **클래식**(무한 · 최고 점수) / **90초 어택** 모드, 최고 점수·최대 과일 로컬 저장 (`sb_*` 키)

### 9. SandPop (`/sandpop/`)
- 120×184 낙하 모래 샌드박스: 같은 색 모래로 좌우 벽을 이으면 폭발·최대 ×8 연쇄, 점수에 따라 폭탄·섞기 자동 충전, 연습/데일리 모드

### 10. BlockPop (`/blockpop/`)
- 8×8 보드에 한 웨이브 3개 점토 블록을 드래그·탭으로 배치, 가로·세로 줄 클리어, 연속 클리어 콤보 배수(×2, ×3…), 멀티라인 보너스, 최고 점수 저장(`bp_best`), 결과 공유

### 11. Merge 2048 (`/2048/`)
- 4×4 슬라이드·합치기 퍼즐, 스와이프·방향키·WASD, 한 수 무르기, 2048 달성 후 계속하기, 날짜 시드 데일리 모드(`m2048_daily`), 최고 점수 저장(`m2048_best`)

### 12. WordPop (`/wordpop/`)
- 6번의 기회로 5글자 단어 맞히기, 149개 정답 + 470여 개 유효 단어 사전, 데일리(날짜 시드·연속 기록 `wp_stats`) / 무한 모드, 한국어·일본어 뜻 힌트, 이모지 그리드 공유, 화면 QWERTY 키보드

### 13. NonoGrid (`/nonogram/`)
- 5×5 7개 · 8×8 8개 · 10×10 10개 총 25개 손그림 노노그램(전 퍼즐 유일해 검증), 행·열 단서 자동 흐림/빨강 표시, 드래그 칠하기·X 표시, 편안히 / 하트 3개 모드, 퍼즐별 최고 시간(`ng_best_*`)

### 14. StackTower (`/stacktower/`)
- 캔버스 한 손가락 타이밍 아케이드: 좌우로 움직이는 판을 떨어뜨려 겹친 부분만 남기기, PERFECT 스냅(3연속 시 판 확장), 황혼→새벽→낮→우주로 변하는 하늘, 최고 높이 저장(`st_best`)

### 공통 연동 (전 게임)
- **언어**: `fp_lang`(먼저 읽고 없으면 `tc_lang` → 브라우저 언어 → `en`) · 헤더의 `EN | KO | JA` 스위처 · `<html lang>`, `<title>`, 설명 메타, UI 문구, 모달, 안내 본문(How to Play / Rules / Tips / FAQ) 실시간 번역
- **테마**: `fp_theme`(`light`/`dark`) · `prefers-color-scheme` 기본값 · 우상단 테마 버튼(🌙/☀️)
- **광고·SEO**: 모든 게임 페이지에 활성 AdSense 스크립트(`ca-pub-3998086683908658`), 숨김 광고 버퍼(`aside.ad-buffer.ad-inactive`), canonical·OpenGraph·Twitter·JSON-LD(`VideoGame`), 허브 복귀 링크(`/`), 푸터의 `/about.html` · `/privacy.html` · `/terms.html` 링크
- **기록 저장 방식**: 모든 게임의 진행·최고 기록은 브라우저 `localStorage`에 저장되고, 랭킹에는 등록 버튼을 누를 때만 닉네임과 결과값이 전송됩니다(TileCross·SumTen은 라운드 종료 시 자동 전송). 공용 위젯 `fp-rank.js`가 14개 게임 모두에 🏆 랭킹 모달 · 랭킹 등록 · 자랑하기(텍스트 공유/결과 카드 PNG)를 제공합니다

### 실시간 랭킹 API (`/api/leaderboard`)
- **CPU/GPU 최소화** (PR #2 기준): 10Hz 타이머, `scaleX` HUD 바, `hudCache` dirty-check, `visibilitychange` 자동 일시정지, 유휴 4초 `AudioContext` suspend
- **레거시 모드 (TileCross·SumTen, Redis 키 `tc:lb:*`, 기존 그대로)**:
  - TileCross: `daily` (`80`, `ZADD NX`), `quick` (`80`, 주간 `ZADD GT CH`), `classic` (`120`, 주간 `ZADD GT CH`)
  - SumTen: `sumten_daily` (`100`, `ZADD NX`), `sumten_quick` (`100`, 주간 `ZADD GT CH`), `sumten_classic` (`170`, 주간 `ZADD GT CH`)
- **게임별 board API (`?board=<id>`, Redis 키 `fp:lb:*`)**: `GET /api/leaderboard?board=blockpop&me=<uid>`, `POST { board, value, nick, clientId }`
  - `blockpop`, `2048_classic`·`2048_daily`, `wordpop_daily`·`wordpop_free`(적은 시도가 상위), `stacktower`(높이), `hueit_daily`(0~50, 소수 2자리), `bombcut_daily`·`bombcut_easy/medium/hard/hell`(최단 시간), `sandpop_daily`·`sandpop_practice`, `subak_classic`·`subak_time`, `omok_easy/medium/hard`(최소 승리 수), `sword`(최고 강화 단계), `sudoku_L1~L50`·`nonogram_<puzzleId>`(퍼즐별 최단 시간)
  - 일간 board는 `ZADD NX`(UTC 하루 첫 판만), 주간 board는 `ZADD GT CH`(최고 기록만), `order:'low'`(시간·시도·수)는 점수를 음수로 저장
  - 같은 `clientId`의 연속 등록은 `fp:rl:<uid>:<board>` 락으로 2초에 1회 제한(`429 rate_limited`), 값 범위 검증(`400 invalid_value`)
- **보안·자동 만료**: 외부 `npm` 패키지 없는 Upstash Redis REST `/pipeline`, JSON 바디 4KB 제한(`400 invalid_json`), 올클리어 `8초`·`hints * 5` 미만 차단, 일간 14일 / 주간 35일 키 TTL

### 익명 일일 이벤트 계측 (`/api/event` · `fp-track.js`)
- `POST /api/event` `{ event, game }` → 동일 Origin 확인 · 바디 256B 제한 · 화이트리스트(`hub_visit`·`game_open`·`rank_submit`·`share_click` × 14게임 + `hub`)만 허용 → `fp:stat:<YYYY-MM-DD KST>:<event>:<game>` `INCR` + 30일 TTL → `204`
- `GET /api/event` → 최근 7일(KST) 익명 합산 `{ ok, timezone, days, totals, games }` (`s-maxage=300`)
- IP·쿠키·식별자 **저장 없음**. `fp-track.js`가 허브 방문·게임 링크 클릭·게임 진입·공유 버튼을, `fp-rank.js`·TileCross·SumTen이 랭킹 등록을 전송(`navigator.sendBeacon` → `fetch keepalive`, 실패 시 무시)

### PWA 홈 화면 추가
- `manifest.json` (`name: FaithPip Play`, `short_name: FaithPip`, `start_url: /`, `display: standalone`, `theme_color #0077FF`, `background_color #F6F2EA`, 아이콘 `favicon.svg` + `icons/icon-192.png` · `icons/icon-512.png`)
- 허브 `<head>`에 `manifest`·`theme-color`·`apple-mobile-web-app-title`·`apple-mobile-web-app-capable`·`apple-touch-icon` 연결. 서비스워커 캐시는 넣지 않음(캐시 꼬임 방지)
- AdSense 승인 후 호스팅 이전은 `docs/cloudflare-migration-plan.md` 체크리스트 참고

---

## 인프라 · 배포 구성

| 구분 | 설정 |
| --- | --- |
| 저장소 | GitHub `ccrlcy/tilecross` (`main` 브랜치 자동 배포) |
| 호스팅 / API | Vercel Hobby (`tilecross`, `ccrlcys-projects`) |
| 데이터베이스 | Vercel Upstash Redis Free (`tilecross-leaderboard`, `iad1`, 월 50만 요청 · 250MB, Auto Upgrade 비활성) |
| 도메인 / DNS | Cloudflare DNS (`faithpip.com` · `www.faithpip.com` CNAME → Vercel, `DNS only`, `www`는 루트로 308) |
| 고정 유지비 | 0원 (무료 플랜) |

Vercel 프로젝트 환경변수(`KV_REST_API_URL`, `KV_REST_API_TOKEN`, `KV_REST_API_READ_ONLY_TOKEN`)는 Upstash 통합 연결 시 자동 주입되어 있습니다.

---

## 새 게임 추가 방법

1. 저장소 루트에 `/<게임슬러그>/index.html`을 추가합니다(에셋은 `/<게임슬러그>/assets/`).
2. 상단에 `<a href="/" class="fp-home">← Home</a>`(EN/KO/JA 번역), `EN | KO | JA` 스위처, 테마 버튼을 두고, 하단 법적 링크는 `/about.html`, `/privacy.html`, `/terms.html` 절대 경로로 연결합니다.
3. 테마·언어 동기화를 위해 `fp_theme`, `fp_lang` 키를 재사용합니다(없으면 `tc_lang` 폴백).
4. `<head>`에 canonical·OpenGraph·Twitter·JSON-LD와 활성 AdSense 스크립트(`ca-pub-3998086683908658`)를 넣고, 숨김 광고 슬롯 `<aside class="ad-buffer ad-inactive">`과 How to Play / Rules / Tips / FAQ 본문(EN/KO/JA)을 둡니다.
5. 루트 `index.html`의 `.game-grid`에 라이브 카드를 추가하고 `sitemap.xml`에 URL을 넣은 뒤 PR로 배포합니다.
6. 서버 랭킹은 페이지에 `<script src="/fp-rank.js?v=1"></script>`를 넣고 `FPRank.init('<game>', { boardFn })`을 호출한 뒤, 종료 화면에서 `rankCtl.showResult(hostEl, { board, value, tone })`을 부르면 됩니다(새 board는 `api/leaderboard.js`의 `BOARDS`와 `fp-rank.js`의 `GAMES`에 함께 추가).

---

## 광고 수익화(AdSense) 체크리스트

- [x] 커스텀 도메인 연결 (`https://faithpip.com`)
- [x] 공개 연락처 이메일 교체 (`faithpip1212@gmail.com`)
- [x] `robots.txt` · `sitemap.xml` 도메인 교체 및 `favicon.svg` · `og-image.png` 추가
- [x] 빈 광고 슬롯 숨김 처리(`.ad-inactive`) 및 익명 Redis 랭킹 개인정보처리방침 반영
- [x] 2번째 게임 **SumTen**(`/sumten/`) 추가 및 저전력 성능 최적화(PR #2 · PR #3)
- [x] Google Search Console 인증(`google479513769bae7f54.html`) 및 `sitemap.xml` 제출
- [x] Google AdSense 사이트 추가(`pub-3998086683908658`, `ads.txt` 반영) 및 검토 요청
- [x] 6개 신규 게임(**Omok · Sudoku 50 · Sword Enhance · HueIt · BombCut · Subak Pop**) 통합 + EN/KO/JA·테마·SEO 본문·광고 슬롯 적용
- [x] 추가 게임(**SandPop · BlockPop · Merge 2048 · WordPop · NonoGrid · StackTower**) 통합 + 허브 14카드 · `sitemap.xml` 18 URL
- [ ] AdSense 승인 후 `.ad-inactive` 제거 및 광고 슬롯 활성화
- [ ] Google H5 Games Ads(`adBreak()`) 별도 신청 및 실제 송출 시 `data-adbreak-test="on"` 제거
