import { useMemo, useState } from 'react';
import type { LiveMatch, Side } from '../types/stats';
import { MatchHeader } from './MatchHeader';
import { MapSelector } from './MapSelector';
import { SideToggle } from './SideToggle';
import { TeamStatsPanel } from './TeamStatsPanel';
import { PlayerStatsTable } from './PlayerStatsTable';

interface LiveMatchScreenProps {
  match: LiveMatch;
}

export function LiveMatchScreen({ match }: LiveMatchScreenProps) {
  const defaultMapId = match.currentMapId ?? match.maps[0]?.mapId ?? '';
  const [selectedMapId, setSelectedMapId] = useState(defaultMapId);
  const [side, setSide] = useState<Side>('CT');

  // Keep selection valid if maps change.
  const mapId = match.maps.some((m) => m.mapId === selectedMapId)
    ? selectedMapId
    : defaultMapId;

  const map = useMemo(
    () => match.maps.find((m) => m.mapId === mapId) ?? match.maps[0],
    [match.maps, mapId],
  );

  if (!map) {
    return <p className="empty-state">Нет данных по картам.</p>;
  }

  return (
    <div className="live-match">
      <MatchHeader match={match} />

      <div className="live-match__toolbar">
        <MapSelector
          maps={match.maps}
          selectedMapId={map.mapId}
          onSelect={setSelectedMapId}
        />
        <SideToggle side={side} onChange={setSide} />
      </div>

      <div className="live-match__map-score" aria-live="polite">
        <span>{map.mapName}</span>
        <strong>
          {map.score.team1} : {map.score.team2}
        </strong>
      </div>

      <TeamStatsPanel teamStats={map.teamStats} side={side} />
      <PlayerStatsTable players={map.playerStats} teams={match.teams} side={side} />
    </div>
  );
}
