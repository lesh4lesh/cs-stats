import type { LiveMatch } from '../types/stats';
import { LiveBadge } from './LiveBadge';

interface MatchHeaderProps {
  match: LiveMatch;
}

function formatUpdatedAt(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'Europe/Moscow',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function MatchHeader({ match }: MatchHeaderProps) {
  const [team1, team2] = match.teams;

  return (
    <header className="match-header">
      <div className="match-header__meta">
        <p className="match-header__event">{match.eventName}</p>
        <LiveBadge status={match.status} />
      </div>

      <div className="match-header__scoreboard">
        <div className="match-header__team match-header__team--left">
          <span className="match-header__short">{team1.shortName}</span>
          <span className="match-header__name">{team1.name}</span>
        </div>

        <div className="match-header__series" aria-label="Счёт серии">
          <span className="match-header__series-num">{match.seriesScore.team1}</span>
          <span className="match-header__series-sep">:</span>
          <span className="match-header__series-num">{match.seriesScore.team2}</span>
        </div>

        <div className="match-header__team match-header__team--right">
          <span className="match-header__short">{team2.shortName}</span>
          <span className="match-header__name">{team2.name}</span>
        </div>
      </div>

      <p className="match-header__updated">
        Обновлено: {formatUpdatedAt(match.updatedAt)} (МСК)
      </p>
    </header>
  );
}
