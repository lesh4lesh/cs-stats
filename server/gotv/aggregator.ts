import type {
  LiveMatch,
  MapOutcome,
  MatchStatus,
  PlayerMapStats,
  PlayerSideStats,
  Side,
  TeamMapStats,
  TeamRef,
} from '../../src/types/stats.ts';
import { isAwpWeapon, isFireWeapon, isHeWeapon } from './weapons.ts';

export interface KillEventInput {
  attackerId: string;
  attackerName: string;
  attackerSide: Side | null;
  weapon: string;
  headshot: boolean;
  /** True when this is the first kill of the current round. */
  isOpening: boolean;
}

export interface AggregatorOptions {
  matchId: string;
  eventName: string;
  relayUrl?: string;
  /** Hint shown in UI; competitive GOTV is often ~105s. */
  delayHintSec?: number;
}

function emptyPlayerSide(): PlayerSideStats {
  return { kills: 0, awpKills: 0, headshots: 0, openingFrags: 0 };
}

function emptyTeamSide(outcome: MapOutcome = 'in_progress') {
  return {
    outcome,
    averageTeamTotals: 0,
    heGrenadeKills: 0,
    fireGrenadeKills: 0,
  };
}

function shortName(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'TEAM';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return parts
      .map((p) => p[0] ?? '')
      .join('')
      .slice(0, 4)
      .toUpperCase();
  }
  if (cleaned.length <= 5) return cleaned.toUpperCase();
  return cleaned.slice(0, 4).toUpperCase();
}

function titleMapName(mapName: string): string {
  const raw = mapName.replace(/^de_/i, '');
  if (!raw) return 'Unknown';
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
}

/**
 * Incremental GOTV/demo event → LiveMatch aggregator.
 * Tracks per-map, per-side player and team metrics required by the UI.
 */
export class MatchAggregator {
  readonly matchId: string;
  readonly eventName: string;
  readonly relayUrl: string | null;
  readonly delayHintSec: number;

  mapId = 'unknown';
  mapName = 'Unknown';
  status: MatchStatus = 'live';
  score = { team1: 0, team2: 0 };
  seriesScore = { team1: 0, team2: 0 };

  private team1: TeamRef = { id: 'team1', name: 'Team 1', shortName: 'T1' };
  private team2: TeamRef = { id: 'team2', name: 'Team 2', shortName: 'T2' };
  private readonly players = new Map<string, PlayerMapStats>();
  private readonly membership = new Map<string, 'team1' | 'team2'>();
  private readonly teamHe: Record<'team1' | 'team2', Record<Side, number>> = {
    team1: { CT: 0, T: 0 },
    team2: { CT: 0, T: 0 },
  };
  private readonly teamFire: Record<'team1' | 'team2', Record<Side, number>> = {
    team1: { CT: 0, T: 0 },
    team2: { CT: 0, T: 0 },
  };

  /** Which roster currently plays CT (swaps at half). */
  private ctOwner: 'team1' | 'team2' = 'team1';
  private openingClaimed = false;
  private readonly startsAt = new Date().toISOString();
  private updatedAt = this.startsAt;
  private mapEnded = false;

  constructor(options: AggregatorOptions) {
    this.matchId = options.matchId;
    this.eventName = options.eventName;
    this.relayUrl = options.relayUrl ?? null;
    this.delayHintSec = options.delayHintSec ?? 105;
  }

  setMap(mapName: string): void {
    const slug = mapName.replace(/^de_/i, '').toLowerCase() || 'unknown';
    this.mapId = slug;
    this.mapName = titleMapName(mapName);
    this.touch();
  }

  setTeamNames(team1Name: string, team2Name: string): void {
    if (team1Name.trim()) {
      this.team1 = {
        id: 'team1',
        name: team1Name.trim(),
        shortName: shortName(team1Name),
      };
    }
    if (team2Name.trim()) {
      this.team2 = {
        id: 'team2',
        name: team2Name.trim(),
        shortName: shortName(team2Name),
      };
    }
    this.touch();
  }

  /**
   * Update scoreboard from live CT/T scores.
   * Maps onto team1/team2 using current side ownership.
   */
  setSideScores(ctScore: number, tScore: number): void {
    if (this.ctOwner === 'team1') {
      this.score = { team1: ctScore, team2: tScore };
    } else {
      this.score = { team1: tScore, team2: ctScore };
    }
    this.touch();
  }

  onRoundStart(): void {
    this.openingClaimed = false;
    this.touch();
  }

  /** Observe a player on a side; first sighting assigns stable team1/team2 membership. */
  observePlayerSide(playerId: string, playerName: string, side: Side): void {
    this.ensurePlayer(playerId, playerName);
    this.ensureMembership(playerId, side);
    this.players.get(playerId)!.player.teamId = this.membership.get(playerId)!;
  }

  private ensureMembership(playerId: string, side: Side): void {
    if (this.membership.has(playerId)) return;
    this.membership.set(playerId, side === 'CT' ? 'team1' : 'team2');
  }

