/** Normalize CS2 player_death.weapon strings into our metric buckets. */

const AWP = new Set(['awp']);

const HE = new Set(['hegrenade']);

/** Molotov throwable + resulting inferno burns (T side typically). */
const MOLOTOV = new Set(['molotov', 'inferno']);

/** CT incendiary grenade (and burns sometimes still tagged inferno — attributed by attacker side). */
const INCENDIARY = new Set(['incgrenade']);

export function isAwpWeapon(weapon: string): boolean {
  return AWP.has(normalize(weapon));
}

export function isHeWeapon(weapon: string): boolean {
  return HE.has(normalize(weapon));
}

/** Fire kill: molotov, incendiary, or inferno DoT. */
export function isFireWeapon(weapon: string): boolean {
  const w = normalize(weapon);
  return MOLOTOV.has(w) || INCENDIARY.has(w);
}

function normalize(weapon: string): string {
  return weapon.trim().toLowerCase().replace(/^weapon_/, '');
}
