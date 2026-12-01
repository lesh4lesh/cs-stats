import type { MatchStatus } from '../types/stats';

const LABELS: Record<MatchStatus, string> = {
  upcoming: 'Скоро',
  live: 'LIVE',
  halftime: 'Перерыв',
  finished: 'Завершён',
};

interface LiveBadgeProps {
  status: MatchStatus;
}

export function LiveBadge({ status }: LiveBadgeProps) {
  return (
    <span className={`live-badge live-badge--${status}`} data-status={status}>
      {status === 'live' ? <span className="live-badge__pulse" aria-hidden /> : null}
      {LABELS[status]}
    </span>
  );
}
