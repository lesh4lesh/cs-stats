# CS STATS

Greenfield live-статистика матчей Counter-Strike.

Стек: **Vite + React + TypeScript** + Node GOTV ingest worker (`cs2parser`).  
Данные идут через типизированный адаптер `StatsProvider`. Официальный «про» API не используется — free path = **GOTV HTTP broadcast parse** (см. research notes).

## Быстрый старт (mock)

Без релея UI работает на `MockStatsProvider`:

```bash
cd /agent/cs-stats
npm install
npm run dev
```

Обычно `http://localhost:5173`.

## GOTV mode (рекомендуемый free path)

### 1) Fixture (без живого релея — для разработки UI)

Поднимает ingest worker со **скриптованным GOTV-shaped** потоком + веб:

```bash
npm run dev:gotv
```

- API: `http://127.0.0.1:8787`
- Web: `http://127.0.0.1:5173` с `VITE_STATS_PROVIDER=gotv`

Fixture — не публичный API и не «фейковый официальный фид»; это локальный насос тех же агрегаторов, что и live parse.

### 2) Свой HTTP GOTV relay

1. Поднимите CS2 server + relay (`tv_broadcast 1`, `tv_broadcast_url …`) или любой совместимый HTTP relay (`/sync`, `/full`, `/delta`).
2. Задайте URL(и) матча:

```bash
export GOTV_RELAY_URLS="http://127.0.0.1:8080/<token>/"
export GOTV_EVENT_NAME="Local cup"
export GOTV_TV_DELAY_HINT_SEC=105
export GOTV_FIXTURE=0
npm run dev:gotv:relay
```

Публичного всегда-он pro-релея нет — нужен **свой** server/relay или URL, к которому у вас есть доступ. Примеры self-host: Valve broadcast protocol, community relays (`hltv-relay`, `cstv-cloudflare`, …).

### 3) Offline `.dem` soak

```bash
export GOTV_DEMO_PATH="/path/to/match.dem"
export GOTV_FIXTURE=0
npm run dev:api
```

Тот же `player_death` → агрегатор путь, что и у live broadcast.

### Client env

См. `.env.example`:

| Variable | Meaning |
| --- | --- |
| `VITE_STATS_PROVIDER` | `auto` \| `mock` \| `gotv` |
| `VITE_GOTV_API_BASE` | GOTV worker base (default `http://127.0.0.1:8787`) |

**Fallback:** если `VITE_STATS_PROVIDER` не `gotv` и `VITE_GOTV_API_BASE` не задан → `MockStatsProvider`.

### Worker env

| Variable | Meaning |
| --- | --- |
| `GOTV_RELAY_URLS` / `GOTV_RELAY_URL` | HTTP GOTV relay base URL(s) |
| `GOTV_DEMO_PATH` | Optional `.dem` path |
| `GOTV_FIXTURE` | `1` to force scripted pump; default on when no relay/demo |
| `GOTV_API_PORT` | Default `8787` |
| `GOTV_TV_DELAY_HINT_SEC` | UI latency hint (often ~105s competitive) |
| `GOTV_EVENT_NAME` | Event label in the header |

## Что показывает UI

1. **Шапка матча** — турнир, LIVE, счёт серии, время обновления (МСК), подпись источника / задержки GOTV.
2. **Вкладки карт** + **CT/T**.
3. **Команда (карта × сторона):** исход, средние тоталы, HE, incendiary/molotov.
4. **Игроки (карта × сторона):** kills, AWP, HS, opening frags.

## Архитектура

```
GOTV HTTP relay / .dem / fixture
        │
        ▼
 server/gotv (cs2parser DemoReader)
        │  player_death → kills / AWP / HS / openings / HE / fire
        ▼
 MatchStore ──HTTP/SSE──► GotvStatsProvider ──► UI
                              ▲
                     StatsProvider interface
                              │
                     MockStatsProvider (fallback)
```

Ключевые файлы:

- `src/providers/StatsProvider.ts` — интерфейс
- `src/providers/GotvStatsProvider.ts` — клиент к worker
- `src/providers/MockStatsProvider.ts` — fallback
- `server/gotv/session.ts` — `parseHttpBroadcast` / `parseDemo` / fixture
- `server/gotv/aggregator.ts` — метрики per map/side

## Команды

```bash
npm run dev           # только UI + mock
npm run dev:api       # только GOTV worker
npm run dev:gotv      # worker (fixture) + UI gotv
npm run build
npm run typecheck:server
npm run lint
```
