import type { TeamMapRecord, TeamRef } from '../types/stats';

interface TeamMapFormProps {
  teams: [TeamRef, TeamRef];
  form: [TeamMapRecord, TeamMapRecord];
}

function formatTotal(value: number | null): string {
  if (value == null) return '—';
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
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
              </header>
              {record.games.length === 0 ? (
                <p className="map-form__empty">Нет карт в выборке</p>
              ) : (
                <ol className="map-form__games">
                  {record.games.map((game, gameIndex) => (
                    <li key={`${game.playedAt}-${game.opponent}-${gameIndex}`}>
                      <span>{game.opponent}</span>
                      <strong className={game.won ? 'is-win' : 'is-loss'}>
                        {game.scoreFor}:{game.scoreAgainst}
                      </strong>
                    </li>
                  ))}
                </ol>
              )}
            </article>
          );
        })}
      </div>
      <p className="map-form__note">
        Последние 5 карт без овертайма. Тотал — среднее число раундов. Пистолеты — доля
        выигранных пистолетных раундов на этих картах.
      </p>
    </section>
  );
}
