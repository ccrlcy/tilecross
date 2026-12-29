// Zero-dependency Vercel Serverless Function using Upstash Redis REST API
// Uses KV_REST_API_URL / KV_REST_API_TOKEN (auto-injected by Vercel Upstash integration)
//
// Two API surfaces share this one function:
//  1) Legacy TileCross / SumTen boards  -> ?mode=daily|quick|classic|sumten_*  (Redis keys tc:lb:*)
//  2) FaithPip generic game boards      -> ?board=<boardId>                    (Redis keys fp:lb:*)
// Both are backed by the same Upstash Redis database; legacy keys/behaviour are untouched.

const MODE_LIMITS = {
  daily:          { maxTiles: 80,  isDaily: true },
  quick:          { maxTiles: 80,  isDaily: false },
  classic:        { maxTiles: 120, isDaily: false },
  sumten_daily:   { maxTiles: 100, isDaily: true },
  sumten_quick:   { maxTiles: 100, isDaily: false },
  sumten_classic: { maxTiles: 170, isDaily: false }
};

// ---------------------------------------------------------------------------
// FaithPip generic ranking boards (all games except TileCross / SumTen)
//   period : 'daily'  -> UTC day board, first completed run counts (ZADD NX)
//            'weekly' -> ISO-week board, best value counts (ZADD GT CH)
//   order  : 'high'   -> bigger is better (score, height, level, color score)
//            'low'    -> smaller is better (clear time, guesses, moves)
//   dec    : decimal places kept (default 0 = integer)
// ---------------------------------------------------------------------------
const BOARDS = {
  // BlockPop — weekly best score
  blockpop:          { game: 'blockpop',   period: 'weekly', order: 'high', min: 0,    max: 1000000 },
  // Merge 2048 — weekly best score + daily seeded board
  '2048_classic':    { game: '2048',       period: 'weekly', order: 'high', min: 0,    max: 5000000 },
  '2048_daily':      { game: '2048',       period: 'daily',  order: 'high', min: 0,    max: 5000000 },
  // WordPop — fewer guesses is better (1..6, only solved rounds are submitted)
  wordpop_daily:     { game: 'wordpop',    period: 'daily',  order: 'low',  min: 1,    max: 6 },
  wordpop_free:      { game: 'wordpop',    period: 'weekly', order: 'low',  min: 1,    max: 6 },
  // StackTower — weekly best height (metres)
  stacktower:        { game: 'stacktower', period: 'weekly', order: 'high', min: 0,    max: 5000 },
  // HueIt — daily colour score (0..50, 2 decimals)
  hueit_daily:       { game: 'hueit',      period: 'daily',  order: 'high', min: 0,    max: 50, dec: 2 },
  // BombCut — fastest clear time (seconds) per difficulty
  bombcut_daily:     { game: 'bombcut',    period: 'daily',  order: 'low',  min: 1,    max: 3600 },
  bombcut_easy:      { game: 'bombcut',    period: 'weekly', order: 'low',  min: 1,    max: 3600 },
  bombcut_medium:    { game: 'bombcut',    period: 'weekly', order: 'low',  min: 1,    max: 3600 },
  bombcut_hard:      { game: 'bombcut',    period: 'weekly', order: 'low',  min: 1,    max: 3600 },
  bombcut_hell:      { game: 'bombcut',    period: 'weekly', order: 'low',  min: 1,    max: 3600 },
  // SandPop — best score (daily board + weekly practice board)
  sandpop_daily:     { game: 'sandpop',    period: 'daily',  order: 'high', min: 0,    max: 2000000 },
  sandpop_practice:  { game: 'sandpop',    period: 'weekly', order: 'high', min: 0,    max: 2000000 },
  // Subak Pop — best score (Classic + 90s Attack)
  subak_classic:     { game: 'subak-pop',  period: 'weekly', order: 'high', min: 0,    max: 2000000 },
  subak_time:        { game: 'subak-pop',  period: 'weekly', order: 'high', min: 0,    max: 2000000 },
  // Omok — fewest moves to beat each AI level (human wins only)
  omok_easy:         { game: 'omok',       period: 'weekly', order: 'low',  min: 5,    max: 225 },
  omok_medium:       { game: 'omok',       period: 'weekly', order: 'low',  min: 5,    max: 225 },
  omok_hard:         { game: 'omok',       period: 'weekly', order: 'low',  min: 5,    max: 225 },
  // Sword Enhance — highest enhancement level ever reached (+1..+30)
  sword:             { game: 'sword',      period: 'weekly', order: 'high', min: 1,    max: 30 }
};

