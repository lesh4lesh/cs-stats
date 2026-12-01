import { DemoReader, EntityMode, TeamNumber, type GameplayMode } from 'cs2parser';
import { MatchAggregator, teamNumberToSide } from './aggregator.ts';
import type { Side } from '../../src/types/stats.ts';

type GameplayReader = DemoReader<GameplayMode>;

export type SessionKind = 'relay' | 'demo' | 'fixture';

export interface SessionConfig {
  matchId: string;
  eventName: string;
  kind: SessionKind;
  /** HTTP GOTV relay base URL (…/token/). */
  relayUrl?: string;
  /** Offline .dem path for parseDemo soak tests. */
  demoPath?: string;
  delayHintSec?: number;
  onUpdate: (aggregator: MatchAggregator) => void;
  onError?: (error: Error) => void;
  onEnd?: (reason: string) => void;
}

/**
 * One ingest session: GOTV HTTP broadcast, offline demo, or external fixture pump.
 */
export class GotvIngestSession {
  readonly aggregator: MatchAggregator;
  readonly kind: SessionKind;
  private abort: AbortController | null = null;
  private running = false;
  private openingClaimed = false;

  constructor(private readonly config: SessionConfig) {
    this.kind = config.kind;
    this.aggregator = new MatchAggregator({
      matchId: config.matchId,
      eventName: config.eventName,
      relayUrl: config.relayUrl,
      delayHintSec: config.delayHintSec,
    });
  }

  /** Start relay or demo parsing. Fixture sessions are driven via `pumpFixtureKill`. */
  async start(): Promise<void> {
    if (this.running) return;
    this.running = true;

    if (this.kind === 'fixture') {
      this.config.onUpdate(this.aggregator);
      return;
    }

    this.abort = new AbortController();
    const parser = new DemoReader({ entities: EntityMode.GAMEPLAY });
    this.wireParser(parser);

    try {
      if (this.kind === 'demo') {
        if (!this.config.demoPath) throw new Error('demoPath required for demo session');
        const outcome = await parser.parseDemo(this.config.demoPath);
        this.config.onEnd?.(outcome.status);
      } else {
        if (!this.config.relayUrl) throw new Error('relayUrl required for relay session');
        const outcome = await parser.parseHttpBroadcast(this.config.relayUrl, {
          signal: this.abort.signal,
          // Stay patient on quiet fragments; GOTV delay can stall deltas.
          maxDeltaRetries: 30,
          deltaRetryInterval: 1000,
        });
        this.config.onEnd?.(outcome.status);
      }
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      this.config.onError?.(err);
      this.config.onEnd?.('error');
    } finally {
      this.running = false;
    }
  }

  stop(): void {
    this.abort?.abort();
    this.running = false;
  }

  /** Fixture-only: inject meta and/or a scripted kill through the same aggregator path. */
  pumpFixtureKill(input: {
    attackerId?: string;
    attackerName?: string;
    attackerSide?: Side;
    weapon?: string;
    headshot?: boolean;
    mapName?: string;
    team1Name?: string;
    team2Name?: string;
    ctScore?: number;
    tScore?: number;
    roundStart?: boolean;
  }): void {
    if (input.mapName) this.aggregator.setMap(input.mapName);
    if (input.team1Name || input.team2Name) {
      this.aggregator.setTeamNames(input.team1Name ?? 'Team 1', input.team2Name ?? 'Team 2');
    }
    if (input.roundStart) {
      this.openingClaimed = false;
      this.aggregator.onRoundStart();
    }
    if (input.attackerId && input.attackerSide && input.weapon) {
      const isOpening = !this.openingClaimed;
      this.aggregator.applyKill({
        attackerId: input.attackerId,
        attackerName: input.attackerName ?? input.attackerId,
        attackerSide: input.attackerSide,
        weapon: input.weapon,
        headshot: Boolean(input.headshot),
        isOpening,
      });
      if (isOpening) this.openingClaimed = true;
    }
    if (input.ctScore !== undefined && input.tScore !== undefined) {
      this.aggregator.setSideScores(input.ctScore, input.tScore);
    }
    this.config.onUpdate(this.aggregator);
  }

  private wireParser(parser: GameplayReader): void {
    parser.on('broadcastsync', (sync) => {
      if (sync?.map) this.aggregator.setMap(String(sync.map));
      this.pushTeams(parser);
      this.config.onUpdate(this.aggregator);
    });

    parser.on('header', (header) => {
      if (header?.map_name) this.aggregator.setMap(header.map_name);
      this.config.onUpdate(this.aggregator);
    });

    parser.gameEvents.on('round_start', () => {
      this.openingClaimed = false;
      this.aggregator.onRoundStart();
      this.pushTeams(parser);
      this.pushScores(parser);
      this.config.onUpdate(this.aggregator);
    });

    parser.gameEvents.on('round_end', () => {
      this.pushScores(parser);
      this.config.onUpdate(this.aggregator);
    });

    parser.gameEvents.on('player_death', (event) => {
      const attacker = event.attackerPlayer;
      if (!attacker || attacker.isHLTV) return;
      // Ignore world / suicide-ish (attacker == victim or no attacker userid).
      if (event.attacker === 0 || event.attacker === event.userid) return;

      const side = teamNumberToSide(attacker.teamNumber);
      const attackerId = attacker.steamId || `slot-${attacker.userSlot}`;
      const isOpening = !this.openingClaimed;

      this.aggregator.observePlayerSide(attackerId, attacker.name, side ?? 'CT');
      this.aggregator.applyKill({
        attackerId,
        attackerName: attacker.name,
        attackerSide: side,
        weapon: event.weapon ?? '',
        headshot: Boolean(event.headshot),
        isOpening,
      });
      if (isOpening && side) this.openingClaimed = true;

      this.pushTeams(parser);
      this.pushScores(parser);
      this.config.onUpdate(this.aggregator);
    });

    parser.on('tickend', () => {
      // Light periodic score refresh without spamming every tick update to clients —
      // clients already get kill/round pushes; scores also refresh there.
    });
  }

  private pushTeams(parser: GameplayReader): void {
    try {
      const teams = parser.teams ?? [];
      let ctName = '';
      let tName = '';
      for (const team of teams) {
        if (team.teamNumber === TeamNumber.CounterTerrorists) {
          ctName = team.clanName || team.teamName || 'CT';
        }
        if (team.teamNumber === TeamNumber.Terrorists) {
          tName = team.clanName || team.teamName || 'T';
        }
      }
      if (ctName || tName) this.aggregator.setTeamNames(ctName || 'Team 1', tName || 'Team 2');

      for (const player of parser.playerControllers) {
        if (player.isHLTV) continue;
        const side = teamNumberToSide(player.teamNumber);
        if (!side) continue;
        const id = player.steamId || `slot-${player.userSlot}`;
        this.aggregator.observePlayerSide(id, player.name, side);
      }
    } catch {
      // Entity helpers may be briefly unavailable mid-join.
    }
  }

  private pushScores(parser: GameplayReader): void {
    try {
      let ct = 0;
      let t = 0;
      for (const team of parser.teams ?? []) {
        if (team.teamNumber === TeamNumber.CounterTerrorists) ct = team.score;
        if (team.teamNumber === TeamNumber.Terrorists) t = team.score;
      }
      this.aggregator.setSideScores(ct, t);

      // Soft finish detection for MR12.
      if (ct >= 13 || t >= 13) {
        const winner: Side | null = ct > t ? 'CT' : t > ct ? 'T' : null;
        this.aggregator.markFinished(winner);
      }
    } catch {
      // ignore
    }
  }
}
