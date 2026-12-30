/*!
 * FaithPip Play — shared ranking widget (View Top 10 · Submit score · Brag/Share)
 * One small dependency-free script shared by all FaithPip games.
 *   <script src="/fp-rank.js?v=1"></script>  then  FPRank.init('blockpop', opts)
 * API: GET/POST /api/leaderboard  (board=<id>)   — see api/leaderboard.js
 * Storage: localStorage fp_uid (anonymous player id) + fp_nickname (remembered nickname)
 */
(function () {
  'use strict';
  if (window.FPRank) return;

  var API = '/api/leaderboard';
  var LS_UID = 'fp_uid';
  var LS_NICK = 'fp_nickname';

  /* ---------------------------------------------------------------------
   * Game registry — display name (3 languages), canonical URL, value kind
   * and the boards this game writes to. `short` is the compact tag used in
   * brag messages for multi-board games (e.g. 오늘 / 하드 / 클래식).
   * ------------------------------------------------------------------- */
  var GAMES = {
    blockpop: {
      name: { en: 'BlockPop', ko: '블록팝', ja: 'ブロックポップ' },
      url: 'https://faithpip.com/blockpop/',
      kind: 'score',
      accent: '#F59E0B',
      boards: [
        { id: 'blockpop', period: 'weekly', label: { en: 'Best score this week', ko: '이번 주 최고 점수', ja: '今週のベストスコア' } }
      ]
    },
    '2048': {
      name: { en: 'Merge 2048', ko: '2048 머지', ja: '2048マージ' },
      url: 'https://faithpip.com/2048/',
      kind: 'score',
      accent: '#F97316',
      boards: [
        { id: '2048_classic', period: 'weekly', label: { en: 'Classic · Best score', ko: '클래식 · 최고 점수', ja: 'クラシック · ベスト' }, short: { en: 'Classic', ko: '클래식', ja: 'クラシック' } },
        { id: '2048_daily', period: 'daily', label: { en: 'Daily · Today', ko: '데일리 · 오늘', ja: 'デイリー · 今日' }, short: { en: 'Daily', ko: '데일리', ja: 'デイリー' } }
      ]
    },
    wordpop: {
      name: { en: 'WordPop', ko: '워드팝', ja: 'ワードポップ' },
      url: 'https://faithpip.com/wordpop/',
      kind: 'guesses',
      accent: '#22C55E',
      boards: [
        { id: 'wordpop_daily', period: 'daily', label: { en: 'Daily · Fewest guesses', ko: '데일리 · 최소 시도', ja: 'デイリー · 最少回数' }, short: { en: 'Daily', ko: '데일리', ja: 'デイリー' } },
        { id: 'wordpop_free', period: 'weekly', label: { en: 'Unlimited · Fewest guesses', ko: '무한 · 최소 시도', ja: '無制限 · 最少回数' }, short: { en: 'Unlimited', ko: '무한', ja: '無制限' } }
      ]
    },
    nonogram: {
      name: { en: 'NonoGrid', ko: '네모로직', ja: 'ノノグラム' },
      url: 'https://faithpip.com/nonogram/',
      kind: 'time',
      accent: '#F43F5E',
      dynamic: true,
      period: 'weekly'
    },
    stacktower: {
      name: { en: 'StackTower', ko: '스택타워', ja: 'スタックタワー' },
      url: 'https://faithpip.com/stacktower/',
      kind: 'height',
      accent: '#8B5CF6',
      boards: [
        { id: 'stacktower', period: 'weekly', label: { en: 'Highest tower this week', ko: '이번 주 최고 높이', ja: '今週の最高記録' } }
      ]
    },
    hueit: {
      name: { en: 'HueIt', ko: '휴잇', ja: 'ヒューイット' },
      url: 'https://faithpip.com/hueit/',
      kind: 'hue',
      accent: '#EC4899',
      boards: [
        { id: 'hueit_daily', period: 'daily', label: { en: 'Daily 5 Colors · Today', ko: '데일리 5색 · 오늘', ja: 'デイリー5色 · 今日' }, short: { en: 'Daily', ko: '데일리', ja: 'デイリー' } }
      ]
    },
    bombcut: {
      name: { en: 'BombCut', ko: '밤컷', ja: 'ボムカット' },
      url: 'https://faithpip.com/bombcut/',
      kind: 'time',
      accent: '#EF4444',
      boards: [
        { id: 'bombcut_daily', period: 'daily', label: { en: 'Daily · Fastest', ko: '데일리 · 최단 시간', ja: 'デイリー · 最短' }, short: { en: 'Daily', ko: '데일리', ja: 'デイリー' } },
        { id: 'bombcut_easy', period: 'weekly', label: { en: 'Easy · Fastest', ko: '쉬움 · 최단 시간', ja: 'イージー · 最短' }, short: { en: 'Easy', ko: '쉬움', ja: 'イージー' } },
        { id: 'bombcut_medium', period: 'weekly', label: { en: 'Medium · Fastest', ko: '보통 · 최단 시간', ja: 'ノーマル · 最短' }, short: { en: 'Medium', ko: '보통', ja: 'ノーマル' } },
        { id: 'bombcut_hard', period: 'weekly', label: { en: 'Hard · Fastest', ko: '어려움 · 최단 시간', ja: 'ハード · 最短' }, short: { en: 'Hard', ko: '어려움', ja: 'ハード' } },
        { id: 'bombcut_hell', period: 'weekly', label: { en: 'Hell · Fastest', ko: '지옥 · 최단 시간', ja: '地獄 · 最短' }, short: { en: 'Hell', ko: '지옥', ja: '地獄' } }
      ]
    },
    sandpop: {
      name: { en: 'SandPop', ko: '모래팡', ja: 'サンドポップ' },
      url: 'https://faithpip.com/sandpop/',
      kind: 'score',
      accent: '#F59E0B',
      boards: [
        { id: 'sandpop_daily', period: 'daily', label: { en: 'Daily · Best score', ko: '데일리 · 최고 점수', ja: 'デイリー · ベスト' }, short: { en: 'Daily', ko: '데일리', ja: 'デイリー' } },
        { id: 'sandpop_practice', period: 'weekly', label: { en: 'Practice · Best score', ko: '연습 · 최고 점수', ja: '練習 · ベスト' }, short: { en: 'Practice', ko: '연습', ja: '練習' } }
      ]
    },
    'subak-pop': {
      name: { en: 'Subak Pop', ko: '수박팡', ja: 'スイカポップ' },
      url: 'https://faithpip.com/subak-pop/',
      kind: 'score',
      accent: '#16A34A',
      boards: [
        { id: 'subak_classic', period: 'weekly', label: { en: 'Classic · Best score', ko: '클래식 · 최고 점수', ja: 'クラシック · ベスト' }, short: { en: 'Classic', ko: '클래식', ja: 'クラシック' } },
        { id: 'subak_time', period: 'weekly', label: { en: '90s Attack · Best score', ko: '90초 어택 · 최고 점수', ja: '90秒アタック · ベスト' }, short: { en: '90s Attack', ko: '90초 어택', ja: '90秒アタック' } }
      ]
    },
    sudoku: {
      name: { en: 'Sudoku 50', ko: '스도쿠 50', ja: '数独 50' },
      url: 'https://faithpip.com/sudoku/',
      kind: 'time',
      accent: '#2563EB',
      dynamic: true,
      period: 'weekly'
    },
    omok: {
      name: { en: 'Omok', ko: '오목', ja: '五目並べ' },
      url: 'https://faithpip.com/omok/',
      kind: 'moves',
      accent: '#0EA5E9',
      boards: [
        { id: 'omok_easy', period: 'weekly', label: { en: 'AI Easy · Fewest moves to win', ko: 'AI 쉬움 · 최소 승리 수', ja: 'AI イージー · 最少手数' }, short: { en: 'Easy', ko: '쉬움', ja: 'イージー' } },
        { id: 'omok_medium', period: 'weekly', label: { en: 'AI Medium · Fewest moves to win', ko: 'AI 보통 · 최소 승리 수', ja: 'AI ノーマル · 最少手数' }, short: { en: 'Medium', ko: '보통', ja: 'ノーマル' } },
        { id: 'omok_hard', period: 'weekly', label: { en: 'AI Hard · Fewest moves to win', ko: 'AI 어려움 · 최소 승리 수', ja: 'AI ハード · 最少手数' }, short: { en: 'Hard', ko: '어려움', ja: 'ハード' } }
      ]
    },
    sword: {
      name: { en: 'Sword Enhance', ko: '검 강화하기', ja: '剣強化' },
      url: 'https://faithpip.com/sword/',
      kind: 'level',
      accent: '#D97706',
      boards: [
        { id: 'sword', period: 'weekly', label: { en: 'Highest level this week', ko: '이번 주 최고 강화 단계', ja: '今週の最高強化' } }
      ]
    }
  };

  /* ---------------------------------------------------------------------
   * Small i18n dictionary for the widget chrome (EN / KO / JA)
   * ------------------------------------------------------------------- */
  var T = {
    en: {
      btn: 'Rankings',
      title: 'Rankings',
      close: 'Close',
      top10: 'TOP 10',
      viewTop10: 'View TOP 10',
      you: 'you',
      loading: 'Loading rankings…',
      offline: 'Could not load the ranking right now. Try again in a moment.',
      empty: 'No records yet — be the first to claim #1!',
      players: '{n} players',
      meLine: 'My record: #{rank} · Top {pct}% · {v}',
      meNone: 'You have no record on this board yet. Finish a game and submit your score!',
      dailyNote: 'UTC day board · only your first run each day counts.',
      weeklyNote: 'Weekly board · only your best record is kept.',
      submit: 'Submit score',
      submitting: 'Submitting…',
      nickPh: 'Nickname (max 12)',
      rankLine: '#{rank} of {total} · Top {pct}%',
      acceptedNote: 'Registered! You are #{rank} of {total}.',
      dailyDone: 'Today\'s run is already registered — you are #{rank} of {total}.',
      dailyShort: 'Already registered today',
      weeklyShort: 'Keeping your best',
      weeklyKept: 'Your best record still stands — you are #{rank} of {total}.',
      errGeneric: 'Submit failed. Please try again.',
      errRate: 'Too fast — try again in a second.',
      brag: 'Share rank',
      saveCard: 'Save card',
      copied: 'Copied! Send it to a friend 🏆',
      cardSaved: 'Result card saved',
      noScore: 'Score a point to enter the ranking.',
      bragNoRank: 'Share result',
      periodToday: 'Today',
      periodWeek: 'This week'
    },
    ko: {
      btn: '랭킹',
      title: '랭킹',
      close: '닫기',
      top10: 'TOP 10',
      viewTop10: 'TOP 10 보기',
      you: '나',
      loading: '랭킹 불러오는 중…',
      offline: '지금은 랭킹을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.',
      empty: '아직 기록이 없어요 — 첫 1위를 차지해 보세요!',
      players: '{n}명 참가',
      meLine: '내 기록: #{rank}위 · 상위 {pct}% · {v}',
      meNone: '이 보드에 아직 기록이 없어요. 게임을 끝내고 랭킹을 등록해 보세요!',
      dailyNote: 'UTC 기준 오늘의 랭킹 · 하루 첫 판만 기록돼요.',
      weeklyNote: '주간 랭킹 · 가장 좋은 기록만 남아요.',
      submit: '랭킹 등록',
      submitting: '등록 중…',
      nickPh: '닉네임 (최대 12자)',
      rankLine: '#{rank}위 · {total}명 중 · 상위 {pct}%',
      acceptedNote: '등록 완료! {total}명 중 #{rank}위예요.',
      dailyDone: '오늘 기록은 이미 등록됐어요 — {total}명 중 #{rank}위.',
      dailyShort: '오늘 기록은 이미 등록됨',
      weeklyShort: '기존 최고 기록 유지',
      weeklyKept: '기존 최고 기록이 남아 있어요 — {total}명 중 #{rank}위.',
      errGeneric: '등록에 실패했어요. 다시 시도해 주세요.',
      errRate: '너무 빨리 눌렀어요 — 1초 뒤 다시 시도해 주세요.',
      brag: '자랑하기',
      saveCard: '카드 저장',
      copied: '복사됐어요! 친구에게 보내 보세요 🏆',
      cardSaved: '결과 카드를 저장했어요',
      noScore: '점수를 얻으면 랭킹에 등록할 수 있어요.',
      bragNoRank: '결과 자랑하기',
      periodToday: '오늘',
      periodWeek: '이번 주'
    },
    ja: {
      btn: 'ランキング',
      title: 'ランキング',
      close: '閉じる',
      top10: 'TOP 10',
      viewTop10: 'TOP 10 を見る',
      you: '自分',
      loading: 'ランキングを読み込み中…',
      offline: '今ランキングを読み込めませんでした。少ししてからもう一度お試しください。',
      empty: 'まだ記録がありません — 最初の1位を取ろう！',
      players: '{n}人参加',
      meLine: 'マイ記録: #{rank}位 · 上位{pct}% · {v}',
      meNone: 'このボードにはまだ記録がありません。ゲームを終えてランキング登録しよう！',
      dailyNote: 'UTC基準の今日のランキング · 1日1回だけ記録されます。',
      weeklyNote: '週間ランキング · ベスト記録だけが残ります。',
      submit: 'ランキング登録',
      submitting: '登録中…',
      nickPh: 'ニックネーム（最大12文字）',
      rankLine: '#{rank}位 · {total}人中 · 上位{pct}%',
      acceptedNote: '登録完了！{total}人中 #{rank}位です。',
      dailyDone: '今日の記録は登録済みです — {total}人中 #{rank}位。',
      dailyShort: '今日の記録は登録済み',
      weeklyShort: 'ベスト記録を維持',
      weeklyKept: 'ベスト記録が残っています — {total}人中 #{rank}位。',
      errGeneric: '登録に失敗しました。もう一度お試しください。',
      errRate: '早すぎます — 1秒後にもう一度お試しください。',
      brag: '自慢する',
      saveCard: 'カード保存',
      copied: 'コピーしました！友達に送ってみよう 🏆',
      cardSaved: '結果カードを保存しました',
      noScore: 'スコアを取るとランキングに登録できます。',
      bragNoRank: '結果をシェア',
      periodToday: '今日',
      periodWeek: '今週'
    }
  };

  var UNITS = {
    score: { en: ' pts', ko: '점', ja: '点' },
    moves: { en: ' moves', ko: '수', ja: '手' }
  };
  var ORD = {
    en: function (n) { var m = n % 100; if (m >= 11 && m <= 13) return 'th'; return n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th'; },
    ko: function () { return '위'; },
    ja: function () { return '位'; }
  };

  /* ---------------------------------------------------------------------
   * Language / storage / format helpers
   * ------------------------------------------------------------------- */
  function curLang() {
    var l = (document.documentElement.lang || '').toLowerCase().slice(0, 2);
    if (T[l] && GAMES && l) return l;
    try {
      var s = localStorage.getItem('fp_lang') || localStorage.getItem('tc_lang');
      if (s && T[s]) return s;
    } catch (e) {}
    var n = (navigator.language || 'en').toLowerCase();
    if (n.indexOf('ko') === 0) return 'ko';
    if (n.indexOf('ja') === 0) return 'ja';
    return 'en';
  }
  function t(key) {
    var l = curLang();
    var v = (T[l] && T[l][key] !== undefined) ? T[l][key] : T.en[key];
    return v === undefined ? key : v;
  }
  function tf(key, o) {
    return String(t(key)).replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] !== undefined ? o[k] : m; });
  }
  function esc(v) {
    return String(v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; });
  }
  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lsSet(k, val) { try { localStorage.setItem(k, val); } catch (e) {} }

  function uid() {
    var id = lsGet(LS_UID);
    if (!id || id.length < 8) id = lsGet('tc_uid');
    if (!id || id.length < 8) {
      id = 'u_' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-6);
    }
    lsSet(LS_UID, id);
    return id;
  }
  function savedNick() {
    var n = lsGet(LS_NICK) || lsGet('tc_nick') || '';
    return n.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 12);
  }
  function cleanNickInput(v) {
    return String(v || '').replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 12);
  }

  function fmtNum(n) {
    var v = Number(n) || 0;
    return v.toLocaleString('en-US');
  }
  function fmtClock(v) {
    var s = Math.max(0, Math.round(Number(v) || 0));
    var m = Math.floor(s / 60), sec = s % 60;
    if (m >= 60) {
      var h = Math.floor(m / 60); m = m % 60;
      return h + ':' + (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
    }
    return m + ':' + (sec < 10 ? '0' : '') + sec;
  }
  function valueText(gameKey, value) {
    var g = GAMES[gameKey] || {};
    var l = curLang();
    var v = Number(value) || 0;
    switch (g.kind) {
      case 'time': return fmtClock(v);
      case 'guesses': return v + '/6';
      case 'height': return fmtNum(v) + 'm';
      case 'level': return '+' + fmtNum(v);
      case 'hue': return v.toFixed(2) + ' / 50';
      case 'moves': return fmtNum(v) + UNITS.moves[l];
      default: return fmtNum(v) + UNITS.score[l];
    }
  }

  function gameName(gameKey) {
    var g = GAMES[gameKey];
    return (g && g.name[curLang()]) || gameKey;
  }
  function boardDef(gameKey) {
    return (GAMES[gameKey] && GAMES[gameKey].boards) || null;
  }
  function findBoard(gameKey, id) {
    var b = boardDef(gameKey);
    if (!b) return null;
    for (var i = 0; i < b.length; i++) if (b[i].id === id) return b[i];
    return null;
  }
  function periodOf(gameKey, boardId) {
    var b = findBoard(gameKey, boardId);
    if (b) return b.period;
    var g = GAMES[gameKey];
    if (g && g.dynamic) return g.period || 'weekly';
    return 'weekly';
  }
  // Human label for a board (works for static and dynamic boards)
  function boardLabel(gameKey, boardId) {
    var b = findBoard(gameKey, boardId);
    var l = curLang();
    if (b && b.label) return b.label[l] || b.label.en;
    var m = /^sudoku_L(\d+)$/.exec(boardId || '');
    if (m) return { en: 'Level ' + m[1] + ' · Fastest time', ko: '레벨 ' + m[1] + ' · 최단 시간', ja: 'レベル' + m[1] + ' · 最短タイム' }[l];
    var ctl = activeCtl;
    if (ctl && typeof ctl.opts.boardLabel === 'function') {
      var lb = ctl.opts.boardLabel(boardId);
      if (lb) return typeof lb === 'string' ? lb : (lb[l] || lb.en);
    }
    if (GAMES[gameKey] && GAMES[gameKey].dynamic) return t('periodWeek');
    return '';
  }
  function boardShort(gameKey, boardId) {
    var b = findBoard(gameKey, boardId);
    var l = curLang();
    if (b && b.short) return b.short[l] || b.short.en;
    var m = /^sudoku_L(\d+)$/.exec(boardId || '');
    if (m) return { en: 'Lv.' + m[1], ko: '레벨 ' + m[1], ja: 'Lv.' + m[1] }[l];
    if (GAMES[gameKey] && GAMES[gameKey].dynamic) return boardLabel(gameKey, boardId) || '';
    return '';
  }
  function shortPeriodLabel(period) {
    return period === 'daily' ? t('periodToday') : t('periodWeek');
  }

  /* ---------------------------------------------------------------------
   * CSS (injected once)
   * ------------------------------------------------------------------- */
  var CSS = [
    '.fpr-btn-h{display:inline-grid;place-items:center;cursor:pointer;line-height:1;}',
    /* ---- shared modal (opened from the 🏆 header button) ---- */
    '.fpr-modal{position:fixed;inset:0;z-index:140;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(8,10,24,.66);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);font-family:inherit;}',
    '.fpr-modal.show{display:flex;}',
    '.fpr-sheet{width:100%;max-width:400px;max-height:88vh;display:flex;flex-direction:column;gap:8px;padding:16px;border-radius:20px;background:var(--surface,#fff);color:var(--ink,var(--text,#111));border:1px solid var(--line,var(--border,rgba(127,127,127,.28)));box-shadow:0 24px 60px rgba(0,0,0,.34);overflow:hidden;}',
    '.fpr-head{display:flex;align-items:center;justify-content:space-between;gap:8px;}',
    '.fpr-title{margin:0;font-size:17px;font-weight:800;letter-spacing:-.01em;line-height:1.2;}',
    '.fpr-x{appearance:none;border:1px solid var(--line,var(--border,rgba(127,127,127,.28)));background:transparent;color:inherit;border-radius:10px;width:32px;height:32px;font-size:14px;font-weight:800;cursor:pointer;}',
    '.fpr-tabs{display:flex;gap:6px;flex-wrap:wrap;}',
    '.fpr-tab{appearance:none;border:1px solid var(--line,var(--border,rgba(127,127,127,.28)));background:transparent;color:inherit;border-radius:999px;padding:5px 10px;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer;white-space:nowrap;}',
    '.fpr-tab.on{background:var(--accent,var(--primary,#4f46e5));color:#fff;border-color:transparent;}',
    '.fpr-sub{font-size:11.5px;font-weight:700;opacity:.72;line-height:1.35;}',
    '.fpr-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px;overflow-y:auto;min-height:40px;}',
    '.fpr-row{display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:9px;font-size:13px;line-height:1.25;}',
    '.fpr-row.is-me{background:rgba(99,102,241,.16);font-weight:800;}',
    '.fpr-rk{flex:0 0 auto;min-width:24px;height:21px;padding:0 5px;display:inline-grid;place-items:center;border-radius:7px;font-size:11px;font-weight:800;font-variant-numeric:tabular-nums;background:rgba(127,127,127,.18);}',
    '.fpr-rk.r1{background:linear-gradient(135deg,#FFD166,#F59E0B);color:#3b2600;}',
    '.fpr-rk.r2{background:linear-gradient(135deg,#E5E7EB,#9CA3AF);color:#1f2937;}',
    '.fpr-rk.r3{background:linear-gradient(135deg,#FCD9B6,#C2773B);color:#3b1d00;}',
    '.fpr-nk{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.fpr-vl{flex:0 0 auto;font-weight:800;font-variant-numeric:tabular-nums;}',
    '.fpr-sep{text-align:center;font-size:11px;opacity:.5;padding:1px 0;letter-spacing:.1em;}',
    '.fpr-empty{padding:14px 6px;text-align:center;font-size:12.5px;opacity:.75;}',
    '.fpr-me{padding:8px 10px;border-radius:11px;font-size:12px;font-weight:700;line-height:1.35;background:rgba(127,127,127,.12);}',
    '.fpr-note{font-size:11px;opacity:.62;line-height:1.35;}',
    /* ---- inline result strip (appended to a game-over / win overlay) ---- */
    '.fpr-strip{width:100%;max-width:300px;margin:4px auto 0;padding:6px 9px;border-radius:14px;box-sizing:border-box;font-family:inherit;text-align:left;font-size:12px;line-height:1.3;}',
    '.fpr-host #btnShare, .fpr-host #btnShare2{display:none !important;}',
    '.fpr-host.overlay{gap:3px !important;padding-top:8px !important;padding-bottom:8px !important;}',
    '.fpr-strip.fpr-auto{background:var(--surface,#fff);color:var(--ink,var(--text,#111));border:1px solid var(--line,var(--border,rgba(127,127,127,.28)));}',
    '.fpr-strip.fpr-dark{background:rgba(255,255,255,.10);color:#fff;border:1px solid rgba(255,255,255,.24);}',
    '.fpr-st-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;}',
    '.fpr-st-kicker{font-size:11px;font-weight:800;letter-spacing:.02em;opacity:.85;}',
    '.fpr-st-val{font-weight:800;font-variant-numeric:tabular-nums;font-size:12.5px;}',
    '.fpr-st-form{display:flex;gap:6px;align-items:center;}',
    '.fpr-nick{flex:1 1 auto;min-width:0;height:32px;border-radius:10px;padding:0 9px;font:inherit;font-size:12.5px;font-weight:700;box-sizing:border-box;border:1px solid rgba(127,127,127,.35);background:rgba(127,127,127,.10);color:inherit;}',
    '.fpr-dark .fpr-nick{border-color:rgba(255,255,255,.32);background:rgba(255,255,255,.10);color:#fff;}',
    '.fpr-dark .fpr-nick::placeholder{color:rgba(255,255,255,.66);}',
    '.fpr-btn{appearance:none;border:0;border-radius:10px;height:32px;padding:0 11px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap;background:var(--accent,var(--primary,#4f46e5));color:#fff;}',
    '.fpr-btn:disabled{opacity:.55;cursor:default;}',
    '.fpr-dark .fpr-btn{background:#FFD166;color:#2a1d00;}',
    '.fpr-btn.fpr-ghost{background:transparent;color:inherit;border:1px solid rgba(127,127,127,.38);}',
    '.fpr-dark .fpr-btn.fpr-ghost{background:transparent;color:#fff;border-color:rgba(255,255,255,.34);}',
    '.fpr-st-links{display:flex;gap:5px;margin-top:1px;align-items:center;justify-content:center;line-height:1.2;}',
    '.fpr-dot{opacity:.4;font-size:11px;}',
    '.fpr-link{appearance:none;background:transparent;border:0;padding:1px 3px;font:inherit;font-size:10.5px;font-weight:800;color:inherit;opacity:.85;cursor:pointer;text-decoration:underline;text-underline-offset:2px;}',
    '.fpr-st-msg{margin-top:4px;font-size:11.5px;font-weight:700;line-height:1.35;text-align:center;}',
    '.fpr-st-msg.err{color:#F87171;}',
    '.fpr-st-done .fpr-rank{font-size:13px;font-weight:800;text-align:center;line-height:1.3;}',
    '.fpr-st-done .fpr-rank small{display:inline-block;font-size:10.5px;font-weight:700;opacity:.8;margin-left:5px;vertical-align:baseline;}',
    '.fpr-st-btns{display:flex;gap:5px;justify-content:center;margin-top:4px;flex-wrap:wrap;}',
    '.fpr-mini{margin-top:5px;max-height:132px;overflow-y:auto;padding-top:4px;border-top:1px solid rgba(127,127,127,.25);}',
    '.fpr-dark .fpr-mini{border-top-color:rgba(255,255,255,.18);}',
    '.fpr-mini .fpr-row{padding:3px 5px;font-size:11.5px;gap:6px;}',
    '.fpr-mini .fpr-rk{min-width:21px;height:18px;font-size:10px;}',
    '.fpr-toast{position:fixed;left:50%;bottom:26px;transform:translate(-50%,12px);z-index:160;padding:9px 14px;border-radius:999px;background:rgba(17,24,39,.94);color:#fff;font-size:12.5px;font-weight:800;opacity:0;pointer-events:none;transition:opacity .18s,transform .18s;font-family:inherit;}',
    '.fpr-toast.show{opacity:1;transform:translate(-50%,0);}',
    '@media (max-width:420px){.fpr-strip{padding:6px 9px;}.fpr-btn{padding:0 10px;}}'
  ].join('');

  function injectCss() {
    if (document.getElementById('fprCss')) return;
    var st = document.createElement('style');
    st.id = 'fprCss';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ---------------------------------------------------------------------
   * Toast
   * ------------------------------------------------------------------- */
  var toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'fpr-toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1900);
  }

  /* ---------------------------------------------------------------------
   * API
   * ------------------------------------------------------------------- */
  function apiGet(boardId) {
    return fetch(API + '?board=' + encodeURIComponent(boardId) + '&me=' + encodeURIComponent(uid()), { headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j || !j.ok) throw new Error((j && j.error) || ('http_' + r.status)); return j; }); });
  }
  function apiPost(boardId, value, nick) {
    return fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ board: boardId, value: value, nick: nick, clientId: uid() })
    }).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (j) {
        if (!r.ok || !j || !j.ok) {
          var err = new Error((j && j.error) || ('http_' + r.status));
          err.status = r.status; err.code = j && j.error;
          throw err;
        }
        return j;
      });
    });
  }

  /* ---------------------------------------------------------------------
   * Rows renderer
   * ------------------------------------------------------------------- */
  function rowHtml(entry, gameKey) {
    var rank = entry.rank;
    var rk = rank <= 3 ? ' r' + rank : '';
    return '<li class="fpr-row' + (entry.isMe ? ' is-me' : '') + '">' +
      '<span class="fpr-rk' + rk + '">' + esc(rank) + '</span>' +
      '<span class="fpr-nk">' + esc(entry.nick || 'Player') + (entry.isMe ? ' <span style="opacity:.65">(' + esc(t('you')) + ')</span>' : '') + '</span>' +
      '<span class="fpr-vl">' + esc(valueText(gameKey, entry.value)) + '</span>' +
      '</li>';
  }
  function listHtml(data, gameKey) {
    var html = '';
    if (!data.entries || !data.entries.length) return '<li class="fpr-empty">' + esc(t('empty')) + '</li>';
    for (var i = 0; i < data.entries.length; i++) html += rowHtml(data.entries[i], gameKey);
    // my row outside the top 10
    if (data.myRank && data.myRank > 10 && data.rivals && data.rivals.length) {
      html += '<li class="fpr-sep">···</li>';
      for (var k = 0; k < data.rivals.length; k++) html += rowHtml(data.rivals[k], gameKey);
    }
    return html;
  }

  /* ---------------------------------------------------------------------
   * Modal (view Top 10)
   * ------------------------------------------------------------------- */
  var modalEl = null, modalCtl = null, modalBoard = '', modalSeq = 0;

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.className = 'fpr-modal';
    modalEl.id = 'fprModal';
    modalEl.setAttribute('role', 'presentation');
    modalEl.innerHTML =
      '<div class="fpr-sheet" role="dialog" aria-modal="true" aria-labelledby="fprTitle">' +
        '<div class="fpr-head"><h2 class="fpr-title" id="fprTitle"></h2><button type="button" class="fpr-x" aria-label="Close">✕</button></div>' +
        '<div class="fpr-tabs" role="tablist"></div>' +
        '<div class="fpr-sub"></div>' +
        '<ol class="fpr-list"></ol>' +
        '<div class="fpr-me"></div>' +
        '<div class="fpr-note"></div>' +
      '</div>';
    document.body.appendChild(modalEl);
    modalEl.addEventListener('click', function (e) { if (e.target === modalEl) closeModal(); });
    modalEl.querySelector('.fpr-x').addEventListener('click', closeModal);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modalEl.classList.contains('show')) closeModal(); });
    return modalEl;
  }

  function closeModal() {
    if (modalEl) modalEl.classList.remove('show');
  }

  function renderModalTabs(ctl, activeId) {
    var tabs = modalEl.querySelector('.fpr-tabs');
    var g = GAMES[ctl.game];
    tabs.innerHTML = '';
    var boards = (g && g.boards) || null;
    if (boards && boards.length > 1) {
      tabs.style.display = 'flex';
      boards.forEach(function (b) {
        var bt = document.createElement('button');
        bt.type = 'button';
        bt.className = 'fpr-tab' + (b.id === activeId ? ' on' : '');
        bt.setAttribute('role', 'tab');
        bt.setAttribute('aria-selected', b.id === activeId ? 'true' : 'false');
        bt.textContent = b.label[curLang()] || b.label.en;
        bt.addEventListener('click', function () { loadModalBoard(ctl, b.id); });
        tabs.appendChild(bt);
      });
    } else {
      tabs.style.display = 'none';
    }
  }

  function loadModalBoard(ctl, boardId) {
    modalBoard = boardId;
    var seq = ++modalSeq;
    var g = ctl.game;
    renderModalTabs(ctl, boardId);
    modalEl.querySelector('.fpr-title').textContent = '🏆 ' + t('title') + ' · ' + gameName(g);
    var label = boardLabel(g, boardId);
    var sub = modalEl.querySelector('.fpr-sub');
    sub.textContent = (label ? label + ' · ' : '') + t('loading');
    var list = modalEl.querySelector('.fpr-list');
    list.innerHTML = '';
    var me = modalEl.querySelector('.fpr-me');
    me.textContent = '';
    var note = modalEl.querySelector('.fpr-note');
    note.textContent = periodOf(g, boardId) === 'daily' ? t('dailyNote') : t('weeklyNote');

    apiGet(boardId).then(function (data) {
      if (seq !== modalSeq) return;
      sub.textContent = (label ? label + ' · ' : '') + tf('players', { n: data.total });
      list.innerHTML = listHtml(data, g);
      me.textContent = data.myRank
        ? tf('meLine', { rank: data.myRank, pct: data.myPercentile, v: valueText(g, data.myValue) })
        : t('meNone');
    }).catch(function () {
      if (seq !== modalSeq) return;
      list.innerHTML = '<li class="fpr-empty">' + esc(t('offline')) + '</li>';
    });
  }

  function openModal(ctl, boardId) {
    ensureModal();
    modalCtl = ctl;
    modalEl.classList.add('show');
    loadModalBoard(ctl, boardId || ctl.currentBoard());
  }

  /* ---------------------------------------------------------------------
   * Inline result strip — shown on the game-over / win overlay
   * ------------------------------------------------------------------- */
  var strip = null; // { el, host, payload, state, data, msg, msgErr }
  var activeCtl = null;

  function removeStrip() {
    if (strip && strip.el && strip.el.parentNode) strip.el.parentNode.removeChild(strip.el);
    if (strip && strip.host) strip.host.classList.remove('fpr-host');
    strip = null;
  }

  function bragText(gameKey, boardId, rank, value) {
    var l = curLang();
    var g = GAMES[gameKey] || {};
    var short = boardShort(gameKey, boardId);
    var name = gameName(gameKey);
    var vTxt = valueText(gameKey, value);
    var url = g.url || location.href;
    var head = '🏆 ' + name + (short ? ' · ' + short : '');
    if (rank) head += ' #' + rank + (l === 'ko' ? '위' : l === 'ja' ? '位' : '');
    if (l === 'ko') head += '! ' + vTxt + ' — 내 기록 깨 볼래? ';
    else if (l === 'ja') head += '! ' + vTxt + ' — 私の記録を破れる？ ';
    else head += '! ' + vTxt + ' — Can you beat my record? ';
    return head + url;
  }

  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(txt).catch(function () { return legacyCopy(txt); });
    }
    return Promise.resolve(legacyCopy(txt));
  }
  function legacyCopy(txt) {
    try {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) {}
  }

  function shareBrag(txt) {
    if (navigator.share) {
      navigator.share({ title: 'FaithPip Play', text: txt }).then(function () {
        return;
      }).catch(function () {
        // user dismissed or share failed -> copy instead
        copyText(txt).then(function () { toast(t('copied')); });
      });
      return;
    }
    copyText(txt).then(function () { toast(t('copied')); });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function buildCard(gameKey, boardId, value, rank, total) {
    var W = 600, H = 600;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var l = curLang();
    var g = GAMES[gameKey] || {};
    var accent = g.accent || '#6366F1';
    // background
    ctx.fillStyle = '#0B1020';
    ctx.fillRect(0, 0, W, H);
    var grd = ctx.createRadialGradient(W * 0.85, H * 0.12, 20, W * 0.85, H * 0.12, 520);
    grd.addColorStop(0, accent);
    grd.addColorStop(1, 'rgba(11,16,32,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.06)';
    roundRect(ctx, 28, 28, W - 56, H - 56, 34); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.16)';
    ctx.lineWidth = 2;
    roundRect(ctx, 28, 28, W - 56, H - 56, 34); ctx.stroke();

    // header: brand + game
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(255,255,255,.62)';
    ctx.font = '700 22px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('FAITHPIP PLAY', 60, 86);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 42px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(gameName(gameKey), 60, 140);

    var short = boardShort(gameKey, boardId);
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.font = '700 22px system-ui, -apple-system, "Segoe UI", sans-serif';
    if (short) ctx.fillText(short, 60, 174);

    // rank badge
    var badge = rank
      ? ('#' + rank + (l === 'en' ? ORD.en(rank) : (l === 'ja' ? '位' : '위')))
      : (l === 'ja' ? 'MY SCORE' : l === 'ko' ? '내 점수' : 'MY SCORE');
    ctx.fillStyle = accent;
    roundRect(ctx, 60, 214, Math.min(330, 70 + badge.length * 40), 86, 22); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 58px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(badge, 84, 278);

    // value
    ctx.fillStyle = '#FFD166';
    ctx.font = '800 92px system-ui, -apple-system, "Segoe UI", sans-serif';
    var vt = valueText(gameKey, value);
    if (ctx.measureText(vt).width > 480) ctx.font = '800 68px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(vt, 60, 420);

    if (rank && total) {
      ctx.fillStyle = 'rgba(255,255,255,.72)';
      ctx.font = '700 24px system-ui, -apple-system, "Segoe UI", sans-serif';
      var sub = l === 'ko' ? ('총 ' + total + '명 중 ' + rank + '위') : l === 'ja' ? ('全' + total + '人中 ' + rank + '位') : ('#' + rank + ' of ' + total + ' players');
      ctx.fillText(sub, 60, 462);
    }

    // footer
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.font = '700 22px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText((g.url || 'https://faithpip.com').replace(/^https?:\/\//, ''), 60, 548);
    // 🏆
    ctx.textAlign = 'right';
    ctx.font = '120px system-ui, -apple-system, "Segoe UI Emoji", sans-serif';
    ctx.fillText('🏆', W - 60, 508);
    return cv;
  }

  function saveCard(gameKey, boardId, value, rank, total) {
    try {
      var cv = buildCard(gameKey, boardId, value, rank, total);
      var name = 'faithpip-' + gameKey + '-rank.png';
      if (cv.toBlob) {
        cv.toBlob(function (blob) {
          if (!blob) return;
          try {
            if (navigator.canShare && typeof File === 'function') {
              var file = new File([blob], name, { type: 'image/png' });
              if (navigator.canShare({ files: [file] })) {
                navigator.share({ files: [file], text: bragText(gameKey, boardId, rank, value) }).catch(function () {});
                return;
              }
            }
          } catch (e) {}
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url; a.download = name;
          document.body.appendChild(a); a.click(); document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
          toast(t('cardSaved'));
        }, 'image/png');
      }
    } catch (e) {}
  }

  /* ---- strip rendering ---- */
  function stripShell(s) {
    var gameKey = s.ctl.game;
    var p = s.payload;
    var boardId = p.board;
    var label = boardLabel(gameKey, boardId);
    var el = document.createElement('div');
    el.className = 'fpr-strip ' + (p.tone === 'dark' ? 'fpr-dark' : 'fpr-auto');
    el.setAttribute('data-board', boardId);

    var head = '<div class="fpr-st-top">' +
      '<span class="fpr-st-kicker">🏆 ' + esc(label || (t('title') + ' · ' + shortPeriodLabel(periodOf(gameKey, boardId)))) + '</span>' +
      '<span class="fpr-st-val">' + esc(valueText(gameKey, p.value)) + '</span>' +
      '</div>';
    var body = '';
    var state = s.state;

    if (state === 'idle' || state === 'error') {
      var draft = s.nickDraft !== undefined ? s.nickDraft : savedNick();
      body = (state === 'error' ? '<div class="fpr-st-msg err">' + esc(s.msg || t('errGeneric')) + '</div>' : '') +
        '<div class="fpr-st-form">' +
        '<input class="fpr-nick" type="text" maxlength="12" autocomplete="nickname" spellcheck="false" aria-label="' + esc(t('nickPh')) + '" placeholder="' + esc(t('nickPh')) + '" value="' + esc(draft) + '">' +
        '<button type="button" class="fpr-btn fpr-go">' + esc(t('submit')) + '</button>' +
        '</div>' +
        '<div class="fpr-st-links">' +
          '<button type="button" class="fpr-link fpr-brag">🏆 ' + esc(t('bragNoRank')) + '</button>' +
          '<span class="fpr-dot" aria-hidden="true">·</span>' +
          '<button type="button" class="fpr-link fpr-top10">' + esc(t('viewTop10')) + '</button>' +
        '</div>' +
        (p.value <= 0 && GAMES[gameKey] && GAMES[gameKey].kind !== 'time' ? '<div class="fpr-st-msg">' + esc(t('noScore')) + '</div>' : '');
    } else if (state === 'busy') {
      body = '<div class="fpr-st-msg">' + esc(t('submitting')) + '</div>';
    } else if (state === 'done') {
      var d = s.data || {};
      var rank = d.myRank;
      body = '<div class="fpr-st-done">' +
        '<div class="fpr-rank">' + (rank ? tf('rankLine', { rank: rank, total: d.total, pct: d.myPercentile }) : '') + (s.note ? '<small>' + esc(s.note) + '</small>' : '') + '</div>' +
        '<div class="fpr-st-btns">' +
          '<button type="button" class="fpr-btn fpr-brag">🏆 ' + esc(t('brag')) + '</button>' +
          '<button type="button" class="fpr-btn fpr-ghost fpr-card">' + esc(t('saveCard')) + '</button>' +
          '<button type="button" class="fpr-btn fpr-ghost fpr-top10" aria-expanded="' + (s.miniOpen ? 'true' : 'false') + '">' + esc(t('top10')) + '</button>' +
        '</div>' +
        (s.miniOpen ? '<ol class="fpr-list fpr-mini">' + listHtml(d, gameKey) + '</ol>' : '') +
        '</div>';
    }
    el.innerHTML = head + body;

    // events
    var go = el.querySelector('.fpr-go');
    var nickInput = el.querySelector('.fpr-nick');
    if (nickInput) {
      nickInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); doSubmit(s, el); } });
    }
    if (go) go.addEventListener('click', function () { doSubmit(s, el); });
    var top = el.querySelector('.fpr-top10');
    if (top) top.addEventListener('click', function () {
      if (s.state === 'done') { s.miniOpen = !s.miniOpen; renderStrip(); }
      else openModal(s.ctl, boardId);
    });
    var brag = el.querySelector('.fpr-brag');
    if (brag) brag.addEventListener('click', function () {
      var d = s.data || {};
      shareBrag(bragText(gameKey, boardId, d.myRank, p.value));
    });
    var card = el.querySelector('.fpr-card');
    if (card) card.addEventListener('click', function () {
      var d = s.data || {};
      saveCard(gameKey, boardId, p.value, d.myRank, d.total);
    });
    return el;
  }

  function renderStrip() {
    if (!strip) return;
    var s = strip;
    var fresh = stripShell(s);
    if (s.el && s.el.parentNode) s.el.parentNode.replaceChild(fresh, s.el);
    else if (s.host) s.host.appendChild(fresh);
    s.el = fresh;
  }

  function doSubmit(s, el) {
    if (s.state === 'busy') return;
    var input = el.querySelector('.fpr-nick');
    var nick = cleanNickInput(input ? input.value : '');
    s.nickDraft = nick;
    if (nick) lsSet(LS_NICK, nick);
    s.state = 'busy';
    renderStrip();
    apiPost(s.payload.board, s.payload.value, nick || 'Player').then(function (data) {
      s.data = data;
      s.state = 'done';
      if (window.FPTrack) window.FPTrack.track('rank_submit', s.ctl.game);
      if (data.accepted) {
        s.note = '';
      } else if (periodOf(s.ctl.game, s.payload.board) === 'daily') {
        s.note = t('dailyShort');
      } else {
        s.note = t('weeklyShort');
      }
      renderStrip();
      // keep the modal list in sync if it is open on this board
      if (modalEl && modalEl.classList.contains('show') && modalCtl === s.ctl && modalBoard === s.payload.board) {
        loadModalBoard(s.ctl, modalBoard);
      }
    }).catch(function (err) {
      s.state = 'error';
      s.msg = (err && err.code === 'rate_limited') ? t('errRate') : t('errGeneric');
      renderStrip();
    });
  }

  function showResult(host, payload) {
    if (!host || !payload || !payload.board) return;
    var ctl = activeCtl;
    if (!ctl && window.FPRank && window.FPRank._ctl) ctl = window.FPRank._ctl;
    if (!ctl) return;
    removeStrip();
    var s = {
      ctl: ctl,
      host: host,
      payload: { board: payload.board, value: payload.value, tone: payload.tone || 'dark' },
      state: 'idle',
      data: null,
      note: '',
      miniOpen: false,
      el: null
    };
    strip = s;
    host.classList.add('fpr-host');
    renderStrip();
  }

  /* ---------------------------------------------------------------------
   * Header button + controller
   * ------------------------------------------------------------------- */
  function addHeaderButton(ctl) {
    if (document.getElementById('fpRankBtn')) return;
    var theme = document.getElementById('themeBtn') || document.getElementById('btn-theme');
    if (!theme || !theme.parentNode) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'fpRankBtn';
    b.className = (theme.className || 'theme-btn') + ' fpr-btn-h';
    b.style.fontSize = '15px';
    b.textContent = '🏆';
    theme.parentNode.insertBefore(b, theme);
    function relabel() {
      b.setAttribute('aria-label', t('btn'));
      b.setAttribute('title', t('btn'));
    }
    relabel();
    ctl._relabel = relabel;
    b.addEventListener('click', function () { openModal(ctl, ctl.currentBoard()); });
  }

  function makeCtl(gameKey, opts) {
    opts = opts || {};
    var ctl = {
      game: gameKey,
      opts: opts,
      currentBoard: function () {
        if (typeof opts.boardFn === 'function') {
          try { var b = opts.boardFn(); if (b) return b; } catch (e) {}
        }
        var boards = GAMES[gameKey] && GAMES[gameKey].boards;
        if (boards && boards.length) {
          if (opts.initialBoard && findBoard(gameKey, opts.initialBoard)) return opts.initialBoard;
          return boards[0].id;
        }
        return '';
      }
    };
    return ctl;
  }

  function init(gameKey, opts) {
    injectCss();
    if (!GAMES[gameKey]) return null;
    var ctl = makeCtl(gameKey, opts);
    activeCtl = ctl;
    window.FPRank._ctl = ctl;
    ctl.el = null;
    ctl.showResult = function (host, payload) { activeCtl = ctl; window.FPRank._ctl = ctl; showResult(host, payload); };
    ctl.hideResult = function () { if (activeCtl === ctl) removeStrip(); };
    ctl.open = function (boardId) { openModal(ctl, boardId || ctl.currentBoard()); };
    ctl.refresh = function () {
      if (modalEl && modalEl.classList.contains('show') && modalCtl === ctl) loadModalBoard(ctl, modalBoard);
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { addHeaderButton(ctl); if (strip) renderStrip(); });
    } else {
      addHeaderButton(ctl);
    }
    return ctl;
  }

  // Re-label the UI when the page language switcher changes <html lang="...">
  try {
    var mo = new MutationObserver(function () {
      if (activeCtl && activeCtl._relabel) activeCtl._relabel();
      if (strip) renderStrip();
      if (modalEl && modalEl.classList.contains('show') && modalCtl) loadModalBoard(modalCtl, modalBoard);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  } catch (e) {}

  window.FPRank = {
    init: init,
    showResult: function (host, payload) {
      if (activeCtl) { activeCtl.showResult(host, payload); }
    },
    hideResult: function () { removeStrip(); },
    open: function (boardId) { if (activeCtl) activeCtl.open(boardId); },
    close: closeModal,
    _ctl: null,
    _games: GAMES,
    // test hooks
    _uid: uid,
    _brag: bragText,
    _valueText: valueText,
    _state: function () { return { strip: strip ? { state: strip.state, board: strip.payload.board, value: strip.payload.value, data: strip.data } : null, modalBoard: modalBoard }; }
  };
})();
