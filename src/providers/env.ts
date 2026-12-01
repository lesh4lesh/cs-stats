export type StatsProviderMode = 'auto' | 'mock' | 'api' | 'liquipedia';

export interface ClientStatsEnv {
  mode: StatsProviderMode;
  apiBase: string;
}

export function readClientStatsEnv(): ClientStatsEnv {
  const modeRaw = (import.meta.env.VITE_STATS_PROVIDER as string | undefined)?.toLowerCase();
  const mode: StatsProviderMode =
    modeRaw === 'mock' ||
    modeRaw === 'api' ||
    modeRaw === 'liquipedia' ||
    modeRaw === 'auto'
      ? modeRaw
      : 'auto';

  const apiBase = (
    (import.meta.env.VITE_SCHEDULE_API_BASE as string | undefined) ??
    (import.meta.env.VITE_GOTV_API_BASE as string | undefined) ??
    'http://127.0.0.1:8787'
  ).replace(/\/$/, '');

  return { mode, apiBase };
}
