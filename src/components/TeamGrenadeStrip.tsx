import type { MapGrenadeAverage, TeamGrenadeTotals, TeamRef } from '../types/stats';

interface TeamGrenadeStripProps {
  teams: [TeamRef, TeamRef];
  grenades: [TeamGrenadeTotals, TeamGrenadeTotals];
  average?: MapGrenadeAverage;
}

function teamsLabel(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} команды`;
  return `${count} команд`;
}

function formatValue(value: number | null): string {
  if (value == null) return '—';
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function TeamGrenadeStrip({ teams, grenades, average }: TeamGrenadeStripProps) {
  return (
    <div className="grenade-strip" aria-label="Гранаты команды на карте">
      {teams.map((team, index) => {
        const line = grenades[index]!;
        return (
          <div className="grenade-strip__team" key={team.id}>
            <span className="grenade-strip__name">{team.shortName}</span>
            <span>
              Осколочные <strong>{formatValue(line.heKills)}</strong>
            </span>
            <span>
              Зажигательные <strong>{formatValue(line.fireKills)}</strong>
            </span>
          </div>
        );
      })}
      {average ? (
        <p className="grenade-strip__avg">
          Среднее среди {teamsLabel(average.teamsUsed)}: осколочные{' '}
          <strong>{formatValue(average.heKills)}</strong>
          {' · '}
          зажигательные <strong>{formatValue(average.fireKills)}</strong>
        </p>
      ) : null}
    </div>
  );
}
