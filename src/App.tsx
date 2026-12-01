import { useEffect, useMemo, useState } from 'react';
import { createStatsProvider } from './providers';
import type { GotvMatchMeta } from './providers';
import { useLiveMatch } from './hooks/useLiveMatch';
import { LiveMatchScreen } from './components/LiveMatchScreen';

const MOCK_MATCH_ID = 'match-demo-001';

export default function App() {
  const created = useMemo(() => createStatsProvider(), []);
  const [matchId, setMatchId] = useState<string | null>(
    created.kind === 'mock' ? MOCK_MATCH_ID : null,
  );
  const [meta, setMeta] = useState<GotvMatchMeta | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const { match, error, isLoading } = useLiveMatch(created.provider, matchId);

  useEffect(() => {
    if (created.kind !== 'gotv' || !created.gotv) return;
    let cancelled = false;
    (async () => {
      try {
        const id = await created.gotv!.resolveDefaultMatchId();
        if (cancelled) return;
        if (!id) {
          setBootError('GOTV API reachable, but no matches yet. Check relay/fixture.');
          return;
        }
        setMatchId(id);
        setMeta(created.gotv!.getMeta());
      } catch (err) {
        if (cancelled) return;
        setBootError(
          err instanceof Error
            ? err.message
            : 'Failed to reach GOTV API. Is `npm run dev:api` running?',
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [created]);

  useEffect(() => {
    if (created.kind === 'gotv' && created.gotv) {
      setMeta(created.gotv.getMeta());
    }
  }, [created, match]);

  const feedLabel =
    created.kind === 'mock'
      ? 'mock feed'
      : meta?.source === 'fixture'
        ? 'GOTV fixture'
        : meta?.source === 'demo'
          ? 'GOTV demo parse'
          : 'GOTV relay';

  return (
    <div className="app-shell">
      <div className="app-shell__bg" aria-hidden />
      <div className="app-shell__inner">
        <nav className="topbar">
          <div className="brand">
            <span className="brand__mark">CS</span>
            <span className="brand__name">STATS</span>
          </div>
          <p className="topbar__hint">
            Live-статистика матчей · {feedLabel}
            {created.kind === 'gotv' && meta?.delayHintSec
              ? ` · задержка GOTV ~${meta.delayHintSec}s`
              : ''}
          </p>
        </nav>

        <main>
          {bootError ? <p className="empty-state empty-state--error">{bootError}</p> : null}
          {isLoading && !match && !bootError ? (
            <p className="empty-state">Загрузка матча…</p>
          ) : null}
          {error && !bootError ? (
            <p className="empty-state empty-state--error">{error}</p>
          ) : null}
          {match ? <LiveMatchScreen match={match} /> : null}
          {!isLoading && !match && !error && !bootError ? (
            <p className="empty-state">Нет активного матча.</p>
          ) : null}
        </main>

        <footer className="app-footer">
          Данные через <code>StatsProvider</code>
          {created.kind === 'mock'
            ? ' (MockStatsProvider — fallback без релея).'
            : ' (GotvStatsProvider → локальный GOTV ingest worker).'}
        </footer>
      </div>
    </div>
  );
}
