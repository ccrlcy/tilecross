# FaithPip Play — Cloudflare Pages / Workers 이전 체크리스트 (AdSense 승인 후)

> 목표: `https://faithpip.com/`의 정적 14개 게임 + API 2개(`/api/leaderboard`, `/api/event`)를
> **고정비 $0**인 **Cloudflare Pages + Pages Functions(Workers 런타임)** 로 옮긴다.
> 데이터(Upstash Redis)는 그대로 재사용하므로 랭킹·집계 키는 하나도 바뀌지 않는다.
>
> **시점 원칙**: AdSense 심사가 `준비 중`/`검토 중`인 동안에는 실행하지 않는다.
> 승인 메일을 받고 `.ad-inactive` 해제 작업과 같은 창(window)에서 진행한다.
> 심사 중 도메인·호스팅을 바꾸면 크롤러·심사 상태에 불확실성이 생긴다.

---

## 0. 현재 구성 (이전 전 기준선)

| 구분 | 현재 설정 |
| --- | --- |
| 저장소 | GitHub `ccrlcy/tilecross` (`main` 자동 배포) |
| 호스팅 | Vercel Hobby 프로젝트 `tilecross` (`ccrlcys-projects`) — 상업(광고) 이용 시 Pro($20/월) 약관 대상 |
| 정적 자산 | `index.html`(허브) + 게임 14개 `/<slug>/index.html` + `about.html` · `privacy.html` · `terms.html` + `v2.html`(→ `/tilecross/` 리다이렉트) + `favicon.svg` · `og-image.png` · `manifest.json` · `icons/*` |
| 공용 스크립트 | `fp-rank.js`(랭킹 위젯), `fp-track.js`(무쿠키 일일 계측) |
| API | `api/leaderboard.js` (랭킹 GET/POST), `api/event.js` (무쿠키 일일 카운터 POST 204 / GET 7일 합산) — 둘 다 의존성 0, `fetch`만 사용 |
| DB | Upstash Redis Free `tilecross-leaderboard` (`iad1`, 월 50만 명령 · 250MB, Auto Upgrade 꺼짐). `goals-2027`(Vercel) 프로젝트와 공유 — 그쪽은 `goals2027:` 접두사 |
| Redis 키 | `tc:lb:*`(TileCross·SumTen 레거시), `fp:lb:*`(게임별 보드 21종), `fp:rl:*`(등록 레이트리밋), `fp:stat:<YYYY-MM-DD KST>:<event>:<game>`(일일 계측, 30일 TTL) |
| AdSense/SEO | `ads.txt` (`google.com, pub-3998086683908658, ...`), `google479513769bae7f54.html`(Search Console), `robots.txt`, `sitemap.xml` 18 URL, 모든 페이지 AdSense 스크립트 + 숨김 광고 슬롯 `aside.ad-buffer.ad-inactive` |
| DNS | Cloudflare DNS — `faithpip.com` · `www.faithpip.com` → Vercel CNAME (`DNS only`), `www`는 루트로 308. 레거시 `play.faithpip.com` 및 기본 Vercel 주소 존치 |
| 도메인 검증 | Search Console 속성 `https://faithpip.com/` (HTML 파일 인증) |

---

## 1. 이전 대상 아키텍처 (고정비 $0)

```
GitHub ccrlcy/tilecross (main)
        │  Git 연동 (production branch = main)
        ▼
Cloudflare Pages 프로젝트 "faithpip"
  ├── 정적 자산: 저장소 루트 그대로 (빌드 명령 없음, 출력 디렉터리 = /)
  └── Pages Functions (functions/api/*.js)  → Workers 런타임, 경로 /api/*
        ├── /api/leaderboard → api/leaderboard.js 재사용 (어댑터)
        └── /api/event       → api/event.js 재사용 (어댑터)
                    │
                    ▼  (같은 Upstash DB · 같은 키)
        Upstash Redis Free "tilecross-leaderboard"
```

- **비용**: Cloudflare Pages 무료(무제한 요청·대역폭, 월 500 빌드) + Workers 무료(일 10만 요청) + 기존 Upstash Free = **$0/월**.
- **2안(대안)**: `Workers + Static Assets` 단일 Worker. 정적 자산과 `/api/*`를 한 Worker에서 처리. Pages Functions와 코드는 동일하고 라우팅 설정만 다르다. Pages가 설정이 더 단순하므로 **Pages를 기본안**으로 권장.
- `api/leaderboard.js` · `api/event.js`는 Node 전용 모듈(`fs`, `Buffer` 등)을 쓰지 않고 표준 `fetch`만 사용하므로 어댑터만 얹으면 수정 없이 Workers에서 돈다.
  - `api/event.js`의 바이트 계산은 `TextEncoder`(Workers·Node 공통) 사용.
  - `req.body`는 문자열 JSON이든 파싱된 객체든 둘 다 처리하도록 작성돼 있다.

