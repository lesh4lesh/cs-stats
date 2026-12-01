import type { StatsProvider } from './StatsProvider';
import { MockStatsProvider } from './MockStatsProvider';

export type { StatsProvider } from './StatsProvider';
export { MockStatsProvider } from './MockStatsProvider';

/**
 * App-wide provider factory. Replace the mock with a real adapter here
 * once the live feed source is chosen.
 */
export function createStatsProvider(): StatsProvider {
  return new MockStatsProvider();
}
