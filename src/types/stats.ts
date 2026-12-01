/** Side within a CS round / map half. */
export type Side = 'CT' | 'T';

/** High-level match lifecycle for live UI. */
export type MatchStatus = 'upcoming' | 'live' | 'halftime' | 'finished';

/** Map result from one team's perspective. */
export type MapOutcome = 'win' | 'loss' | 'draw' | 'in_progress';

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

/** Player aggregates for one map on one side (CT or T). */
export interface PlayerSideStats {
  kills: number;
  awpKills: number;
  headshots: number;
  openingFrags: number;
}

/** Team aggregates for one map on one side. */
export interface TeamSideStats {
  /** Outcome of the map from this team's view (or in_progress while live). */
  outcome: MapOutcome;
  /**
   * Average of the team's core totals on this map for this side.
   * Mock shape: mean of (kills + headshots + openingFrags) across players.
   * Exact formula can be refined once a real feed is chosen.
   */
  averageTeamTotals: number;
  heGrenadeKills: number;
  /** Incendiary (CT) or Molotov (T) kills. */
  fireGrenadeKills: number;
}

export interface PlayerMapStats {
  player: PlayerRef;
  bySide: Record<Side, PlayerSideStats>;
}

export interface TeamMapStats {
  team: TeamRef;
  bySide: Record<Side, TeamSideStats>;
}

export interface MapStats {
  mapId: string;
  mapName: string;
  /** e.g. "12:10" while live, or final score. */
  score: { team1: number; team2: number };
  status: MatchStatus;
  teamStats: [TeamMapStats, TeamMapStats];
  playerStats: PlayerMapStats[];
}

export interface LiveMatch {
  id: string;
  eventName: string;
  status: MatchStatus;
  /** ISO-8601 timestamp of the latest provider snapshot. */
  updatedAt: string;
  teams: [TeamRef, TeamRef];
  /** Current / series score across maps. */
  seriesScore: { team1: number; team2: number };
  currentMapId: string | null;
  maps: MapStats[];
}

export interface MatchListItem {
  id: string;
  eventName: string;
  status: MatchStatus;
  teams: [TeamRef, TeamRef];
  seriesScore: { team1: number; team2: number };
  updatedAt: string;
}

export interface StatsSnapshot {
  matches: MatchListItem[];
  /** Full payload for the focused live match (null if none selected / available). */
  liveMatch: LiveMatch | null;
}
