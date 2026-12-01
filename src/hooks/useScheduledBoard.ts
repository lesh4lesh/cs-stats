import { useEffect, useMemo, useState } from 'react';
import type { LiveMatch } from '../types/stats';
import type { StatsProvider } from '../providers/StatsProvider';
import { compareScheduled, isInNextHourWindow } from '../schedule';

const REFRESH_MS = 60_000;
const CLOCK_MS = 30_000;

export interface ScheduledBoard {
  matches: LiveMatch[];
  error: string | null;
  isLoading: boolean;
  now: number;
}

export function useScheduledBoard(provider: StatsProvider): ScheduledBoard {
  const [matches, setMatches] = useState<LiveMatch[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const list = await provider.listMatches();
        const ids = list
          .filter((item) => isInNextHourWindow(item, Date.now()))
          .sort(compareScheduled)
          .map((item) => item.id);
        const full = await Promise.all(ids.map((id) => provider.getLiveMatch(id)));
        if (cancelled) return;
        const loaded = full.filter((match): match is LiveMatch => match !== null);
        setMatches(
          loaded.filter((match) => isInNextHourWindow(match, Date.now())).sort(compareScheduled),
        );
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Не удалось загрузить матчи.');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();
    const refreshTimer = setInterval(() => void load(), REFRESH_MS);
    const clockTimer = setInterval(() => setNow(Date.now()), CLOCK_MS);
    return () => {
      cancelled = true;
      clearInterval(refreshTimer);
      clearInterval(clockTimer);
    };
  }, [provider]);

  const visible = useMemo(
    () => matches.filter((match) => isInNextHourWindow(match, now)).sort(compareScheduled),
    [matches, now],
  );

  return { matches: visible, error, isLoading, now };
}
