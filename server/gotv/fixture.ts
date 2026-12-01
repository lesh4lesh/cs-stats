import type { GotvIngestSession } from './session.ts';

/**
 * Scripted GOTV-shaped event pump for local demos when no live relay is available.
 * Not an official API — exercises the same aggregator as real parseHttpBroadcast.
 */
export async function runFixturePump(
  session: GotvIngestSession,
  opts: { intervalMs?: number; signal?: AbortSignal } = {},
): Promise<void> {
  const intervalMs = opts.intervalMs ?? 2000;
  const events = buildFixtureScript();

  session.pumpFixtureKill({
    mapName: 'de_inferno',
    team1Name: 'Natus Vincere',
    team2Name: 'Team Vitality',
    ctScore: 0,
    tScore: 0,
    roundStart: true,
  });

  for (const step of events) {
    if (opts.signal?.aborted) return;
    await sleep(intervalMs, opts.signal);
    if (opts.signal?.aborted) return;
    session.pumpFixtureKill(step);
  }

  session.aggregator.markFinished('CT');
  session.pumpFixtureKill({
    ctScore: 13,
    tScore: 9,
  });
}

function buildFixtureScript() {
  return [
    {
      roundStart: true,
      attackerId: 'b1t',
      attackerName: 'b1t',
      attackerSide: 'CT' as const,
      weapon: 'usp_silencer',
      headshot: true,
      ctScore: 1,
      tScore: 0,
    },
    {
      attackerId: 'zywoo',
      attackerName: 'ZywOo',
      attackerSide: 'T' as const,
      weapon: 'awp',
      headshot: true,
      ctScore: 1,
      tScore: 0,
    },
    {
      roundStart: true,
      attackerId: 'jL',
      attackerName: 'jL',
      attackerSide: 'CT' as const,
      weapon: 'hegrenade',
      ctScore: 2,
      tScore: 0,
    },
    {
      attackerId: 'flamez',
      attackerName: 'flameZ',
      attackerSide: 'T' as const,
      weapon: 'molotov',
      ctScore: 2,
      tScore: 1,
    },
    {
      roundStart: true,
      attackerId: 'iM',
      attackerName: 'iM',
      attackerSide: 'CT' as const,
      weapon: 'm4a1',
      headshot: true,
      ctScore: 3,
      tScore: 1,
    },
    {
      attackerId: 'ropz',
      attackerName: 'ropz',
      attackerSide: 'T' as const,
      weapon: 'incgrenade',
      ctScore: 3,
      tScore: 2,
    },
    {
      roundStart: true,
      attackerId: 'zywoo',
      attackerName: 'ZywOo',
      attackerSide: 'T' as const,
      weapon: 'awp',
      ctScore: 3,
      tScore: 3,
    },
    {
      roundStart: true,
      attackerId: 'makazze',
      attackerName: 'makazze',
      attackerSide: 'CT' as const,
      weapon: 'hegrenade',
      headshot: false,
      ctScore: 4,
      tScore: 3,
    },
    {
      attackerId: 'b1t',
      attackerName: 'b1t',
      attackerSide: 'CT' as const,
      weapon: 'ak47',
      headshot: true,
      ctScore: 5,
      tScore: 3,
    },
    {
      roundStart: true,
      attackerId: 'aleksib',
      attackerName: 'AleksiB',
      attackerSide: 'CT' as const,
      weapon: 'inferno',
      ctScore: 6,
      tScore: 3,
    },
  ];
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('aborted'));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new Error('aborted'));
      },
      { once: true },
    );
  });
}
