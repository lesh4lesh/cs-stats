import type {
  MatchMapStats,
  PlayerMapForm,
  PlayerRef,
  ScheduledMatch,
  TeamMapForm,
  TeamRef,
} from '../src/types/stats.ts';
import { DEFAULT_MAP_POOL } from './mapPool.ts';

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seeded(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Known rosters for demo catalog enrichment (English nicknames). */
const KNOWN_ROSTERS: Record<string, string[]> = {
  navi: ['b1t', 'jL', 'AleksiB', 'iM', 'makazze'],
  'natus vincere': ['b1t', 'jL', 'AleksiB', 'iM', 'makazze'],
  vitality: ['ZywOo', 'apEX', 'flameZ', 'mezii', 'ropz'],
  'team vitality': ['ZywOo', 'apEX', 'flameZ', 'mezii', 'ropz'],
  g2: ['huNter-', 'm0NESY', 'malbsMd', 'HeavyGod', 'Snax'],
  spirit: ['donk', 'sh1ro', 'magixx', 'zont1x', 'chopper'],
  'team spirit': ['donk', 'sh1ro', 'magixx', 'zont1x', 'chopper'],
  mongolz: ['bLitz', 'Techno4K', '910', 'mzinho', 'sensoY'],
  'the mongolz': ['bLitz', 'Techno4K', '910', 'mzinho', 'sensoY'],
  '100 thieves': ['Jimpphat', 'torzsi', 'siuhy', 'xertioN', 'nicoodoz'],
  '100t': ['Jimpphat', 'torzsi', 'siuhy', 'xertioN', 'nicoodoz'],
  flyquest: ['dexter', 'INS', 'Vexite', 'regali', 'nettik'],
  faze: ['karrigan', 'rain', 'broky', 'frozen', 'EliGE'],
  'faze clan': ['karrigan', 'rain', 'broky', 'frozen', 'EliGE'],
  mouz: ['Brollan', 'xertioN', 'torzsi', 'Jimpphat', 'siuhy'],
  astralis: ['device', 'Staehr', 'jabbi', 'stavn', 'cadiaN'],
  heroic: ['TeSeS', 'sjuush', 'NertZ', 'degster', 'kyxsan'],
  big: ['tabseN', 'syrsoN', 'JDC', 'Krimbo', 'hyped'],
  b8: ['npl', 'alex666', 'headtr1ck', 'kensizor', 'esenthial'],
};

function rosterFor(team: TeamRef): PlayerRef[] {
  const key = team.name.toLowerCase();
  const shortKey = team.shortName.toLowerCase();
  const names =
    KNOWN_ROSTERS[key] ??
    KNOWN_ROSTERS[shortKey] ??
    Array.from({ length: 5 }, (_, i) => {
      const base = team.shortName.replace(/\W+/g, '') || 'p';
      return `${base}${i + 1}`;
    });

  return names.map((name, i) => ({
    id: `${team.id}-p${i}`,
    name,
    teamId: team.id,
  }));
}

function teamFormForMap(team: TeamRef, mapName: string): TeamMapForm {
  const rnd = seeded(hash(`${team.id}:${mapName}:team`));
  const mapsPlayed = 8 + Math.floor(rnd() * 18);
  const winRate = round1(38 + rnd() * 34);
  const wins = Math.round((mapsPlayed * winRate) / 100);
  const losses = mapsPlayed - wins;
  const avgRoundsFor = round1(11.5 + rnd() * 4);
  const avgRoundsAgainst = round1(10.5 + rnd() * 4);
  return {
    mapName,
    mapsPlayed,
    wins,
    losses,
    winRate,
    avgRoundsFor,
    avgRoundsAgainst,
  };
}

function playerFormForMap(player: PlayerRef, mapName: string): PlayerMapForm {
  const rnd = seeded(hash(`${player.id}:${mapName}:player`));
  const mapsPlayed = 6 + Math.floor(rnd() * 16);
  const kills = Math.round((14 + rnd() * 10) * mapsPlayed);
  const deaths = Math.round((13 + rnd() * 8) * mapsPlayed);
  return {
    player,
    mapName,
    mapsPlayed,
    kills,
    deaths,
    adr: round1(68 + rnd() * 28),
    rating: round1(0.85 + rnd() * 0.55),
    hsPercent: round1(38 + rnd() * 28),
    awpKillsPerMap: round1(rnd() * 4.5),
    openingFragsPerMap: round1(0.4 + rnd() * 1.8),
  };
}

export function buildMatchMapStats(match: ScheduledMatch): MatchMapStats {
  const mapPool = [...DEFAULT_MAP_POOL];
  const [t1, t2] = match.teams;
  const roster1 = rosterFor(t1);
  const roster2 = rosterFor(t2);

  const teamMapForm: [TeamMapForm[], TeamMapForm[]] = [
    mapPool.map((m) => teamFormForMap(t1, m)),
    mapPool.map((m) => teamFormForMap(t2, m)),
  ];

  const playerMapForm: [PlayerMapForm[], PlayerMapForm[]] = [
    roster1.flatMap((p) => mapPool.map((m) => playerFormForMap(p, m))),
    roster2.flatMap((p) => mapPool.map((m) => playerFormForMap(p, m))),
  ];

  const known =
    Boolean(KNOWN_ROSTERS[t1.name.toLowerCase()] ?? KNOWN_ROSTERS[t1.shortName.toLowerCase()]) &&
    Boolean(KNOWN_ROSTERS[t2.name.toLowerCase()] ?? KNOWN_ROSTERS[t2.shortName.toLowerCase()]);

  return {
    matchId: match.id,
    mapPool,
    teams: match.teams,
    teamMapForm,
    playerMapForm,
    updatedAt: new Date().toISOString(),
    statsSource: known ? 'catalog' : 'mock',
  };
}

/** Soften extreme pairs so both teams look competitive in the UI. */
export function normalizePairForm(forms: [TeamMapForm[], TeamMapForm[]]): [TeamMapForm[], TeamMapForm[]] {
  const [a, b] = forms;
  return [
    a.map((row, i) => {
      const other = b[i];
      if (!other) return row;
      const mid = (row.winRate + (100 - other.winRate)) / 2;
      const winRate = round1(clamp(mid, 35, 65));
      const wins = Math.round((row.mapsPlayed * winRate) / 100);
      return { ...row, winRate, wins, losses: row.mapsPlayed - wins };
    }),
    b.map((row, i) => {
      const other = a[i];
      if (!other) return row;
      const mid = (row.winRate + (100 - other.winRate)) / 2;
      const winRate = round1(clamp(mid, 35, 65));
      const wins = Math.round((row.mapsPlayed * winRate) / 100);
      return { ...row, winRate, wins, losses: row.mapsPlayed - wins };
    }),
  ];
}
