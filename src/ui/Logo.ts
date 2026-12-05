import type { TeamDef } from '../data/teams';

const SHAPES: Record<TeamDef['logo']['shape'], string> = {
  circle: 'M50 4a46 46 0 1 1-.1 0Z',
  shield: 'M8 8h84v46c0 24-22 36-42 42C30 90 8 78 8 54Z',
  diamond: 'M50 3 97 50 50 97 3 50Z',
  hex: 'M26 7h48l23 43-23 43H26L3 50Z',
};

/** Prozedurales Team-Logo: Form + Symbol (§8) */
export function logo(t: TeamDef): HTMLElement {
  const el = document.createElement('div');
  el.className = 'logo';
  el.innerHTML = `<svg viewBox="0 0 100 100"><path d="${SHAPES[t.logo.shape]}" fill="${t.primary}" stroke="${t.secondary}" stroke-width="6"/><path d="M14 66 86 34" stroke="${t.secondary}" stroke-width="5" opacity=".45"/><text x="50" y="66" font-size="44" text-anchor="middle" fill="${t.secondary}">${t.logo.symbol}</text></svg>`;
  return el;
}
