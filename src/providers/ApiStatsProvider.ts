import type { MatchMapStats, ScheduleSnapshot } from '../types/stats';
import type { StatsProvider } from './StatsProvider';

/**
 * Client adapter for the local schedule API (Liquipedia + catalog map form,
 * with server-side mock fallback).
 */
export class ApiStatsProvider implements StatsProvider {
  private readonly baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async getSchedule(): Promise<ScheduleSnapshot> {
    const res = await fetch(this.url('/api/schedule'));
    if (!res.ok) throw new Error(`Schedule API failed: ${res.status}`);
    return (await res.json()) as ScheduleSnapshot;
  }

  async getMatchMapStats(matchId: string): Promise<MatchMapStats | null> {
    const res = await fetch(this.url(`/api/matches/${encodeURIComponent(matchId)}/map-stats`));
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Map stats API failed: ${res.status}`);
    return (await res.json()) as MatchMapStats;
  }

  private url(path: string): string {
    return `${this.baseUrl}${path}`;
  }
}
