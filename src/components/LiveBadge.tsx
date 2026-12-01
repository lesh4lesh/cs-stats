import type { MatchStatus } from '../types/stats';

function moscowParts(date: Date, withDate: boolean): string {
  return new Intl.DateTimeFormat('ru-RU', {
    ...(withDate ? { day: 'numeric' as const, month: 'numeric' as const } : {}),
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Moscow',
  }).format(date);
}

function statusLabel(status: MatchStatus, startsAt: string, now: number): string {
  if (status === 'live') return 'Идёт';
  if (status === 'halftime') return 'Перерыв';
  if (status === 'finished') return 'Завершён';
  const start = new Date(startsAt);
  if (!Number.isFinite(start.getTime())) return 'Скоро';
  const day = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'numeric',
    timeZone: 'Europe/Moscow',
  });
  return moscowParts(start, day.format(start) !== day.format(new Date(now)));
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
