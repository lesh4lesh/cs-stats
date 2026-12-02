import type { TeamGrenadeTotals, TeamRef } from '../types/stats';

interface TeamGrenadeStripProps {
  teams: [TeamRef, TeamRef];
  grenades: [TeamGrenadeTotals, TeamGrenadeTotals];
}

function formatCount(total: number | null | undefined, average: number | null | undefined): string {
  const text = (value: number | null | undefined) => {
    if (value == null) return '—';
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
  };
  if (total == null && average == null) return '—';
  if (total == null) return text(average);
  if (average == null) return text(total);
  return `${text(total)} (${text(average)})`;
}

export function TeamGrenadeStrip({ teams, grenades }: TeamGrenadeStripProps) {
  return (
    <section className="team-counts" aria-label="Гранаты, нож и Zeus">
      <div className="table-wrap">
        <table className="stats-table team-counts__table">
          <thead>
            <tr>
              <th>Команда</th>
              <th>Осколочные</th>
              <th>Зажигательные</th>
              <th>Нож</th>
              <th>Zeus</th>
            </tr>
          </thead>
          <tbody>
            {teams.map((team, index) => {
              const line = grenades[index]!;
              return (
                <tr key={team.id}>
                  <td className="stats-table__player">{team.shortName}</td>
                  <td className="stats-table__proj">{formatCount(line.heTotal, line.heKills)}</td>
                  <td className="stats-table__proj">{formatCount(line.fireTotal, line.fireKills)}</td>
                  <td className="stats-table__proj">{formatCount(line.knifeTotal, line.knifeKills)}</td>
                  <td className="stats-table__proj">{formatCount(line.zeusTotal, line.zeusKills)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="table-legend">
        Осколочные, зажигательные, нож и Zeus: сумма за выборку, в скобках среднее за карту.
      </p>
    </section>
  );
}
