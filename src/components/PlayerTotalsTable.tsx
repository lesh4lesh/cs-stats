import { Fragment, useState } from 'react';
import type { PlayerMapStats, TeamRef } from '../types/stats';
import { PlayerKillChart } from './PlayerKillChart';

interface PlayerTotalsTableProps {
  players: PlayerMapStats[];
  teams: [TeamRef, TeamRef];
  mapName: string;
}

type StatKey = 'kills' | 'awpKills' | 'headshots' | 'adr' | 'kd';

function shownValue(value: number | null | undefined, key: StatKey = 'kills'): number | null {
  if (value == null) return null;
  const factor = key === 'kd' ? 100 : 10;
  return Math.round(value * factor) / factor;
}

function formatValue(value: number | null | undefined, key: StatKey = 'kills'): string {
  const shown = shownValue(value, key);
  if (shown == null) return '—';
  if (key === 'kd') return shown.toFixed(2);
  if (key === 'adr') return shown.toFixed(1);
  return Number.isInteger(shown) ? String(shown) : shown.toFixed(1);
}

function teamBest(players: PlayerMapStats[], teamId: string, key: StatKey): number | null {
  let best: number | null = null;
  for (const row of players) {
    if (row.player.teamId !== teamId) continue;
    const value = shownValue(row.projection?.[key], key);
    if (value == null) continue;
    if (best == null || value > best) best = value;
  }
  return best;
}

function cellClass(
  value: number | null | undefined,
  ownBest: number | null,
  otherBest: number | null,
  key: StatKey = 'kills',
): string {
  const shown = shownValue(value, key);
  if (shown == null || shown === 0 || ownBest == null || ownBest === 0 || shown !== ownBest) {
    return 'stats-table__proj';
  }
  if (otherBest != null && ownBest < otherBest) return 'stats-table__proj is-best is-best--lower';
  return 'stats-table__proj is-best';
}

export function PlayerTotalsTable({ players, teams, mapName }: PlayerTotalsTableProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const sorted = [...players].sort((a, b) => {
    const teamOrder =
      teams.findIndex((team) => team.id === a.player.teamId) -
      teams.findIndex((team) => team.id === b.player.teamId);
    if (teamOrder !== 0) return teamOrder;
    const aKills = a.projection?.kills ?? -1;
    const bKills = b.projection?.kills ?? -1;
    return bKills - aKills;
  });

  const bestFor = (teamId: string, key: StatKey) => teamBest(sorted, teamId, key);

  return (
    <section className="player-stats" aria-label={`Тоталы игроков, ${mapName}`}>
      <div className="roster-split">
        {teams.map((team, teamIndex) => {
          const rows = sorted.filter((row) => row.player.teamId === team.id);
          const other = teams[teamIndex === 0 ? 1 : 0];
          return (
            <div className="table-wrap" key={team.id}>
              <table className="stats-table stats-table--compact">
                <caption className="stats-table__caption">{team.shortName}</caption>
                <thead>
                  <tr>
                    <th>Игрок</th>
                    <th title="Среднее убийств по последним картам без овертайма">K</th>
                    <th title="Среднее убийств с AWP">AWP</th>
                    <th title="Среднее хедшотов">HS</th>
                    <th title="Средний урон за раунд">ADR</th>
                    <th title="Среднее отношение убийств к смертям">KD</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const open = openId === row.player.id;
                    return (
                      <Fragment key={row.player.id}>
                        <tr
                          className={open ? 'is-open' : undefined}
                          onClick={() => setOpenId(open ? null : row.player.id)}
                          onKeyDown={(event) => {
                            if (event.key !== 'Enter' && event.key !== ' ') return;
                            event.preventDefault();
                            setOpenId(open ? null : row.player.id);
                          }}
                          tabIndex={0}
                          role="button"
                          aria-expanded={open}
                        >
                          <td className="stats-table__player">{row.player.name}</td>
                          <td
                            className={cellClass(
                              row.projection?.kills,
                              bestFor(team.id, 'kills'),
                              bestFor(other.id, 'kills'),
                              'kills',
                            )}
                          >
                            {formatValue(row.projection?.kills, 'kills')}
                          </td>
                          <td
                            className={cellClass(
                              row.projection?.awpKills,
                              bestFor(team.id, 'awpKills'),
                              bestFor(other.id, 'awpKills'),
                              'awpKills',
                            )}
                          >
                            {formatValue(row.projection?.awpKills, 'awpKills')}
                          </td>
                          <td
                            className={cellClass(
                              row.projection?.headshots,
                              bestFor(team.id, 'headshots'),
                              bestFor(other.id, 'headshots'),
                              'headshots',
                            )}
                          >
                            {formatValue(row.projection?.headshots, 'headshots')}
                          </td>
                          <td
                            className={cellClass(
                              row.projection?.adr,
                              bestFor(team.id, 'adr'),
                              bestFor(other.id, 'adr'),
                              'adr',
                            )}
                          >
                            {formatValue(row.projection?.adr, 'adr')}
                          </td>
                          <td
                            className={cellClass(
                              row.projection?.kd,
                              bestFor(team.id, 'kd'),
                              bestFor(other.id, 'kd'),
                              'kd',
                            )}
                          >
                            {formatValue(row.projection?.kd, 'kd')}
                          </td>
                        </tr>
                        {open ? (
                          <tr className="stats-table__chart-row">
                            <td colSpan={6} className="stats-table__chart">
                              <div className="stats-table__chart-fit">
                                <PlayerKillChart
                                  playerName={row.player.name}
                                  mapName={mapName}
                                  points={row.recent ?? []}
                                />
                              </div>
                            </td>
                          </tr>
                        ) : null}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>
      <p className="table-legend">
        Прогноз на карту целиком: среднее по последним 7 картам команды без овертайма.
      </p>
    </section>
  );
}
