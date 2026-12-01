import { useState } from 'react';
import type { StatsProvider } from '../providers/StatsProvider';
import { useSchedule } from '../hooks/useSchedule';
import { useMatchMapStats } from '../hooks/useMatchMapStats';
import { MatchList } from './MatchList';
import { MatchDetail } from './MatchDetail';

interface ScheduleBoardProps {
  provider: StatsProvider;
  providerKind: 'mock' | 'api';
}

export function ScheduleBoard({ provider, providerKind }: ScheduleBoardProps) {
  const { schedule, error, isLoading, refresh } = useSchedule(provider);
  const matches = schedule?.matches ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selectedExists = selectedId !== null && matches.some((m) => m.id === selectedId);
  const autoId =
    matches.find((m) => m.status === 'live')?.id ?? matches[0]?.id ?? null;
  const effectiveId = selectedExists ? selectedId : autoId;
  const selected = matches.find((m) => m.id === effectiveId) ?? null;

  const { stats, error: statsError, isLoading: statsLoading } = useMatchMapStats(
    provider,
    effectiveId,
  );

  const feedLabel =
    schedule?.provider === 'liquipedia'
      ? 'Liquipedia schedule'
      : providerKind === 'api'
        ? 'API (mock fallback)'
        : 'mock schedule';

  return (
    <div className="schedule-board">
      <div className="schedule-board__toolbar">
        <div>
          <h1 className="schedule-board__title">Расписание</h1>
          <p className="schedule-board__subtitle">
            Матчи сейчас и на ближайшие 2 дня · {feedLabel}
          </p>
        </div>
        <button type="button" className="ghost-btn" onClick={refresh} disabled={isLoading}>
          Обновить
        </button>
      </div>

      {isLoading && !schedule ? <p className="empty-state">Загрузка расписания…</p> : null}
      {error ? <p className="empty-state empty-state--error">{error}</p> : null}

      {schedule ? (
        <div className="schedule-board__grid">
          <MatchList
            matches={matches}
            selectedId={effectiveId}
            onSelect={setSelectedId}
          />
          {selected ? (
            <MatchDetail
              key={selected.id}
              match={selected}
              stats={stats}
              statsLoading={statsLoading}
              statsError={statsError}
            />
          ) : (
            <p className="empty-state">Выберите матч, чтобы увидеть форму по картам.</p>
          )}
        </div>
      ) : null}

      {schedule?.attribution ? (
        <p className="schedule-board__attr">{schedule.attribution}</p>
      ) : null}
    </div>
  );
}
