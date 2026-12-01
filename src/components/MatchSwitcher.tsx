import type { LiveMatch } from '../types/stats';
import { LiveBadge } from './LiveBadge';

interface MatchSwitcherProps {
  matches: LiveMatch[];
  selectedId: string;
  now: number;
  onSelect: (matchId: string) => void;
}

export function MatchSwitcher({ matches, selectedId, now, onSelect }: MatchSwitcherProps) {
  return (
    <div className="match-switch" role="tablist" aria-label="Матчи">
      {matches.map((match) => {
        const selected = match.id === selectedId;
        const [team1, team2] = match.teams;
        return (
          <button
            key={match.id}
            type="button"
            role="tab"
            aria-selected={selected}
            className={`match-switch__btn${selected ? ' is-active' : ''}`}
            onClick={() => onSelect(match.id)}
          >
            <span className="match-switch__teams">
              {team1.shortName}
              <span className="match-switch__score">
                {match.seriesScore.team1}:{match.seriesScore.team2}
              </span>
              {team2.shortName}
            </span>
            <span className="match-switch__meta">
              <LiveBadge status={match.status} startsAt={match.startsAt} now={now} />
            </span>
          </button>
        );
      })}
    </div>
  );
}
