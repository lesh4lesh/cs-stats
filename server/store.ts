import type { LiveMatch, MatchListItem, StatsSnapshot } from '../src/types/stats.ts';
import type { MatchAggregator } from './gotv/aggregator.ts';

export interface MatchRecord {
  match: LiveMatch;
  delayHintSec: number;
  source: 'relay' | 'demo' | 'fixture' | 'bo3';
  relayUrl: string | null;
  error: string | null;
}

type Listener = (record: MatchRecord) => void;

/**
 * In-memory live match store + fan-out for HTTP poll / SSE.
 */
export class MatchStore {
  private readonly records = new Map<string, MatchRecord>();
  private readonly listeners = new Map<string, Set<Listener>>();
  private readonly globalListeners = new Set<() => void>();

  upsertFromAggregator(
    aggregator: MatchAggregator,
    source: MatchRecord['source'],
    error: string | null = null,
  ): MatchRecord {
    const match = aggregator.toLiveMatch();
    const record: MatchRecord = {
      match,
      delayHintSec: aggregator.delayHintSec,
      source,
      relayUrl: aggregator.relayUrl,
      error,
    };
    this.records.set(match.id, record);
    this.emit(match.id, record);
    return record;
  }

  /** Replace the board. Used by the real-match poller. */
  replaceBoard(matches: LiveMatch[]): void {
    const nextIds = new Set(matches.map((match) => match.id));
    for (const id of [...this.records.keys()]) {
      if (!nextIds.has(id)) this.records.delete(id);
    }
    for (const match of matches) {
      const record: MatchRecord = {
        match,
        delayHintSec: 0,
        source: 'bo3',
        relayUrl: null,
        error: null,
      };
      this.records.set(match.id, record);
      this.emit(match.id, record);
    }
    if (matches.length === 0) {
      for (const listener of this.globalListeners) listener();
    }
  }

  setError(matchId: string, error: string): void {
    const current = this.records.get(matchId);
    if (!current) return;
    const next = { ...current, error };
    this.records.set(matchId, next);
    this.emit(matchId, next);
  }

  list(): MatchListItem[] {
    return [...this.records.values()].map(({ match }) => ({
      id: match.id,
      eventName: match.eventName,
      status: match.status,
      teams: match.teams,
      seriesScore: match.seriesScore,
      startsAt: match.startsAt,
      updatedAt: match.updatedAt,
    }));
  }

  get(matchId: string): MatchRecord | null {
    return this.records.get(matchId) ?? null;
  }

  snapshot(preferredId?: string | null): StatsSnapshot {
    const matches = this.list();
    const id = preferredId && this.records.has(preferredId) ? preferredId : matches[0]?.id;
    return {
      matches,
      liveMatch: id ? structuredClone(this.records.get(id)!.match) : null,
    };
  }

  subscribe(matchId: string, listener: Listener): () => void {
    let set = this.listeners.get(matchId);
    if (!set) {
      set = new Set();
      this.listeners.set(matchId, set);
    }
    set.add(listener);
    const current = this.records.get(matchId);
    if (current) listener(current);
    return () => {
      set!.delete(listener);
      if (set!.size === 0) this.listeners.delete(matchId);
    };
  }

  onChange(listener: () => void): () => void {
    this.globalListeners.add(listener);
    return () => this.globalListeners.delete(listener);
  }

  private emit(matchId: string, record: MatchRecord): void {
    const set = this.listeners.get(matchId);
    if (set) for (const listener of set) listener(record);
    for (const listener of this.globalListeners) listener();
  }
}
