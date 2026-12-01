/** Active competitive map pool used for form tables. */
export const DEFAULT_MAP_POOL = [
  'Mirage',
  'Inferno',
  'Nuke',
  'Ancient',
  'Anubis',
  'Dust2',
  'Train',
] as const;

export type PoolMapName = (typeof DEFAULT_MAP_POOL)[number];
