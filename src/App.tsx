import { useMemo, useState } from 'react';
import { createStatsProvider } from './providers';
import { useScheduledBoard } from './hooks/useScheduledBoard';
import { LiveMatchScreen } from './components/LiveMatchScreen';
import { MapBoard } from './components/MapBoard';
import { MatchSwitcher } from './components/MatchSwitcher';

type BoardView = 'main' | 'maps';

export default function App() {
  const created = useMemo(() => createStatsProvider(), []);
  const { matches, error, isLoading, now } = useScheduledBoard(created.provider);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [view, setView] = useState<BoardView>('main');
  const selected = matches.find((match) => match.id === pickedId) ?? matches[0];
  const mapBoard = matches.find((match) => match.mapBoard && match.mapBoard.length > 0)?.mapBoard ?? [];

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
            {view === 'main' ? 'Сейчас и на ближайшие 3 дня' : 'Средние значения по картам'}
          </p>
        </nav>

        <div className="view-menu" role="tablist" aria-label="Разделы статистики">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'main'}
            className={view === 'main' ? 'is-active' : ''}
            onClick={() => setView('main')}
          >
            Основная статистика
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'maps'}
            className={view === 'maps' ? 'is-active' : ''}
            onClick={() => setView('maps')}
          >
            Статистика по картам
          </button>
        </div>

        <main>
          {error ? <p className="empty-state empty-state--error">{error}</p> : null}
          {isLoading && matches.length === 0 && !error ? (
            <p className="empty-state">Загрузка матчей…</p>
          ) : null}
          {!isLoading && !error && matches.length === 0 && view === 'main' ? (
            <p className="empty-state">На ближайшие 3 дня матчей нет.</p>
          ) : null}
          {view === 'maps' && !isLoading && !error ? <MapBoard rows={mapBoard} /> : null}
          {view === 'main' && selected ? (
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
