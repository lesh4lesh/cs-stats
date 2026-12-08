import { readFile, writeFile } from 'node:fs/promises';
import type {
  LiveMatch,
  MapOutcome,
  MapPlayerProjection,
  MapPlayerTotals,
  MapStats,
  MatchStatus,
  PlayerMapStats,
  PlayerRecentPoint,
  PlayerSideStats,
  MapBoardRow,
  MapGrenadeAverage,
  TeamGrenadeTotals,
  TeamMapGame,
  TeamMapRecord,
  TeamMapStats,
  TeamRef,
} from '../../src/types/stats.ts';

const API = 'https://api.bo3.gg/api/v1';
const SNAPSHOT_URL = new URL('./snapshot.json', import.meta.url);
const SNAPSHOT_MAX_AGE_MS = 6 * 60 * 60 * 1000;
const SCHEDULE_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;
const START_GRACE_MS = 10 * 60 * 1000;
const MAX_MATCHES = 30;
const HISTORY_LIMIT = 80;
const SAMPLE_SIZE = 7;
const MIN_ROUNDS = 13;

const MAP_POOL = [
  'mirage',
  'inferno',
  'dust2',
  'nuke',
  'ancient',
  'anubis',
  'train',
  'overpass',
  'vertigo',
  'cache',
] as const;

const MAP_TITLES: Record<string, string> = {
  mirage: 'Mirage',
  inferno: 'Inferno',
  nuke: 'Nuke',
  ancient: 'Ancient',
  anubis: 'Anubis',
  dust2: 'Dust II',
  train: 'Train',
  overpass: 'Overpass',
  vertigo: 'Vertigo',
  cache: 'Cache',
};

interface Bo3Team {
  id: number;
  slug: string;
  name: string;
}

interface Bo3Game {
  id: number;
  number?: number;
  map_name?: string | null;
  winner_clan_score?: number | null;
  loser_clan_score?: number | null;
  winner_clan_name?: string | null;
  loser_clan_name?: string | null;
  winner_team_clan?: { team_id?: number } | null;
  loser_team_clan?: { team_id?: number } | null;
  game_rounds?: {
    game_round_team_clans?: {
      clan_name?: string;
      team_side?: string;
      pistol_round?: boolean;
      win?: number | boolean;
      bomb_plants?: number;
    }[];
  }[];
}

interface Bo3MatchMap {
  choice_type?: number | null;
  game_id?: number | null;
  team_id?: number | null;
  maps?: { map_name?: string | null; name?: string | null } | null;
  teams?: { id?: number; name?: string | null; acronym?: string | null } | null;
}

interface Bo3Match {
  id: number;
  slug: string;
  status: string;
  start_date: string;
  stars?: number;
  team1_id?: number | null;
  team2_id?: number | null;
  team1_score?: number | null;
  team2_score?: number | null;
  team1?: Bo3Team | null;
  team2?: Bo3Team | null;
  tournament?: { name?: string; tier_rank?: number | null } | null;
  games?: Bo3Game[] | null;
  match_maps?: Bo3MatchMap[] | null;
}

interface Bo3Player {
  slug: string;
  nickname: string;
  is_coach?: boolean;
  is_deleted?: boolean;
}

interface GeneralStat {
  kills?: number;
  headshots?: number;
  death?: number;
  damage?: number;
}

interface GeneralGame {
  game_id: number;
  game_map_name?: string;
  game_begin_at?: string;
  rounds_count?: number;
  enemy_team_name?: string;
  stats?: GeneralStat[];
}

interface WeaponStat {
  weapon_name?: string;
  kills?: number;
}

interface WeaponGame {
  game_id: number;
  stats?: WeaponStat[];
}

interface GrenadeStat {
  grenade_name?: string;
  kills?: number;
}

interface GrenadeGame {
  game_id: number;
  stats?: GrenadeStat[];
}

interface PlayerHistory {
  general: GeneralGame[];
  awpByGame: Map<number, number>;
  heByGame: Map<number, number>;
  fireByGame: Map<number, number>;
}

interface Page<T> {
  results?: T[];
}

let lastCall = 0;

