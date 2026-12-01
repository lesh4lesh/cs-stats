export type StatsProviderMode = 'auto' | 'mock' | 'gotv' | 'static';

export interface ClientStatsEnv {
  mode: StatsProviderMode;
  gotvApiBase: string;
}

export function readClientStatsEnv(): ClientStatsEnv {
  const modeRaw = (import.meta.env.VITE_STATS_PROVIDER as string | undefined)?.toLowerCase();
  const mode: StatsProviderMode =
    modeRaw === 'mock' || modeRaw === 'gotv' || modeRaw === 'auto' || modeRaw === 'static'
      ? modeRaw
      : 'auto';

  const gotvApiBase = (
    (import.meta.env.VITE_GOTV_API_BASE as string | undefined) ?? 'http://127.0.0.1:8787'
  ).replace(/\/$/, '');

  return { mode, gotvApiBase };
}
