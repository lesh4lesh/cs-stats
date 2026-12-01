import type { MapBoardRow } from '../types/stats';

interface MapBoardProps {
  rows: MapBoardRow[];
}

function formatValue(value: number | null): string {
  if (value == null) return '—';
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function MapBoard({ rows }: MapBoardProps) {
  if (rows.length === 0) {
    return <p className="empty-state">По картам пока нет выборки.</p>;
  }

  return (
    <section className="map-board" aria-label="Статистика по картам">
      <div className="table-wrap">
        <table className="stats-table map-board__table">
          <thead>
            <tr>
              <th>Карта</th>
              <th>Осколочные</th>
              <th>Зажигательные</th>
              <th>Бомбы</th>
              <th>Нож</th>
              <th>Zeus</th>
              <th>Тотал</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.mapName}>
                <td className="stats-table__player">{row.mapName}</td>
                <td className="stats-table__proj">{formatValue(row.heKills)}</td>
                <td className="stats-table__proj">{formatValue(row.fireKills)}</td>
                <td className="stats-table__proj">{formatValue(row.bombPlants)}</td>
                <td className="stats-table__proj">{formatValue(row.knifeKills)}</td>
                <td className="stats-table__proj">{formatValue(row.zeusKills)}</td>
                <td className="stats-table__proj">{formatValue(row.averageTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="table-legend">
        Среднее среди команд на доске, без овертайма. Бомбы — установки за карту. Нож и Zeus —
        убийства команды. Тотал — среднее число раундов.
      </p>
    </section>
  );
}
