import type { StatsProvider } from './StatsProvider';
import { MockStatsProvider } from './MockStatsProvider';
import { ApiStatsProvider } from './ApiStatsProvider';
import { readClientStatsEnv } from './env';

export type { StatsProvider } from './StatsProvider';
export { MockStatsProvider } from './MockStatsProvider';
export { ApiStatsProvider } from './ApiStatsProvider';
export { readClientStatsEnv } from './env';

export type ActiveProviderKind = 'mock' | 'api';

export interface CreatedStatsProvider {
  provider: StatsProvider;
  kind: ActiveProviderKind;
}

/**
 * App-wide provider factory.
 * - mock: always MockStatsProvider (no API)
 * - api / liquipedia: ApiStatsProvider against schedule worker
 * - auto: api when VITE_STATS_PROVIDER is api/liquipedia or VITE_SCHEDULE_API_BASE is set;
 *         otherwise mock (safe default)
 */
export function createStatsProvider(): CreatedStatsProvider {
  const env = readClientStatsEnv();
  const explicitApiBase = Boolean(
    import.meta.env.VITE_SCHEDULE_API_BASE || import.meta.env.VITE_GOTV_API_BASE,
  );
  const useApi =
    env.mode === 'api' ||
    env.mode === 'liquipedia' ||
    (env.mode === 'auto' && explicitApiBase);

  if (useApi) {
    return { provider: new ApiStatsProvider(env.apiBase), kind: 'api' };
  }

  return { provider: new MockStatsProvider(), kind: 'mock' };
}
