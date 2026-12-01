import type { TeamGrenadeTotals, TeamRef } from '../types/stats';

interface TeamGrenadeStripProps {
  teams: [TeamRef, TeamRef];
  grenades: [TeamGrenadeTotals, TeamGrenadeTotals];
}

function formatValue(value: number | null): string {
  if (value == null) return '—';
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function TeamGrenadeStrip({ teams, grenades }: TeamGrenadeStripProps) {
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
            <span>
              Бомбы <strong>{formatValue(line.bombPlants ?? null)}</strong>
            </span>
            <span>
              Нож <strong>{formatValue(line.knifeKills ?? null)}</strong>
            </span>
            <span>
              Zeus <strong>{formatValue(line.zeusKills ?? null)}</strong>
            </span>
          </div>
        );
      })}
    </div>
  );
}
