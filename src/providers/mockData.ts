import type {
  LiveMatch,
  MapStats,
  PlayerMapStats,
  PlayerSideStats,
  Side,
  TeamMapStats,
  TeamRef,
} from '../types/stats';

const teamNavi: TeamRef = { id: 'navi', name: 'Natus Vincere', shortName: 'NAVI' };
const teamVitality: TeamRef = { id: 'vitality', name: 'Team Vitality', shortName: 'VIT' };

const naviRoster = [
  { id: 'b1t', name: 'b1t', teamId: 'navi' },
  { id: 'jL', name: 'jL', teamId: 'navi' },
  { id: 'aleksib', name: 'AleksiB', teamId: 'navi' },
  { id: 'im', name: 'iM', teamId: 'navi' },
  { id: 'makazze', name: 'makazze', teamId: 'navi' },
] as const;

const vitalityRoster = [
  { id: 'zywoo', name: 'ZywOo', teamId: 'vitality' },
  { id: 'apeks', name: 'apEX', teamId: 'vitality' },
  { id: 'flamez', name: 'flameZ', teamId: 'vitality' },
  { id: 'mezii', name: 'mezii', teamId: 'vitality' },
  { id: 'ropz', name: 'ropz', teamId: 'vitality' },
] as const;

function sideStats(
  kills: number,
  awpKills: number,
  headshots: number,
  openingFrags: number,
): PlayerSideStats {
  return { kills, awpKills, headshots, openingFrags };
}

function averageTeamTotals(players: PlayerMapStats[], teamId: string, side: Side): number {
  const rows = players.filter((p) => p.player.teamId === teamId);
  if (rows.length === 0) return 0;
  const sum = rows.reduce((acc, p) => {
    const s = p.bySide[side];
    return acc + s.kills + s.headshots + s.openingFrags;
  }, 0);
  return Math.round((sum / rows.length) * 10) / 10;
}

function teamSide(
  players: PlayerMapStats[],
  team: TeamRef,
  side: Side,
  outcome: TeamMapStats['bySide']['CT']['outcome'],
  he: number,
  fire: number,
): TeamMapStats['bySide']['CT'] {
  return {
    outcome,
    averageTeamTotals: averageTeamTotals(players, team.id, side),
    heGrenadeKills: he,
    fireGrenadeKills: fire,
  };
}

function buildMiragePlayers(): PlayerMapStats[] {
  return [
    {
      player: naviRoster[0],
      bySide: { CT: sideStats(8, 0, 4, 2), T: sideStats(6, 0, 3, 1) },
    },
    {
      player: naviRoster[1],
      bySide: { CT: sideStats(5, 0, 2, 1), T: sideStats(9, 1, 5, 3) },
    },
    {
      player: naviRoster[2],
      bySide: { CT: sideStats(3, 0, 1, 0), T: sideStats(4, 0, 1, 1) },
    },
    {
      player: naviRoster[3],
      bySide: { CT: sideStats(7, 2, 3, 2), T: sideStats(5, 1, 2, 0) },
    },
    {
      player: naviRoster[4],
      bySide: { CT: sideStats(4, 0, 2, 1), T: sideStats(3, 0, 1, 1) },
    },
    {
      player: vitalityRoster[0],
      bySide: { CT: sideStats(11, 6, 5, 3), T: sideStats(7, 4, 3, 2) },
    },
    {
      player: vitalityRoster[1],
      bySide: { CT: sideStats(2, 0, 0, 0), T: sideStats(3, 0, 1, 1) },
    },
    {
      player: vitalityRoster[2],
      bySide: { CT: sideStats(6, 0, 3, 1), T: sideStats(8, 0, 4, 2) },
    },
    {
      player: vitalityRoster[3],
      bySide: { CT: sideStats(5, 0, 2, 1), T: sideStats(4, 0, 2, 0) },
    },
    {
      player: vitalityRoster[4],
      bySide: { CT: sideStats(7, 1, 4, 2), T: sideStats(6, 0, 3, 1) },
    },
  ];
}

