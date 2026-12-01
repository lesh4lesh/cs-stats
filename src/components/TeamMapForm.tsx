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
      <div className="map-form__grid">
        {teams.map((team, index) => {
          const record = form[index]!;
          const rate =
            record.winRate == null ? '—' : `${record.winRate}% · ${record.wins}/${record.mapsUsed}`;
          return (
            <article className="map-form__team" key={team.id}>
              <header className="map-form__head">
                <span className="map-form__name">{team.shortName}</span>
                <span>
                  Винрейт <strong>{rate}</strong>
                </span>
                <span>
                  Тотал <strong>{formatTotal(record.averageTotal)}</strong>
                </span>
                <span>
                  Пистолеты{' '}
                  <strong>
                    {record.pistolWinRate == null
                      ? '—'
                      : `${record.pistolWinRate}% · ${record.pistolWins}/${record.pistolPlayed}`}
                  </strong>
                </span>
                <span>
                  КТ <strong>{formatRate(record.ctWinRate)}</strong>
                </span>
                <span>
                  Т <strong>{formatRate(record.tWinRate)}</strong>
                </span>
                <span>
                  Счёт <strong>{record.popularScore ?? '—'}</strong>
                </span>
                <span>
                  Счёт КТ <strong>{record.popularCtScore ?? '—'}</strong>
                </span>
                <span>
                  Счёт Т <strong>{record.popularTScore ?? '—'}</strong>
                </span>
              </header>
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
