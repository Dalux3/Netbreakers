import type { Match } from '../sim/Match';
import type { Look } from './CharacterRig';

export interface Kit {
  primary: string;
  secondary: string;
  /** Kosmetik: feste Frisur für die eigene Mannschaft */
  hair?: string | null;
}

/** Aussehen aller 12 Figuren: Libero trägt die vertauschten Farben */
export function looksFor(m: Match, kits: [Kit, Kit]): Look[] {
  return m.players.map((p) => {
    const kit = kits[p.team];
    const libero = p.role === 'L';
    const jersey = libero ? kit.secondary : kit.primary;
    return {
      skin: p.skin,
      hair: kit.hair && p.id % 6 === 1 ? kit.hair : p.hair,
      hairColor: p.hairColor,
      jersey,
      trim: libero ? kit.primary : kit.secondary,
      shorts: libero ? '#2a2a33' : shade(kit.primary),
      number: p.number,
      scale: p.scale,
    };
  });
}

function shade(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number): number => Math.round(v * 0.55);
  return `#${((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0')}`;
}
