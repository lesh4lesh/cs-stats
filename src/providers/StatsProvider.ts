import type { LiveMatch, MatchListItem, StatsSnapshot } from '../types/stats';

/**
 * Pluggable data source for CS live stats.
 * Swap `MockStatsProvider` for a real feed implementation later —
 * do not invent an "official" API here.
 */
export interface StatsProvider {
  /** One-shot snapshot (SSR / initial paint / tests). */
  getSnapshot(): Promise<StatsSnapshot>;

  /** List of matches available for the live board. */
  listMatches(): Promise<MatchListItem[]>;

  /** Full live match payload by id. */
  getLiveMatch(matchId: string): Promise<LiveMatch | null>;

  /**
   * Subscribe to live updates for a match.
   * Returns an unsubscribe function.
   * Implementations may poll, use WebSocket, SSE, etc.
   */
  subscribeLiveMatch(
    matchId: string,
    onUpdate: (match: LiveMatch) => void,
    onError?: (error: Error) => void,
  ): () => void;
}
