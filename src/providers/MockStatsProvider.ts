import type { LiveMatch, MatchListItem, StatsSnapshot } from '../types/stats';
import type { StatsProvider } from './StatsProvider';
import { createInitialLiveMatch, tickLiveMatch } from './mockData';

const POLL_MS = 2500;

/**
 * In-memory live-shaped feed. Mutates a demo match on an interval so the UI
 * can prove live updates without a real backend.
 */
export class MockStatsProvider implements StatsProvider {
  private match: LiveMatch;
  private tick = 0;
  private readonly subscribers = new Map<
    string,
    Set<(match: LiveMatch) => void>
  >();
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.match = createInitialLiveMatch();
  }

  async getSnapshot(): Promise<StatsSnapshot> {
    return {
      matches: await this.listMatches(),
      liveMatch: structuredClone(this.match),
    };
  }

  async listMatches(): Promise<MatchListItem[]> {
    const m = this.match;
    return [
      {
        id: m.id,
        eventName: m.eventName,
        status: m.status,
        teams: m.teams,
        seriesScore: m.seriesScore,
        updatedAt: m.updatedAt,
      },
    ];
  }

  async getLiveMatch(matchId: string): Promise<LiveMatch | null> {
    if (matchId !== this.match.id) return null;
    return structuredClone(this.match);
  }

  subscribeLiveMatch(
    matchId: string,
    onUpdate: (match: LiveMatch) => void,
    onError?: (error: Error) => void,
  ): () => void {
    if (matchId !== this.match.id) {
      onError?.(new Error(`Unknown match: ${matchId}`));
      return () => undefined;
    }

    let set = this.subscribers.get(matchId);
    if (!set) {
      set = new Set();
      this.subscribers.set(matchId, set);
    }
    set.add(onUpdate);

    // Immediate push so consumers do not wait for the first tick.
    onUpdate(structuredClone(this.match));
    this.ensureTimer();

    return () => {
      const current = this.subscribers.get(matchId);
      current?.delete(onUpdate);
      if (current && current.size === 0) {
        this.subscribers.delete(matchId);
      }
      if (this.subscribers.size === 0) {
        this.clearTimer();
      }
    };
  }

  private ensureTimer(): void {
    if (this.timer !== null) return;
    this.timer = setInterval(() => {
      if (this.match.status !== 'live') {
        this.clearTimer();
        return;
      }
      this.tick += 1;
      this.match = tickLiveMatch(this.match, this.tick);
      const listeners = this.subscribers.get(this.match.id);
      if (!listeners) return;
      for (const cb of listeners) {
        cb(structuredClone(this.match));
      }
    }, POLL_MS);
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