async function bo3Get<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const wait = lastCall + 90 - Date.now();
  if (wait > 0) await delay(wait);
  lastCall = Date.now();

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) query.set(key, String(value));
  const url = `${API}/${path}${query.size ? `?${query}` : ''}`;

  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'cs-stats/0.1',
        },
        signal: AbortSignal.timeout(25_000),
      });
      if (response.status === 429 || response.status >= 500) {
        lastError = new Error(`BO3 ${response.status} ${path}`);
        await delay(400 * 2 ** attempt);
        continue;
      }
      if (!response.ok) throw new Error(`BO3 ${response.status} ${path}`);
      return (await response.json()) as T;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (isUnreachable(error) || attempt === 2) break;
      await delay(400 * 2 ** attempt);
    }
  }
  throw lastError ?? new Error(`BO3 request failed: ${path}`);
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function mapPool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  async function worker(): Promise<void> {
    for (;;) {
      const index = cursor;
      cursor += 1;
      if (index >= items.length) return;
      results[index] = await fn(items[index]!);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

function mapKey(name: string | null | undefined): string {
  return (name ?? '').toLowerCase().replace(/^de_/, '').replace(/[^a-z0-9]/g, '');
}

function mapTitle(name: string): string {
  const key = mapKey(name);
  if (MAP_TITLES[key]) return MAP_TITLES[key];
  if (!key) return 'Карта';
  return key.charAt(0).toUpperCase() + key.slice(1);
}

function shortName(name: string, slug: string): string {
  const cleaned = name.replace(/^the\s+/i, '').trim();
  if (cleaned.length > 0 && cleaned.length <= 6 && !/\d/.test(cleaned)) return cleaned.toUpperCase();
  const initials = cleaned
    .split(/\s+/)
    .filter((part) => /[a-z]/i.test(part))
    .map((part) => part[0] ?? '')
    .join('');
  if (initials.length >= 2 && initials.length <= 4) return initials.toUpperCase();
  const token = slug.replace(/^the-/, '').split('-')[0] ?? slug;
  return token.slice(0, 4).toUpperCase();
}

function teamRef(team: Bo3Team): TeamRef {
  return {
    id: team.slug,
    name: team.name,
    shortName: shortName(team.name, team.slug),
  };
}

function emptySide(): PlayerSideStats {
  return { kills: 0, awpKills: 0, headshots: 0, openingFrags: 0 };
}

function placeholderTeam(team: TeamRef, outcome: MapOutcome): TeamMapStats {
  const side = {
    outcome,
    averageTeamTotals: 0,
    heGrenadeKills: 0,
    fireGrenadeKills: 0,
  };
  return { team, bySide: { CT: side, T: { ...side } } };
}

function inWindow(match: Bo3Match, now: number): boolean {
  if (match.status === 'current') return true;
  if (match.status !== 'upcoming') return false;
  const start = Date.parse(match.start_date);
  if (!Number.isFinite(start)) return false;
  return start >= now - START_GRACE_MS && start <= now + SCHEDULE_WINDOW_MS;
}

function grenadeKind(name: string | undefined): 'he' | 'fire' | null {
  const key = (name ?? '').toLowerCase().replace(/[^a-z]/g, '');
  if (key === 'hegrenade') return 'he';
  if (key === 'molotov' || key === 'incendiarygrenade') return 'fire';
  return null;
}

function mean(values: number[], decimals = 1): number | null {
  if (values.length === 0) return null;
  const factor = 10 ** decimals;
  return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * factor) / factor;
}

const historyCache = new Map<string, { at: number; data: PlayerHistory }>();
const HISTORY_TTL_MS = 10 * 60 * 1000;

async function loadHistory(slug: string): Promise<PlayerHistory> {
  const cached = historyCache.get(slug);
  if (cached && Date.now() - cached.at < HISTORY_TTL_MS) return cached.data;

  const [general, weapons, grenades] = await Promise.all([
    bo3Get<GeneralGame[]>(`players/${encodeURIComponent(slug)}/games_list_stats/general`, {
      limit: HISTORY_LIMIT,
    }).catch(() => [] as GeneralGame[]),
    bo3Get<WeaponGame[]>(`players/${encodeURIComponent(slug)}/games_list_stats/weapons`, {
      limit: HISTORY_LIMIT,
    }).catch(() => [] as WeaponGame[]),
    bo3Get<GrenadeGame[]>(`players/${encodeURIComponent(slug)}/games_list_stats/grenades`, {
      limit: HISTORY_LIMIT,
    }).catch(() => [] as GrenadeGame[]),
  ]);

  const awpByGame = new Map<number, number>();
  for (const game of weapons) {
    const awp = (game.stats ?? [])
      .filter((stat) => (stat.weapon_name ?? '').toLowerCase() === 'awp')
      .reduce((sum, stat) => sum + (stat.kills ?? 0), 0);
    awpByGame.set(game.game_id, awp);
  }

  const heByGame = new Map<number, number>();
  const fireByGame = new Map<number, number>();
  for (const game of grenades) {
    let he = 0;
    let fire = 0;
    for (const stat of game.stats ?? []) {
      const kind = grenadeKind(stat.grenade_name);
      if (kind === 'he') he += stat.kills ?? 0;
      if (kind === 'fire') fire += stat.kills ?? 0;
    }
    heByGame.set(game.game_id, he);
    fireByGame.set(game.game_id, fire);
  }

  const data = {
    general: Array.isArray(general) ? general : [],
    awpByGame,
    heByGame,
    fireByGame,
  };
  historyCache.set(slug, { at: Date.now(), data });
  return data;
}

async function loadRoster(teamId: number): Promise<Bo3Player[]> {
  const page = await bo3Get<Page<Bo3Player>>('players', {
    'page[limit]': 12,
    'filter[team_id][eq]': teamId,
    'filter[discipline_id][eq]': 1,
  });
  return (page.results ?? []).filter((player) => !player.is_coach && !player.is_deleted).slice(0, 7);
}

function orientedScore(game: Bo3Game, team1Id: number, team2Id: number): { team1: number; team2: number } {
  const winner = game.winner_clan_score;
  const loser = game.loser_clan_score;
  if (winner == null || loser == null) return { team1: 0, team2: 0 };
  const winnerId = game.winner_team_clan?.team_id;
  if (winnerId === team2Id) return { team1: loser, team2: winner };
  if (winnerId === team1Id || winnerId == null) return { team1: winner, team2: loser };
  if (game.loser_team_clan?.team_id === team1Id) return { team1: loser, team2: winner };
  return { team1: winner, team2: loser };
}

interface GameScore {
  hi: number;
  lo: number;
  winnerTeamId: number | null;
  winnerName: string;
  loserName: string;
  mapName: string;
  number: number;
}

interface TeamMapAppearance {
  gameId: number;
  mapKey: string;
  opponent: string;
  opponentSlug: string;
  playedAt: string;
  gameNumber: number;
}

interface TeamMatchRow {
  match_start_date?: string;
  enemy_team_name?: string;
  enemy_team_slug?: string;
  for_game_ids?: number[];
}

function isOvertime(score: { hi: number; lo: number } | undefined, rounds: number): boolean {
  if (score) return Math.min(score.hi, score.lo) >= 12;
  return rounds > 24;
}

async function loadScores(ids: number[]): Promise<Map<number, GameScore>> {
  const scores = new Map<number, GameScore>();
  const unique = [...new Set(ids)];
  for (let offset = 0; offset < unique.length; offset += 40) {
    const chunk = unique.slice(offset, offset + 40);
    if (chunk.length === 0) continue;
    const page = await bo3Get<Page<Bo3Game>>('games', {
      'page[limit]': chunk.length,
      'filter[games.id][in]': chunk.join(','),
    }).catch(() => ({ results: [] as Bo3Game[] }));
    for (const game of page.results ?? []) {
      if (game.winner_clan_score == null || game.loser_clan_score == null) continue;
      scores.set(game.id, {
        hi: game.winner_clan_score,
        lo: game.loser_clan_score,
        winnerTeamId: game.winner_team_clan?.team_id ?? null,
        winnerName: game.winner_clan_name ?? '',
        loserName: game.loser_clan_name ?? '',
        mapName: game.map_name ?? '',
        number: game.number ?? 0,
      });
    }
  }
  return scores;
}

function regulationSample(
  history: PlayerHistory,
  mapName: string,
  exclude: Set<number>,
  scores: Map<number, GameScore>,
): GeneralGame[] {
  return history.general
    .filter((game) => {
      if (!game.game_map_name || mapKey(game.game_map_name) !== mapKey(mapName)) return false;
      if (exclude.has(game.game_id)) return false;
      if ((game.rounds_count ?? 0) < MIN_ROUNDS) return false;
      return true;
    })
    .sort((a, b) => Date.parse(b.game_begin_at ?? '') - Date.parse(a.game_begin_at ?? ''))
    .filter((game) => !isOvertime(scores.get(game.game_id), game.rounds_count ?? 0))
    .slice(0, SAMPLE_SIZE);
}

/** Team regulation maps, newest first. Keeps player charts on the same series as the team list. */
function sampleForTeam(
  history: PlayerHistory,
  mapName: string,
  exclude: Set<number>,
  scores: Map<number, GameScore>,
  teamGames: TeamMapAppearance[],
): GeneralGame[] {
  if (teamGames.length === 0) return regulationSample(history, mapName, exclude, scores);
  const byId = new Map(history.general.map((game) => [game.game_id, game]));
  const sample: GeneralGame[] = [];
  for (const appearance of teamGames) {
    const game = byId.get(appearance.gameId);
    if (!game) continue;
    if ((game.rounds_count ?? 0) < MIN_ROUNDS) continue;
    if (isOvertime(scores.get(appearance.gameId), game.rounds_count ?? 0)) continue;
    sample.push(game);
  }
  return sample.length > 0 ? sample : regulationSample(history, mapName, exclude, scores);
}

function gameAdr(game: GeneralGame): number | null {
  const damage = game.stats?.[0]?.damage;
  const rounds = game.rounds_count ?? 0;
  if (damage == null || rounds <= 0) return null;
  return damage / rounds;
}

function gameKd(game: GeneralGame): number | null {
  const kills = game.stats?.[0]?.kills;
  const death = game.stats?.[0]?.death;
  if (kills == null || death == null) return null;
  if (death === 0) return kills;
  return kills / death;
}

function projectionFor(
  history: PlayerHistory,
  mapName: string,
  exclude: Set<number>,
  scores: Map<number, GameScore>,
  teamGames: TeamMapAppearance[] = [],
): MapPlayerProjection {
  const sample = sampleForTeam(history, mapName, exclude, scores, teamGames);
  const kills = sample.map((game) => game.stats?.[0]?.kills ?? 0);
  const headshots = sample.map((game) => game.stats?.[0]?.headshots ?? 0);
  const awp = sample.map((game) => history.awpByGame.get(game.game_id) ?? 0);
  const adr = sample.map(gameAdr).filter((value): value is number => value != null);
  const kd = sample.map(gameKd).filter((value): value is number => value != null);
  return {
    kills: mean(kills),
    headshots: mean(headshots),
    awpKills: mean(awp),
    adr: mean(adr),
    kd: mean(kd, 2),
    mapsUsed: sample.length,
  };
}

function recentPoints(
  history: PlayerHistory,
  mapName: string,
  exclude: Set<number>,
  scores: Map<number, GameScore>,
  teamGames: TeamMapAppearance[] = [],
): PlayerRecentPoint[] {
  if (teamGames.length === 0) {
    return sampleForTeam(history, mapName, exclude, scores, [])
      .slice()
      .reverse()
      .map((game) => ({
        opponent: game.enemy_team_name?.trim() || 'Соперник',
        playedAt: game.game_begin_at ?? '',
        kills: game.stats?.[0]?.kills ?? 0,
        awpKills: history.awpByGame.get(game.game_id) ?? 0,
        headshots: game.stats?.[0]?.headshots ?? 0,
      }));
  }
  const byId = new Map(history.general.map((game) => [game.game_id, game]));
  const points: PlayerRecentPoint[] = [];
  for (const appearance of [...teamGames].reverse()) {
    const game = byId.get(appearance.gameId);
    if (!game) continue;
    points.push({
      opponent: game.enemy_team_name?.trim() || appearance.opponent || 'Соперник',
      playedAt: game.game_begin_at || appearance.playedAt,
      kills: game.stats?.[0]?.kills ?? 0,
      awpKills: history.awpByGame.get(appearance.gameId) ?? 0,
      headshots: game.stats?.[0]?.headshots ?? 0,
    });
  }
  return points.length > 0
    ? points
    : recentPoints(history, mapName, exclude, scores, []);
}

const EMPTY_HISTORY: PlayerHistory = {
  general: [],
  awpByGame: new Map(),
  heByGame: new Map(),
  fireByGame: new Map(),
};

function teamGrenades(
  roster: Bo3Player[],
  histories: Map<string, PlayerHistory>,
  mapName: string,
  exclude: Set<number>,
  scores: Map<number, GameScore>,
  teamGames: TeamMapAppearance[] = [],
): TeamGrenadeTotals {
  let he = 0;
  let fire = 0;
  let heTotal = 0;
  let fireTotal = 0;
  let mapsUsed = 0;
  let players = 0;
  for (const player of roster) {
    const history = histories.get(player.slug);
    if (!history) continue;
    const sample = sampleForTeam(history, mapName, exclude, scores, teamGames);
    if (sample.length === 0) continue;
    const heValues = sample.map((game) => history.heByGame.get(game.game_id) ?? 0);
    const fireValues = sample.map((game) => history.fireByGame.get(game.game_id) ?? 0);
    players += 1;
    mapsUsed = Math.max(mapsUsed, sample.length);
    he += mean(heValues) ?? 0;
    fire += mean(fireValues) ?? 0;
    heTotal += heValues.reduce((sum, value) => sum + value, 0);
    fireTotal += fireValues.reduce((sum, value) => sum + value, 0);
  }
  if (players === 0) return { heKills: null, fireKills: null, heTotal: null, fireTotal: null, mapsUsed: 0 };
  return {
    heKills: Math.round(he * 10) / 10,
    fireKills: Math.round(fire * 10) / 10,
    heTotal: Math.round(heTotal * 10) / 10,
    fireTotal: Math.round(fireTotal * 10) / 10,
    mapsUsed,
  };
}

interface NamedValue {
  name: string;
  value: number;
}

interface SideLine {
  name: string;
  side: 'CT' | 'T';
  won: number;
  played: number;
}

function popularScore(values: string[]): string | null {
  if (values.length === 0) return null;
  const counts = new Map<string, { count: number; first: number }>();
  values.forEach((value, index) => {
    const current = counts.get(value);
    if (current) current.count += 1;
    else counts.set(value, { count: 1, first: index });
  });
  let best = values[0]!;
  let bestCount = 0;
  let bestFirst = Number.POSITIVE_INFINITY;
  for (const [value, stat] of counts) {
    if (stat.count > bestCount || (stat.count === bestCount && stat.first < bestFirst)) {
      best = value;
      bestCount = stat.count;
      bestFirst = stat.first;
    }
  }
  return best;
}

function sideRate(won: number, played: number): number | null {
  if (played === 0) return null;
  return Math.round((won / played) * 100);
}

interface ClanWeapons {
  name: string;
  knife: number;
  zeus: number;
}

function clanValue(rows: NamedValue[] | undefined, team: { name: string; slug: string }): number | null {
  if (!rows) return null;
  let sum = 0;
  let matched = false;
  for (const row of rows) {
    if (!nameMatches(row.name, team.name, team.slug)) continue;
    matched = true;
    sum += row.value;
  }
  if (matched) return sum;
  return rows.length > 0 ? 0 : null;
}

function clanWeapons(rows: ClanWeapons[] | undefined, team: { name: string; slug: string }, key: 'knife' | 'zeus'): number | null {
  return clanValue(
    rows?.map((row) => ({ name: row.name, value: row[key] })),
    team,
  );
}

function meanKnown(values: Array<number | null>): number | null {
  return mean(values.filter((value): value is number => value != null));
}

function sumKnown(values: Array<number | null>): number | null {
  const known = values.filter((value): value is number => value != null);
  if (known.length === 0) return null;
  return Math.round(known.reduce((sum, value) => sum + value, 0) * 10) / 10;
}

function teamSpecials(
  games: TeamMapAppearance[],
  mapName: string,
  exclude: Set<number>,
  scores: Map<number, GameScore>,
  plants: Map<number, NamedValue[]>,
  weapons: Map<number, ClanWeapons[]>,
  team: { id: number; name: string; slug: string },
): {
  bombPlants: number | null;
  knifeKills: number | null;
  knifeTotal: number | null;
  zeusKills: number | null;
  zeusTotal: number | null;
} {
  const sample = regulationAppearances(games, mapName, exclude, scores, team);
  const knives = sample.map((game) => clanWeapons(weapons.get(game.gameId), team, 'knife'));
  const zeuses = sample.map((game) => clanWeapons(weapons.get(game.gameId), team, 'zeus'));
  if (sample.length === 0) {
    return { bombPlants: null, knifeKills: null, knifeTotal: null, zeusKills: null, zeusTotal: null };
  }
  return {
    bombPlants: meanKnown(sample.map((game) => clanValue(plants.get(game.gameId), team))),
    knifeKills: meanKnown(knives),
    knifeTotal: sumKnown(knives),
    zeusKills: meanKnown(zeuses),
    zeusTotal: sumKnown(zeuses),
  };
}

function grenadeAverage(lines: TeamGrenadeTotals[]): MapGrenadeAverage {
  const he = lines.flatMap((line) => (line.heKills == null ? [] : [line.heKills]));
  const fire = lines.flatMap((line) => (line.fireKills == null ? [] : [line.fireKills]));
  return {
    heKills: mean(he),
    fireKills: mean(fire),
    teamsUsed: lines.filter((line) => line.heKills != null || line.fireKills != null).length,
  };
}

function actualFor(history: PlayerHistory, gameId: number, status: MatchStatus): MapPlayerTotals | null {
  if (status === 'upcoming') return null;
  const game = history.general.find((row) => row.game_id === gameId);
  const stat = game?.stats?.[0];
  if (!game || !stat || stat.kills == null) return null;
  return {
    kills: stat.kills ?? 0,
    headshots: stat.headshots ?? 0,
    awpKills: history.awpByGame.get(gameId) ?? 0,
    adr: gameAdr(game),
    kd: gameKd(game),
  };
}

async function loadTeamMaps(slug: string): Promise<TeamMapAppearance[]> {
  const rows = await bo3Get<TeamMatchRow[]>(
    `teams/${encodeURIComponent(slug)}/matches_list_stats/general`,
    { limit: 30 },
  );
  const games: TeamMapAppearance[] = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    const ids = row.for_game_ids ?? [];
    ids.forEach((gameId) => {
      if (!gameId) return;
      games.push({
        gameId,
        mapKey: '',
        opponent: row.enemy_team_name ?? '',
        opponentSlug: row.enemy_team_slug ?? '',
        playedAt: row.match_start_date ?? '',
        gameNumber: 0,
      });
    });
  }
  return games;
}

