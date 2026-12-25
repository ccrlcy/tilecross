# FaithPip Play — Daily Browser Puzzle Hub

설치와 회원가입 없이 브라우저에서 바로 즐기는 무료 HTML5 데일리 퍼즐 허브 **FaithPip Play** 저장소입니다. 현재 **TileCross**와 **SumTen** 2개 게임이 라이브 서비스 중이며, 저전력·고속 구조로 모바일과 PC 모두 지원합니다.

- **메인 허브**: https://play.faithpip.com/
- **TileCross** (색깔 타일 매칭): https://play.faithpip.com/tilecross/
- **SumTen** (합 10 숫자 드래그 퍼즐): https://play.faithpip.com/sumten/
- **이전 주소 (`/v2.html`)**: `/tilecross/`로 자동 리다이렉트
- **문의 이메일**: `faithpip1212@gmail.com`

---

## 디렉터리 구조

```text
/
├── index.html             # FaithPip Play 아케이드 허브 (2 Live · EN/KO/JA · 다크모드)
├── tilecross/
│   └── index.html         # TileCross 게임 본체 + 실시간 랭킹 UI + SEO 본문
├── sumten/
│   └── index.html         # SumTen 게임 본체 + 드래그 솔버 + 실시간 랭킹 UI
├── api/
│   └── leaderboard.js     # Upstash Redis REST 기반 원자적 실시간 랭킹 API (6개 모드)
├── v2.html                # /tilecross/ 자동 리다이렉트
├── favicon.svg            # 공통 4타일 브랜드 파비콘
├── og-image.png           # OpenGraph / Twitter 공유 이미지 (1200×630)
├── about.html             # 사이트 소개 및 문의처 (faithpip1212@gmail.com)
├── privacy.html           # 개인정보처리방침 (AdSense · 익명 Redis 랭킹 안내)
├── terms.html             # 이용약관
├── ads.txt                # Google AdSense 퍼블리셔 ID 등록 파일
├── robots.txt             # 검색·광고 크롤러 허용 규칙
├── sitemap.xml            # / · /tilecross/ · /sumten/ 포함 사이트맵
└── README.md              # 프로젝트 문서
```

---

## 주요 게임 및 기능

### 1. FaithPip Play 허브 (`/`)
- 현재 **2개 게임 오픈** (`TileCross`, `SumTen`) + 추가 슬롯 확장 구조
- 한국어·영어·일본어(EN / KO / JA) 즉시 전환 (`fp_lang` 키 전 페이지 동기화)
- 라이트/다크 테마 전환 (`fp_theme` 키 허브·게임·안내 페이지 전체 동기화)
- `Bricolage Grotesque` + `Plus Jakarta Sans` 타이포그래피, `favicon.svg`, `og-image.png`, canonical·OpenGraph/Twitter 메타태그

### 2. TileCross (`/tilecross/`)
- **3가지 모드**: 오늘의 도전(UTC 날짜 시드 고정 · 연승, **한국 시간 오전 9시 리셋**), 빠름 `10×14`, 클래식 `16×12`
- **규칙**: 빈 칸 클릭 → 상하좌우 가장 가까운 같은 색 타일 제거 (120초 제한, 미스 `-10초`, 힌트 `+5초` · 중복 차감 방지)
- **정확한 시간 측정**: `elapsedSec + missCount * 10 + hintsUsed * 5`
- **편의·접근성**: 색약용 도형 모드, 인라인 `#nickModal`(로그인 없음), 친구 도전 링크, PC(`>= 768px`) 타일 최대 `34px`, 미스 시 플래시·흔들림 없이 `-10s`와 소리만 출력

### 3. SumTen (`/sumten/`)
- **3가지 모드**: 오늘의 도전 `10×10`(UTC 시드 · 전체 합 10의 배수 · 첫 판 공식 배지·연승), 빠름 `10×10`, 클래식 `17×10`(모바일 세로 화면 `10×17` 자동 회전)
- **드래그 엔진**: 통합 Pointer Events(`touch-action: none`), 드래그 중 경계 캐싱 및 단일 오버레이 `#selBox` + 실시간 합계 배지(`10 ✓`), 드래그 취소 페널티 없음
- **2D 누적합 솔버**: 초기 유효 수 `14개+` 보장, 교착(데드락) 감지, 힌트(`+5초`, 중복 차감 방지) 시 최고 점수 합-10 사각형 강조
- **공통 연동**: `fp_lang`, `fp_theme`, `tc_nick`, `tc_uid`, 친구 도전 링크, 뷰포트 안전 모달