---

## 2. 단계별 체크리스트

### Phase 0 — 사전 준비 (이전 당일 오전)

- [ ] AdSense 승인 메일 확인 (`scheduled-actions/🔔-adsense-search-console-메일-감시` 알림) 및 AdSense 콘솔 `사이트` 상태가 `준비됨`인지 확인
- [ ] 로컬에서 `main` 최신 커밋이 `faithpip.com`에 그대로 배포돼 있는지 확인 (`git log -1 --oneline`)
- [ ] Cloudflare 계정에서 `faithpip.com` 존의 DNS 편집 권한 확인 (현재 사용 중인 계정)
- [ ] Upstash 콘솔 `tilecross-leaderboard`에서 **REST URL / REST Token** 복사 (Vercel 환경변수 `KV_REST_API_URL` · `KV_REST_API_TOKEN` 값과 동일)
- [ ] 현재 동작 스냅샷 저장 (회귀 비교용):
  ```bash
  curl -s -o /dev/null -w "%{http_code}\n" https://faithpip.com/
  curl -s -o /dev/null -w "%{http_code}\n" https://faithpip.com/tilecross/
  curl -s "https://faithpip.com/api/leaderboard?mode=daily&period=daily" | head -c 300
  curl -s "https://faithpip.com/api/event" | head -c 300
  curl -s https://faithpip.com/ads.txt
  curl -s https://faithpip.com/manifest.json | head -c 200
  ```

### Phase 1 — Pages 프로젝트 생성 + 프리뷰 배포

- [ ] Cloudflare 대시보드 → **Workers & Pages → Create → Pages → Connect to Git** → `ccrlcy/tilecross`
- [ ] 빌드 설정: Framework preset **None**, Build command **없음(비움)**, Build output directory **`/`**
- [ ] 프로덕션 브랜치는 `main`으로 두되, 이전 작업은 **별도 브랜치(`feat/cloudflare-pages-migration`)** 로 올려 **프리뷰 URL**에서 먼저 검증
- [ ] Pages 프로젝트 **Settings → Environment variables** (Production + Preview):
  - [ ] `UPSTASH_REDIS_REST_URL` = Upstash REST URL
  - [ ] `UPSTASH_REDIS_REST_TOKEN` = Upstash REST Token
  - (`KV_REST_API_*` 이름으로 넣어도 두 API 모두 읽는다. 둘 중 한 세트만 두면 된다.)
- [ ] 프리뷰 URL(`https://<hash>.faithpip.pages.dev`)에서 정적 페이지 확인:
  - [ ] `/` 허브 14카드 · EN/KO/JA · 테마 · 랭킹 모달
  - [ ] `/tilecross/`, `/sumten/`, `/2048/`, `/subak-pop/assets/*.png` 등 14게임 로드
  - [ ] `/about.html`, `/privacy.html`, `/terms.html`, `/ads.txt`, `/robots.txt`, `/sitemap.xml`, `/favicon.svg`, `/og-image.png`, `/manifest.json`, `/icons/icon-192.png`, `/icons/icon-512.png`, `/icons/apple-touch-icon.png`, `/google479513769bae7f54.html`, `/v2.html` → 모두 200
  - [ ] `fp-rank.js`, `fp-track.js` 200

### Phase 2 — Pages Functions 어댑터

- [ ] `functions/api/leaderboard.js` · `functions/api/event.js` 추가 (아래 어댑터 예시). 두 파일 모두 `onRequest` 하나로 GET/POST를 기존 `api/*.js` handler에 위임
- [ ] 기존 `api/*.js`는 수정하지 않는다 (Vercel·Cloudflare 양쪽에서 동일 코드가 도는 단일 소스)
- [ ] 프리뷰 URL에서 검증:
  - [ ] `GET /api/leaderboard?mode=daily&period=daily` → `{ ok: true, entries: [...] }`
  - [ ] `GET /api/leaderboard?board=blockpop&me=<id>` → `{ ok: true, board: 'blockpop', ... }`
  - [ ] `POST /api/leaderboard` (같은 Origin 헤더, 기존 키 그대로) → 기존 랭킹 데이터가 그대로 보이는지 확인 (DB가 같으므로 이전 후에도 기록 유지)
  - [ ] `POST /api/event` `{ "event": "game_open", "game": "tilecross" }` → `204`, Upstash에 `fp:stat:<오늘>:game_open:tilecross` 증가
  - [ ] `POST /api/event` 교차 Origin(`Origin: https://evil.example`) → `403`, 예외 이벤트/게임 → `400`, 256B 초과 → `413`
  - [ ] `GET /api/event` → `{ ok: true, days: [7일], totals, games }`
  - [ ] 브라우저에서 게임 페이지 열기 → DevTools Network에 `POST /api/event` 204, 허브 방문 → `hub_visit`, 랭킹 등록 → `rank_submit`, 공유 버튼 → `share_click`