function compactName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function nameMatches(clanName: string, teamName: string, slug: string): boolean {
  const clan = compactName(clanName);
  const name = compactName(teamName);
  const token = compactName(slug.replace(/^the-/, ''));
  if (!clan) return false;
  if (name && (clan === name || clan.includes(name) || name.includes(clan))) return true;
  return token.length >= 3 && (clan.includes(token) || token.includes(clan));
}

interface PistolRound {
  name: string;
  win: boolean;
}

function isOtGame(game: TeamMapAppearance, scores: Map<number, GameScore>): boolean {
  const score = scores.get(game.gameId);
  return isOvertime(score, (score?.hi ?? 0) + (score?.lo ?? 0));
}

/** The team list lines game ids up with the wrong map names, so the map comes from the game itself. */
function applyRealMaps(
  games: TeamMapAppearance[],
  scores: Map<number, GameScore>,
): TeamMapAppearance[] {
  const mapped: TeamMapAppearance[] = [];
  for (const game of games) {
    const score = scores.get(game.gameId);
    if (!score?.mapName) continue;
    mapped.push({
      ...game,
      mapKey: mapKey(score.mapName),
      gameNumber: score.number || game.gameNumber,
    });
  }
  return mapped;
}

function rankedAppearances(
  games: TeamMapAppearance[],
  mapName: string,
  exclude: Set<number>,
  scores: Map<number, GameScore>,
  team: { id: number; name: string; slug: string },
): TeamMapAppearance[] {
  return games
    .filter((game) => game.mapKey === mapKey(mapName) && !exclude.has(game.gameId))
    .sort((a, b) => {
      const time = Date.parse(b.playedAt) - Date.parse(a.playedAt);
      if (time !== 0) return time;
      return b.gameNumber - a.gameNumber;
    })
    .filter((game) => {
      const score = scores.get(game.gameId);
      if (!score) return false;
      const known =
        score.winnerTeamId === team.id ||
        nameMatches(score.winnerName, team.name, team.slug) ||
        nameMatches(score.loserName, team.name, team.slug);
      if (!known) return false;
      return score.hi + score.lo >= MIN_ROUNDS;
    });
}

