# CS STATS

Расписание матчей CS2 + **историческая / недавняя форма команд и игроков по картам**.

Стек: **Vite + React + TypeScript** + лёгкий Node schedule worker.  
Данные идут через типизированный адаптер `StatsProvider`. Live tick / GOTV board **не** является основным UX.

## Что показывает UI

1. **Идут сейчас** — матчи в окне «сейчас».
2. **Ближайшие 2 дня** — upcoming в том же окне.
3. По выбранному матчу — **форма по картам** (winrate команды, раунды; игроки: rating, ADR, K/D, HS%, AWP/карта, opening/карта).

Это **не** live round-by-round статистика.

## Быстрый старт (mock, без API)

```bash
npm install
npm run dev
```

Откройте `http://127.0.0.1:5173` (или порт Vite).  
`MockStatsProvider` отдаёт демо-расписание (live + upcoming) и seeded map form.

## Расписание с Liquipedia (free schedule)

Worker ходит в **Liquipedia MediaWiki API** (`Liquipedia:Matches`, gzip + User-Agent), фильтрует ongoing / next 2 days, обогащает map form из локального каталога / seeded mock. При ошибке или пустом окне — **mock fallback**.

```bash
npm run dev:schedule
```

- API: `http://127.0.0.1:8787` (`/api/schedule`, `/api/matches/:id/map-stats`)
- Web: `http://127.0.0.1:5173` с `VITE_STATS_PROVIDER=api`

Только API:

```bash
npm run dev:api
curl -s http://127.0.0.1:8787/api/schedule | head
```

Принудительный mock на сервере: `SCHEDULE_PROVIDER=mock`.

### Env

См. `.env.example`:

| Variable | Meaning |
| --- | --- |
| `VITE_STATS_PROVIDER` | `auto` \| `mock` \| `api` \| `liquipedia` |
| `VITE_SCHEDULE_API_BASE` | Schedule worker base (default `http://127.0.0.1:8787`) |
| `SCHEDULE_API_PORT` | Default `8787` |
| `SCHEDULE_PROVIDER` | `auto` (Liquipedia → mock) \| `mock` |

**Attribution:** при Liquipedia в UI показывается credit (CC BY-SA 3.0). Map form — локальный catalog/mock, не страница HLTV.

## Архитектура

```
Liquipedia MediaWiki API  ──► schedule worker ──HTTP──► ApiStatsProvider ──► UI
                                      │
                              mock fallback + map catalog
                                      ▲
                             StatsProvider interface
                                      │
                             MockStatsProvider (default UI)
```

Ключевые файлы:

- `src/providers/StatsProvider.ts` — интерфейс (`getSchedule`, `getMatchMapStats`)
- `src/providers/MockStatsProvider.ts` — fallback
- `src/providers/ApiStatsProvider.ts` — клиент к worker
- `server/schedule/liquipedia.ts` — парсер ticker cards
- `server/scheduleServer.ts` — HTTP API
- `src/providers/mapStatsCatalog.ts` — historical map form

## Legacy GOTV (не primary)

Код ingest worker остаётся в `server/gotv` / `server/index.ts` для экспериментов:

```bash
npm run dev:gotv:api   # только GOTV worker
```

Основной UI на него больше не завязан.

## Команды

```bash
npm run dev            # UI + mock
npm run dev:api        # schedule worker
npm run dev:schedule   # worker (Liquipedia/auto) + UI api
npm run build
npm run typecheck:server
npm run lint
```
