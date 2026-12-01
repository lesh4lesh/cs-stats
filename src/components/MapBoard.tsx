import type { MapBoardRow } from '../types/stats';

interface MapBoardProps {
  rows: MapBoardRow[];
}

function formatValue(value: number | null): string {
  if (value == null) return '—';
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function formatRate(value: number | null): string {
  return value == null ? '—' : `${value}%`;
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
      <div className="table-wrap map-board__sides">
        <table className="stats-table map-board__table">
          <thead>
            <tr>
              <th>Карта</th>
              <th>КТ</th>
              <th>Т</th>
              <th>Счёт</th>
              <th>Счёт КТ</th>
              <th>Счёт Т</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.mapName}-sides`}>
                <td className="stats-table__player">{row.mapName}</td>
                <td className="stats-table__proj">{formatRate(row.ctWinRate)}</td>
                <td className="stats-table__proj">{formatRate(row.tWinRate)}</td>
                <td className="stats-table__proj">{row.popularScore ?? '—'}</td>
                <td className="stats-table__proj">{row.popularCtScore ?? '—'}</td>
                <td className="stats-table__proj">{row.popularTScore ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="table-legend">
        Среднее среди команд на доске, без овертайма. Бомбы — установки за карту. Нож и Zeus —
        убийства команды. Тотал — среднее число раундов. КТ и Т — доля выигранных раундов на
        стороне. Счёт — самый частый итог, первым идёт победитель. Счёт КТ и Т — самый частый
        счёт этой стороны.
      </p>
    </section>
  );
}
