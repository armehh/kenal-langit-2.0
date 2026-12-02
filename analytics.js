const BASE = (process.env.ANALYTICS_API || 'https://malaysian-airspace-analytics.onrender.com').replace(/\/+$/, '');
const TTL_MS = Number(process.env.ANALYTICS_TTL_MS) || 20 * 60 * 1000;
const FAIL_MS = 60 * 1000;
const TIMEOUT_MS = 25000;
const MAX_ENTRIES = 60;
const MAX_UPSTREAM_PER_MIN = 12;
const MIN_SNAPSHOTS_PER_HOUR = 3;

const cache = new Map();
const failedAt = new Map();
const pending = new Map();
const recent = [];

function allowUpstream(now) {
  while (recent.length && recent[0] < now - 60000) recent.shift();
  if (recent.length >= MAX_UPSTREAM_PER_MIN) return false;
  recent.push(now);
  return true;
}

function summarise(code, json) {
  const rows = Array.isArray(json && json.data) ? json.data : [];
  const byHour = Array.from({ length: 24 }, () => ({ sum: 0, n: 0 }));
  const days = new Set();
  for (const r of rows) {
    const label = String(r.hourMyt || '');
    const snaps = Number(r.snapshots);
    const avg = Number(r.avgAircraft);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(label) || !(snaps > 0) || !Number.isFinite(avg)) continue;
    const h = Number(label.slice(11, 13));
    byHour[h].sum += avg * snaps;
    byHour[h].n += snaps;
    days.add(label.slice(0, 10));
  }
  let best = null;
  byHour.forEach((b, h) => {
    if (b.n < MIN_SNAPSHOTS_PER_HOUR) return;
    const avg = b.sum / b.n;
    if (!best || avg > best.avg) best = { hour: h, avg };
  });
  return {
    code,
    busiest: best ? { hour: best.hour, avg: Math.round(best.avg * 10) / 10 } : null,
    days: days.size,
    from: (json && json.from) || null,
    to: (json && json.to) || null,
    updated: new Date().toISOString(),
  };
}

async function fetchSummary(code) {
  const r = await fetch(`${BASE}/api/stats/hourly?airport=${code}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { 'User-Agent': 'KenalLangit/2.0' },
  });
  if (!r.ok) throw new Error('upstream ' + r.status);
  return summarise(code, await r.json());
}

module.exports = function mountAnalytics(app) {
  app.get('/api/analytics/airport/:code', async (req, res) => {
    const code = String(req.params.code || '').toUpperCase();
    if (!/^[A-Z]{3}$/.test(code)) return res.status(400).json({ error: 'invalid_code' });
    const now = Date.now();
    const hit = cache.get(code);
    if (hit && now - hit.at < TTL_MS) return res.json({ ...hit.body, cached: true });
    const tooSoon = (failedAt.get(code) || 0) + FAIL_MS > now;
    if (tooSoon || (!pending.has(code) && !allowUpstream(now))) {
      return hit ? res.json({ ...hit.body, stale: true }) : res.status(503).json({ error: 'unavailable' });
    }
    try {
      let p = pending.get(code);
      if (!p) {
        p = fetchSummary(code).finally(() => pending.delete(code));
        pending.set(code, p);
      }
      const body = await p;
      if (!cache.has(code) && cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value);
      cache.set(code, { at: Date.now(), body });
      failedAt.delete(code);
      res.json(body);
    } catch (e) {
      failedAt.set(code, Date.now());
      console.warn('analytics ' + code + ': ' + e.message);
      if (hit) return res.json({ ...hit.body, stale: true });
      res.status(503).json({ error: 'unavailable' });
    }
  });
};
