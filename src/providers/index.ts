import type { StatsProvider } from './StatsProvider';
import { MockStatsProvider } from './MockStatsProvider';
import { GotvStatsProvider } from './GotvStatsProvider';
import { readClientStatsEnv } from './env';

export type { StatsProvider } from './StatsProvider';
export { MockStatsProvider } from './MockStatsProvider';
export { GotvStatsProvider } from './GotvStatsProvider';
export type { GotvMatchMeta } from './GotvStatsProvider';
export { readClientStatsEnv } from './env';

export type ActiveProviderKind = 'mock' | 'gotv';

export interface CreatedStatsProvider {
  provider: StatsProvider;
  kind: ActiveProviderKind;
  gotv?: GotvStatsProvider;
}

/**
 * App-wide provider factory.
 * - mock: always MockStatsProvider
 * - gotv: GotvStatsProvider against VITE_GOTV_API_BASE
 * - auto: gotv when VITE_STATS_PROVIDER=gotv or VITE_GOTV_API_BASE is explicitly set;
 *         otherwise mock (safe default with no relay configured)
 */
export function createStatsProvider(): CreatedStatsProvider {
  const env = readClientStatsEnv();
  const explicitGotvBase = Boolean(import.meta.env.VITE_GOTV_API_BASE);
  const useGotv =
    env.mode === 'gotv' || (env.mode === 'auto' && explicitGotvBase);

  if (useGotv) {
    const gotv = new GotvStatsProvider(env.gotvApiBase);
    return { provider: gotv, kind: 'gotv', gotv };
  }

  return { provider: new MockStatsProvider(), kind: 'mock' };
}
