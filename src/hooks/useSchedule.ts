import { useCallback, useEffect, useState } from 'react';
import type { ScheduleSnapshot } from '../types/stats';
import type { StatsProvider } from '../providers/StatsProvider';

export interface UseScheduleResult {
  schedule: ScheduleSnapshot | null;
  error: string | null;
  isLoading: boolean;
  refresh: () => void;
}

export function useSchedule(provider: StatsProvider): UseScheduleResult {
  const [schedule, setSchedule] = useState<ScheduleSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const snap = await provider.getSchedule();
        if (cancelled) return;
        setSchedule(snap);
        setError(null);
      } catch (err: unknown) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Не удалось загрузить расписание');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [provider, nonce]);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setNonce((n) => n + 1);
  }, []);

  return {
    schedule,
    error,
    isLoading,
    refresh,
  };
}
