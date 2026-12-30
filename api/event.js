// Zero-dependency Vercel Serverless Function — cookie-free daily play counters.
// Uses the same Upstash Redis REST database as /api/leaderboard
// (KV_REST_API_URL / KV_REST_API_TOKEN, or UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN).
//
//   POST /api/event  { "event": "hub_visit|game_open|rank_submit|share_click", "game": "<slug|hub>" }
//                    -> INCR fp:stat:<YYYY-MM-DD KST>:<event>:<game> + 30-day TTL -> 204
//   GET  /api/event  -> { ok, timezone, days: [...], totals, games }  (last 7 days, KST)
//
// Privacy: only anonymous daily totals are stored. No IP address, cookie, user-agent or
// any other identifier is read or written. Keys expire automatically after 30 days.

const EVENTS = ['hub_visit', 'game_open', 'rank_submit', 'share_click'];
const GAME_SLUGS = [
  'tilecross', 'sumten', 'omok', 'sudoku', 'sword', 'hueit', 'bombcut',
  'subak-pop', 'sandpop', 'blockpop', '2048', 'wordpop', 'nonogram', 'stacktower'
];
const HUB = 'hub';
const MAX_BODY_BYTES = 256;
const TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const REPORT_DAYS = 7;

function kstDate(ts) {
  return new Date(ts + KST_OFFSET_MS).toISOString().slice(0, 10);
}

function statKey(date, event, game) {
  return `fp:stat:${date}:${event}:${game}`;
}

function byteLength(str) {
  try {
    return new TextEncoder().encode(str).length;
  } catch (e) {
    return unescape(encodeURIComponent(str)).length;
  }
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

function header(req, name) {
  const h = req && req.headers ? req.headers : {};
  const lower = name.toLowerCase();
  if (h[lower] !== undefined) return h[lower];
  for (const k of Object.keys(h)) {
    if (k.toLowerCase() === lower) return h[k];
  }
  return '';
}

// Same-Origin check: the Origin header (always sent by browsers on POST) must match
// the host this deployment serves. Without Origin, accept only a browser-marked same-origin request.
function isSameOrigin(req) {
  const origin = String(header(req, 'origin') || '').trim();
  const host = String(header(req, 'x-forwarded-host') || header(req, 'host') || '').trim().toLowerCase();
  if (origin) {
    try {
      const u = new URL(origin);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
      return Boolean(host) && u.host.toLowerCase() === host;
    } catch (e) {
      return false;
    }
  }
  return String(header(req, 'sec-fetch-site') || '').trim().toLowerCase() === 'same-origin';
}

// Reads the JSON body and enforces the 256-byte cap (whether the runtime pre-parsed it or not).
function readPayload(req) {
  let raw = req ? req.body : undefined;
  if (raw === undefined || raw === null) raw = '';
  if (typeof raw === 'string') {
    if (byteLength(raw) > MAX_BODY_BYTES) return { ok: false, status: 413, error: 'payload_too_large' };
    if (!raw.trim()) return { ok: false, status: 400, error: 'empty_body' };
    try {
      raw = JSON.parse(raw);
    } catch (e) {
      return { ok: false, status: 400, error: 'invalid_json' };
    }
  } else if (typeof raw === 'object') {
    let text;
    try {
      text = JSON.stringify(raw);
    } catch (e) {
      return { ok: false, status: 400, error: 'invalid_json' };
    }
    if (byteLength(text) > MAX_BODY_BYTES) return { ok: false, status: 413, error: 'payload_too_large' };
  } else {
    return { ok: false, status: 400, error: 'invalid_json' };
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, status: 400, error: 'invalid_json' };
  }
  return { ok: true, value: raw };
}

function isValidPair(event, game) {
  if (!EVENTS.includes(event)) return false;
  if (event === 'hub_visit') return game === HUB;
  return GAME_SLUGS.includes(game);
}

function zeroTotals() {
  const out = {};
  for (const e of EVENTS) out[e] = 0;
  return out;
}

async function handlePost(req, res) {
  if (!isSameOrigin(req)) {
    return res.status(403).json({ ok: false, error: 'forbidden_origin' });
  }
  const parsed = readPayload(req);
  if (!parsed.ok) {
    return res.status(parsed.status).json({ ok: false, error: parsed.error });
  }
  const event = typeof parsed.value.event === 'string' ? parsed.value.event : '';
  const game = typeof parsed.value.game === 'string' ? parsed.value.game : '';
  if (!EVENTS.includes(event)) {
    return res.status(400).json({ ok: false, error: 'invalid_event' });
  }
  if (!isValidPair(event, game)) {
    return res.status(400).json({ ok: false, error: 'invalid_game' });
  }

  const key = statKey(kstDate(Date.now()), event, game);
  await redisPipeline([
    ['INCR', key],
    ['EXPIRE', key, String(TTL_SECONDS)]
  ]);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(204).end();
}

async function handleGet(req, res) {
  const now = Date.now();
  const dates = [];
  for (let i = REPORT_DAYS - 1; i >= 0; i--) dates.push(kstDate(now - i * DAY_MS));

  // Only the combinations that can ever be written: hub_visit/hub + 3 events × 14 games.
  const pairs = [['hub_visit', HUB]];
  for (const g of GAME_SLUGS) {
    pairs.push(['game_open', g], ['rank_submit', g], ['share_click', g]);
  }
  const keys = [];
  for (const date of dates) {
    for (const [event, game] of pairs) keys.push(statKey(date, event, game));
  }

  const results = await redisPipeline([['MGET', ...keys]]);
  const vals = Array.isArray(results[0] && results[0].result) ? results[0].result : [];

  const days = dates.map((date) => ({ date, totals: zeroTotals(), games: {} }));
  const totals = zeroTotals();
  const games = {};
  let idx = 0;
  for (const day of days) {
    for (const [event, game] of pairs) {
      const n = Number(vals[idx]) || 0;
      idx += 1;
      if (n <= 0) continue;
      day.totals[event] += n;
      totals[event] += n;
      if (!day.games[game]) day.games[game] = {};
      day.games[game][event] = n;
      if (!games[game]) games[game] = zeroTotals();
      games[game][event] += n;
    }
  }

  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300');
  return res.status(200).json({
    ok: true,
    timezone: 'Asia/Seoul',
    days,
    totals,
    games,
    generatedAt: new Date(now).toISOString()
  });
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  try {
    if (req.method === 'POST') return await handlePost(req, res);
    if (req.method === 'GET') return await handleGet(req, res);
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  } catch (err) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({ ok: false, error: String(err && err.message ? err.message : 'server_error') });
  }
};
