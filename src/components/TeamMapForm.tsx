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

function shown(value: number | null, places = 0): number | null {
  if (value == null) return null;
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function cellClass(own: number | null, other: number | null): string {
  if (own == null || own === 0) return 'stats-table__proj';
  if (other != null && other !== 0 && own < other) return 'stats-table__proj is-best is-best--lower';
  return 'stats-table__proj is-best';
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
    <section className="map-form" aria-label="Статистика команд на карте">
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
            </tr>
          </thead>
          <tbody>
            {teams.map((team, index) => {
              const record = form[index]!;
              const other = form[index === 0 ? 1 : 0]!;
              const rate =
                record.winRate == null ? '—' : `${record.winRate}% · ${record.wins}/${record.mapsUsed}`;
              const pistols =
                record.pistolWinRate == null
                  ? '—'
                  : `${record.pistolWinRate}% · ${record.pistolWins}/${record.pistolPlayed}`;
              return (
                <tr key={team.id}>
                  <td className="stats-table__player">{team.shortName}</td>
                  <td className={cellClass(record.winRate, other.winRate)}>{rate}</td>
                  <td className={cellClass(shown(record.averageTotal, 1), shown(other.averageTotal, 1))}>
                    {formatTotal(record.averageTotal)}
                  </td>
                  <td className={cellClass(record.pistolWinRate, other.pistolWinRate)}>{pistols}</td>
                  <td className={cellClass(record.ctWinRate, other.ctWinRate)}>
                    {formatRate(record.ctWinRate)}
                  </td>
                  <td className={cellClass(record.tWinRate, other.tWinRate)}>{formatRate(record.tWinRate)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function TeamMapGames({ teams, form }: TeamMapFormProps) {
  return (
    <section className="map-form" aria-label="Последние карты команд">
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
        Последние 7 карт. Овертайм отмечен «ОТ» и не входит в проценты, тотал, прогнозы и график.
        КТ и Т — доля выигранных раундов на стороне.
      </p>
    </section>
  );
}
