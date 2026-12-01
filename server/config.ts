import { createHash } from 'node:crypto';

function env(name: string, fallback = ''): string {
  return (process.env[name] ?? fallback).trim();
}

function parseList(raw: string): string[] {
  return raw
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export interface ServerConfig {
  port: number;
  eventName: string;
  delayHintSec: number;
  relayUrls: string[];
  demoPath: string | null;
  /** When true (default if no relay/demo), run scripted GOTV-shaped fixture. */
  useFixture: boolean;
  corsOrigin: string;
}

export function loadServerConfig(): ServerConfig {
  const relayUrls = [
    ...parseList(env('GOTV_RELAY_URLS')),
    ...parseList(env('GOTV_RELAY_URL')),
  ];
  const demoPath = env('GOTV_DEMO_PATH') || null;
  const fixtureFlag = env('GOTV_FIXTURE').toLowerCase();
  const useFixture =
    fixtureFlag === '1' ||
    fixtureFlag === 'true' ||
    (fixtureFlag === '' && relayUrls.length === 0 && !demoPath);

  return {
    port: Number(env('GOTV_API_PORT', '8787')) || 8787,
    eventName: env('GOTV_EVENT_NAME', 'GOTV Live'),
    delayHintSec: Number(env('GOTV_TV_DELAY_HINT_SEC', '105')) || 105,
    relayUrls,
    demoPath,
    useFixture,
    corsOrigin: env('GOTV_CORS_ORIGIN', '*'),
  };
}

export function matchIdForRelay(url: string): string {
  const hash = createHash('sha1').update(url).digest('hex').slice(0, 10);
  return `gotv-${hash}`;
}
