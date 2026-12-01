import type { ScheduledMatch, TeamRef } from '../../src/types/stats.ts';

const LP_API =
  'https://liquipedia.net/counterstrike/api.php?action=parse&page=Liquipedia:Matches&format=json&prop=text';
const LP_UA = 'CSSTATS-MVP/0.1 (personal schedule board; local-dev)';
const WINDOW_HOURS_PAST_LIVE = 5;
const WINDOW_DAYS_AHEAD = 2;

export interface LiquipediaFetchResult {
  matches: ScheduledMatch[];
  attribution: string;
  fetchedAt: string;
  windowStart: string;
  windowEnd: string;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

function decodeEntities(s: string): string {
  return s
    .replace(/&#95;/g, '_')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function stripTags(s: string): string {
  return decodeEntities(s.replace(/<[^>]+>/g, '')).trim();
}

function teamFromChunk(name: string, shortName: string): TeamRef {
  const id = slugify(name || shortName) || 'team';
  return {
    id,
    name: name || shortName,
    shortName: shortName || name.slice(0, 5).toUpperCase(),
  };
}

function parseBestOf(label: string): number {
  const m = label.match(/Bo(\d+)/i);
  return m ? Number(m[1]) : 3;
}

function cardChunks(html: string): string[] {
  const starts: number[] = [];
  const re = /<div class="match-ticker-card"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) starts.push(m.index);
  const out: string[] = [];
  for (let i = 0; i < starts.length; i += 1) {
    const a = starts[i]!;
    const b = starts[i + 1] ?? Math.min(html.length, a + 8000);
    out.push(html.slice(a, b));
  }
  return out;
}

function parseCard(chunk: string, nowMs: number): ScheduledMatch | null {
  const tsMatch = chunk.match(/data-match-timestamp="(\d+)"/);
  if (!tsMatch) return null;
  const startsAtSec = Number(tsMatch[1]);
  const startsAt = new Date(startsAtSec * 1000);

  const shorts = [...chunk.matchAll(/<div class="team-shortname">([^<]+)<\/div>/g)].map((x) =>
    stripTags(x[1]!),
  );
  const names = [...chunk.matchAll(/<div class="team-name">([^<]+)<\/div>/g)].map((x) =>
    stripTags(x[1]!),
  );
  if (shorts.length < 2 && names.length < 2) return null;

  const team1 = teamFromChunk(names[0] ?? shorts[0] ?? 'TBD', shorts[0] ?? names[0] ?? 'TBD');
  const team2 = teamFromChunk(names[1] ?? shorts[1] ?? 'TBD', shorts[1] ?? names[1] ?? 'TBD');

  const scoreRaw = [
    ...chunk.matchAll(
      /class="match-ticker-card(?:__|&#95;&#95;)opponent-score">(.*?)<\/div>/g,
    ),
  ].map((x) => stripTags(x[1]!));
  const scoreNums = scoreRaw.map((s) => (s === '' || Number.isNaN(Number(s)) ? null : Number(s)));
  const hasSeries = scoreNums.length >= 2 && scoreNums[0] !== null && scoreNums[1] !== null;

  const headerDiv = chunk.match(
    /match-ticker-card(?:__|&#95;&#95;)header">[\s\S]*?<div>([\s\S]*?)<\/div>/,
  );
  const roundLabel = headerDiv ? stripTags(headerDiv[1]!) : null;

  const eventMatch = chunk.match(
    /match-ticker-card-tournament[^>]*>[\s\S]*?title="([^"]+)"/,
  );
  let eventName = 'Liquipedia match';
  let sourceUrl: string | null = null;
  if (eventMatch) {
    const title = decodeEntities(eventMatch[1]!);
    const page = title.split('#')[0] ?? title;
    eventName = page.replace(/\//g, ' ').replace(/\s+/g, ' ').trim();
    sourceUrl = `https://liquipedia.net/counterstrike/${encodeURI(page.replace(/ /g, '_'))}`;
  }

  const windowStart = nowMs - WINDOW_HOURS_PAST_LIVE * 3600_000;
  const windowEnd = nowMs + WINDOW_DAYS_AHEAD * 24 * 3600_000;
  const startMs = startsAt.getTime();

  let status: ScheduledMatch['status'] = 'upcoming';
  if (hasSeries) {
    status = 'live';
  } else if (startMs <= nowMs && startMs >= windowStart) {
    // Started recently without a published series score yet — treat as live/ongoing window.
    status = 'live';
  }

  if (status === 'upcoming' && (startMs < nowMs || startMs > windowEnd)) return null;
  if (status === 'live' && startMs < windowStart) return null;
  if (status === 'live' && startMs > windowEnd) return null;

  const id = `lp-${startsAtSec}-${team1.id}-${team2.id}`;

  return {
    id,
    eventName,
    status,
    startsAt: startsAt.toISOString(),
    bestOf: parseBestOf(roundLabel ?? ''),
    roundLabel,
    teams: [team1, team2],
    seriesScore: hasSeries
      ? { team1: scoreNums[0] as number, team2: scoreNums[1] as number }
      : null,
    sourceUrl,
  };
}

export function parseLiquipediaMatchesHtml(html: string, now = new Date()): ScheduledMatch[] {
  const nowMs = now.getTime();
  const matches: ScheduledMatch[] = [];
  const seen = new Set<string>();
  for (const chunk of cardChunks(html)) {
    const match = parseCard(chunk, nowMs);
    if (!match || seen.has(match.id)) continue;
    seen.add(match.id);
    matches.push(match);
  }
  matches.sort((a, b) => {
    if (a.status !== b.status) return a.status === 'live' ? -1 : 1;
    return new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime();
  });
  return matches;
}

export async function fetchLiquipediaSchedule(now = new Date()): Promise<LiquipediaFetchResult> {
  const res = await fetch(LP_API, {
    headers: {
      'User-Agent': LP_UA,
      Accept: 'application/json',
      'Accept-Encoding': 'gzip',
    },
  });
  if (!res.ok) {
    throw new Error(`Liquipedia API HTTP ${res.status}`);
  }
  const body = (await res.json()) as { parse?: { text?: { '*': string } } };
  const html = body.parse?.text?.['*'];
  if (!html) throw new Error('Liquipedia parse payload missing text');

  const windowStart = new Date(now.getTime() - WINDOW_HOURS_PAST_LIVE * 3600_000);
  const windowEnd = new Date(now.getTime() + WINDOW_DAYS_AHEAD * 24 * 3600_000);

  return {
    matches: parseLiquipediaMatchesHtml(html, now),
    attribution: 'Schedule: Liquipedia (CC BY-SA 3.0). Map form: local catalog / seeded mock.',
    fetchedAt: now.toISOString(),
    windowStart: windowStart.toISOString(),
    windowEnd: windowEnd.toISOString(),
  };
}