- [ ] Pages Functions 무료 한도 확인: Workers 무료 **일 10만 요청**. `/api/*`만 Functions를 타므로 정적 트래픽은 한도에 포함되지 않는다

어댑터 예시 (`functions/api/event.js` — `leaderboard.js`도 동일 패턴):

```js
import handler from '../../api/event.js';

function makeRes() {
  const state = { status: 200, headers: {}, body: null };
  const res = {
    setHeader(k, v) { state.headers[k] = v; },
    status(code) { state.status = code; return res; },
    json(obj) {
      state.headers['Content-Type'] = state.headers['Content-Type'] || 'application/json; charset=utf-8';
      state.body = JSON.stringify(obj);
      return res;
    },
    send(body) { state.body = body; return res; },
    end(body) { if (body !== undefined) state.body = body; return res; },
    _state: state
  };
  return res;
}

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  const req = {
    method: request.method,
    headers: Object.fromEntries(request.headers.entries()),
    query: Object.fromEntries(url.searchParams.entries()),
    body: request.method === 'POST' ? await request.text() : undefined
  };
  const res = makeRes();
  await handler(req, res);
  const st = res._state;
  return new Response(st.status === 204 ? null : st.body, { status: st.status, headers: st.headers });
}
```

> 참고: `req.body`를 원문 문자열(`text()`)로 넘기므로 기존 handler의 `string` 파싱 경로(4KB/256B 제한 포함)가 그대로 동작한다. Pages Functions의 esbuild가 상대 경로 `../../api/*.js`(CommonJS `module.exports`)를 기본 import로 번들한다.

### Phase 3 — 커스텀 도메인 전환 (Cloudflare DNS)

- [ ] Pages 프로젝트 → **Custom domains → Set up a domain** → `faithpip.com` 추가
- [ ] Cloudflare가 제시하는 DNS 레코드로 기존 Vercel CNAME을 교체 (보통 `faithpip.com` → `faithpip.pages.dev` CNAME(프록시 켬) 또는 Flattened CNAME)
- [ ] `www.faithpip.com` → 루트 308 리다이렉트 유지 (Cloudflare Redirect Rules 또는 `_redirects` 파일: `/v2.html /tilecross/ 301` 도 함께 정리 가능)
- [ ] `https://faithpip.com/` · `https://www.faithpip.com/` 인증서(`SSL/TLS Full (strict)`) 및 308 동작 확인
- [ ] 레거시 `play.faithpip.com` 및 기본 Vercel 주소: 당장은 그대로 두고, 2~4주 뒤 301 → `https://faithpip.com/...` 로 정리(선택)
- [ ] **롤백 준비**: Vercel 프로젝트와 이전 DNS 레코드 값을 메모. 문제 시 DNS를 Vercel CNAME으로 되돌리면 수 분 내 복구

### Phase 4 — 도메인 전환 직후 검증 (컷오버 체크)

- [ ] `curl -sI https://faithpip.com/` → `200`, 서버 헤더에 `cloudflare` 또는 `pages.dev` 계열 확인
- [ ] `curl -s https://faithpip.com/ads.txt` → `google.com, pub-3998086683908658, DIRECT, f08c47fec0942fa0` (내용·경로 불변)
- [ ] `curl -s https://faithpip.com/manifest.json` → 200 `application/json`
- [ ] `curl -s https://faithpip.com/api/event` → `{ "ok": true, "days": [...] }`
- [ ] `curl -s "https://faithpip.com/api/leaderboard?mode=daily&period=daily"` → `{ "ok": true, ... }`
- [ ] `curl -s https://faithpip.com/google479513769bae7f54.html` → 200
- [ ] `curl -s https://faithpip.com/v2.html` → `/tilecross/` 리다이렉트
- [ ] 카카오톡/텔레그램 등에서 `https://faithpip.com/` 미리보기 카드(`og-image.png`) 정상
- [ ] 실제 플레이 1회: TileCross 한 판 종료 → 랭킹 자동 등록 후 Top 10 반영, 다른 게임에서 `Submit` → 반영
- [ ] `/api/event` 카운터가 응답 `totals`에 누적되는지 확인

### Phase 5 — AdSense 승인 후처리 (이전과 같은 창에서)

