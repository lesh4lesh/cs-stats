import { useMemo, useState } from 'react';
import { createStatsProvider } from './providers';
import { useScheduledBoard } from './hooks/useScheduledBoard';
import { LiveMatchScreen } from './components/LiveMatchScreen';
import { MatchSwitcher } from './components/MatchSwitcher';

export default function App() {
  const created = useMemo(() => createStatsProvider(), []);
  const { matches, error, isLoading, now } = useScheduledBoard(created.provider);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const selected = matches.find((match) => match.id === pickedId) ?? matches[0];

  return (
    <div className="app-shell">
      <div className="app-shell__bg" aria-hidden />
      <div className="app-shell__inner">
        <nav className="topbar">
          <div className="brand">
            <span className="brand__mark">CS</span>
            <span className="brand__name">STATS</span>
          </div>
          <p className="topbar__hint">Сейчас и на ближайшие сутки</p>
        </nav>

        <main>
          {error ? <p className="empty-state empty-state--error">{error}</p> : null}
          {isLoading && matches.length === 0 && !error ? (
            <p className="empty-state">Загрузка матчей…</p>
          ) : null}
          {!isLoading && !error && matches.length === 0 ? (
            <p className="empty-state">На ближайшие сутки матчей нет.</p>
          ) : null}
          {selected ? (
            <>
              <MatchSwitcher
                matches={matches}
                selectedId={selected.id}
                now={now}
                onSelect={setPickedId}
              />
              <LiveMatchScreen key={selected.id} match={selected} now={now} />
            </>
          ) : null}
        </main>

        <footer className="app-footer">
          Данные через <code>StatsProvider</code>
          {created.kind === 'mock'
            ? ' (MockStatsProvider — демо без внешнего источника).'
            : ' (реальные матчи и статистика карт — BO3.gg).'}
        </footer>
      </div>
    </div>
  );
}
