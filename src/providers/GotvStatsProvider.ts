import type { LiveMatch, MatchListItem, StatsSnapshot } from '../types/stats';

export interface GotvMatchMeta {
  delayHintSec: number;
  source: 'relay' | 'demo' | 'fixture';
  relayUrl: string | null;
  error: string | null;
}

interface MatchPayload {
  match: LiveMatch;
  meta: GotvMatchMeta;
}

/**
 * Legacy client adapter for the GOTV ingest worker (HTTP/SSE).
 * Not used by the primary schedule board — kept for optional GOTV tooling.
 */
export class GotvStatsProvider {
  private readonly baseUrl: string;
  private lastMeta: GotvMatchMeta | null = null;
  private preferredMatchId: string | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  getMeta(): GotvMatchMeta | null {
    return this.lastMeta;
  }

  async getSnapshot(): Promise<StatsSnapshot> {
    const res = await fetch(this.url('/api/snapshot'));
    if (!res.ok) throw new Error(`GOTV API snapshot failed: ${res.status}`);
    return (await res.json()) as StatsSnapshot;
  }

  async listMatches(): Promise<MatchListItem[]> {
    const res = await fetch(this.url('/api/matches'));
    if (!res.ok) throw new Error(`GOTV API matches failed: ${res.status}`);
    const body = (await res.json()) as { matches: MatchListItem[] };
    return body.matches;
  }

  async getLiveMatch(matchId: string): Promise<LiveMatch | null> {
    const res = await fetch(this.url(`/api/matches/${encodeURIComponent(matchId)}`));
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`GOTV API match failed: ${res.status}`);
    const body = (await res.json()) as MatchPayload;
    this.lastMeta = body.meta;
    return body.match;
  }

  subscribeLiveMatch(
    matchId: string,
    onUpdate: (match: LiveMatch) => void,
    onError?: (error: Error) => void,
  ): () => void {
    this.preferredMatchId = matchId;
    let closed = false;
    let source: EventSource | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    const apply = (payload: MatchPayload) => {
      this.lastMeta = payload.meta;
      onUpdate(payload.match);
      if (payload.meta.error) {
        onError?.(new Error(payload.meta.error));
      }
    };

    const startPoll = () => {
      const tick = async () => {
        if (closed) return;
        try {
          const match = await this.getLiveMatch(matchId);
          if (!match) {
            onError?.(new Error(`Unknown GOTV match: ${matchId}`));
            return;
          }
          onUpdate(match);
        } catch (err) {
          onError?.(err instanceof Error ? err : new Error(String(err)));
        }
      };
      void tick();
      pollTimer = setInterval(() => void tick(), 2500);
    };

    try {
      source = new EventSource(this.url(`/api/matches/${encodeURIComponent(matchId)}/stream`));
      source.onmessage = (ev) => {
        try {
          apply(JSON.parse(ev.data) as MatchPayload);
        } catch (err) {
          onError?.(err instanceof Error ? err : new Error(String(err)));
        }
      };
      source.onerror = () => {
        source?.close();
        source = null;
        if (!closed && !pollTimer) startPoll();
      };
    } catch {
      startPoll();
    }

    void this.preferredMatchId;

    return () => {
      closed = true;
      source?.close();
      if (pollTimer) clearInterval(pollTimer);
    };
  }

  async resolveDefaultMatchId(): Promise<string | null> {
    const matches = await this.listMatches();
    return matches[0]?.id ?? null;
  }

  private url(path: string): string {
    return `${this.baseUrl}${path}`;
  }
}