function regulationAppearances(
  games: TeamMapAppearance[],
  mapName: string,
  exclude: Set<number>,
  scores: Map<number, GameScore>,
  team: { id: number; name: string; slug: string },
): TeamMapAppearance[] {
  return rankedAppearances(games, mapName, exclude, scores, team)
    .filter((game) => !isOtGame(game, scores))
    .slice(0, SAMPLE_SIZE);
}

function listedAppearances(
  ranked: TeamMapAppearance[],
  scores: Map<number, GameScore>,
): TeamMapAppearance[] {
  const regulation = ranked.filter((game) => !isOtGame(game, scores)).slice(0, SAMPLE_SIZE);
  if (regulation.length === 0) {
    return ranked.filter((game) => isOtGame(game, scores)).slice(0, SAMPLE_SIZE);
  }
  const oldest = regulation[regulation.length - 1]!;
  const cutoff = Date.parse(oldest.playedAt);
  const ids = new Set(regulation.map((game) => game.gameId));
  return ranked.filter((game) => {
    if (ids.has(game.gameId)) return true;
    if (!isOtGame(game, scores)) return false;
    const time = Date.parse(game.playedAt);
    if (time !== cutoff) return time > cutoff;
    return game.gameNumber >= oldest.gameNumber;
  });
}

async function loadRoundFacts(ids: number[]): Promise<{
  pistols: Map<number, PistolRound[]>;
  plants: Map<number, NamedValue[]>;
  sides: Map<number, SideLine[]>;
}> {
  const pistols = new Map<number, PistolRound[]>();
  const plants = new Map<number, NamedValue[]>();
  const sides = new Map<number, SideLine[]>();
  const unique = [...new Set(ids)];
  for (let offset = 0; offset < unique.length; offset += 8) {
    const chunk = unique.slice(offset, offset + 8);
    if (chunk.length === 0) continue;
    const page = await bo3Get<Page<Bo3Game>>('games', {
      'page[limit]': chunk.length,
      'filter[games.id][in]': chunk.join(','),
      with: 'game_rounds',
    }).catch(() => ({ results: [] as Bo3Game[] }));
    for (const game of page.results ?? []) {
      const pistolRows: PistolRound[] = [];
      const planted = new Map<string, number>();
      const bySide = new Map<string, SideLine>();
      for (const round of game.game_rounds ?? []) {
        for (const clan of round.game_round_team_clans ?? []) {
          const name = clan.clan_name ?? '';
          if (clan.pistol_round) {
            pistolRows.push({
              name,
              win: clan.win === 1 || clan.win === true,
            });
          }
          if (!name) continue;
          planted.set(name, (planted.get(name) ?? 0) + (clan.bomb_plants ?? 0));
          const side = clan.team_side === 'CT' || clan.team_side === 'T' ? clan.team_side : null;
          if (!side) continue;
          const key = `${name}|${side}`;
          const line = bySide.get(key) ?? { name, side, won: 0, played: 0 };
          line.played += 1;
          if (clan.win === 1 || clan.win === true) line.won += 1;
          bySide.set(key, line);
        }
      }
      pistols.set(game.id, pistolRows);
      plants.set(
        game.id,
        [...planted.entries()].map(([name, value]) => ({ name, value })),
      );
      sides.set(game.id, [...bySide.values()]);
    }
  }
  return { pistols, plants, sides };
}

interface WeaponStatLine {
  weapon_name?: string;
  weapon_slug?: string;
  kills_sum?: number;
}

interface GameWeaponRow {
  clan_name?: string;
  steam_profile?: { player_weapons_stats?: WeaponStatLine[] };
}

function isKnifeWeapon(line: WeaponStatLine): boolean {
  const slug = (line.weapon_slug ?? '').toLowerCase();
  const name = (line.weapon_name ?? '').toLowerCase();
  return slug === 'knife' || name === 'knife';
}

function isZeusWeapon(line: WeaponStatLine): boolean {
  const slug = (line.weapon_slug ?? '').toLowerCase();
  const name = (line.weapon_name ?? '').toLowerCase();
  return slug.includes('zeus') || name.includes('zeus') || slug.includes('taser') || name.includes('taser');
}

interface GamePlayerStatRow {
  kills?: number;
  headshots?: number;
  death?: number;
  damage?: number;
  adr?: number;
  clan_name?: string;
  enemy_clan_name?: string;
  steam_profile?: {
    nickname?: string;
    player?: { slug?: string; nickname?: string };
  };
}

/**
 * Player history from BO3 stops around the last 30 maps. Team samples go further back,
 * so fill gaps from the per-game players_stats feed.
 */
