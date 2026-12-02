import { useMemo, useState } from 'react';
import type { LiveMatch, MapStats, Side } from '../types/stats';
import { MatchHeader } from './MatchHeader';
import { MapSelector } from './MapSelector';
import { SideToggle } from './SideToggle';
import { TeamStatsPanel } from './TeamStatsPanel';
import { PlayerStatsTable } from './PlayerStatsTable';
import { PlayerTotalsTable } from './PlayerTotalsTable';
import { TeamGrenadeStrip } from './TeamGrenadeStrip';
import { TeamMapForm, TeamMapGames } from './TeamMapForm';

function orderedMaps(maps: MapStats[]): MapStats[] {
  return [...maps].sort((a, b) => {
    if (!!a.forecastOnly !== !!b.forecastOnly) return a.forecastOnly ? 1 : -1;
    return (a.seriesNumber ?? 0) - (b.seriesNumber ?? 0);
  });
}

interface LiveMatchScreenProps {
  match: LiveMatch;
  now: number;
}

export function LiveMatchScreen({ match, now }: LiveMatchScreenProps) {
  const maps = useMemo(() => orderedMaps(match.maps), [match.maps]);
  const defaultMapId = match.currentMapId ?? maps[0]?.mapId ?? '';
  const [selectedMapId, setSelectedMapId] = useState(defaultMapId);
  const [side, setSide] = useState<Side>('CT');

  // Keep selection valid if maps change.
  const mapId = maps.some((m) => m.mapId === selectedMapId) ? selectedMapId : defaultMapId;

  const map = useMemo(() => maps.find((m) => m.mapId === mapId) ?? maps[0], [maps, mapId]);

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
  const showPicks = match.status === 'live' || match.status === 'halftime';
  const scoreLabel =
    map.status === 'upcoming' && map.score.team1 === 0 && map.score.team2 === 0
      ? '— : —'
      : `${map.score.team1} : ${map.score.team2}`;

  return (
    <div className="live-match">
      <MatchHeader match={match} now={now} />

      <div className="live-match__toolbar">
        <MapSelector
          maps={maps}
          selectedMapId={map.mapId}
          showPicks={showPicks}
          onSelect={setSelectedMapId}
        />
        {mapLevel ? null : <SideToggle side={side} onChange={setSide} />}
      </div>

      <div className="live-match__map-score" aria-live="polite">
        <span>
          {map.mapName}
          {showPicks && map.pickLabel ? (
            <span className="live-match__pick">{map.pickLabel}</span>
          ) : null}
        </span>
        <strong>{scoreLabel}</strong>
      </div>

      {mapLevel ? (
        <>
          {map.form ? <TeamMapForm teams={match.teams} form={map.form} /> : null}
          {map.grenades ? <TeamGrenadeStrip teams={match.teams} grenades={map.grenades} /> : null}
          {map.form ? <TeamMapGames teams={match.teams} form={map.form} /> : null}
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
