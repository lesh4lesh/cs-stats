import http from 'node:http';
import { fetchLiquipediaSchedule } from './schedule/liquipedia.ts';
import { buildMatchMapStats, normalizePairForm } from '../shared/mapStatsCatalog.ts';
import { createMockScheduleMatches, scheduleWindow } from '../shared/scheduleMockData.ts';
import type { MatchMapStats, ScheduleSnapshot, ScheduledMatch } from '../src/types/stats.ts';

const port = Number(process.env.SCHEDULE_API_PORT ?? process.env.GOTV_API_PORT ?? 8787);
const corsOrigin = process.env.SCHEDULE_CORS_ORIGIN ?? process.env.GOTV_CORS_ORIGIN ?? '*';
const preferMock = (process.env.SCHEDULE_PROVIDER ?? 'auto').toLowerCase() === 'mock';

interface CacheEntry {
  snapshot: ScheduleSnapshot;
  matchesById: Map<string, ScheduledMatch>;
  statsById: Map<string, MatchMapStats>;
  expiresAt: number;
}

let cache: CacheEntry | null = null;
const CACHE_MS = 5 * 60_000;

function json(res: http.ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(payload);
}

function buildStats(match: ScheduledMatch): MatchMapStats {
  const built = buildMatchMapStats(match);
  built.teamMapForm = normalizePairForm(built.teamMapForm);
  return built;
}

function mockSnapshot(): CacheEntry {
  const matches = createMockScheduleMatches();
  const { windowStart, windowEnd } = scheduleWindow();
  const snapshot: ScheduleSnapshot = {
    windowStart,
    windowEnd,
    matches,
    provider: 'mock',
    attribution: null,
    fetchedAt: new Date().toISOString(),
  };
  const matchesById = new Map(matches.map((m) => [m.id, m]));
  const statsById = new Map(matches.map((m) => [m.id, buildStats(m)]));
  return { snapshot, matchesById, statsById, expiresAt: Date.now() + CACHE_MS };
}

async function loadSnapshot(force = false): Promise<CacheEntry> {
  if (!force && cache && cache.expiresAt > Date.now()) return cache;

  if (preferMock) {
    cache = mockSnapshot();
    return cache;
  }

  try {
    const lp = await fetchLiquipediaSchedule();
    if (lp.matches.length === 0) {
      console.warn('[schedule] Liquipedia returned 0 matches in window; using mock');
      cache = mockSnapshot();
      return cache;
    }
    const snapshot: ScheduleSnapshot = {
      windowStart: lp.windowStart,
      windowEnd: lp.windowEnd,
      matches: lp.matches,
      provider: 'liquipedia',
      attribution: lp.attribution,
      fetchedAt: lp.fetchedAt,
    };
    const matchesById = new Map(lp.matches.map((m) => [m.id, m]));
    const statsById = new Map(lp.matches.map((m) => [m.id, buildStats(m)]));
    cache = { snapshot, matchesById, statsById, expiresAt: Date.now() + CACHE_MS };
    console.log(`[schedule] Liquipedia ok — ${lp.matches.length} matches`);
    return cache;
  } catch (error) {
    console.warn('[schedule] Liquipedia failed, mock fallback:', (error as Error).message);
    cache = mockSnapshot();
    return cache;
  }
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', corsOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }
  if (req.method !== 'GET') {
    json(res, 405, { error: 'method_not_allowed' });
    return;
  }

  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

  try {
    if (url.pathname === '/health') {
      const entry = await loadSnapshot();
      json(res, 200, {
        ok: true,
        provider: entry.snapshot.provider,
        matches: entry.snapshot.matches.length,
      });
      return;
    }

    if (url.pathname === '/api/schedule') {
      const force = url.searchParams.get('refresh') === '1';
      const entry = await loadSnapshot(force);
      json(res, 200, entry.snapshot);
      return;
    }

    const statsRoute = url.pathname.match(/^\/api\/matches\/([^/]+)\/map-stats$/);
    if (statsRoute) {
      const id = decodeURIComponent(statsRoute[1]!);
      const entry = await loadSnapshot();
      const stats = entry.statsById.get(id);
      if (!stats) {
        json(res, 404, { error: 'not_found' });
        return;
      }
      json(res, 200, stats);
      return;
    }

    json(res, 404, { error: 'not_found' });
  } catch (error) {
    json(res, 500, { error: (error as Error).message });
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`[schedule] API listening on http://127.0.0.1:${port}`);
  console.log(`[schedule] provider mode: ${preferMock ? 'mock' : 'auto (liquipedia → mock)'}`);
  void loadSnapshot().then((entry) => {
    console.log(
      `[schedule] ready — ${entry.snapshot.provider}, ${entry.snapshot.matches.length} matches`,
    );
  });
});

function shutdown(): void {
  server.close();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
