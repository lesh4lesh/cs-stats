/** Side within a CS round / map half (legacy live board; map form uses aggregate). */
export type Side = 'CT' | 'T';

/** Match lifecycle for the schedule board. */
export type MatchStatus = 'upcoming' | 'live' | 'finished';

export interface TeamRef {
  id: string;
  name: string;
  shortName: string;
}

export interface PlayerRef {
  id: string;
  name: string;
  teamId: string;
}

/** One scheduled / ongoing match in the viewing window. */
export interface ScheduledMatch {
  id: string;
  eventName: string;
  status: MatchStatus;
  /** ISO-8601 start time (UTC). */
  startsAt: string;
  bestOf: number;
  /** e.g. "Round 5 - Bo3" */
  roundLabel: string | null;
  teams: [TeamRef, TeamRef];
  /** Series score when known (live / mid-series); null if not started. */
  seriesScore: { team1: number; team2: number } | null;
  sourceUrl: string | null;
}

/** Historical / recent team form on a single map. */
export interface TeamMapForm {
  mapName: string;
  mapsPlayed: number;
  wins: number;
  losses: number;
  /** 0–100 */
  winRate: number;
  avgRoundsFor: number;
  avgRoundsAgainst: number;
}

/** Historical / recent player form on a single map. */
export interface PlayerMapForm {
  player: PlayerRef;
  mapName: string;
  mapsPlayed: number;
  kills: number;
  deaths: number;
  adr: number;
  rating: number;
  /** 0–100 */
  hsPercent: number;
  awpKillsPerMap: number;
  openingFragsPerMap: number;
}

/**
 * Map-broken historical/recent stats for the teams (and players) in a match.
 * Not live round-by-round.
 */
export interface MatchMapStats {
  matchId: string;
  mapPool: string[];
  teams: [TeamRef, TeamRef];
  /** Per-team map form rows (same mapPool order). */
  teamMapForm: [TeamMapForm[], TeamMapForm[]];
  /** Per-team player rows across maps. */
  playerMapForm: [PlayerMapForm[], PlayerMapForm[]];
  updatedAt: string;
  statsSource: 'mock' | 'catalog';
}

export interface ScheduleSnapshot {
  windowStart: string;
  windowEnd: string;
  matches: ScheduledMatch[];
  provider: 'mock' | 'liquipedia';
  attribution: string | null;
  fetchedAt: string;
}

/** @deprecated Kept for GOTV worker compatibility only. */
export type MapOutcome = 'win' | 'loss' | 'draw' | 'in_progress';

/** @deprecated GOTV live payload shape. */
export interface PlayerSideStats {
  kills: number;
  awpKills: number;
  headshots: number;
  openingFrags: number;
}

/** @deprecated GOTV live payload shape. */
export interface TeamSideStats {
  outcome: MapOutcome;
  averageTeamTotals: number;
  heGrenadeKills: number;
  fireGrenadeKills: number;
}

/** @deprecated GOTV live payload shape. */
export interface PlayerMapStats {
  player: PlayerRef;
  bySide: Record<Side, PlayerSideStats>;
}

/** @deprecated GOTV live payload shape. */
export interface TeamMapStats {
  team: TeamRef;
  bySide: Record<Side, TeamSideStats>;
}

/** @deprecated GOTV live payload shape. */
export interface MapStats {
  mapId: string;
  mapName: string;
  score: { team1: number; team2: number };
  status: MatchStatus | 'halftime';
  teamStats: [TeamMapStats, TeamMapStats];
  playerStats: PlayerMapStats[];
}

/** @deprecated GOTV live payload shape. */
export interface LiveMatch {
  id: string;
  eventName: string;
  status: MatchStatus | 'halftime';
  updatedAt: string;
  teams: [TeamRef, TeamRef];
  seriesScore: { team1: number; team2: number };
  currentMapId: string | null;
  maps: MapStats[];
}

/** @deprecated GOTV list item. */
export interface MatchListItem {
  id: string;
  eventName: string;
  status: MatchStatus | 'halftime';
  teams: [TeamRef, TeamRef];
  seriesScore: { team1: number; team2: number };
  updatedAt: string;
}

/** @deprecated GOTV snapshot. */
export interface StatsSnapshot {
  matches: MatchListItem[];
  liveMatch: LiveMatch | null;
}
