import { useState } from 'react';
import type { MatchMapStats, ScheduledMatch } from '../types/stats';
import { StatusBadge } from './StatusBadge';
import { MapFormPanel } from './MapFormPanel';

interface MatchDetailProps {
  match: ScheduledMatch;
  stats: MatchMapStats | null;
  statsLoading: boolean;
  statsError: string | null;
}

function formatStart(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: '2-digit',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Moscow',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function MatchDetail({ match, stats, statsLoading, statsError }: MatchDetailProps) {
  const [t1, t2] = match.teams;
  const [mapName, setMapName] = useState(stats?.mapPool[0] ?? 'Mirage');

  const activeMap =
    stats && stats.mapPool.includes(mapName) ? mapName : (stats?.mapPool[0] ?? mapName);

  return (
    <section className="match-detail" aria-label="Статистика матча">
      <header className="match-detail__header">
        <div className="match-detail__meta">
          <p className="match-detail__event">{match.eventName}</p>
          <StatusBadge status={match.status} />
        </div>
        <div className="match-detail__scoreboard">
          <div className="match-detail__team">
            <span className="match-detail__short">{t1.shortName}</span>
            <span className="match-detail__name">{t1.name}</span>
          </div>
          <div className="match-detail__series">
            {match.seriesScore ? (
              <>
                <span>{match.seriesScore.team1}</span>
                <span className="match-detail__sep">:</span>
                <span>{match.seriesScore.team2}</span>
              </>
            ) : (
              <span className="match-detail__vs">vs</span>
            )}
          </div>
          <div className="match-detail__team match-detail__team--right">
            <span className="match-detail__short">{t2.shortName}</span>
            <span className="match-detail__name">{t2.name}</span>
          </div>
        </div>
        <p className="match-detail__time">
          {formatStart(match.startsAt)} (МСК)
          {match.roundLabel ? ` · ${match.roundLabel}` : ` · Bo${match.bestOf}`}
        </p>
        <p className="match-detail__hint">
          Историческая / недавняя форма по картам — не live round-by-round.
        </p>
      </header>

      {statsLoading ? <p className="empty-state">Загрузка статистики по картам…</p> : null}
      {statsError ? <p className="empty-state empty-state--error">{statsError}</p> : null}

      {stats ? (
        <>
          <div className="map-tabs" role="tablist" aria-label="Карты">
            {stats.mapPool.map((name) => (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={name === activeMap}
                className={`map-tabs__btn${name === activeMap ? ' is-active' : ''}`}
                onClick={() => setMapName(name)}
              >
                {name}
              </button>
            ))}
          </div>
          <MapFormPanel key={`${stats.matchId}-${activeMap}`} stats={stats} mapName={activeMap} />
          <p className="table-legend">
            Форма:{' '}
            {stats.statsSource === 'catalog'
              ? 'каталог известных составов (детерминированный mock)'
              : 'seeded mock по имени команды'}
            {' · '}
            R — rating · ADR · K/D · HS% · AWP/карта · OF — opening/карта
          </p>
        </>
      ) : null}
    </section>
  );
}