### 4. 저전력·고속 설계 & 실시간 랭킹 API (`/api/leaderboard`)
- **CPU/GPU 최소화** (PR #2 기준): 10Hz 타이머, `scaleX` HUD 바, `hudCache` dirty-check, `visibilitychange` 자동 일시정지, 유휴 4초 `AudioContext` suspend, `backdrop-filter` / `will-change` / 보드 `<svg>` 제거
- **지원 모드 (총 6개)**:
  - TileCross: `daily` (`80`, `ZADD NX`), `quick` (`80`, 주간 `ZADD GT CH`), `classic` (`120`, 주간 `ZADD GT CH`)
  - SumTen: `sumten_daily` (`100`, `ZADD NX`), `sumten_quick` (`100`, 주간 `ZADD GT CH`), `sumten_classic` (`170`, 주간 `ZADD GT CH`)
- **보안·자동 만료**: 외부 `npm` 패키지 없는 Upstash Redis REST `/pipeline`, JSON 바디 4KB 제한(`400 invalid_json`), 올클리어 `8초`·`hints * 5` 미만 차단, 일간 14일 / 주간 35일 키 TTL

---

## 인프라 · 배포 구성

| 구분 | 설정 |
| --- | --- |
| 저장소 | GitHub `ccrlcy/tilecross` (`main` 브랜치 자동 배포) |
| 호스팅 / API | Vercel Hobby (`tilecross`, `ccrlcys-projects`) |
| 데이터베이스 | Vercel Upstash Redis Free (`tilecross-leaderboard`, `iad1`, 월 50만 요청 · 250MB, Auto Upgrade 비활성) |
| 도메인 / DNS | Cloudflare DNS (`play.faithpip.com` CNAME → `259c5d28924e23b3.vercel-dns-017.com`, `DNS only`) |
| 고정 유지비 | 0원 (기존 `faithpip.com` 서브도메인 + 무료 플랜) |

Vercel 프로젝트 환경변수(`KV_REST_API_URL`, `KV_REST_API_TOKEN`, `KV_REST_API_READ_ONLY_TOKEN`)는 Upstash 통합 연결 시 자동 주입되어 있습니다.

---

## 새 게임 추가 방법

1. 저장소 루트에 `/<게임슬러그>/index.html`을 추가합니다.
2. 상단에 `<a href="/">← Hub</a>`, 하단 법적 링크는 `/about.html`, `/privacy.html`, `/terms.html` 절대 경로로 연결합니다.
3. 테마·언어·유저 식별 동기화를 위해 `fp_theme`, `fp_lang`, `tc_nick`, `tc_uid` 키를 재사용합니다.
4. `api/leaderboard.js`의 `MODE_LIMITS`에 새 모드(`maxTiles`, `isDaily`)를 추가합니다.
5. 루트 `index.html`의 `.game-grid`에 라이브 카드를 추가하고 `sitemap.xml`에 URL을 넣은 뒤 PR로 배포합니다.

---

## 광고 수익화(AdSense) 체크리스트

- [x] 커스텀 도메인 연결 (`https://play.faithpip.com`)
- [x] 공개 연락처 이메일 교체 (`faithpip1212@gmail.com`)
- [x] `robots.txt` · `sitemap.xml` 도메인 교체 및 `favicon.svg` · `og-image.png` 추가
- [x] 빈 광고 슬롯 숨김 처리(`.ad-inactive`) 및 익명 Redis 랭킹 개인정보처리방침 반영
- [x] 2번째 게임 **SumTen**(`/sumten/`) 추가 및 저전력 성능 최적화(PR #2 · PR #3)
- [ ] Google Search Console 등록 및 `sitemap.xml` 제출
- [ ] Google AdSense 사이트 추가 및 승인(`Ready`) 대기
- [ ] 승인 후 `ca-pub-` ID를 `ads.txt`·HTML에 반영하고 `.ad-inactive` 제거
- [ ] Google H5 Games Ads(`adBreak()`) 별도 신청 및 실제 송출 시 `data-adbreak-test="on"` 제거
