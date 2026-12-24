import { HAIR_IDS } from '../data/characters';
import type { Match } from '../sim/Match';
import type { Look } from './CharacterRig';

export interface Kit {
  shoe?: string;
  badge?: string;
  primary: string;
  secondary: string;
  /** Kosmetik: feste Frisur für die eigene Mannschaft */
  hair?: string | null;
}

/** Aussehen aller 12 Figuren */
export function looksFor(m: Match, kits: [Kit, Kit]): Look[] {
  // Keine zwei Mitspieler mit gleicher Frisur: doppelte bekommen die nächste freie
  const taken = [new Set<string>(), new Set<string>()];
  const hairs = m.players.map((p) => {
    const own = kits[p.team].hair && p.id === m.hero ? (kits[p.team].hair as string) : p.hair;
    const free = [own, ...HAIR_IDS].find((h) => !taken[p.team].has(h)) ?? own;
    taken[p.team].add(free);
    return free;
  });
  return m.players.map((p) => {
    const kit = kits[p.team];
    return {
      identity: p.name,
      leftHand: p.leftHand,
      shoe: kit.shoe,
      badge: kit.badge,
      skin: p.skin,
      hair: hairs[p.id],
      hairColor: p.hairColor,
      jersey: p.id === m.libero ? '#f04168' : kit.primary,
      trim: kit.secondary,
      shorts: shade(kit.primary),
      number: p.number,
      scale: p.scale,
      // Trainierte Muskeln sieht man
      bulk: 0.94 + p.stats.power * 0.011,
    };
  });
}

function shade(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number): number => Math.round(v * 0.55);
  return `#${((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0')}`;
}
