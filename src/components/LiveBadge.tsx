import type { MatchStatus } from '../types/stats';

function statusLabel(status: MatchStatus, startsAt: string, now: number): string {
  if (status === 'live') return 'Идёт';
  if (status === 'halftime') return 'Перерыв';
  if (status === 'finished') return 'Завершён';
  const start = Date.parse(startsAt);
  if (!Number.isFinite(start)) return 'Скоро';
  const mins = Math.round((start - now) / 60_000);
  if (mins <= 0) return 'Скоро';
  return `через ${mins} мин`;
}

interface LiveBadgeProps {
  status: MatchStatus;
  startsAt: string;
  now: number;
}

export function LiveBadge({ status, startsAt, now }: LiveBadgeProps) {
  return (
    <span className={`live-badge live-badge--${status}`} data-status={status}>
      {statusLabel(status, startsAt, now)}
    </span>
  );
}
