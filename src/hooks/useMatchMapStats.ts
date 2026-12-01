import { useEffect, useState } from 'react';
import type { MatchMapStats } from '../types/stats';
import type { StatsProvider } from '../providers/StatsProvider';

export interface UseMatchMapStatsResult {
  stats: MatchMapStats | null;
  error: string | null;
  isLoading: boolean;
}

interface Loaded {
  matchId: string;
  stats: MatchMapStats | null;
  error: string | null;
}

export function useMatchMapStats(
  provider: StatsProvider,
  matchId: string | null,
): UseMatchMapStatsResult {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    if (!matchId) return;
    const id = matchId;
    let cancelled = false;

    void (async () => {
      try {
        const next = await provider.getMatchMapStats(id);
        if (cancelled) return;
        setLoaded({
          matchId: id,
          stats: next,
          error: next ? null : 'Нет статистики по картам для этого матча',
        });
      } catch (err: unknown) {
        if (cancelled) return;
        setLoaded({
          matchId: id,
          stats: null,
          error: err instanceof Error ? err.message : 'Ошибка загрузки статистики',
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [provider, matchId]);

  if (!matchId) {
    return { stats: null, error: null, isLoading: false };
  }

  const ready = loaded?.matchId === matchId;
  return {
    stats: ready ? loaded.stats : null,
    error: ready ? loaded.error : null,
    isLoading: !ready,
  };
}
