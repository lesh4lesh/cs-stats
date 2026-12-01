import type { ScheduledMatch, TeamRef } from '../src/types/stats.ts';

function team(id: string, name: string, shortName: string): TeamRef {
  return { id, name, shortName };
}

function hoursFromNow(h: number): string {
  return new Date(Date.now() + h * 3600_000).toISOString();
}

/**
 * Deterministic-ish demo slate: at least one live match + several upcoming
 * within the next two days. Times are relative to "now" so the window always fits.
 */
export function createMockScheduleMatches(): ScheduledMatch[] {
  const navi = team('navi', 'Natus Vincere', 'NAVI');
  const mongolz = team('mongolz', 'The MongolZ', 'MongolZ');
  const vitality = team('vitality', 'Team Vitality', 'VIT');
  const g2 = team('g2', 'G2 Esports', 'G2');
  const spirit = team('spirit', 'Team Spirit', 'SPIRIT');
  const faze = team('faze', 'FaZe Clan', 'FaZe');
  const b8 = team('b8', 'B8', 'B8');
  const pure = team('pure', 'PURE', 'PURE');
  const big = team('big', 'BIG', 'BIG');
  const heroic = team('heroic', 'Heroic', 'HEROIC');
  const astralis = team('astralis', 'Astralis', 'AST');
  const mouz = team('mouz', 'MOUZ', 'MOUZ');

  return [
    {
      id: 'mock-live-001',
      eventName: 'PGL Singapore 2026 Stage 2',
      status: 'live',
      startsAt: hoursFromNow(-1.2),
      bestOf: 3,
      roundLabel: 'Round 5 · Bo3',
      teams: [mongolz, navi],
      seriesScore: { team1: 1, team2: 1 },
      sourceUrl: null,
    },
    {
      id: 'mock-live-002',
      eventName: 'BLAST Open Demo',
      status: 'live',
      startsAt: hoursFromNow(-0.4),
      bestOf: 3,
      roundLabel: 'Quarterfinal · Bo3',
      teams: [vitality, spirit],
      seriesScore: { team1: 0, team2: 0 },
      sourceUrl: null,
    },
    {
      id: 'mock-up-001',
      eventName: 'Journey Winter 2026',
      status: 'upcoming',
      startsAt: hoursFromNow(2.5),
      bestOf: 3,
      roundLabel: 'Group B · Bo3',
      teams: [b8, pure],
      seriesScore: null,
      sourceUrl: null,
    },
    {
      id: 'mock-up-002',
      eventName: 'ESL Pro League Demo',
      status: 'upcoming',
      startsAt: hoursFromNow(8),
      bestOf: 3,
      roundLabel: 'Group A · Bo3',
      teams: [g2, faze],
      seriesScore: null,
      sourceUrl: null,
    },
    {
      id: 'mock-up-003',
      eventName: 'United21 Season Demo',
      status: 'upcoming',
      startsAt: hoursFromNow(20),
      bestOf: 3,
      roundLabel: 'Playoffs · Bo3',
      teams: [big, heroic],
      seriesScore: null,
      sourceUrl: null,
    },
    {
      id: 'mock-up-004',
      eventName: 'CCT Europe Demo',
      status: 'upcoming',
      startsAt: hoursFromNow(30),
      bestOf: 3,
      roundLabel: 'Quarterfinal · Bo3',
      teams: [astralis, mouz],
      seriesScore: null,
      sourceUrl: null,
    },
    {
      id: 'mock-up-005',
      eventName: 'PGL Singapore 2026 Stage 2',
      status: 'upcoming',
      startsAt: hoursFromNow(40),
      bestOf: 3,
      roundLabel: 'Round 6 · Bo3',
      teams: [navi, vitality],
      seriesScore: null,
      sourceUrl: null,
    },
  ];
}

export function scheduleWindow(): { windowStart: string; windowEnd: string } {
  const start = new Date();
  start.setMinutes(0, 0, 0);
  const end = new Date(start.getTime() + 2 * 24 * 3600_000);
  return { windowStart: start.toISOString(), windowEnd: end.toISOString() };
}
