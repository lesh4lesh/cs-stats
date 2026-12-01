# CS STATS

Greenfield live-статистика матчей Counter-Strike.

Стек: **Vite + React + TypeScript**. Данные идут через типизированный адаптер `StatsProvider` (сейчас `MockStatsProvider` с live-shaped mock). Официальный API не придуман — реальный источник подключается отдельной реализацией интерфейса.

## Быстрый старт

```bash
cd /agent/cs-stats
npm install
npm run dev
```

Откройте URL из терминала (обычно `http://localhost:5173`).

### Другие команды

```bash
npm run build    # production-сборка
npm run preview  # локальный просмотр сборки
npm run lint     # oxlint
```

## Что показывает UI

1. **Шапка матча** — турнир, LIVE-бейдж, счёт серии, время обновления (МСК).
2. **Выбор карты** — вкладки карт серии со счётом и статусом.
3. **Переключатель стороны CT / T**.
4. **Командная статистика (на карту × сторону)** — исход, средние тоталы команды, убийства с HE и incendiary/molotov.
5. **Таблица игроков (на карту × сторону)** — kills, AWP kills, headshots, opening frags.

Mock-матч: NAVI vs Vitality (BLAST Premier Demo). Счёт на Inferno обновляется каждые ~2.5 с, пока матч `live`.

## Архитектура данных

```
src/providers/StatsProvider.ts   # интерфейс
src/providers/MockStatsProvider.ts
src/types/stats.ts               # типы снапшота
```

Чтобы подключить реальный фид:

1. Реализуйте `StatsProvider` (poll / WebSocket / SSE).
2. Верните его из `createStatsProvider()` в `src/providers/index.ts`.
3. UI менять не нужно, если форма `LiveMatch` сохраняется.

## Структура

```
src/
  components/     # Live UI
  hooks/          # useLiveMatch
  providers/      # StatsProvider + mock
  types/          # доменные типы
  styles/         # global.css
```
