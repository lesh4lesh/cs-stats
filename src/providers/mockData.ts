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
): MapStats {
  const team1: TeamMapStats = {
    team: teamNavi,
    bySide: {
      CT: teamSide(players, teamNavi, 'CT', outcomes.t1.CT, grenades.t1.CT[0], grenades.t1.CT[1]),
      T: teamSide(players, teamNavi, 'T', outcomes.t1.T, grenades.t1.T[0], grenades.t1.T[1]),
    },
  };
  const team2: TeamMapStats = {
    team: teamVitality,
    bySide: {
      CT: teamSide(players, teamVitality, 'CT', outcomes.t2.CT, grenades.t2.CT[0], grenades.t2.CT[1]),
      T: teamSide(players, teamVitality, 'T', outcomes.t2.T, grenades.t2.T[0], grenades.t2.T[1]),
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
    updatedAt: new Date().toISOString(),
    teams: [teamNavi, teamVitality],
    seriesScore: { team1: 1, team2: 0 },
    currentMapId: 'inferno',
    maps: [mirage, inferno],
  };
}

/** Deterministic-ish tick: bump a live-map kill counters so the UI feels alive. */
export function tickLiveMatch(match: LiveMatch, tick: number): LiveMatch {
  const next: LiveMatch = structuredClone(match);
  next.updatedAt = new Date().toISOString();

  const liveMap = next.maps.find((m) => m.mapId === next.currentMapId);
  if (!liveMap || liveMap.status !== 'live') return next;

  const playerIndex = tick % liveMap.playerStats.length;
  const side: Side = tick % 2 === 0 ? 'CT' : 'T';
  const row = liveMap.playerStats[playerIndex];
  if (!row) return next;

  // Only bump the side the player's team is currently playing on Inferno mock:
  // NAVI = CT, Vitality = T for the live half.
  const expectedSide: Side = row.player.teamId === 'navi' ? 'CT' : 'T';
  if (side !== expectedSide) return next;

  row.bySide[side].kills += 1;
  if (tick % 3 === 0) row.bySide[side].headshots += 1;
  if (tick % 5 === 0) row.bySide[side].openingFrags += 1;
  if (tick % 7 === 0 && row.player.id === 'zywoo') row.bySide[side].awpKills += 1;

  if (tick % 4 === 0) {
    if (row.player.teamId === 'navi') liveMap.score.team1 += 1;
    else liveMap.score.team2 += 1;
  }

  if (tick % 6 === 0) {
    const teamIdx = row.player.teamId === 'navi' ? 0 : 1;
    liveMap.teamStats[teamIdx].bySide[side].heGrenadeKills += tick % 12 === 0 ? 1 : 0;
    liveMap.teamStats[teamIdx].bySide[side].fireGrenadeKills += tick % 12 === 6 ? 1 : 0;
  }

  // Refresh averageTeamTotals after mutations.
  for (const teamBlock of liveMap.teamStats) {
    for (const s of ['CT', 'T'] as const) {
      const players = liveMap.playerStats;
      teamBlock.bySide[s].averageTeamTotals = averageTeamTotals(
        players,
        teamBlock.team.id,
        s,
      );
    }
  }

  // Soft cap so demo does not run forever into 30:0.
  if (liveMap.score.team1 >= 12 || liveMap.score.team2 >= 12) {
    liveMap.status = 'finished';
    next.status = 'finished';
    next.seriesScore =
      liveMap.score.team1 > liveMap.score.team2
        ? { team1: 2, team2: 0 }
        : { team1: 1, team2: 1 };
    for (const teamBlock of liveMap.teamStats) {
      for (const s of ['CT', 'T'] as const) {
        const won =
          (teamBlock.team.id === 'navi' && liveMap.score.team1 > liveMap.score.team2) ||
          (teamBlock.team.id === 'vitality' && liveMap.score.team2 > liveMap.score.team1);
        teamBlock.bySide[s].outcome = won ? 'win' : 'loss';
      }
    }
  }

  return next;
}