async function fillMissingPlayerGames(
  games: TeamMapAppearance[],
  histories: Map<string, PlayerHistory>,
  scores: Map<number, GameScore>,
): Promise<void> {
  const needed = [...new Set(games.map((game) => game.gameId))].filter((gameId) => {
    for (const history of histories.values()) {
      if (!history.general.some((game) => game.game_id === gameId)) return true;
    }
    return false;
  });
  if (needed.length === 0) return;

  const byId = new Map(games.map((game) => [game.gameId, game]));
  await mapPool(needed, 3, async (gameId) => {
    const rows = await bo3Get<GamePlayerStatRow[]>(`games/${gameId}/players_stats`).catch(
      () => [] as GamePlayerStatRow[],
    );
    const score = scores.get(gameId);
    const appearance = byId.get(gameId);
    const rounds = score ? score.hi + score.lo : 0;
    for (const row of Array.isArray(rows) ? rows : []) {
      const slug = row.steam_profile?.player?.slug;
      if (!slug) continue;
      const history = histories.get(slug);
      if (!history || history.general.some((game) => game.game_id === gameId)) continue;
      history.general.push({
        game_id: gameId,
        game_map_name: score?.mapName || appearance?.mapKey,
        game_begin_at: appearance?.playedAt || undefined,
        enemy_team_name: row.enemy_clan_name || appearance?.opponent,
        rounds_count: rounds || undefined,
        stats: [
          {
            kills: row.kills ?? 0,
            headshots: row.headshots ?? 0,
            death: row.death,
            damage: row.damage ?? (row.adr != null && rounds > 0 ? row.adr * rounds : undefined),
          },
        ],
      });
    }
  });
  console.log(`[bo3] filled player maps for ${needed.length} game(s)`);
}

async function loadWeaponKills(ids: number[]): Promise<Map<number, ClanWeapons[]>> {
  const weapons = new Map<number, ClanWeapons[]>();
  const unique = [...new Set(ids)];
  for (const id of unique) {
    let rows: GameWeaponRow[] = [];
    try {
      rows = await bo3Get<GameWeaponRow[]>(`games/${id}/weapons_stats`);
    } catch {
      continue;
    }
    const byClan = new Map<string, ClanWeapons>();
    for (const row of Array.isArray(rows) ? rows : []) {
      const name = row.clan_name ?? '';
      if (!name) continue;
      const current = byClan.get(name) ?? { name, knife: 0, zeus: 0 };
      for (const line of row.steam_profile?.player_weapons_stats ?? []) {
        const kills = line.kills_sum ?? 0;
        if (isKnifeWeapon(line)) current.knife += kills;
        if (isZeusWeapon(line)) current.zeus += kills;
      }
      byClan.set(name, current);
    }
    weapons.set(id, [...byClan.values()]);
  }
  return weapons;
}

function teamSideSummary(
  sample: TeamMapAppearance[],
  scores: Map<number, GameScore>,
  sides: Map<number, SideLine[]>,
  team: { id: number; name: string; slug: string },
): Pick<TeamMapRecord, 'ctWinRate' | 'tWinRate' | 'popularScore'> {
  const full: string[] = [];
  let ctWon = 0;
  let ctPlayed = 0;
  let tWon = 0;
  let tPlayed = 0;
  for (const game of sample) {
    const score = scores.get(game.gameId);
    if (!score) continue;
    const won = score.winnerTeamId === team.id || nameMatches(score.winnerName, team.name, team.slug);
    full.push(`${won ? score.hi : score.lo}:${won ? score.lo : score.hi}`);
    for (const line of sides.get(game.gameId) ?? []) {
      if (!nameMatches(line.name, team.name, team.slug)) continue;
      if (line.side === 'CT') {
        ctWon += line.won;
        ctPlayed += line.played;
      } else {
        tWon += line.won;
        tPlayed += line.played;
      }
    }
  }
  return {
    ctWinRate: sideRate(ctWon, ctPlayed),
    tWinRate: sideRate(tWon, tPlayed),
    popularScore: popularScore(full),
  };
}

const EMPTY_SIDES: Pick<TeamMapRecord, 'ctWinRate' | 'tWinRate' | 'popularScore'> = {
  ctWinRate: null,
  tWinRate: null,
  popularScore: null,
};

function teamRecord(
  games: TeamMapAppearance[],
  mapName: string,
  exclude: Set<number>,
  scores: Map<number, GameScore>,
  pistols: Map<number, PistolRound[]>,
  sides: Map<number, SideLine[]>,
  team: { id: number; name: string; slug: string },
): TeamMapRecord {
  const ranked = rankedAppearances(games, mapName, exclude, scores, team);
  const sample = ranked.filter((game) => !isOtGame(game, scores)).slice(0, SAMPLE_SIZE);
  const listed = listedAppearances(ranked, scores);

  const rowFor = (game: TeamMapAppearance): TeamMapGame => {
    const score = scores.get(game.gameId)!;
    const won =
      score.winnerTeamId === team.id || nameMatches(score.winnerName, team.name, team.slug);
    return {
      opponent: shortName(game.opponent || '—', game.opponentSlug || 'x'),
      scoreFor: won ? score.hi : score.lo,
      scoreAgainst: won ? score.lo : score.hi,
      won,
      playedAt: game.playedAt,
      overtime: isOtGame(game, scores),
    };
  };
  const rows = listed.map(rowFor);
  let pistolWins = 0;
  let pistolPlayed = 0;
  for (const game of sample) {
    for (const round of pistols.get(game.gameId) ?? []) {
      if (!nameMatches(round.name, team.name, team.slug)) continue;
      pistolPlayed += 1;
      if (round.win) pistolWins += 1;
    }
  }
  const pistolWinRate = pistolPlayed === 0 ? null : Math.round((pistolWins / pistolPlayed) * 100);
  if (sample.length === 0) {
    return {
      winRate: null,
      wins: 0,
      mapsUsed: 0,
      averageTotal: null,
      pistolWinRate: null,
      pistolWins: 0,
      pistolPlayed: 0,
      ...EMPTY_SIDES,
      games: rows,
    };
  }
  const statRows = sample.map(rowFor);
  const wins = statRows.filter((game) => game.won).length;
  return {
    winRate: Math.round((wins / statRows.length) * 100),
    wins,
    mapsUsed: statRows.length,
    averageTotal: mean(sample.map((game) => scores.get(game.gameId)!.hi + scores.get(game.gameId)!.lo)),
    pistolWinRate,
    ...teamSideSummary(sample, scores, sides, team),
    pistolWins,
    pistolPlayed,
    games: rows,
  };
}

const MAP_PICK = 1;
const MAP_LEFT = 3;
const DUST_ORIGIN = 'https://www.dust2.us';

interface DustCard {
  teams: [string, string];
  path: string;
}

interface DustVetoStep {
  mapKey: string;
  kind: 'pick' | 'left';
  teamName?: string;
}

function decodeHtml(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

async function dustGet(path: string): Promise<string> {
  const response = await fetch(`${DUST_ORIGIN}${path}`, {
    headers: {
      Accept: 'text/html',
      'User-Agent': 'cs-stats/0.1',
    },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`Dust2 ${response.status} ${path}`);
  return response.text();
}

function parseDustIndex(html: string): DustCard[] {
  const cards: DustCard[] = [];
  for (const part of html.split('data-scorebot-match-id="').slice(1)) {
    const href = part.match(/href="(\/matches\/\d+\/[^"]+)"/)?.[1];
    if (!href) continue;
    const teams = [...part.slice(0, 8000).matchAll(/class="team text-ellipsis"[\s\S]*?alt="([^"]+)"/g)].map(
      (match) => decodeHtml(match[1] ?? ''),
    );
    if (teams.length < 2 || !teams[0] || !teams[1]) continue;
    cards.push({ teams: [teams[0], teams[1]], path: href });
  }
  return cards;
}