function resolveBoard(rawId) {
  const id = String(rawId || '').trim();
  if (!id || id.length > 40) return null;
  if (Object.prototype.hasOwnProperty.call(BOARDS, id)) {
    return Object.assign({ id }, BOARDS[id]);
  }
  // Sudoku 50 — fastest time per level: sudoku_L1 ... sudoku_L50
  let m = /^sudoku_L([1-9][0-9]?)$/.exec(id);
  if (m) {
    const lv = Number(m[1]);
    if (lv >= 1 && lv <= 50) {
      return { id, game: 'sudoku', period: 'weekly', order: 'low', min: 2, max: 7200 };
    }
  }
  // NonoGrid — fastest time per puzzle: nonogram_<puzzleId>
  m = /^nonogram_([a-z0-9]{2,16})$/i.exec(id);
  if (m) {
    return { id, game: 'nonogram', period: 'weekly', order: 'low', min: 1, max: 7200 };
  }
  return null;
}

function cleanBoardValue(def, raw) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  const dec = def.dec || 0;
  const factor = Math.pow(10, dec);
  const v = Math.round(n * factor) / factor;
  if (v < def.min || v > def.max) return null;
  return v;
}

function getRedisCreds() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return { url, token };
}

async function redisPipeline(commands) {
  const { url, token } = getRedisCreds();
  if (!url || !token) throw new Error('redis_not_configured');
  const res = await fetch(`${url.replace(/\/$/, '')}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(commands)
  });
  if (!res.ok) throw new Error(`redis_http_${res.status}`);
  return res.json();
}

function getTodayKey() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getISOWeekKey() {
  const now = new Date();
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function boardKey(mode, period) {
  const tag = period === 'daily' ? getTodayKey() : getISOWeekKey();
  return `tc:lb:${mode}:${period}:${tag}`;
}

function metaKey(mode, period) {
  return `${boardKey(mode, period)}:meta`;
}

function cleanNick(v) {
  const s = String(v || 'Player')
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .trim()
    .slice(0, 12);
  return s || 'Player';
}

function cleanId(v) {
  const s = String(v || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 36);
  return s.length >= 6 ? s : '';
}

function encodeRankScore(score, timeSec, cleared) {
  const tBucket = cleared ? Math.max(0, Math.min(99999, 99999 - Math.round(timeSec * 10))) : 0;
  return score * 100000 + tBucket;
}

function decodeEntry(member, rawMeta) {
  if (!rawMeta) return { id: member, nick: 'Player', score: 0, time: 0, hints: 0, cleared: false };
  try {
    const obj = JSON.parse(rawMeta);
    return {
      id: member,
      nick: cleanNick(obj.nick),
      score: Number(obj.score) || 0,
      time: Number(obj.time) || 0,
      hints: Number(obj.hints) || 0,
      cleared: Boolean(obj.cleared)
    };
  } catch (e) {
    return { id: member, nick: 'Player', score: 0, time: 0, hints: 0, cleared: false };
  }
}

async function fetchLeaderboard(mode, period, me) {
  const zKey = boardKey(mode, period);
  const hKey = metaKey(mode, period);

  const commands = [
    ['ZCARD', zKey],
    ['ZREVRANGE', zKey, '0', '9', 'WITHSCORES']
  ];
  if (me) commands.push(['ZREVRANK', zKey, me]);

  const results = await redisPipeline(commands);
  const total = Number(results[0]?.result) || 0;
  const flatTop = Array.isArray(results[1]?.result) ? results[1].result : [];
  const myRankZero = me && results[2]?.result !== null && results[2]?.result !== undefined
    ? Number(results[2].result)
    : -1;

  const topIds = [];
  for (let i = 0; i < flatTop.length; i += 2) topIds.push(flatTop[i]);

  let rivalIds = [];
  let rivalStart = 0;
  if (myRankZero >= 0) {
    rivalStart = Math.max(0, myRankZero - 1);
    const rivalEnd = myRankZero + 1;
    const rivalRes = await redisPipeline([['ZREVRANGE', zKey, String(rivalStart), String(rivalEnd)]]);
    rivalIds = Array.isArray(rivalRes[0]?.result) ? rivalRes[0].result : [];
  }

  const allIds = Array.from(new Set([...topIds, ...rivalIds, ...(me ? [me] : [])]));
  const metaMap = {};
  if (allIds.length) {
    const metaRes = await redisPipeline([['HMGET', hKey, ...allIds]]);
    const vals = Array.isArray(metaRes[0]?.result) ? metaRes[0].result : [];
    allIds.forEach((id, idx) => { metaMap[id] = vals[idx]; });
  }

  const entries = topIds.map((id, idx) => ({
    rank: idx + 1,
    isMe: Boolean(me && id === me),
    ...decodeEntry(id, metaMap[id])
  }));

  const rivals = rivalIds.map((id, idx) => ({
    rank: rivalStart + idx + 1,
    isMe: Boolean(me && id === me),
    ...decodeEntry(id, metaMap[id])
  }));

  const myRank = myRankZero >= 0 ? myRankZero + 1 : null;
  const myPercentile = myRank && total > 0
    ? Math.max(1, Math.min(100, Math.ceil((myRank / total) * 100)))
    : null;

  return {
    ok: true,
    mode,
    period,
    periodKey: period === 'daily' ? getTodayKey() : getISOWeekKey(),
    total,
    myRank,
    myPercentile,
    entries,
    rivals
  };
}

// ---------------------------------------------------------------------------
// Generic FaithPip board helpers (Redis namespace fp:lb:*)
// ---------------------------------------------------------------------------
function newBoardKey(def) {
  const tag = def.period === 'daily' ? getTodayKey() : getISOWeekKey();
  return `fp:lb:${def.id}:${def.period}:${tag}`;
}

function decodeBoardEntry(def, member, rawMeta) {
  if (!rawMeta) return { id: member, nick: 'Player', value: def.order === 'low' ? def.max : 0 };
  try {
    const obj = JSON.parse(rawMeta);
    return { id: member, nick: cleanNick(obj.nick), value: Number(obj.value) || 0 };
  } catch (e) {
    return { id: member, nick: 'Player', value: def.order === 'low' ? def.max : 0 };
  }
}

async function fetchBoard(def, me) {
  const zKey = newBoardKey(def);
  const hKey = `${zKey}:meta`;

  const commands = [
    ['ZCARD', zKey],
    ['ZREVRANGE', zKey, '0', '9', 'WITHSCORES']
  ];
  if (me) commands.push(['ZREVRANK', zKey, me]);

  const results = await redisPipeline(commands);
  const total = Number(results[0]?.result) || 0;
  const flatTop = Array.isArray(results[1]?.result) ? results[1].result : [];
  const myRankZero = me && results[2]?.result !== null && results[2]?.result !== undefined
    ? Number(results[2].result)
    : -1;

  const topIds = [];
  for (let i = 0; i < flatTop.length; i += 2) topIds.push(flatTop[i]);

  let rivalIds = [];
  let rivalStart = 0;
  if (myRankZero >= 0) {
    rivalStart = Math.max(0, myRankZero - 1);
    const rivalEnd = myRankZero + 1;
    const rivalRes = await redisPipeline([['ZREVRANGE', zKey, String(rivalStart), String(rivalEnd)]]);
    rivalIds = Array.isArray(rivalRes[0]?.result) ? rivalRes[0].result : [];
  }

  const allIds = Array.from(new Set([...topIds, ...rivalIds, ...(me ? [me] : [])]));
  const metaMap = {};
  if (allIds.length) {
    const metaRes = await redisPipeline([['HMGET', hKey, ...allIds]]);
    const vals = Array.isArray(metaRes[0]?.result) ? metaRes[0].result : [];
    allIds.forEach((id, idx) => { metaMap[id] = vals[idx]; });
  }

  const entries = topIds.map((id, idx) => ({
    rank: idx + 1,
    isMe: Boolean(me && id === me),
    ...decodeBoardEntry(def, id, metaMap[id])
  }));

  const rivals = rivalIds.map((id, idx) => ({
    rank: rivalStart + idx + 1,
    isMe: Boolean(me && id === me),
    ...decodeBoardEntry(def, id, metaMap[id])
  }));

  const myRank = myRankZero >= 0 ? myRankZero + 1 : null;
  const myPercentile = myRank && total > 0
    ? Math.max(1, Math.min(100, Math.ceil((myRank / total) * 100)))
    : null;
  const mine = me && myRankZero >= 0 ? decodeBoardEntry(def, me, metaMap[me]) : null;

  return {
    ok: true,
    board: def.id,
    game: def.game,
    period: def.period,
    order: def.order,
    periodKey: def.period === 'daily' ? getTodayKey() : getISOWeekKey(),
    total,
    myRank,
    myPercentile,
    myValue: mine ? mine.value : null,
    entries,
    rivals
  };
}

function parseJsonBody(rawBody) {
  if (rawBody === undefined || rawBody === null || rawBody === '') return { ok: true, value: {} };
  if (typeof rawBody === 'object') return { ok: true, value: rawBody };
  if (typeof rawBody === 'string') {
    if (rawBody.length > 4096) return { ok: false, error: 'payload_too_large' };
    try {
      const parsed = JSON.parse(rawBody);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return { ok: true, value: parsed };
      }
      return { ok: false, error: 'invalid_json' };
    } catch (e) {
      return { ok: false, error: 'invalid_json' };
    }
  }
  return { ok: false, error: 'invalid_json' };
}

async function handleBoardGet(req, res) {
  const def = resolveBoard(req.query?.board);
  if (!def) return res.status(400).json({ ok: false, error: 'invalid_board' });
  const me = cleanId(req.query?.me || '');
  const data = await fetchBoard(def, me);
  return res.status(200).json(data);
}

async function handleBoardPost(req, res) {
  const parsed = parseJsonBody(req.body);
  if (!parsed.ok) return res.status(400).json({ ok: false, error: parsed.error });
  const body = parsed.value;

  const def = resolveBoard(body.board);
  if (!def) return res.status(400).json({ ok: false, error: 'invalid_board' });

  const clientId = cleanId(body.clientId);
  if (!clientId) return res.status(400).json({ ok: false, error: 'invalid_client_id' });

  const value = cleanBoardValue(def, body.value);
  if (value === null) return res.status(400).json({ ok: false, error: 'invalid_value' });

  const nick = cleanNick(body.nick);

  // Lightweight rate limit: at most one write attempt per client per board every 2 seconds.
  const rlKey = `fp:rl:${clientId}:${def.id}`;
  const rlRes = await redisPipeline([['SET', rlKey, '1', 'NX', 'EX', '2']]);
  if (rlRes[0]?.result !== 'OK') {
    return res.status(429).json({ ok: false, error: 'rate_limited' });
  }

  const zKey = newBoardKey(def);
  const hKey = `${zKey}:meta`;
  const ttl = def.period === 'daily' ? 60 * 60 * 24 * 14 : 60 * 60 * 24 * 35;
  // Sorted-set score: higher is always better. For 'low' boards (time / guesses / moves) the value is negated.
  const rankValue = def.order === 'low' ? -value : value;

  // Daily boards: NX -> only the first run of the UTC day counts.
  // Weekly boards: GT CH -> keeps the best value only.
  const zaddCmd = def.period === 'daily'
    ? ['ZADD', zKey, 'NX', String(rankValue), clientId]
    : ['ZADD', zKey, 'GT', 'CH', String(rankValue), clientId];

  const zaddRes = await redisPipeline([zaddCmd]);
  const accepted = Number(zaddRes[0]?.result) === 1;

  if (accepted) {
    const meta = JSON.stringify({ nick, value });
    await redisPipeline([
      ['HSET', hKey, clientId, meta],
      ['EXPIRE', zKey, String(ttl)],
      ['EXPIRE', hKey, String(ttl)]
    ]);
  }

  const board = await fetchBoard(def, clientId);
  return res.status(200).json({ ...board, value, accepted });
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  try {
    if (req.method === 'GET') {
      // Generic FaithPip boards (?board=...)
      if (req.query?.board !== undefined) return await handleBoardGet(req, res);

      const mode = MODE_LIMITS[req.query?.mode] ? req.query.mode : 'daily';
      const isDaily = MODE_LIMITS[mode].isDaily;
      const period = req.query?.period === 'weekly' ? 'weekly' : (isDaily ? 'daily' : 'weekly');
      const me = cleanId(req.query?.me || '');
      const data = await fetchLeaderboard(mode, period, me);
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const parsed = parseJsonBody(req.body);
      if (!parsed.ok) return res.status(400).json({ ok: false, error: parsed.error });
      const body = parsed.value;

      // Generic FaithPip boards ({ board: '...', value: N, nick, clientId })
      if (body.board !== undefined) return await handleBoardPost(req, res);

      const mode = MODE_LIMITS[body.mode] ? body.mode : '';
      if (!mode) return res.status(400).json({ ok: false, error: 'invalid_mode' });

      const { maxTiles, isDaily } = MODE_LIMITS[mode];
      const clientId = cleanId(body.clientId);
      if (!clientId) return res.status(400).json({ ok: false, error: 'invalid_client_id' });

      const score = Math.floor(Number(body.score));
      const hints = Math.max(0, Math.min(40, Math.floor(Number(body.hints) || 0)));
      const timeSec = Number(body.timeSec);
      const cleared = Boolean(body.cleared) && score === maxTiles;
      const nick = cleanNick(body.nick);

      if (!Number.isFinite(score) || score < 0 || score > maxTiles) {
        return res.status(400).json({ ok: false, error: 'invalid_score' });
      }
      if (!Number.isFinite(timeSec) || timeSec < 0 || timeSec > 600) {
        return res.status(400).json({ ok: false, error: 'invalid_time' });
      }
      // Basic anti-cheat: clearing full board cannot happen faster than 8s or less than hint penalty
      if (cleared && (timeSec < 8 || timeSec < hints * 5)) {
        return res.status(400).json({ ok: false, error: 'suspicious_time' });
      }

      const period = isDaily ? 'daily' : 'weekly';
      const zKey = boardKey(mode, period);
      const hKey = metaKey(mode, period);
      const ttl = period === 'daily' ? 60 * 60 * 24 * 14 : 60 * 60 * 24 * 35;

      const newRankScore = encodeRankScore(score, timeSec, cleared);

      // Atomic conditional insert/update:
      // - Daily modes: NX guarantees ONLY the first try counts without race conditions
      // - Quick / Classic modes: GT CH updates only when newRankScore beats the existing score (or inserts if new)
      const zaddCmd = isDaily
        ? ['ZADD', zKey, 'NX', String(newRankScore), clientId]
        : ['ZADD', zKey, 'GT', 'CH', String(newRankScore), clientId];

      const zaddRes = await redisPipeline([zaddCmd]);
      const accepted = Number(zaddRes[0]?.result) === 1;

      if (accepted) {
        const meta = JSON.stringify({
          nick,
          score,
          time: cleared ? Number(timeSec.toFixed(1)) : 0,
          hints,
          cleared
        });
        await redisPipeline([
          ['HSET', hKey, clientId, meta],
          ['EXPIRE', zKey, String(ttl)],
          ['EXPIRE', hKey, String(ttl)]
        ]);
      }

      const board = await fetchLeaderboard(mode, period, clientId);
      return res.status(200).json({ ...board, accepted });
    }

    return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  } catch (err) {
    return res.status(503).json({ ok: false, error: String(err && err.message ? err.message : 'server_error') });
  }
};
