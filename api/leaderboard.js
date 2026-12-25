// Zero-dependency Vercel Serverless Function using Upstash Redis REST API
// Uses KV_REST_API_URL / KV_REST_API_TOKEN (auto-injected by Vercel Upstash integration)

const MODE_LIMITS = {
  daily:          { maxTiles: 80,  isDaily: true },
  quick:          { maxTiles: 80,  isDaily: false },
  classic:        { maxTiles: 120, isDaily: false },
  sumten_daily:   { maxTiles: 100, isDaily: true },
  sumten_quick:   { maxTiles: 100, isDaily: false },
  sumten_classic: { maxTiles: 170, isDaily: false }
};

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

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  try {
    if (req.method === 'GET') {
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
