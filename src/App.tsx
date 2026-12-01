import { useMemo, useState } from 'react';
import { createStatsProvider } from './providers';
import { useLiveMatch } from './hooks/useLiveMatch';
import { LiveMatchScreen } from './components/LiveMatchScreen';

const DEMO_MATCH_ID = 'match-demo-001';

export default function App() {
  const provider = useMemo(() => createStatsProvider(), []);
  const [matchId] = useState(DEMO_MATCH_ID);
  const { match, error, isLoading } = useLiveMatch(provider, matchId);

  return (
    <div className="app-shell">
      <div className="app-shell__bg" aria-hidden />
      <div className="app-shell__inner">
        <nav className="topbar">
          <div className="brand">
            <span className="brand__mark">CS</span>
            <span className="brand__name">STATS</span>
          </div>
          <p className="topbar__hint">Live-статистика матчей · mock feed</p>
        </nav>

        <main>
          {isLoading && !match ? (
            <p className="empty-state">Загрузка матча…</p>
          ) : null}
          {error ? <p className="empty-state empty-state--error">{error}</p> : null}
          {match ? <LiveMatchScreen match={match} /> : null}
          {!isLoading && !match && !error ? (
            <p className="empty-state">Нет активного матча.</p>
          ) : null}
        </main>

        <footer className="app-footer">
          Данные через интерфейс <code>StatsProvider</code> (сейчас MockStatsProvider).
        </footer>
      </div>
    </div>
  );
}
