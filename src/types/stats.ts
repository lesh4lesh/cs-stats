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

/** Whole-map player line. Null means the map has not produced that stat yet. */
export interface MapPlayerTotals {
  kills: number | null;
  awpKills: number | null;
  headshots: number | null;
  /** Average damage per round. */
  adr: number | null;
  /** Kills divided by deaths. */
  kd: number | null;
}

/** Mean of recent regulation maps on the same map. */
export interface MapPlayerProjection extends MapPlayerTotals {
  /** How many non-overtime maps went into the mean. At most 7. */
  mapsUsed: number;
}

/** One recent regulation map behind the forecast, oldest first. */
export interface PlayerRecentPoint {
  opponent: string;
  /** ISO-8601 start of the map. */
  playedAt: string;
  kills: number;
  awpKills: number;
  headshots: number;
}

export interface PlayerMapStats {
  player: PlayerRef;
  bySide: Record<Side, PlayerSideStats>;
  /** Present when the feed has map totals rather than a CT/T split. */
  mapTotals?: MapPlayerTotals;
  projection?: MapPlayerProjection;
  /** Last regulation maps on this map, oldest first. */
  recent?: PlayerRecentPoint[];
}

/** Mean team grenade kills on one map, summed across the roster. */
export interface TeamGrenadeTotals {
  heKills: number | null;
  fireKills: number | null;
  /** Sum of HE kills on the sampled maps. */
  heTotal?: number | null;
  /** Sum of fire kills on the sampled maps. */
  fireTotal?: number | null;
  mapsUsed: number;
  /** Mean bomb plants on the team's recent regulation maps. */
  bombPlants?: number | null;
  /** Mean knife kills on those maps. */
  knifeKills?: number | null;
  /** Sum of knife kills on the sampled maps. */
  knifeTotal?: number | null;
  /** Mean Zeus kills on those maps. */
  zeusKills?: number | null;
  /** Sum of Zeus kills on the sampled maps. */
  zeusTotal?: number | null;
}

/** Mean of those team totals across every team that has a sample on the map. */
export interface MapGrenadeAverage {
  heKills: number | null;
  fireKills: number | null;
  teamsUsed: number;
}

/** One finished map from a team's recent record on this map. */
export interface TeamMapGame {
  opponent: string;
  scoreFor: number;
  scoreAgainst: number;
  won: boolean;
  playedAt: string;
  /** Played with overtime. Shown in the list and left out of every rate. */
  overtime: boolean;
}

/** Last regulation maps on one map: win rate and average round total. */
export interface TeamMapRecord {
  /** Wins divided by the sample, in percent. Null when the sample is empty. */
  winRate: number | null;
  wins: number;
  /** How many maps went into the rate and the total. At most 7. */
  mapsUsed: number;
  /** Mean of both teams' round scores on those maps. */
  averageTotal: number | null;
  /** Pistol rounds won on those maps, in percent. */
  pistolWinRate: number | null;
  pistolWins: number;
  pistolPlayed: number;
  /** Round win rate while the team played CT, in percent. */
  ctWinRate: number | null;
  /** Round win rate while the team played T, in percent. */
  tWinRate: number | null;
  /** Most common final score on the sample, team rounds first. */
  popularScore: string | null;
  games: TeamMapGame[];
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
  /**
   * `side` — stats are split CT/T.
   * `map` — one line per player for the whole map, plus a projection.
   */
  statMode?: 'side' | 'map';
  /** Map is not in this series. The tab is a forecast from each team's recent maps. */
  forecastOnly?: boolean;
  /** Veto order of a map that is in this series. Map 1 is the first pick. */
  seriesNumber?: number;
  /** Team that picked this map, once the veto is known. The leftover map has no label. */
  pickLabel?: string;
  /**
   * Team-wide HE and incendiary/molotov kill forecasts for this map.
   * Order matches `teamStats` / the match teams.
   */
  grenades?: [TeamGrenadeTotals, TeamGrenadeTotals];
  /** Average HE and fire kills on this map across all teams on the board. */
  grenadeAverage?: MapGrenadeAverage;
  /**
   * Each team's last maps on this map, plus win rate and average round total.
   * Order matches the match teams.
   */
  form?: [TeamMapRecord, TeamMapRecord];
  teamStats: [TeamMapStats, TeamMapStats];
  playerStats: PlayerMapStats[];
}

/** Averages on one map across every team on the board. */
export interface MapBoardRow {
  mapName: string;
  heKills: number | null;
  fireKills: number | null;
  heTotal: number | null;
  fireTotal: number | null;
  grenadeTeams: number;
  /** Mean round total on regulation maps. */
  averageTotal: number | null;
  totalTeams: number;
  bombPlants: number | null;
  knifeKills: number | null;
  knifeTotal: number | null;
  zeusKills: number | null;
  zeusTotal: number | null;
  /** Round win rate of the CT side on this map, in percent. */
  ctWinRate: number | null;
  /** Round win rate of the T side on this map, in percent. */
  tWinRate: number | null;
  /** Most common final score, winner rounds first. */
  popularScore: string | null;
}

export interface LiveMatch {
  id: string;
  eventName: string;
  status: MatchStatus;
  /** ISO-8601 scheduled or actual start. */
  startsAt: string;
  /** ISO-8601 timestamp of the latest provider snapshot. */
  updatedAt: string;
  teams: [TeamRef, TeamRef];
  /** Current / series score across maps. */
  seriesScore: { team1: number; team2: number };
  currentMapId: string | null;
  maps: MapStats[];
  /** Same table on every match: map-wide grenade and round averages. */
  mapBoard?: MapBoardRow[];
}

export interface MatchListItem {
  id: string;
  eventName: string;
  status: MatchStatus;
  teams: [TeamRef, TeamRef];
  seriesScore: { team1: number; team2: number };
  /** ISO-8601 scheduled or actual start. */
  startsAt: string;
  updatedAt: string;
}

export interface StatsSnapshot {
  matches: MatchListItem[];
  /** Full payload for the focused live match (null if none selected / available). */
  liveMatch: LiveMatch | null;
}
