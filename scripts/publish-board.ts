import { mkdir, writeFile } from 'node:fs/promises';
import { loadRealBoard } from '../server/bo3/board.ts';

const matches = await loadRealBoard();
const dir = new URL('../public/', import.meta.url);
await mkdir(dir, { recursive: true });
await writeFile(
  new URL('board.json', dir),
  JSON.stringify({ fetchedAt: new Date().toISOString(), matches }),
);
console.log(`[board] wrote ${matches.length} match(es)`);
