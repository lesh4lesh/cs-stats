import type { MapOutcome, Side, TeamMapStats } from '../types/stats';

const OUTCOME_LABEL: Record<MapOutcome, string> = {
  win: 'Победа',
  loss: 'Поражение',
  draw: 'Ничья',
  in_progress: 'В процессе',
};

interface TeamStatsPanelProps {
  teamStats: [TeamMapStats, TeamMapStats];
  side: Side;
}

export function TeamStatsPanel({ teamStats, side }: TeamStatsPanelProps) {
  return (
    <section className="team-stats" aria-label={`Командная статистика (${side})`}>
      <h2 className="section-title">
        Команда <span className={`side-chip side-chip--${side}`}>{side}</span>
      </h2>
      <div className="team-stats__grid">
        {teamStats.map((block) => {
          const stats = block.bySide[side];
          return (
            <article key={block.team.id} className="team-stats__card">
              <header className="team-stats__head">
                <h3>{block.team.shortName}</h3>
                <span className={`outcome outcome--${stats.outcome}`}>
                  {OUTCOME_LABEL[stats.outcome]}
                </span>
              </header>
              <dl className="stat-list">
                <div>
                  <dt>Средние тоталы команды</dt>
                  <dd>{stats.averageTeamTotals}</dd>
                </div>
                <div>
                  <dt>Убийства с HE</dt>
                  <dd>{stats.heGrenadeKills}</dd>
                </div>
                <div>
                  <dt>
                    {side === 'CT' ? 'Убийства с incendiary' : 'Убийства с molotov'}
                  </dt>
                  <dd>{stats.fireGrenadeKills}</dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>
    </section>
  );
}
