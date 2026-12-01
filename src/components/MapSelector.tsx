import type { MapStats } from '../types/stats';

interface MapSelectorProps {
  maps: MapStats[];
  selectedMapId: string;
  onSelect: (mapId: string) => void;
}

export function MapSelector({ maps, selectedMapId, onSelect }: MapSelectorProps) {
  return (
    <div className="map-selector" role="tablist" aria-label="Карты матча">
      {maps.map((map) => {
        const selected = map.mapId === selectedMapId;
        return (
          <button
            key={map.mapId}
            type="button"
            role="tab"
            aria-selected={selected}
            className={`map-selector__tab${selected ? ' is-active' : ''}`}
            onClick={() => onSelect(map.mapId)}
          >
            <span className="map-selector__name">{map.mapName}</span>
            <span className="map-selector__score">
              {map.forecastOnly ? '—' : `${map.score.team1}:${map.score.team2}`}
            </span>
            <span className={`map-selector__status map-selector__status--${map.status}`}>
              {map.forecastOnly
                ? 'прогноз'
                : map.status === 'live'
                  ? 'идёт'
                  : map.status === 'halftime'
                    ? 'перерыв'
                    : map.status === 'finished'
                      ? 'итог'
                      : 'скоро'}
            </span>
          </button>
        );
      })}
    </div>
  );
}
