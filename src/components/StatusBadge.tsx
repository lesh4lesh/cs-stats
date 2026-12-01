import type { MatchStatus } from '../types/stats';

const LABELS: Record<MatchStatus, string> = {
  upcoming: 'Скоро',
  live: 'Идёт',
  finished: 'Завершён',
};

interface StatusBadgeProps {
  status: MatchStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className={`status-badge status-badge--${status}`} data-status={status}>
      {status === 'live' ? <span className="status-badge__pulse" aria-hidden /> : null}
      {LABELS[status]}
    </span>
  );
}
