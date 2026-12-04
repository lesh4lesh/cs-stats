import { useState } from 'react';
import type { PlayerRecentPoint } from '../types/stats';

interface PlayerKillChartProps {
  playerName: string;
  mapName: string;
  points: PlayerRecentPoint[];
}

type SeriesKey = 'kills' | 'awpKills' | 'headshots';

const SERIES: { key: SeriesKey; label: string; color: string }[] = [
  { key: 'kills', label: 'Киллы', color: 'var(--accent)' },
  { key: 'awpKills', label: 'AWP', color: 'var(--ct)' },
  { key: 'headshots', label: 'Хедшоты', color: 'var(--t)' },
];

const WIDTH = 640;
const HEIGHT = 220;
const PAD = { left: 32, right: 16, top: 16, bottom: 42 };

function matchLabel(point: PlayerRecentPoint): string {
  const date = new Date(point.playedAt);
  if (!Number.isFinite(date.getTime())) return point.opponent;
  const text = new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Europe/Moscow',
  }).format(date);
  return `${point.opponent}, ${text}`;
}

function shortName(name: string): string {
  return name.length > 12 ? `${name.slice(0, 11)}…` : name;
}

export function PlayerKillChart({ playerName, mapName, points }: PlayerKillChartProps) {
  const [hover, setHover] = useState<{ index: number; key: SeriesKey } | null>(null);

  if (points.length === 0) {
    return (
      <div className="kill-chart">
        <p className="kill-chart__title">{playerName}</p>
        <p className="kill-chart__empty">Нет карт без овертайма для графика.</p>
      </div>
    );
  }

  const max = Math.max(1, ...points.flatMap((point) => [point.kills, point.awpKills, point.headshots]));
  const innerW = WIDTH - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const xAt = (index: number) =>
    points.length === 1 ? PAD.left + innerW / 2 : PAD.left + (index / (points.length - 1)) * innerW;
  const yAt = (value: number) => PAD.top + (1 - value / max) * innerH;
  const line = (key: SeriesKey) => points.map((point, index) => `${xAt(index)},${yAt(point[key])}`).join(' ');
  const ticks = [0, Math.round(max / 2), max];
  const active = hover ? points[hover.index] : null;
  const activeSeries = hover ? SERIES.find((series) => series.key === hover.key) : null;

  return (
    <div className="kill-chart">
      <div className="kill-chart__head">
        <p className="kill-chart__title">{playerName}</p>
        <ul className="kill-chart__legend">
          {SERIES.map((series) => (
            <li key={series.key}>
              <span style={{ background: series.color }} />
              {series.label}
            </li>
          ))}
        </ul>
      </div>
      <div className="kill-chart__plot">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Киллы ${playerName} на ${mapName}`}>
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={PAD.left}
                x2={WIDTH - PAD.right}
                y1={yAt(tick)}
                y2={yAt(tick)}
                className="kill-chart__grid"
              />
              <text x={PAD.left - 8} y={yAt(tick) + 4} className="kill-chart__tick" textAnchor="end">
                {tick}
              </text>
            </g>
          ))}
          {SERIES.map((series) => (
            <polyline key={series.key} points={line(series.key)} fill="none" stroke={series.color} strokeWidth="2.5" />
          ))}
          {points.map((point, index) => (
            <text key={`${point.playedAt}-${index}`} x={xAt(index)} y={HEIGHT - 14} className="kill-chart__label" textAnchor="middle">
              {shortName(point.opponent)}
            </text>
          ))}
          {SERIES.map((series) =>
            points.map((point, index) => {
              const on = hover?.index === index && hover.key === series.key;
              return (
                <g key={`${series.key}-${index}`}>
                  <circle
                    cx={xAt(index)}
                    cy={yAt(point[series.key])}
                    r="12"
                    fill="transparent"
                    onMouseEnter={() => setHover({ index, key: series.key })}
                    onMouseLeave={() => setHover(null)}
                  />
                  <circle
                    cx={xAt(index)}
                    cy={yAt(point[series.key])}
                    r={on ? 6 : 4.5}
                    fill={series.color}
                    stroke="#0c1118"
                    strokeWidth="1.5"
                    pointerEvents="none"
                  />
                </g>
              );
            }),
          )}
        </svg>
        {active && activeSeries && hover ? (
          <p
            className="kill-chart__tip"
            style={{
              left: `${(xAt(hover.index) / WIDTH) * 100}%`,
              top: `${(yAt(active[activeSeries.key]) / HEIGHT) * 100}%`,
            }}
          >
            <strong>
              {activeSeries.label} {active[activeSeries.key]}
            </strong>
            <span>{matchLabel(active)}</span>
          </p>
        ) : null}
      </div>
      <p className="kill-chart__note">Последние карты команды на {mapName} без овертайма, слева старше.</p>
    </div>
  );
}