function parseDustVeto(html: string): DustVetoStep[] {
  const steps: DustVetoStep[] = [];
  for (const part of html.split('<div class="standard-box map-container ').slice(1)) {
    const map = decodeHtml(part.match(/map-container-map-name">([^<]+)/)?.[1]?.trim() ?? '');
    const key = mapKey(map);
    if (!key || !MAP_TITLES[key]) continue;
    if (part.startsWith('map-leftover')) {
      steps.push({ mapKey: key, kind: 'left' });
      continue;
    }
    if (!part.startsWith('map-picked')) continue;
    const team = part.match(/map-container-team-logo-container[\s\S]{0,500}?alt="([^"]+)"/)?.[1];
    steps.push({ mapKey: key, kind: 'pick', teamName: team ? decodeHtml(team) : undefined });
  }
  return steps;
}

function dustCardMatches(card: DustCard, match: Bo3Match): boolean {
  const sides = [
    { name: match.team1?.name ?? '', slug: match.team1?.slug ?? '' },
    { name: match.team2?.name ?? '', slug: match.team2?.slug ?? '' },
  ];
  return card.teams.every((team) =>
    sides.some((side) => nameMatches(team, side.name, side.slug)),
  );
}

async function loadDustVeto(match: Bo3Match, cards: DustCard[]): Promise<Bo3MatchMap[]> {
  const card = cards.find((item) => dustCardMatches(item, match));
  if (!card) return [];
  const html = await dustGet(card.path);
  return parseDustVeto(html).map((step, index) => {
    const team = [match.team1, match.team2].find(
      (side) => side && step.teamName && nameMatches(step.teamName, side.name, side.slug),
    );
    return {
      choice_type: step.kind === 'left' ? MAP_LEFT : MAP_PICK,
      order: index + 1,
      team_id: team?.id ?? null,
      maps: { map_name: step.mapKey, name: mapTitle(step.mapKey) },
      teams: team
        ? { id: team.id, name: team.name }
        : step.teamName
          ? { name: step.teamName }
          : null,
    };
  });
}

function applyVetoMaps(match: Bo3Match): void {
  const steps = match.match_maps ?? [];
  const ordered = [
    ...steps.filter((step) => step.choice_type === MAP_PICK),
    ...steps.filter((step) => step.choice_type === MAP_LEFT),
  ];
  const games = [...(match.games ?? [])].sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
  const used = new Set(games.map((game) => mapKey(game.map_name)).filter(Boolean));
  for (const game of games) {
    if (game.map_name) continue;
    const slot = ordered[(game.number ?? 0) - 1];
    const key = mapKey(slot?.maps?.map_name || slot?.maps?.name || '');
    if (!key || !MAP_TITLES[key] || used.has(key)) continue;
    game.map_name = key;
    used.add(key);
  }
}

function pickLabel(
  game: Bo3Game,
  rows: Bo3MatchMap[],
  teams: [TeamRef, TeamRef],
  team1Id: number,
  team2Id: number,
): string | undefined {
  const key = mapKey(game.map_name ?? '');
  const row = rows.find((item) => {
    if (item.choice_type !== MAP_PICK && item.choice_type !== MAP_LEFT) return false;
    if (item.game_id != null && item.game_id === game.id) return true;
    const name = item.maps?.map_name || item.maps?.name || '';
    return key !== '' && mapKey(name) === key;
  });
  if (!row || row.choice_type === MAP_LEFT) return undefined;
  const teamId = row.team_id ?? row.teams?.id ?? 0;
  if (teamId === team1Id) return teams[0].name;
  if (teamId === team2Id) return teams[1].name;
  return row.teams?.name || row.teams?.acronym || undefined;
}

function vetoCount(match: Bo3Match): number {
  return (match.match_maps ?? []).filter(
    (item) => item.choice_type === MAP_PICK || item.choice_type === MAP_LEFT,
  ).length;
}

async function loadVeto(match: Bo3Match, cards: DustCard[]): Promise<void> {
  if (match.status !== 'current') return;
  try {
    const detail = await bo3Get<{ match_maps?: Bo3MatchMap[] | null }>(
      `matches/${encodeURIComponent(match.slug)}`,
    );
    match.match_maps = detail.match_maps ?? [];
  } catch (error) {
    console.warn(`[bo3] veto ${match.slug} unavailable`, error);
    match.match_maps = [];
  }
  if (vetoCount(match) === 0) {
    try {
      const dust = await loadDustVeto(match, cards);
      if (dust.length > 0) match.match_maps = dust;
    } catch (error) {
      console.warn(`[dust] veto ${match.slug} unavailable`, error);
    }
  }
  applyVetoMaps(match);
  console.log(`[bo3] veto ${match.slug} ${vetoCount(match)}`);
}

function buildMaps(
  match: Bo3Match,
  teams: [TeamRef, TeamRef],
  rosters: [Bo3Player[], Bo3Player[]],
  histories: Map<string, PlayerHistory>,
  scores: Map<number, GameScore>,
  teamMaps: Map<number, TeamMapAppearance[]>,
  pistols: Map<number, PistolRound[]>,
  grenadeAverages: Map<string, MapGrenadeAverage>,
  plants: Map<number, NamedValue[]>,
  weapons: Map<number, ClanWeapons[]>,
  sides: Map<number, SideLine[]>,
): MapStats[] {
  const team1Id = match.team1?.id ?? match.team1_id ?? 0;
  const team2Id = match.team2?.id ?? match.team2_id ?? 0;
  const games = [...(match.games ?? [])]
    .filter((game) => game.map_name)
    .sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
  const exclude = new Set((match.games ?? []).map((game) => game.id));
  const specialFor = (mapName: string, teamId: number, team: Bo3Team | null | undefined) =>
    teamSpecials(teamMaps.get(teamId) ?? [], mapName, exclude, scores, plants, weapons, {
      id: teamId,
      name: team?.name ?? '',
      slug: team?.slug ?? '',
    });
  const teamSide = (teamId: number, team: Bo3Team | null | undefined) => ({
    id: teamId,
    name: team?.name ?? '',
    slug: team?.slug ?? '',
  });
  const sampleGamesFor = (mapName: string, teamId: number, team: Bo3Team | null | undefined) =>
    regulationAppearances(teamMaps.get(teamId) ?? [], mapName, exclude, scores, teamSide(teamId, team));
  const formFor = (mapName: string): [TeamMapRecord, TeamMapRecord] => [
    teamRecord(teamMaps.get(team1Id) ?? [], mapName, exclude, scores, pistols, sides, teamSide(team1Id, match.team1)),
    teamRecord(teamMaps.get(team2Id) ?? [], mapName, exclude, scores, pistols, sides, teamSide(team2Id, match.team2)),
  ];
  let liveAssigned = match.status !== 'current';

  const rowsFor = (mapName: string, gameId: number | null, status: MatchStatus): PlayerMapStats[] => {
    const sampleGames: [TeamMapAppearance[], TeamMapAppearance[]] = [
      sampleGamesFor(mapName, team1Id, match.team1),
      sampleGamesFor(mapName, team2Id, match.team2),
    ];
    return rosters.flatMap((roster, index) =>
      roster.map((player) => {
        const history = histories.get(player.slug) ?? EMPTY_HISTORY;
        const teamGames = sampleGames[index]!;
        const row: PlayerMapStats = {
          player: { id: player.slug, name: player.nickname, teamId: teams[index]!.id },
          bySide: { CT: emptySide(), T: emptySide() },
          projection: projectionFor(history, mapName, exclude, scores, teamGames),
          recent: recentPoints(history, mapName, exclude, scores, teamGames),
        };
        if (gameId != null && status !== 'upcoming') {
          const actual = actualFor(history, gameId, status);
          if (actual) row.mapTotals = actual;
        }
        return row;
      }),
    );
  };

  const series: MapStats[] = games.map((game) => {
    const scored = game.winner_clan_score != null && game.loser_clan_score != null;
    let status: MatchStatus = 'upcoming';
    if (scored) status = 'finished';
    else if (!liveAssigned) {
      status = 'live';
      liveAssigned = true;
    }
    const outcome: MapOutcome = status === 'finished' ? 'draw' : 'in_progress';
    return {
      mapId: String(game.id),
      mapName: mapTitle(game.map_name ?? ''),
      seriesNumber: game.number ?? 0,
      pickLabel: pickLabel(game, match.match_maps ?? [], teams, team1Id, team2Id),
      score: orientedScore(game, team1Id, team2Id),
      status,
      statMode: 'map' as const,
      teamStats: [placeholderTeam(teams[0], outcome), placeholderTeam(teams[1], outcome)],
      grenades: [
        {
          ...teamGrenades(
            rosters[0],
            histories,
            game.map_name ?? '',
            exclude,
            scores,
            sampleGamesFor(game.map_name ?? '', team1Id, match.team1),
          ),
          ...specialFor(game.map_name ?? '', team1Id, match.team1),
        },
        {
          ...teamGrenades(
            rosters[1],
            histories,
            game.map_name ?? '',
            exclude,
            scores,
            sampleGamesFor(game.map_name ?? '', team2Id, match.team2),
          ),
          ...specialFor(game.map_name ?? '', team2Id, match.team2),
        },
      ],
      grenadeAverage: grenadeAverages.get(mapKey(game.map_name)),
      form: formFor(game.map_name ?? ''),
      playerStats: rowsFor(game.map_name ?? '', game.id, status),
    };
  });

  const played = new Set(games.map((game) => mapKey(game.map_name)));
  const forecastOutcome: MapOutcome = 'in_progress';
  const forecast: MapStats[] = MAP_POOL.filter((key) => {
    if (played.has(key)) return false;
    if (formFor(key).some((record) => record.mapsUsed > 0 || record.games.length > 0)) return true;
    return rowsFor(key, null, 'upcoming').some((row) => (row.projection?.mapsUsed ?? 0) > 0);
  }).map((key) => ({
    mapId: `forecast:${key}`,
    mapName: mapTitle(key),
    score: { team1: 0, team2: 0 },
    status: 'upcoming' as const,
    statMode: 'map' as const,
    forecastOnly: true,
    teamStats: [
      placeholderTeam(teams[0], forecastOutcome),
      placeholderTeam(teams[1], forecastOutcome),
    ],
    grenades: [
      {
        ...teamGrenades(rosters[0], histories, key, exclude, scores, sampleGamesFor(key, team1Id, match.team1)),
        ...specialFor(key, team1Id, match.team1),
      },
      {
        ...teamGrenades(rosters[1], histories, key, exclude, scores, sampleGamesFor(key, team2Id, match.team2)),
        ...specialFor(key, team2Id, match.team2),
      },
    ],
    grenadeAverage: grenadeAverages.get(key),
    form: formFor(key),
    playerStats: rowsFor(key, null, 'upcoming'),
  }));

  return [...series, ...forecast];
}

function isUnreachable(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const cause = (error as Error & { cause?: { code?: string } }).cause;
  const code = cause?.code ?? '';
  return (
    code === 'UND_ERR_CONNECT_TIMEOUT' ||
    code === 'ENOTFOUND' ||
    code === 'ECONNREFUSED' ||
    code === 'ECONNRESET' ||
    code === 'ETIMEDOUT' ||
    error.message.includes('fetch failed') ||
    error.message.includes('Connect Timeout')
  );
}

async function readSnapshot(now: number): Promise<LiveMatch[] | null> {
  try {
    const parsed = JSON.parse(await readFile(SNAPSHOT_URL, 'utf8')) as {
      fetchedAt?: string;
      matches?: LiveMatch[];
    };
    const fetchedAt = Date.parse(parsed.fetchedAt ?? '');
    if (!Number.isFinite(fetchedAt) || now - fetchedAt > SNAPSHOT_MAX_AGE_MS) return null;
    return (parsed.matches ?? []).filter((match) => {
      if (match.status === 'live' || match.status === 'halftime') return true;
      const start = Date.parse(match.startsAt);
      return Number.isFinite(start) && start >= now - START_GRACE_MS && start <= now + SCHEDULE_WINDOW_MS;
    });
  } catch {
    return null;
  }
}

export async function loadRealBoard(now = Date.now()): Promise<LiveMatch[]> {
  try {
    const matches = await loadLiveBoard(now);
    await writeFile(
      SNAPSHOT_URL,
      JSON.stringify({ fetchedAt: new Date(now).toISOString(), matches }),
    ).catch(() => undefined);
    return matches;
  } catch (error) {
    if (!isUnreachable(error)) throw error;
    const saved = await readSnapshot(now);
    if (!saved) throw error;
    console.warn('[bo3] api.bo3.gg is unreachable from this machine; using the saved board');
    return saved;
  }
}

async function loadScheduledMatches(now: number): Promise<Bo3Match[]> {
  const rows: Bo3Match[] = [];
  const limit = 40;
  const windowEnd = now + SCHEDULE_WINDOW_MS;
  for (let offset = 0; offset < 400; offset += limit) {
    const page = await bo3Get<Page<Bo3Match>>('matches', {
      scope: 'widget-matches',
      'page[offset]': offset,
      'page[limit]': limit,
      sort: 'start_date',
      'filter[matches.status][in]': 'current,upcoming',
      'filter[matches.discipline_id][eq]': 1,
      with: 'teams,tournament,games',
    });
    const batch = page.results ?? [];
    if (batch.length === 0) break;
    rows.push(...batch);
    const lastStart = Date.parse(batch[batch.length - 1]?.start_date ?? '');
    if (Number.isFinite(lastStart) && lastStart > windowEnd) break;
    if (batch.length < limit) break;
  }
  return rows;
}

async function loadLiveBoard(now: number): Promise<LiveMatch[]> {
  const selected = (await loadScheduledMatches(now))
    .filter(
      (match) =>
        match.team1?.name &&
        match.team2?.name &&
        match.tournament?.tier_rank === 1 &&
        inWindow(match, now),
    )
    .sort((a, b) => {
      const live = Number(b.status === 'current') - Number(a.status === 'current');
      if (live !== 0) return live;
      return Date.parse(a.start_date) - Date.parse(b.start_date);
    })
    .slice(0, MAX_MATCHES);

  let dustCards: DustCard[] = [];
  if (selected.some((match) => match.status === 'current')) {
    try {
      dustCards = parseDustIndex(await dustGet('/matches'));
    } catch (error) {
      console.warn('[dust] match list unavailable', error);
    }
  }
  for (const match of selected) await loadVeto(match, dustCards);

  const rosters = new Map<number, Bo3Player[]>();
  const teamIds = [
    ...new Set(
      selected.flatMap((match) => [match.team1?.id, match.team2?.id].filter((id): id is number => id != null)),
    ),
  ];
  await mapPool(teamIds, 4, async (teamId) => {
    rosters.set(teamId, await loadRoster(teamId).catch(() => []));
  });

  const slugs = [
    ...new Set([...rosters.values()].flatMap((players) => players.map((player) => player.slug))),
  ];
  const histories = new Map<string, PlayerHistory>();
  await mapPool(slugs, 4, async (slug) => {
    histories.set(slug, await loadHistory(slug));
  });

  const teamsById = new Map<number, Bo3Team>();
  for (const match of selected) {
    if (match.team1) teamsById.set(match.team1.id, match.team1);
    if (match.team2) teamsById.set(match.team2.id, match.team2);
  }
  const teamMaps = new Map<number, TeamMapAppearance[]>();
  await mapPool([...teamsById.values()], 4, async (team) => {
    teamMaps.set(team.id, await loadTeamMaps(team.slug).catch(() => []));
  });
  console.log(
    `[bo3] team maps ${[...teamMaps.entries()].map(([id, games]) => `${id}:${games.length}`).join(' ')}`,
  );

  const candidateIds: number[] = [];
  for (const match of selected) {
    const exclude = new Set((match.games ?? []).map((game) => game.id));
    const names = new Set<string>(MAP_POOL);
    for (const team of [match.team1, match.team2]) {
      if (!team) continue;
      for (const player of rosters.get(team.id) ?? []) {
        const history = histories.get(player.slug);
        if (!history) continue;
        for (const name of names) {
          const ids = history.general
            .filter(
              (game) =>
                mapKey(game.game_map_name) === name &&
                !exclude.has(game.game_id) &&
                (game.rounds_count ?? 0) >= MIN_ROUNDS,
            )
            .sort((a, b) => Date.parse(b.game_begin_at ?? '') - Date.parse(a.game_begin_at ?? ''))
            .slice(0, 12)
            .map((game) => game.game_id);
          candidateIds.push(...ids);
        }
      }
    }
  }
  for (const games of teamMaps.values()) candidateIds.push(...games.map((game) => game.gameId));
  const scores = await loadScores(candidateIds);
  for (const [teamId, games] of teamMaps) {
    teamMaps.set(teamId, applyRealMaps(games, scores));
  }
  const sampleAppearances: TeamMapAppearance[] = [];
  for (const match of selected) {
    const exclude = new Set((match.games ?? []).map((game) => game.id));
    for (const team of [match.team1, match.team2]) {
      if (!team) continue;
      const side = { id: team.id, name: team.name, slug: team.slug };
      const games = teamMaps.get(team.id) ?? [];
      for (const key of MAP_POOL) {
        sampleAppearances.push(...regulationAppearances(games, key, exclude, scores, side));
      }
    }
  }
  await fillMissingPlayerGames(sampleAppearances, histories, scores);
  const pistolIds: number[] = [];
  for (const [teamId, games] of teamMaps) {
    const team = teamsById.get(teamId);
    if (!team) continue;
    const side = { id: team.id, name: team.name, slug: team.slug };
    for (const key of MAP_POOL) {
      pistolIds.push(
        ...regulationAppearances(games, key, new Set(), scores, side).map((game) => game.gameId),
      );
    }
  }
  const { pistols, plants, sides } = await loadRoundFacts(pistolIds);
  const weapons = await loadWeaponKills(pistolIds);
  const playedIds = new Set(selected.flatMap((match) => (match.games ?? []).map((game) => game.id)));
  const grenadeAverages = new Map<string, MapGrenadeAverage>();
  const grenadeLines = new Map<string, TeamGrenadeTotals[]>();
  for (const key of MAP_POOL) {
    const lines = [...rosters.values()].map((roster) =>
      teamGrenades(roster, histories, key, playedIds, scores),
    );
    grenadeLines.set(key, lines);
    grenadeAverages.set(key, grenadeAverage(lines));
  }
  const mapBoard: MapBoardRow[] = MAP_POOL.flatMap((key) => {
    const grenades = grenadeAverages.get(key) ?? { heKills: null, fireKills: null, teamsUsed: 0 };
    const totals: number[] = [];
    const bombs: number[] = [];
    const knives: number[] = [];
    const knifeTotals: number[] = [];
    const zeuses: number[] = [];
    const zeusTotals: number[] = [];
    const seen = new Map<number, TeamMapAppearance>();
    for (const [teamId, games] of teamMaps) {
      const team = teamsById.get(teamId);
      if (!team) continue;
      const side = { id: team.id, name: team.name, slug: team.slug };
      const record = teamRecord(games, key, playedIds, scores, pistols, sides, side);
      if (record.averageTotal != null) totals.push(record.averageTotal);
      const special = teamSpecials(games, key, playedIds, scores, plants, weapons, side);
      if (special.bombPlants != null) bombs.push(special.bombPlants);
      if (special.knifeKills != null) knives.push(special.knifeKills);
      if (special.knifeTotal != null) knifeTotals.push(special.knifeTotal);
      if (special.zeusKills != null) zeuses.push(special.zeusKills);
      if (special.zeusTotal != null) zeusTotals.push(special.zeusTotal);
      for (const game of regulationAppearances(games, key, playedIds, scores, side)) {
        const previous = seen.get(game.gameId);
        if (!previous || Date.parse(game.playedAt) > Date.parse(previous.playedAt)) seen.set(game.gameId, game);
      }
    }
    const ordered = [...seen.values()].sort((a, b) => {
      const time = Date.parse(b.playedAt) - Date.parse(a.playedAt);
      if (time !== 0) return time;
      return b.gameNumber - a.gameNumber;
    });
    const fullScores: string[] = [];
    let ctWon = 0;
    let ctPlayed = 0;
    let tWon = 0;
    let tPlayed = 0;
    for (const game of ordered) {
      const score = scores.get(game.gameId);
      if (score) fullScores.push(`${score.hi}:${score.lo}`);
      for (const line of sides.get(game.gameId) ?? []) {
        if (line.side === 'CT') {
          ctWon += line.won;
          ctPlayed += line.played;
        } else {
          tWon += line.won;
          tPlayed += line.played;
        }
      }
    }
    const lines = grenadeLines.get(key) ?? [];
    const row: MapBoardRow = {
      mapName: mapTitle(key),
      heKills: grenades.heKills,
      fireKills: grenades.fireKills,
      heTotal: sumKnown(lines.map((line) => line.heTotal ?? null)),
      fireTotal: sumKnown(lines.map((line) => line.fireTotal ?? null)),
      grenadeTeams: grenades.teamsUsed,
      averageTotal: mean(totals),
      totalTeams: totals.length,
      bombPlants: mean(bombs),
      knifeKills: mean(knives),
      knifeTotal: sumKnown(knifeTotals),
      zeusKills: mean(zeuses),
      zeusTotal: sumKnown(zeusTotals),
      ctWinRate: sideRate(ctWon, ctPlayed),
      tWinRate: sideRate(tWon, tPlayed),
      popularScore: popularScore(fullScores),
    };
    if (row.heKills == null && row.fireKills == null && row.averageTotal == null) return [];
    return [row];
  });
  const updatedAt = new Date(now).toISOString();

  return selected.map((match) => {
    const teams: [TeamRef, TeamRef] = [teamRef(match.team1!), teamRef(match.team2!)];
    const rosterPair: [Bo3Player[], Bo3Player[]] = [
      rosters.get(match.team1!.id) ?? [],
      rosters.get(match.team2!.id) ?? [],
    ];
    const maps = buildMaps(
      match,
      teams,
      rosterPair,
      histories,
      scores,
      teamMaps,
      pistols,
      grenadeAverages,
      plants,
      weapons,
      sides,
    );
    const liveMap = maps.find((map) => map.status === 'live');
    return {
      id: match.slug,
      eventName: match.tournament?.name || 'CS2',
      status: match.status === 'current' ? 'live' : 'upcoming',
      startsAt: match.start_date,
      updatedAt,
      teams,
      seriesScore: {
        team1: match.team1_score ?? 0,
        team2: match.team2_score ?? 0,
      },
      currentMapId: liveMap?.mapId ?? maps[0]?.mapId ?? null,
      maps,
      mapBoard,
    };
  });
}
