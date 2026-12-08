import type { MatchStatus } from './types/stats';

/** How far ahead the board looks for matches that have not started (3 days). */
export const SCHEDULE_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;

/**
 * Upcoming matches whose start has just passed stay on the board until
 * they are marked in progress or this grace elapses.
 */
const START_GRACE_MS = 10 * 60 * 1000;

export interface ScheduledMatch {
  status: MatchStatus;
  startsAt: string;
}

export function isOnBoard(match: ScheduledMatch, now = Date.now()): boolean {
  if (match.status === 'live' || match.status === 'halftime') return true;
  if (match.status !== 'upcoming') return false;
  const start = Date.parse(match.startsAt);
  if (!Number.isFinite(start)) return false;
  return start >= now - START_GRACE_MS && start <= now + SCHEDULE_WINDOW_MS;
}

function statusRank(status: MatchStatus): number {
  if (status === 'live') return 0;
  if (status === 'halftime') return 1;
  return 2;
}

export function compareScheduled(a: ScheduledMatch, b: ScheduledMatch): number {
  const byStatus = statusRank(a.status) - statusRank(b.status);
  if (byStatus !== 0) return byStatus;
  return Date.parse(a.startsAt) - Date.parse(b.startsAt);
}
