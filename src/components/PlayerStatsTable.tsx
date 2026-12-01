import type { PlayerMapStats, Side, TeamRef } from '../types/stats';

interface PlayerStatsTableProps {
  players: PlayerMapStats[];
  teams: [TeamRef, TeamRef];
  side: Side;
}

export function PlayerStatsTable({ players, teams, side }: PlayerStatsTableProps) {
  const sorted = [...players].sort((a, b) => {
    const teamOrder =
      teams.findIndex((t) => t.id === a.player.teamId) -
      teams.findIndex((t) => t.id === b.player.teamId);
    if (teamOrder !== 0) return teamOrder;
    return b.bySide[side].kills - a.bySide[side].kills;
  });

  return (
    <section className="player-stats" aria-label={`Игровая статистика (${side})`}>
      <h2 className="section-title">
        Игроки <span className={`side-chip side-chip--${side}`}>{side}</span>
      </h2>
      <div className="table-wrap">
        <table className="stats-table">
          <thead>
            <tr>
              <th>Игрок</th>
              <th>Команда</th>
              <th title="Убийства">K</th>
              <th title="Убийства с AWP">AWP</th>
              <th title="Хедшоты">HS</th>
              <th title="Открывающие фраги">OF</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => {
              const s = row.bySide[side];
              const team = teams.find((t) => t.id === row.player.teamId);
              return (
                <tr key={`${row.player.id}-${side}`}>
                  <td className="stats-table__player">{row.player.name}</td>
                  <td>{team?.shortName ?? '—'}</td>
                  <td>{s.kills}</td>
                  <td>{s.awpKills}</td>
                  <td>{s.headshots}</td>
                  <td>{s.openingFrags}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="table-legend">
        K — убийства · AWP — с AWP · HS — хедшоты · OF — opening frags
      </p>
    </section>
  );
}