function buildInfernoPlayers(): PlayerMapStats[] {
  return [
    {
      player: naviRoster[0],
      bySide: { CT: sideStats(4, 0, 2, 1), T: sideStats(0, 0, 0, 0) },
    },
    {
      player: naviRoster[1],
      bySide: { CT: sideStats(3, 0, 1, 0), T: sideStats(0, 0, 0, 0) },
    },
    {
      player: naviRoster[2],
      bySide: { CT: sideStats(1, 0, 0, 0), T: sideStats(0, 0, 0, 0) },
    },
    {
      player: naviRoster[3],
      bySide: { CT: sideStats(5, 1, 2, 2), T: sideStats(0, 0, 0, 0) },
    },
    {
      player: naviRoster[4],
      bySide: { CT: sideStats(2, 0, 1, 0), T: sideStats(0, 0, 0, 0) },
    },
    {
      player: vitalityRoster[0],
      bySide: { CT: sideStats(0, 0, 0, 0), T: sideStats(6, 3, 2, 2) },
    },
    {
      player: vitalityRoster[1],
      bySide: { CT: sideStats(0, 0, 0, 0), T: sideStats(1, 0, 0, 0) },
    },
    {
      player: vitalityRoster[2],
      bySide: { CT: sideStats(0, 0, 0, 0), T: sideStats(4, 0, 2, 1) },
    },
    {
      player: vitalityRoster[3],
      bySide: { CT: sideStats(0, 0, 0, 0), T: sideStats(2, 0, 1, 0) },
    },
    {
      player: vitalityRoster[4],
      bySide: { CT: sideStats(0, 0, 0, 0), T: sideStats(3, 0, 1, 1) },
    },
  ];
}

function wrapMap(
  mapId: string,
  mapName: string,
  score: { team1: number; team2: number },
  status: MapStats['status'],
  players: PlayerMapStats[],
  grenades: {
    t1: { CT: [number, number]; T: [number, number] };
    t2: { CT: [number, number]; T: [number, number] };
  },
  outcomes: {
    t1: { CT: TeamMapStats['bySide']['CT']['outcome']; T: TeamMapStats['bySide']['CT']['outcome'] };
    t2: { CT: TeamMapStats['bySide']['CT']['outcome']; T: TeamMapStats['bySide']['CT']['outcome'] };
  },
  teams: [TeamRef, TeamRef] = [teamNavi, teamVitality],
): MapStats {
  const [teamA, teamB] = teams;
  const team1: TeamMapStats = {
    team: teamA,
    bySide: {
      CT: teamSide(players, teamA, 'CT', outcomes.t1.CT, grenades.t1.CT[0], grenades.t1.CT[1]),
      T: teamSide(players, teamA, 'T', outcomes.t1.T, grenades.t1.T[0], grenades.t1.T[1]),
    },
  };
  const team2: TeamMapStats = {
    team: teamB,
    bySide: {
      CT: teamSide(players, teamB, 'CT', outcomes.t2.CT, grenades.t2.CT[0], grenades.t2.CT[1]),
      T: teamSide(players, teamB, 'T', outcomes.t2.T, grenades.t2.T[0], grenades.t2.T[1]),
    },
  };

  return {
    mapId,
    mapName,
    score,
    status,
    teamStats: [team1, team2],
    playerStats: players,
  };
}

export function createInitialLiveMatch(): LiveMatch {
  const miragePlayers = buildMiragePlayers();
  const infernoPlayers = buildInfernoPlayers();

  const mirage = wrapMap(
    'mirage',
    'Mirage',
    { team1: 13, team2: 11 },
    'finished',
    miragePlayers,
    {
      t1: { CT: [2, 1], T: [1, 2] },
      t2: { CT: [1, 0], T: [3, 2] },
    },
    {
      t1: { CT: 'win', T: 'win' },
      t2: { CT: 'loss', T: 'loss' },
    },
  );

  const inferno = wrapMap(
    'inferno',
    'Inferno',
    { team1: 5, team2: 4 },
    'live',
    infernoPlayers,
    {
      t1: { CT: [1, 0], T: [0, 0] },
      t2: { CT: [0, 0], T: [1, 1] },
    },
    {
      t1: { CT: 'in_progress', T: 'in_progress' },
      t2: { CT: 'in_progress', T: 'in_progress' },
    },
  );

  return {
    id: 'match-demo-001',
    eventName: 'BLAST Premier Demo',
    status: 'live',
    startsAt: minutesFromNow(-25),
    updatedAt: new Date().toISOString(),
    teams: [teamNavi, teamVitality],
    seriesScore: { team1: 1, team2: 0 },
    currentMapId: 'inferno',
    maps: [mirage, inferno],
  };
}

function minutesFromNow(minutes: number): string {
  return new Date(Date.now() + minutes * 60_000).toISOString();
}

function killsToPlayers(
  roster: readonly { id: string; name: string; teamId: string }[],
  ctKills: number[],
  tKills: number[],
): PlayerMapStats[] {
  return roster.map((player, index) => {
    const ct = ctKills[index] ?? 0;
    const t = tKills[index] ?? 0;
    return {
      player,
      bySide: {
        CT: sideStats(ct, index === 1 ? Math.min(ct, 3) : 0, Math.floor(ct / 2), index % 4 === 0 ? 1 : 0),
        T: sideStats(t, index === 0 ? Math.min(t, 2) : 0, Math.floor(t / 2), index % 4 === 1 ? 1 : 0),
      },
    };
  });
}

