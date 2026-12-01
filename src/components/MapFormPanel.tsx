import type { MatchMapStats, PlayerMapForm, TeamMapForm } from '../types/stats';

interface MapFormPanelProps {
  stats: MatchMapStats;
  mapName: string;
}

export function MapFormPanel({ stats, mapName }: MapFormPanelProps) {
  const [teamA, teamB] = stats.teams;
  const formA = stats.teamMapForm[0].find((r) => r.mapName === mapName);
  const formB = stats.teamMapForm[1].find((r) => r.mapName === mapName);
  const playersA = stats.playerMapForm[0].filter((r) => r.mapName === mapName);
  const playersB = stats.playerMapForm[1].filter((r) => r.mapName === mapName);

  if (!formA || !formB) {
    return <p className="empty-state">Нет формы по этой карте.</p>;
  }

  return (
    <div className="map-form">
      <div className="map-form__teams">
        <TeamFormCard teamName={teamA.shortName} form={formA} />
        <TeamFormCard teamName={teamB.shortName} form={formB} />
      </div>

      <section className="map-form__players" aria-label={`Игроки · ${mapName}`}>
        <h3 className="section-title section-title--sm">Игроки · {mapName}</h3>
        <div className="map-form__player-grids">
          <PlayerFormTable teamName={teamA.shortName} rows={playersA} />
          <PlayerFormTable teamName={teamB.shortName} rows={playersB} />
        </div>
      </section>
    </div>
  );
}

function TeamFormCard({ teamName, form }: { teamName: string; form: TeamMapForm }) {
  return (
    <article className="team-form-card">
      <header className="team-form-card__head">
        <h3>{teamName}</h3>
        <span className="team-form-card__wr">{form.winRate}%</span>
      </header>
      <dl className="stat-list">
        <div>
          <dt>Карт сыграно</dt>
          <dd>{form.mapsPlayed}</dd>
        </div>
        <div>
          <dt>Победы / поражения</dt>
          <dd>
            {form.wins}–{form.losses}
          </dd>
        </div>
        <div>
          <dt>Ср. раунды (за / против)</dt>
          <dd>
            {form.avgRoundsFor} / {form.avgRoundsAgainst}
          </dd>
        </div>
      </dl>
    </article>
  );
}

function PlayerFormTable({
  teamName,
  rows,
}: {
  teamName: string;
  rows: PlayerMapForm[];
}) {
  const sorted = [...rows].sort((a, b) => b.rating - a.rating);
  return (
    <div className="player-form">
      <h4 className="player-form__title">{teamName}</h4>
      <div className="table-wrap">
        <table className="stats-table stats-table--compact">
          <thead>
            <tr>
              <th>Игрок</th>
              <th title="Карт">N</th>
              <th title="Rating">R</th>
              <th title="ADR">ADR</th>
              <th title="K/D">K/D</th>
              <th title="HS %">HS%</th>
              <th title="AWP / карта">AWP</th>
              <th title="Opening / карта">OF</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => {
              const kd =
                row.deaths === 0 ? row.kills : Math.round((row.kills / row.deaths) * 100) / 100;
              return (
                <tr key={`${row.player.id}-${row.mapName}`}>
                  <td className="stats-table__player">{row.player.name}</td>
                  <td>{row.mapsPlayed}</td>
                  <td>{row.rating}</td>
                  <td>{row.adr}</td>
                  <td>{kd}</td>
                  <td>{row.hsPercent}</td>
                  <td>{row.awpKillsPerMap}</td>
                  <td>{row.openingFragsPerMap}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
