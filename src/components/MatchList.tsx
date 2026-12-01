import type { ScheduledMatch } from '../types/stats';
import { StatusBadge } from './StatusBadge';

interface MatchListProps {
  matches: ScheduledMatch[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

function formatStart(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Moscow',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function MatchList({ matches, selectedId, onSelect }: MatchListProps) {
  const live = matches.filter((m) => m.status === 'live');
  const upcoming = matches.filter((m) => m.status === 'upcoming');

  return (
    <div className="match-list">
      {live.length > 0 ? (
        <section className="match-list__section" aria-label="Идут сейчас">
          <h2 className="match-list__heading">Идут сейчас</h2>
          <ul className="match-list__items">
            {live.map((m) => (
              <MatchRow
                key={m.id}
                match={m}
                selected={m.id === selectedId}
                onSelect={onSelect}
              />
            ))}
          </ul>
        </section>
      ) : null}

      <section className="match-list__section" aria-label="Ближайшие 2 дня">
        <h2 className="match-list__heading">Ближайшие 2 дня</h2>
        {upcoming.length === 0 ? (
          <p className="match-list__empty">Нет матчей в окне расписания.</p>
        ) : (
          <ul className="match-list__items">
            {upcoming.map((m) => (
              <MatchRow
                key={m.id}
                match={m}
                selected={m.id === selectedId}
                onSelect={onSelect}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function MatchRow({
  match,
  selected,
  onSelect,
}: {
  match: ScheduledMatch;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const [t1, t2] = match.teams;
  return (
    <li>
      <button
        type="button"
        className={`match-row${selected ? ' is-selected' : ''}`}
        onClick={() => onSelect(match.id)}
        aria-pressed={selected}
      >
        <div className="match-row__top">
          <span className="match-row__event">{match.eventName}</span>
          <StatusBadge status={match.status} />
        </div>
        <div className="match-row__teams">
          <span className="match-row__team">{t1.shortName}</span>
          {match.seriesScore ? (
            <span className="match-row__score">
              {match.seriesScore.team1}:{match.seriesScore.team2}
            </span>
          ) : (
            <span className="match-row__vs">vs</span>
          )}
          <span className="match-row__team match-row__team--right">{t2.shortName}</span>
        </div>
        <div className="match-row__meta">
          <span>{formatStart(match.startsAt)} · МСК</span>
          <span>{match.roundLabel ?? `Bo${match.bestOf}`}</span>
        </div>
      </button>
    </li>
  );
}
