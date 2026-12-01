import { useEffect, useState } from 'react';
import type { LiveMatch } from '../types/stats';
import type { StatsProvider } from '../providers/StatsProvider';

export interface UseLiveMatchResult {
  match: LiveMatch | null;
  error: string | null;
  isLoading: boolean;
}

export function useLiveMatch(
  provider: StatsProvider,
  matchId: string | null,
): UseLiveMatchResult {
  const [match, setMatch] = useState<LiveMatch | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!matchId) {
      setMatch(null);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    const unsubscribe = provider.subscribeLiveMatch(
      matchId,
      (next) => {
        if (cancelled) return;
        setMatch(next);
        setIsLoading(false);
      },
      (err) => {
        if (cancelled) return;
        setError(err.message);
        setIsLoading(false);
      },
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [provider, matchId]);

  return { match, error, isLoading };
}
