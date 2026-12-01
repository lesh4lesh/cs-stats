import { loadServerConfig, matchIdForRelay } from './config.ts';
import { createApiServer } from './http.ts';
import { MatchStore } from './store.ts';
import { GotvIngestSession } from './gotv/session.ts';
import { runFixturePump } from './gotv/fixture.ts';
import { loadRealBoard } from './bo3/board.ts';

const config = loadServerConfig();
const store = new MatchStore();
const sessions: GotvIngestSession[] = [];
const abort = new AbortController();

function publish(session: GotvIngestSession): void {
  store.upsertFromAggregator(session.aggregator, session.kind);
}

async function startRelay(url: string): Promise<void> {
  const matchId = matchIdForRelay(url);
  const session = new GotvIngestSession({
    matchId,
    eventName: config.eventName,
    kind: 'relay',
    relayUrl: url,
    delayHintSec: config.delayHintSec,
    onUpdate: () => publish(session),
    onError: (error) => {
      console.error(`[gotv] relay error ${url}:`, error.message);
      store.setError(matchId, error.message);
    },
    onEnd: (reason) => {
      console.log(`[gotv] relay ended ${url}: ${reason}`);
    },
  });
  sessions.push(session);
  // Seed empty live shell so UI can subscribe immediately.
  publish(session);
  void session.start();
}

async function startDemo(demoPath: string): Promise<void> {
  const matchId = matchIdForRelay(`demo:${demoPath}`);
  const session = new GotvIngestSession({
    matchId,
    eventName: config.eventName,
    kind: 'demo',
    demoPath,
    delayHintSec: 0,
    onUpdate: () => publish(session),
    onError: (error) => {
      console.error(`[gotv] demo error:`, error.message);
      store.setError(matchId, error.message);
    },
    onEnd: (reason) => console.log(`[gotv] demo ended: ${reason}`),
  });
  sessions.push(session);
  publish(session);
  void session.start();
}

async function startFixture(): Promise<void> {
  const matchId = 'gotv-fixture-001';
  let generation = 0;
  while (!abort.signal.aborted) {
    generation += 1;
    const session = new GotvIngestSession({
      matchId,
      eventName: `${config.eventName} (fixture)`,
      kind: 'fixture',
      delayHintSec: config.delayHintSec,
      onUpdate: () => publish(session),
    });
    sessions.push(session);
    await session.start();
    try {
      await runFixturePump(session, { intervalMs: 2000, signal: abort.signal });
      console.log(`[gotv] fixture generation ${generation} finished; looping…`);
      await sleep(8000, abort.signal);
    } catch (error) {
      if ((error as Error).message === 'aborted') return;
      console.error('[gotv] fixture error:', error);
      return;
    }
  }
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new Error('aborted'));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new Error('aborted'));
      },
      { once: true },
    );
  });
}

const server = createApiServer(store, config.corsOrigin);

for (const url of config.relayUrls) {
  void startRelay(url);
}
if (config.demoPath) {
  void startDemo(config.demoPath);
}
if (config.useFixture) {
  void startFixture();
}

let boardTimer: ReturnType<typeof setInterval> | null = null;

async function refreshBoard(): Promise<void> {
  const matches = await loadRealBoard();
  store.replaceBoard(matches);
  console.log(`[bo3] board updated: ${matches.length} match(es) in the next hour`);
}

async function main(): Promise<void> {
  if (config.useBo3) {
    try {
      await refreshBoard();
    } catch (error) {
      console.error('[bo3] initial board failed:', error instanceof Error ? error.message : error);
    }
    boardTimer = setInterval(() => {
      void refreshBoard().catch((error) => {
        console.error('[bo3] board refresh failed:', error instanceof Error ? error.message : error);
      });
    }, 60_000);
  }

  server.listen(config.port, '127.0.0.1', () => {
    console.log(`[gotv] API listening on http://127.0.0.1:${config.port}`);
    console.log(
      `[gotv] mode: relays=${config.relayUrls.length} demo=${config.demoPath ?? '—'} fixture=${config.useFixture} bo3=${config.useBo3}`,
    );
  });
}

void main();

function shutdown(): void {
  abort.abort();
  if (boardTimer) clearInterval(boardTimer);
  for (const session of sessions) session.stop();
  server.close();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