  applyKill(event: KillEventInput): void {
    if (!event.attackerId || event.attackerSide === null) return;

    this.ensurePlayer(event.attackerId, event.attackerName);
    let member = this.membership.get(event.attackerId);
    if (!member) {
      member = event.attackerSide === 'CT' ? 'team1' : 'team2';
      this.membership.set(event.attackerId, member);
      // Align ctOwner with first kill side ownership.
      this.ctOwner = event.attackerSide === 'CT' ? member : member === 'team1' ? 'team2' : 'team1';
    } else {
      // Keep ctOwner coherent with this kill.
      if (event.attackerSide === 'CT') this.ctOwner = member;
      else this.ctOwner = member === 'team1' ? 'team2' : 'team1';
    }

    const row = this.players.get(event.attackerId)!;
    row.player.teamId = member;
    row.player.name = event.attackerName || row.player.name;

    const side = event.attackerSide;
    const stats = row.bySide[side];
    stats.kills += 1;
    if (event.headshot) stats.headshots += 1;
    if (isAwpWeapon(event.weapon)) stats.awpKills += 1;

    const isOpening = event.isOpening && !this.openingClaimed;
    if (isOpening) {
      stats.openingFrags += 1;
      this.openingClaimed = true;
    }

    if (isHeWeapon(event.weapon)) {
      this.teamHe[member][side] += 1;
    }
    if (isFireWeapon(event.weapon)) {
      this.teamFire[member][side] += 1;
    }

    this.touch();
  }

  markFinished(winnerSide: Side | null): void {
    this.status = 'finished';
    this.mapEnded = true;
    if (winnerSide === 'CT') {
      const winner = this.ctOwner;
      this.seriesScore =
        winner === 'team1' ? { team1: 1, team2: 0 } : { team1: 0, team2: 1 };
    } else if (winnerSide === 'T') {
      const winner = this.ctOwner === 'team1' ? 'team2' : 'team1';
      this.seriesScore =
        winner === 'team1' ? { team1: 1, team2: 0 } : { team1: 0, team2: 1 };
    }
    this.touch();
  }

  toLiveMatch(): LiveMatch {
    const playerStats = [...this.players.values()].map((p) => structuredClone(p));
    const teamStats: [TeamMapStats, TeamMapStats] = [
      this.buildTeamBlock('team1', this.team1, playerStats),
      this.buildTeamBlock('team2', this.team2, playerStats),
    ];

    return {
      id: this.matchId,
      eventName: this.eventName,
      status: this.status,
      startsAt: this.startsAt,
      updatedAt: this.updatedAt,
      teams: [this.team1, this.team2],
      seriesScore: { ...this.seriesScore },
      currentMapId: this.mapId,
      maps: [
        {
          mapId: this.mapId,
          mapName: this.mapName,
          score: { ...this.score },
          status: this.status,
          teamStats,
          playerStats,
        },
      ],
    };
  }

  getMeta() {
    return {
      matchId: this.matchId,
      eventName: this.eventName,
      relayUrl: this.relayUrl,
      delayHintSec: this.delayHintSec,
      status: this.status,
      mapName: this.mapName,
      updatedAt: this.updatedAt,
    };
  }

  private buildTeamBlock(
    key: 'team1' | 'team2',
    team: TeamRef,
    players: PlayerMapStats[],
  ): TeamMapStats {
    const outcomeFor = (_side: Side): MapOutcome => {
      if (!this.mapEnded) return 'in_progress';
      const won =
        (this.score.team1 > this.score.team2 && key === 'team1') ||
        (this.score.team2 > this.score.team1 && key === 'team2');
      const lost =
        (this.score.team1 < this.score.team2 && key === 'team1') ||
        (this.score.team2 < this.score.team1 && key === 'team2');
      if (won) return 'win';
      if (lost) return 'loss';
      return 'draw';
    };

    return {
      team,
      bySide: {
        CT: {
          ...emptyTeamSide(outcomeFor('CT')),
          averageTeamTotals: averageTotals(players, key, 'CT'),
          heGrenadeKills: this.teamHe[key].CT,
          fireGrenadeKills: this.teamFire[key].CT,
        },
        T: {
          ...emptyTeamSide(outcomeFor('T')),
          averageTeamTotals: averageTotals(players, key, 'T'),
          heGrenadeKills: this.teamHe[key].T,
          fireGrenadeKills: this.teamFire[key].T,
        },
      },
    };
  }

  private ensurePlayer(id: string, name: string): void {
    if (this.players.has(id)) return;
    const teamId = this.membership.get(id) ?? 'team1';
    this.players.set(id, {
      player: { id, name: name || id, teamId },
      bySide: { CT: emptyPlayerSide(), T: emptyPlayerSide() },
    });
  }

  private touch(): void {
    this.updatedAt = new Date().toISOString();
  }
}

function averageTotals(
  players: PlayerMapStats[],
  teamId: string,
  side: Side,
): number {
  const rows = players.filter((p) => p.player.teamId === teamId);
  if (rows.length === 0) return 0;
  const sum = rows.reduce((acc, p) => {
    const s = p.bySide[side];
    return acc + s.kills + s.headshots + s.openingFrags;
  }, 0);
  return Math.round((sum / rows.length) * 10) / 10;
}

export function teamNumberToSide(teamNumber: number): Side | null {
  if (teamNumber === 2) return 'T';
  if (teamNumber === 3) return 'CT';
  return null;
}
