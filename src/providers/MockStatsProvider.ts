import type { LiveMatch, MatchListItem, StatsSnapshot } from '../types/stats';
import type { StatsProvider } from './StatsProvider';
import { createMockCatalog } from './mockData';

function toListItem(match: LiveMatch): MatchListItem {
  return {
    id: match.id,
    eventName: match.eventName,
    status: match.status,
    teams: match.teams,
    seriesScore: match.seriesScore,
    startsAt: match.startsAt,
    updatedAt: match.updatedAt,
  };
}

/**
 * Static demo catalog. Includes matches outside the next hour so the UI
 * filter can be checked; numbers do not tick.
 */
export class MockStatsProvider implements StatsProvider {
  private readonly matches: LiveMatch[];

  constructor() {
    this.matches = createMockCatalog();
  }

  async getSnapshot(): Promise<StatsSnapshot> {
    return {
      matches: this.matches.map(toListItem),
      liveMatch: this.matches[0] ? structuredClone(this.matches[0]) : null,
    };
  }

  async listMatches(): Promise<MatchListItem[]> {
    return this.matches.map(toListItem);
  }

  async getLiveMatch(matchId: string): Promise<LiveMatch | null> {
    const match = this.matches.find((item) => item.id === matchId);
    return match ? structuredClone(match) : null;
  }

  subscribeLiveMatch(
    matchId: string,
    onUpdate: (match: LiveMatch) => void,
    onError?: (error: Error) => void,
  ): () => void {
    const match = this.matches.find((item) => item.id === matchId);
    if (!match) {
      onError?.(new Error(`Unknown match: ${matchId}`));
      return () => undefined;
    }
    onUpdate(structuredClone(match));
    return () => undefined;
  }
}
