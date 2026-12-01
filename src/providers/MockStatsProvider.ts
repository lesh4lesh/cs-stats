import type { MatchMapStats, ScheduleSnapshot } from '../types/stats';
import type { StatsProvider } from './StatsProvider';
import { buildMatchMapStats, normalizePairForm } from '../../shared/mapStatsCatalog';
import { createMockScheduleMatches, scheduleWindow } from '../../shared/scheduleMockData';

/**
 * In-memory schedule + historical map form. No live tick loop —
 * the board shows ongoing/upcoming matches and static-ish map stats.
 */
export class MockStatsProvider implements StatsProvider {
  private readonly matches = createMockScheduleMatches();
  private readonly stats = new Map<string, MatchMapStats>();

  constructor() {
    for (const match of this.matches) {
      const built = buildMatchMapStats(match);
      built.teamMapForm = normalizePairForm(built.teamMapForm);
      this.stats.set(match.id, built);
    }
  }

  async getSchedule(): Promise<ScheduleSnapshot> {
    const { windowStart, windowEnd } = scheduleWindow();
    return {
      windowStart,
      windowEnd,
      matches: structuredClone(this.matches),
      provider: 'mock',
      attribution: null,
      fetchedAt: new Date().toISOString(),
    };
  }

  async getMatchMapStats(matchId: string): Promise<MatchMapStats | null> {
    const row = this.stats.get(matchId);
    return row ? structuredClone(row) : null;
  }
}
