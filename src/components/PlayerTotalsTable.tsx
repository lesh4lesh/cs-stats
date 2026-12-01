import type { PlayerMapStats, TeamRef } from '../types/stats';

interface PlayerTotalsTableProps {
  players: PlayerMapStats[];
  teams: [TeamRef, TeamRef];
  mapName: string;
}

function shownValue(value: number | null | undefined): number | null {
  if (value == null) return null;
  return Math.round(value * 10) / 10;
}

function formatValue(value: number | null | undefined): string {
  const shown = shownValue(value);
  if (shown == null) return '—';
  return Number.isInteger(shown) ? String(shown) : shown.toFixed(1);
}

function columnBest(
  players: PlayerMapStats[],
  key: 'kills' | 'awpKills' | 'headshots',
): number | null {
  let best: number | null = null;
  for (const row of players) {
    const value = shownValue(row.projection?.[key]);
    if (value == null) continue;
    if (best == null || value > best) best = value;
  }
  return best;
}

export function PlayerTotalsTable({ players, teams, mapName }: PlayerTotalsTableProps) {
  const sorted = [...players].sort((a, b) => {
    const teamOrder =
      teams.findIndex((team) => team.id === a.player.teamId) -
      teams.findIndex((team) => team.id === b.player.teamId);
    if (teamOrder !== 0) return teamOrder;
    const aKills = a.projection?.kills ?? -1;
    const bKills = b.projection?.kills ?? -1;
    return bKills - aKills;
  });

  const bestKills = columnBest(sorted, 'kills');
  const bestAwp = columnBest(sorted, 'awpKills');
  const bestHeadshots = columnBest(sorted, 'headshots');
  const cellClass = (value: number | null | undefined, best: number | null) => {
    const shown = shownValue(value);
    return shown != null && shown === best ? 'stats-table__proj is-best' : 'stats-table__proj';
  };

  return (
    <section className="player-stats" aria-label={`Тоталы игроков, ${mapName}`}>
      <div className="roster-split">
        {teams.map((team) => {
          const rows = sorted.filter((row) => row.player.teamId === team.id);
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
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.player.id}>
                      <td className="stats-table__player">{row.player.name}</td>
                      <td className={cellClass(row.projection?.kills, bestKills)}>
                        {formatValue(row.projection?.kills)}
                      </td>
                      <td className={cellClass(row.projection?.awpKills, bestAwp)}>
                        {formatValue(row.projection?.awpKills)}
                      </td>
                      <td className={cellClass(row.projection?.headshots, bestHeadshots)}>
                        {formatValue(row.projection?.headshots)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>
      <p className="table-legend">
        Прогноз на карту целиком: среднее по последним 5 таким же картам без овертайма.
      </p>
    </section>
  );
}
