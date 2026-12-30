# AGENTS.md — FaithPip Play (`ccrlcy/tilecross`)

Instructions for coding agents (Google Antigravity, etc.) working on **https://faithpip.com/**.

## 1. Repository & Safety Rules
- **Production URL**: `https://faithpip.com/` (Vercel auto-deploys `main`).
- **Branch rule**: **NEVER commit or push directly to `main`.** Always create a feature branch (e.g. `feat/<slug>`) and open a Pull Request.
- **Do NOT touch protected files unless explicitly asked**:
  - `ads.txt` (`google.com, pub-3998086683908658, DIRECT, f08c47fec0942fa0`)
  - `google479513769bae7f54.html` (Search Console verification)
  - `api/leaderboard.js` (Upstash Redis backend for all 14 games: legacy `tc:lb:*` modes for TileCross/SumTen + `?board=` boards in `fp:lb:*`)
- **Shared ranking widget**: `/fp-rank.js` (`FPRank.init(game)` → header 🏆 Top-10 modal, `showResult(host, {board, value, tone})` submit/brag strip). Do not inline a second copy into game pages.
- **Live games (14)**: `tilecross`, `sumten`, `omok`, `sudoku`, `sword`, `hueit`, `bombcut`, `subak-pop`, `sandpop`, `blockpop`, `2048`, `wordpop`, `nonogram`, `stacktower`.
- **Do NOT merge stale/duplicate branches**: `feat/color-tiles-viral` (duplicates TileCross), `feat/code-design-polish` (stale).
- **Never commit** personal info (real name, phone, email, handles), `pickle://` links, `*.vercel.app` preview URLs, or internal reports (`SUMMARY.md`).

## 2. Adding or Updating a Game (Standard Contract)
Every game lives at `/<slug>/index.html` (plus `/<slug>/assets/*` if needed) as a static self-contained page:
- **Multi-language (`EN / KO / JA`)**:
  - Detect language via `localStorage.getItem('fp_lang')` → fallback `'tc_lang'` → browser language → `'en'`.
  - Include a compact header switcher (`EN | KO | JA`) that saves to both `fp_lang` and `tc_lang` and updates `<html lang="...">`, `<title>`, meta description, UI text, modals, toasts, and guides.
  - Zero missing keys across EN/KO/JA and **no stray Korean inside EN/JA strings**.
- **Theme sync (`light` / `dark`)**:
  - Read `localStorage.getItem('fp_theme')` (fallback `prefers-color-scheme`) in `<head>` before paint to prevent flash.
  - Include a header theme toggle (`aria-pressed`) that persists to `fp_theme`.
- **SEO & AdSense (keep safe until approval)**:
  - Include `<meta name="description">`, `<meta name="robots" content="index,follow">`, `<link rel="canonical" href="https://faithpip.com/<slug>/">`, OpenGraph, Twitter card, and JSON-LD `VideoGame`.
  - Copy the exact active AdSense `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3998086683908658" crossorigin="anonymous"></script>` from `tilecross/index.html`.
  - Keep ad slots wrapped in `<aside class="ad-buffer ad-inactive">` until AdSense approval.
- **Navigation & Content (avoid AdSense thin-content rejections)**:
  - Header link back to hub: `← Home` / `← 홈` / `← ホーム` → `/`.
  - Footer links: `/about.html`, `/privacy.html`, `/terms.html`.
  - Include genuine readable **How to Play / Rules / Tips / FAQ** prose (target **700+ chars** per default language, translated EN/KO/JA).
- **Accessibility & Mobile**:
  - Viewport meta MUST be `width=device-width, initial-scale=1.0` (**no** `user-scalable=no`, **no** `maximum-scale=1`).
  - Escape user-entered text (e.g. nicknames) before inserting into DOM (`textContent` or HTML escape).
  - Do NOT label local `localStorage` records as global "Ranking"; call them `My Records / 내 기록 / マイ記録`.
- **CSS / HTML cleanliness**:
  - Keep ALL styles inside `<style>...</style>` (never accidentally place CSS blocks after `</style>`).

## 3. Shared Hub Updates (in the same PR)
When adding a new live game, update ALL of these together so no orphan pages exist:
1. `index.html`: add card in `.game-grid`, update EN/KO/JA `I18N` entries (`featuredBadge`, `gamesCount`, `aboutBody`, `<meta name="description">`).
2. `sitemap.xml`: add `https://faithpip.com/<slug>/` with current `<lastmod>`.
3. `about.html`, `privacy.html`, `terms.html`: update game list & storage note (`localStorage` vs Redis `/api/leaderboard`).
4. `README.md`: keep game count and URLs on `https://faithpip.com/` (never `play.faithpip.com`).

## 4. Verification Before Opening a PR
- Run `node --check` on every inline `<script>` (must be 0 errors).
- Check every `<style>` opens and closes cleanly (0 stray CSS text visible in browser).
- Verify all relative asset paths and links return 200 on local preview / Vercel preview.
- Keep diffs minimal and scoped to the task; summarize changed files and verification results in the PR body.

## 5. Quota-Friendly Agent Habits
- Run `/plan` before large multi-file edits; name exact files and stop conditions.
- Check `git diff --stat` and verify one game visually on Vercel preview before asking to merge.
