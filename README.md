# TileCross — 무료 배포 & Google AdSense 설정 가이드

이 폴더(`tile-cross`)는 서버비 0원으로 바로 배포하고 Google AdSense · H5 Games Ads 심사를 받을 수 있게 구성된 정적 웹사이트입니다.

## 포함된 파일
- `index.html` — TileCross 게임 본체 (Daily 챌린지 · 빠름 10×14 · 클래식 16×12 · EN/KO/JA 전환 · 도형 모드 · 결과 공유 · SEO 규칙/공략/FAQ 본문 · `adBreak()` 보상형/전면 광고 슬롯)
- `about.html` — 사이트 소개 / 연락처
- `privacy.html` — AdSense 쿠키·localStorage 안내 포함 개인정보처리방침
- `terms.html` — 이용약관
- `ads.txt` — AdSense 승인 시 퍼블리셔 ID 입력 파일
- `robots.txt` / `sitemap.xml` — 검색·광고 크롤러 허용 파일

## 1단계: 무료 배포 (Cloudflare Pages, 3분)
1. [Cloudflare Pages](https://pages.cloudflare.com/) 로그인 → **Create a project** → **Direct Upload** 선택
2. 이 폴더(`tile-cross`) 안의 파일 전체를 드래그 앤 드롭 업로드
3. `*.pages.dev` 무료 HTTPS 주소가 즉시 생성됩니다.

## 2단계: 제출 전 꼭 바꿀 것 3가지
1. `about.html`, `privacy.html` 안의 `hello@your-domain.com`을 **본인 실제 이메일**로 교체
2. `robots.txt`, `sitemap.xml` 안의 `https://your-domain.com`을 **본인 실제 도메인**으로 교체
3. AdSense 승인 신청 시:
   - `index.html` 상단 주석 해제 후 `ca-pub-0000000000000000`을 본인 ID로 교체
   - `ads.txt`의 `#` 제거 후 `pub-0000000000000000`을 본인 ID로 교체

## 3단계: Google AdSense → H5 Games Ads 순서
1. 본인 도메인 연결 후 Google Search Console에 `sitemap.xml` 제출
2. Google AdSense 사이트 추가 → `Ready` 승인 대기
3. 승인 후 Google H5 Games Ads(`adBreak()`) 별도 신청 (보상형 `+15초` / 전면 `Play Again` 코드 이미 연결됨)
4. 실제 광고 송출 전 `data-adbreak-test="on"`은 반드시 제거하세요.
