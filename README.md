# FaithPip Play — TileCross

설치와 회원가입 없이 브라우저에서 바로 즐기는 무료 HTML5 데일리 퍼즐 허브 **FaithPip Play**와 첫 번째 게임 **TileCross** 저장소입니다.

- **메인 허브**: https://play.faithpip.com/
- **TileCross**: https://play.faithpip.com/tilecross/
- **이전 주소 (`/v2.html`)**: `/tilecross/`로 자동 리다이렉트
- **문의 이메일**: `faithpip1212@gmail.com`

---

## 디렉터리 구조

```text
/
├── index.html             # FaithPip Play 아케이드 허브 (EN / KO / JA · 다크모드)
├── tilecross/
│   └── index.html         # TileCross 게임 본체 + 실시간 랭킹 UI + SEO 본문
├── api/
│   └── leaderboard.js     # Upstash Redis REST 기반 원자적 실시간 랭킹 API
├── v2.html                # /tilecross/ 자동 리다이렉트
├── favicon.svg            # 공통 4타일 브랜드 파비콘
├── og-image.png           # OpenGraph / Twitter 공유 이미지 (1200×630)
├── about.html             # 사이트 소개 및 문의처 (faithpip1212@gmail.com)
├── privacy.html           # 개인정보처리방침 (AdSense · 익명 Redis 랭킹 안내)
├── terms.html             # 이용약관
├── ads.txt                # Google AdSense 퍼블리셔 ID 등록 파일
├── robots.txt             # 검색·광고 크롤러 허용 규칙
├── sitemap.xml            # / 및 /tilecross/ 포함 사이트맵
└── README.md              # 프로젝트 문서
```

---

## 주요 기능

### 1. FaithPip Play 허브 (`/`)
- 한국어·영어·일본어(EN / KO / JA) 즉시 전환 (`fp_lang` 키로 전 페이지 동기화)
- 라이트/다크 테마 전환 (`fp_theme` 키로 허브·게임·안내 페이지 전체 동기화)
- `Bricolage Grotesque` + `Plus Jakarta Sans` 타이포그래피 및 4타일 브랜드 마크
- 대표 게임 **TileCross** 히어로 카드 + 확장용 게임 슬롯
- `favicon.svg` · `og-image.png` · canonical URL 및 OpenGraph/Twitter 메타태그 적용

### 2. TileCross (`/tilecross/`)
- **3가지 모드**: 오늘의 도전(UTC 날짜 시드 고정 보드 · 연승, **한국 시간 오전 9시 리셋**), 빠름 `10×14`, 클래식 `16×12`
- **기본 규칙**: 빈 칸 클릭 → 상하좌우 가장 가까운 같은 색 타일 제거 (1타일 = 1점, 120초 제한, 미스 `-10초`, 힌트 `+5초` · 중복 차감 방지)
- **정확한 시간 측정**: `elapsedSec + missCount * 10 + hintsUsed * 5`로 계산해 `+15초` 보너스를 사용해도 공식 기록 시간이 단축되지 않음
- **접근성 · 편의**: 색약용 도형 모드, 소리 토글, 인라인 닉네임 모달(`#nickModal`, 로그인 없음 · 최대 12자), 친구 도전 링크(`?mode=daily&target=...&time=...&by=...`), `aria-live` · `prefers-reduced-motion` 지원
- **경쟁 · 랭킹 요소**:
  - 오늘의 도전 하루 첫 판 공식 기록 배지 (UTC 기준 서버 동기화)
  - 티어(S~D) 및 다음 목표 격차 표시
  - 실시간 글로벌 Top 10 / 내 기기 역대 기록 Top 5 전환 탭
- **UX · 손맛 튜닝**:
  - 고대비 플로팅 팝업 및 성공 수(2·3·4타일)에 따른 절제된 파편·충격파·화음·진동 피드백
  - PC(`>= 768px`)에서는 타일 최대 크기를 `34px`로 축소해 한눈에 보이게 조정 (모바일은 최대 `46px` 유지)
  - 미스·콤보 종료 시 화면 플래시·보드 흔들림·진동·팝업 없이 `-10s` 표시와 소리만 출력
- **광고 슬롯 훅**: 승인 전까지 빈 광고 박스 숨김(`.ad-inactive`), 승인 후 `.ad-inactive` 제거 시 하단 배너 영역(`150px` 여백) 및 `adBreak()` 슬롯 활성화

### 3. 실시간 랭킹 API (`/api/leaderboard`)
- 외부 `npm` 패키지 없이 Upstash Redis REST `/pipeline`을 직접 호출하는 경량 Serverless Function
- **원자적 집계**: 오늘의 도전(`ZADD NX` — 하루 첫 공식 기록만 반영), 빠름·클래식(`ZADD GT CH` — 주간 최고 기록 갱신)
- **보안 · 정리**: 요청 바디 안전한 JSON 파싱(최대 4KB, `400 invalid_json`), 올클리어 `8초 미만` 또는 `hints * 5` 미만 비정상 기록 차단, 일간 14일 / 주간 35일 키 TTL 자동 만료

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
2. 게임 상단에 `<a href="/">← Hub</a>` 링크를 넣고, 하단 법적 링크는 `/about.html`, `/privacy.html`, `/terms.html` 절대 경로로 연결합니다.
3. 테마·언어 동기화를 위해 `fp_theme`, `fp_lang` 키를 재사용합니다.
4. 루트 `index.html`의 `.game-grid`에 새 게임 카드(`class="game-card live"`)를 추가합니다.
5. `sitemap.xml`에 `https://play.faithpip.com/<게임슬러그>/`를 추가하고 PR 또는 `main` 브랜치 push로 배포합니다.

---

## 광고 수익화(AdSense) 남은 체크리스트

- [x] 커스텀 도메인 연결 (`https://play.faithpip.com`)
- [x] 공개 연락처 이메일 교체 (`faithpip1212@gmail.com`)
- [x] `robots.txt` · `sitemap.xml` 도메인 교체 및 `favicon.svg` · `og-image.png` 추가
- [x] 빈 광고 슬롯 숨김 처리(`.ad-inactive`) 및 익명 Redis 랭킹 개인정보처리방침 반영
- [ ] Google Search Console 등록 및 `sitemap.xml` 제출
- [ ] Google AdSense 사이트 추가 및 승인(`Ready`) 대기
- [ ] 승인 후 `ca-pub-` ID를 `ads.txt`·HTML에 반영하고 `.ad-inactive` 제거
- [ ] Google H5 Games Ads(`adBreak()`) 별도 신청 및 실제 송출 시 `data-adbreak-test="on"` 제거