const teamSpirit: TeamRef = { id: 'spirit', name: 'Team Spirit', shortName: 'TS' };
const teamG2: TeamRef = { id: 'g2', name: 'G2 Esports', shortName: 'G2' };
const teamFaze: TeamRef = { id: 'faze', name: 'FaZe Clan', shortName: 'FAZE' };
const teamMouz: TeamRef = { id: 'mouz', name: 'MOUZ', shortName: 'MOUZ' };
const teamLiquid: TeamRef = { id: 'liquid', name: 'Team Liquid', shortName: 'TL' };
const teamHeroic: TeamRef = { id: 'heroic', name: 'Heroic', shortName: 'HERO' };
const teamAstralis: TeamRef = { id: 'astralis', name: 'Astralis', shortName: 'AST' };
const teamEnce: TeamRef = { id: 'ence', name: 'ENCE', shortName: 'ENCE' };
const teamCloud9: TeamRef = { id: 'cloud9', name: 'Cloud9', shortName: 'C9' };
const teamMonte: TeamRef = { id: 'monte', name: 'Monte', shortName: 'MNT' };

const spiritRoster = [
  { id: 'donk', name: 'donk', teamId: 'spirit' },
  { id: 'sh1ro', name: 'sh1ro', teamId: 'spirit' },
  { id: 'zont1x', name: 'zont1x', teamId: 'spirit' },
  { id: 'magixx', name: 'magixx', teamId: 'spirit' },
  { id: 'chopper', name: 'chopper', teamId: 'spirit' },
] as const;

const g2Roster = [
  { id: 'm0nesy', name: 'm0NESY', teamId: 'g2' },
  { id: 'niko', name: 'NiKo', teamId: 'g2' },
  { id: 'hunter', name: 'huNter-', teamId: 'g2' },
  { id: 'malbs', name: 'malbsMd', teamId: 'g2' },
  { id: 'snax', name: 'Snax', teamId: 'g2' },
] as const;

function createHalftimeMatch(): LiveMatch {
  const teams: [TeamRef, TeamRef] = [teamSpirit, teamG2];
  const players = [
    ...killsToPlayers(spiritRoster, [7, 4, 3, 5, 2], [2, 1, 2, 1, 1]),
    ...killsToPlayers(g2Roster, [3, 6, 2, 2, 1], [5, 4, 3, 2, 2]),
  ];
  const nuke = wrapMap(
    'nuke',
    'Nuke',
    { team1: 12, team2: 10 },
    'halftime',
    players,
    {
      t1: { CT: [1, 1], T: [0, 1] },
      t2: { CT: [0, 0], T: [2, 1] },
    },
    {
      t1: { CT: 'in_progress', T: 'in_progress' },
      t2: { CT: 'in_progress', T: 'in_progress' },
    },
    teams,
  );

  return {
    id: 'match-spirit-g2',
    eventName: 'PGL Demo',
    status: 'halftime',
    startsAt: minutesFromNow(-70),
    updatedAt: new Date().toISOString(),
    teams,
    seriesScore: { team1: 0, team2: 0 },
    currentMapId: 'nuke',
    maps: [nuke],
  };
}

function createScheduledMatch(
  id: string,
  eventName: string,
  teams: [TeamRef, TeamRef],
  minutes: number,
): LiveMatch {
  return {
    id,
    eventName,
    status: 'upcoming',
    startsAt: minutesFromNow(minutes),
    updatedAt: new Date().toISOString(),
    teams,
    seriesScore: { team1: 0, team2: 0 },
    currentMapId: null,
    maps: [],
  };
}

function createFinishedMatch(): LiveMatch {
  return {
    id: 'match-cloud9-monte',
    eventName: 'Closed Qualifier',
    status: 'finished',
    startsAt: minutesFromNow(-240),
    updatedAt: new Date().toISOString(),
    teams: [teamCloud9, teamMonte],
    seriesScore: { team1: 2, team2: 1 },
    currentMapId: null,
    maps: [],
  };
}

/** Ongoing matches plus a wider schedule. The UI keeps only now + the next hour. */
export function createMockCatalog(): LiveMatch[] {
  return [
    createInitialLiveMatch(),
    createHalftimeMatch(),
    createScheduledMatch('match-faze-mouz', 'IEM Demo', [teamFaze, teamMouz], 20),
    createScheduledMatch('match-liquid-heroic', 'BLAST Showdown', [teamLiquid, teamHeroic], 50),
    createScheduledMatch('match-astralis-ence', 'ESL Night', [teamAstralis, teamEnce], 140),
    createFinishedMatch(),
  ];
}
