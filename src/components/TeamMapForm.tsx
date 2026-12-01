import type { TeamMapRecord, TeamRef } from '../types/stats';

interface TeamMapFormProps {
  teams: [TeamRef, TeamRef];
  form: [TeamMapRecord, TeamMapRecord];
}

function formatTotal(value: number | null): string {
  if (value == null) return '—';
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function formatRate(value: number | null): string {
  return value == null ? '—' : `${value}%`;
}

function formatPlayed(iso: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return '';
  const year = new Intl.DateTimeFormat('ru-RU', {
    year: 'numeric',
    timeZone: 'Europe/Moscow',
  });
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    ...(year.format(date) !== year.format(new Date()) ? { year: 'numeric' as const } : {}),
    timeZone: 'Europe/Moscow',
  }).format(date);
}

export function TeamMapForm({ teams, form }: TeamMapFormProps) {
  return (
    <section className="map-form" aria-label="Последние карты команд">
      <div className="table-wrap">
        <table className="stats-table map-form__table">
          <thead>
            <tr>
              <th>Команда</th>
              <th>Винрейт</th>
              <th>Тотал</th>
              <th>Пистолеты</th>
              <th>КТ</th>
              <th>Т</th>
              <th>Счёт</th>
            </tr>
          </thead>
          <tbody>
            {teams.map((team, index) => {
              const record = form[index]!;
              const rate =
                record.winRate == null ? '—' : `${record.winRate}% · ${record.wins}/${record.mapsUsed}`;
              const pistols =
                record.pistolWinRate == null
                  ? '—'
                  : `${record.pistolWinRate}% · ${record.pistolWins}/${record.pistolPlayed}`;
              return (
                <tr key={team.id}>
                  <td className="stats-table__player">{team.shortName}</td>
                  <td className="stats-table__proj">{rate}</td>
                  <td className="stats-table__proj">{formatTotal(record.averageTotal)}</td>
                  <td className="stats-table__proj">{pistols}</td>
                  <td className="stats-table__proj">{formatRate(record.ctWinRate)}</td>
                  <td className="stats-table__proj">{formatRate(record.tWinRate)}</td>
                  <td className="stats-table__proj">{record.popularScore ?? '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="map-form__grid">
        {teams.map((team, index) => {
          const record = form[index]!;
          return (
            <article className="map-form__team" key={team.id}>
              <p className="map-form__name">{team.shortName}</p>
              {record.games.length === 0 ? (
                <p className="map-form__empty">Нет карт в выборке</p>
              ) : (
                <ol className="map-form__games">
                  {record.games.map((game, gameIndex) => {
                    const played = formatPlayed(game.playedAt);
                    return (
                    <li key={`${game.playedAt}-${game.opponent}-${gameIndex}`}>
                      <span className="map-form__match">
                        <span>{game.opponent}</span>
                        {played ? (
                          <time className="map-form__date" dateTime={game.playedAt}>
                            {played}
                          </time>
                        ) : null}
                      </span>
                      <strong className={game.won ? 'is-win' : 'is-loss'}>
                        {game.scoreFor}:{game.scoreAgainst}
                        {game.overtime ? <span className="map-form__ot"> ОТ</span> : null}
                      </strong>
                    </li>
                    );
                  })}
                </ol>
              )}
            </article>
          );
        })}
      </div>
      <p className="map-form__note">
        Последние 5 карт. Овертайм отмечен «ОТ» и не входит в проценты, тотал и прогнозы.
        КТ и Т — доля выигранных раундов на стороне. Счёт — самый частый на этих картах.
      </p>
    </section>
  );
}
