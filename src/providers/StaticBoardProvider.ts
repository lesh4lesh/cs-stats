import type { LiveMatch, MatchListItem, StatsSnapshot } from '../types/stats';
import type { StatsProvider } from './StatsProvider';

interface BoardFile {
  fetchedAt?: string;
  matches?: LiveMatch[];
}

/**
 * Reads a board published next to the static site (`board.json`).
 * GitHub Actions refreshes that file; the page polls it.
 */
export class StaticBoardProvider implements StatsProvider {
  private cache: { at: number; board: BoardFile } | null = null;
  private inflight: Promise<BoardFile> | null = null;

  private async board(): Promise<BoardFile> {
    const now = Date.now();
    if (this.cache && now - this.cache.at < 5_000) return this.cache.board;
    if (!this.inflight) {
      const stamp = Math.floor(now / 60_000);
      const url = `${import.meta.env.BASE_URL}board.json?t=${stamp}`;
      this.inflight = fetch(url, { cache: 'no-store' })
        .then(async (response) => {
          if (!response.ok) throw new Error(`Доска недоступна: ${response.status}`);
          return (await response.json()) as BoardFile;
        })
        .then((board) => {
          this.cache = { at: Date.now(), board };
          return board;
        })
        .finally(() => {
          this.inflight = null;
        });
    }
    return this.inflight;
  }

  private list(board: BoardFile): LiveMatch[] {
    return board.matches ?? [];
  }

  private toListItem(match: LiveMatch): MatchListItem {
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

  async getSnapshot(): Promise<StatsSnapshot> {
    const matches = this.list(await this.board());
    return {
      matches: matches.map((match) => this.toListItem(match)),
      liveMatch: matches[0] ?? null,
    };
  }

  async listMatches(): Promise<MatchListItem[]> {
    return this.list(await this.board()).map((match) => this.toListItem(match));
  }

  async getLiveMatch(matchId: string): Promise<LiveMatch | null> {
    return this.list(await this.board()).find((match) => match.id === matchId) ?? null;
  }

  subscribeLiveMatch(
    matchId: string,
    onUpdate: (match: LiveMatch) => void,
    onError?: (error: Error) => void,
  ): () => void {
    let closed = false;
    const timer = setInterval(() => {
      void this.getLiveMatch(matchId)
        .then((match) => {
          if (!closed && match) onUpdate(match);
        })
        .catch((error: unknown) => {
          if (!closed) onError?.(error instanceof Error ? error : new Error(String(error)));
        });
    }, 60_000);
    return () => {
      closed = true;
      clearInterval(timer);
    };
  }
}
