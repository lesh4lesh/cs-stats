import http from 'node:http';
import type { MatchStore } from './store.ts';

export function createApiServer(store: MatchStore, corsOrigin: string): http.Server {
  return http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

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

    if (url.pathname === '/health') {
      json(res, 200, {
        ok: true,
        matches: store.list().length,
        provider: 'gotv',
      });
      return;
    }

    if (url.pathname === '/api/snapshot') {
      const preferred = url.searchParams.get('matchId');
      json(res, 200, store.snapshot(preferred));
      return;
    }

    if (url.pathname === '/api/matches') {
      json(res, 200, { matches: store.list() });
      return;
    }

    const matchRoute = url.pathname.match(/^\/api\/matches\/([^/]+)$/);
    if (matchRoute) {
      const id = decodeURIComponent(matchRoute[1]!);
      const record = store.get(id);
      if (!record) {
        json(res, 404, { error: 'not_found' });
        return;
      }
      json(res, 200, {
        match: record.match,
        meta: {
          delayHintSec: record.delayHintSec,
          source: record.source,
          relayUrl: record.relayUrl,
          error: record.error,
        },
      });
      return;
    }

    const streamRoute = url.pathname.match(/^\/api\/matches\/([^/]+)\/stream$/);
    if (streamRoute) {
      const id = decodeURIComponent(streamRoute[1]!);
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });
      res.write(': connected\n\n');

      const send = () => {
        const record = store.get(id);
        if (!record) {
          res.write(`event: error\ndata: ${JSON.stringify({ error: 'not_found' })}\n\n`);
          return;
        }
        res.write(
          `data: ${JSON.stringify({
            match: record.match,
            meta: {
              delayHintSec: record.delayHintSec,
              source: record.source,
              relayUrl: record.relayUrl,
              error: record.error,
            },
          })}\n\n`,
        );
      };

      send();
      const unsubscribe = store.subscribe(id, () => send());
      const heartbeat = setInterval(() => {
        res.write(': ping\n\n');
      }, 15000);

      req.on('close', () => {
        clearInterval(heartbeat);
        unsubscribe();
      });
      return;
    }

    json(res, 404, { error: 'not_found' });
  });
}

function json(res: http.ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
  });
  res.end(payload);
}
