import type { StatsProvider } from './StatsProvider';
import { MockStatsProvider } from './MockStatsProvider';
import { GotvStatsProvider } from './GotvStatsProvider';
import { StaticBoardProvider } from './StaticBoardProvider';
import { readClientStatsEnv } from './env';

export type { StatsProvider } from './StatsProvider';
export { MockStatsProvider } from './MockStatsProvider';
export { GotvStatsProvider } from './GotvStatsProvider';
export type { GotvMatchMeta } from './GotvStatsProvider';
export { readClientStatsEnv } from './env';

export type ActiveProviderKind = 'mock' | 'gotv' | 'static';

export interface CreatedStatsProvider {
  provider: StatsProvider;
  kind: ActiveProviderKind;
  gotv?: GotvStatsProvider;
}

/**
 * App-wide provider factory.
 * - mock: always MockStatsProvider
 * - gotv: GotvStatsProvider against VITE_GOTV_API_BASE
 * - auto: local API (real BO3 board, or GOTV when that worker is configured)
 * - static: board.json published next to the site (GitHub Pages)
 */
export function createStatsProvider(): CreatedStatsProvider {
  const env = readClientStatsEnv();
  if (env.mode === 'static') {
    return { provider: new StaticBoardProvider(), kind: 'static' };
  }
  const useGotv = env.mode === 'gotv' || env.mode === 'auto';

  if (useGotv) {
    const gotv = new GotvStatsProvider(env.gotvApiBase);
    return { provider: gotv, kind: 'gotv', gotv };
  }

  return { provider: new MockStatsProvider(), kind: 'mock' };
}
