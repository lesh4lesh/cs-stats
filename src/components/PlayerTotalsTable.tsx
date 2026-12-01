import type { PlayerMapStats, TeamRef } from '../types/stats';

interface PlayerTotalsTableProps {
  players: PlayerMapStats[];
  teams: [TeamRef, TeamRef];
  mapName: string;
}

function formatValue(value: number | null | undefined): string {
  if (value == null) return '—';
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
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
                      <td className="stats-table__proj">{formatValue(row.projection?.kills)}</td>
                      <td className="stats-table__proj">{formatValue(row.projection?.awpKills)}</td>
                      <td className="stats-table__proj">{formatValue(row.projection?.headshots)}</td>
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
