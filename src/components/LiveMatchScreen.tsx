import { useMemo, useState } from 'react';
import type { LiveMatch, Side } from '../types/stats';
import { MatchHeader } from './MatchHeader';
import { MapSelector } from './MapSelector';
import { SideToggle } from './SideToggle';
import { TeamStatsPanel } from './TeamStatsPanel';
import { PlayerStatsTable } from './PlayerStatsTable';
import { PlayerTotalsTable } from './PlayerTotalsTable';
import { TeamGrenadeStrip } from './TeamGrenadeStrip';
import { TeamMapForm } from './TeamMapForm';

interface LiveMatchScreenProps {
  match: LiveMatch;
  now: number;
}

export function LiveMatchScreen({ match, now }: LiveMatchScreenProps) {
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
    return (
      <div className="live-match">
        <MatchHeader match={match} now={now} />
        <p className="empty-state empty-state--inline">
          Карта ещё не выбрана. Прогноз по киллам, хедшотам и AWP появится после вето.
        </p>
      </div>
    );
  }

  const mapLevel = map.statMode === 'map';
  const scoreLabel =
    map.status === 'upcoming' && map.score.team1 === 0 && map.score.team2 === 0
      ? '— : —'
      : `${map.score.team1} : ${map.score.team2}`;

  return (
    <div className="live-match">
      <MatchHeader match={match} now={now} />

      <div className="live-match__toolbar">
        <MapSelector
          maps={match.maps}
          selectedMapId={map.mapId}
          onSelect={setSelectedMapId}
        />
        {mapLevel ? null : <SideToggle side={side} onChange={setSide} />}
      </div>

      <div className="live-match__map-score" aria-live="polite">
        <span>{map.mapName}</span>
        <strong>{scoreLabel}</strong>
      </div>

      {mapLevel ? (
        <>
          {map.form ? <TeamMapForm teams={match.teams} form={map.form} /> : null}
          {map.grenades ? (
            <TeamGrenadeStrip
              teams={match.teams}
              grenades={map.grenades}
              average={map.grenadeAverage}
            />
          ) : null}
          <PlayerTotalsTable players={map.playerStats} teams={match.teams} mapName={map.mapName} />
        </>
      ) : (
        <>
          <TeamStatsPanel teamStats={map.teamStats} side={side} />
          <PlayerStatsTable players={map.playerStats} teams={match.teams} side={side} />
        </>
      )}
    </div>
  );
}
