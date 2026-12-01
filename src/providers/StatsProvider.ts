import type { MatchMapStats, ScheduleSnapshot } from '../types/stats';

/**
 * Pluggable data source for CS schedule + historical map stats.
 * Swap MockStatsProvider for Liquipedia (or Faceit) without changing UI.
 * Not a live round-by-round tick feed.
 */
export interface StatsProvider {
  /** Matches ongoing now + starting within the next ~2 days. */
  getSchedule(): Promise<ScheduleSnapshot>;

  /** Historical / recent map form for both teams (and players) in a match. */
  getMatchMapStats(matchId: string): Promise<MatchMapStats | null>;
}
