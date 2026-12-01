import { useMemo } from 'react';
import { createStatsProvider } from './providers';
import { ScheduleBoard } from './components/ScheduleBoard';

export default function App() {
  const created = useMemo(() => createStatsProvider(), []);

  return (
    <div className="app-shell">
      <div className="app-shell__bg" aria-hidden />
      <div className="app-shell__inner">
        <nav className="topbar">
          <div className="brand">
            <span className="brand__mark">CS</span>
            <span className="brand__name">STATS</span>
          </div>
          <p className="topbar__hint">Расписание + форма команд и игроков по картам</p>
        </nav>

        <main>
          <ScheduleBoard provider={created.provider} providerKind={created.kind} />
        </main>

        <footer className="app-footer">
          Данные через <code>StatsProvider</code>
          {created.kind === 'mock'
            ? ' (MockStatsProvider — расписание и map form без API).'
            : ' (ApiStatsProvider → schedule worker: Liquipedia + catalog/mock map form).'}
        </footer>
      </div>
    </div>
  );
}