- [ ] AdSense 콘솔: `사이트` 상태 `준비됨`, `ads.txt` 상태 `승인됨` 재확인 → 승인 직후 `ads.txt` 크롤러가 새 호스팅에서도 200을 받는지 24시간 내 재확인
- [ ] 광고 슬롯 활성화: `index.html` + 14개 게임 `index.html`에서 `aside class="ad-buffer ad-inactive"`의 ` ad-inactive` 클래스 제거 (`grep -rl "ad-inactive" *.html */index.html`로 대상 15개 파일 확인, CSS 규칙 `.ad-buffer.ad-inactive { display: none; }`는 남겨 둠)
- [ ] 광고가 붙은 페이지의 CLS·로딩 저하 없는지 모바일 Lighthouse 1회 점검
- [ ] AdSense `광고 → 사이트` 에서 `ads.txt` 상태가 `승인됨`으로 재수집되는지 확인

### Phase 6 — SEO / Search Console

- [ ] Search Console `https://faithpip.com/` 속성 → URL 검사 1회로 새 호스팅 응답 확인 (인증 파일 `google479513769bae7f54.html` 그대로 200이면 소유권 유지)
- [ ] `sitemap.xml` 재제출 (18 URL)
- [ ] 전환 후 48~72시간 `색인 → 페이지` 오류(404·5xx) 증가 모니터링
- [ ] Cloudflare 캐시 규칙: HTML은 기본 캐시(짧게), `/api/*`는 캐시하지 않음(응답 `Cache-Control` 헤더가 이미 지정 — leaderboard `no-store`, event GET `max-age=60, s-maxage=300`)
  - [ ] Cloudflare 대시보드에서 `/api/*` 경로에 대해 Cache Rule(Bypass) 1개 생성 권장

### Phase 7 — 정리

- [ ] Cloudflare Pages 프로젝트에 이전 브랜치 머지 → `main` 자동 배포 확인
- [ ] `README.md` 인프라 표를 Cloudflare Pages 기준으로 갱신 (호스팅, 환경변수 이름, Functions 경로)
- [ ] Vercel 프로젝트 `tilecross`: 1~2주 정상 운영 확인 후 **자동 배포 비활성화 또는 프로젝트 일시정지**(완전 삭제는 보류 — 롤백 경로)
- [ ] Cloudflare Web Analytics(무료, 쿠키 없음)를 나중에 켤지 결정 (현재는 `fp-track.js` 자체 카운터만)
- [ ] `docs/cloudflare-migration-plan.md` 체크박스 마감

---

## 3. 비용·한도 메모

| 항목 | 무료 한도 | 비고 |
| --- | --- | --- |
| Cloudflare Pages | 정적 요청·대역폭 무제한, 월 500 빌드 | `main` 머지 1건 = 빌드 1회 |
| Cloudflare Workers (Pages Functions) | 일 100,000 요청, 요청당 CPU 10ms | Functions는 `/api/*`만 타므로 일 플레이 수천 규모에서 여유 |
| Upstash Redis Free | 월 500,000 명령, 250MB | `goals-2027`와 공유. 아래 주의 참고 |

**Upstash 명령 소모 주의**
- `POST /api/event` = `INCR` + `EXPIRE` 파이프라인 = **2 명령/이벤트**. 한 판에 `game_open` + `rank_submit` + `share_click` 최대 3건 → 최대 6 명령.
- `GET /api/event` = `MGET` 1 명령(7일 × 43키 = 301 키).
- 일 1,000 이벤트 일 때 월 약 60,000 명령 + 랭킹 트래픽 → 무료 한도 내. 한도 접근 시:
  - `api/event.js`의 `INCR`+`EXPIRE`를 Lua `EVAL` 1명령으로 합치거나,
  - TTL을 첫 증가 때만(`EXPIRE ... NX` 또는 `SET ... NX` 체크) 걸거나,
  - `GET /api/event`에 `s-maxage=300` 캐시(이미 적용)로 조회를 줄인다.
- Upstash 대시보드에서 주 1회 명령 수 추이 확인.

---

## 4. 롤백 절차 (전환 후 이상 시)

1. Cloudflare DNS에서 `faithpip.com` CNAME을 이전 값(Vercel, `DNS only`)으로 되돌린다.
2. Vercel 프로젝트 `tilecross`의 `main` 자동 배포를 다시 켠다.
3. `www.faithpip.com` 308 규칙 원복 확인.
4. Redis 키는 양쪽에서 동일(`tc:lb:*`, `fp:lb:*`, `fp:stat:*`)이라 데이터 손실 없음.
5. 원인 기록 후 `docs/cloudflare-migration-plan.md`에 메모.

---

## 5. 하지 않을 것 (보호 파일)

- `ads.txt` 내용·경로 변경 금지
- AdSense 스크립트(`ca-pub-3998086683908658`) 제거·수정 금지
- `.ad-inactive`는 승인 전까지 유지
- `api/leaderboard.js`의 `tc:lb:*` / `fp:lb:*` 키·검증 규칙 변경 금지 (어댑터만 추가)
- `google479513769bae7f54.html` 삭제 금지
