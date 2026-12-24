import { COSMETICS, cosmetic, type Cosmetic } from '../../data/cosmetics';
import { HERO_LOOK } from '../../data/players';
import { cosmeticState, useCosmetic } from '../../game/Shop';
import { totalStars } from '../../game/Unlocks';
import type { SaveData } from '../../save/SaveManager';
import type { Look } from '../../view/CharacterRig';
import { livePreview } from '../../view/Preview';
import { button, h } from '../dom';

const names = { jersey: 'Jerseys', hair: 'Ace Hairstyle', aura: 'Aura', ball: 'Balls' };
let picked = '';

/** Die eigene Figur, wie sie mit diesem Stück aussähe */
function wearing(s: SaveData, c: Cosmetic): Look {
  const jersey = c.kind === 'jersey' ? c : cosmetic(s.cosmetics.jersey);
  return {
    identity: HERO_LOOK.name,
    skin: HERO_LOOK.skin,
    hairColor: HERO_LOOK.hairColor,
    hair: (c.kind === 'hair' ? c.id : s.cosmetics.hair).split(':')[1],
    jersey: jersey.a,
    trim: jersey.b,
    shorts: '#18233f',
    number: 8,
    scale: 1,
  };
}

/** Antippen zeigt die Vorschau an der eigenen Figur, erst der Knopf daneben kauft */
export function styleTab(s: SaveData, act: (ok: boolean) => void, redraw: () => void): HTMLElement {
  const item = COSMETICS.find((c) => c.id === picked) ?? cosmetic(s.cosmetics.jersey);
  const state = cosmeticState(s, item.id);
  const poor = state === 'buyable' && s.coins < item.cost;
  const buy = button(
    state === 'equipped'
      ? 'Equipped ✓'
      : state === 'owned'
        ? 'Wear it'
        : state === 'buyable'
          ? `Buy 🪙 ${item.cost}`
          : item.legend
            ? 'Win the last league'
            : `Needs ★ ${item.stars}`,
    () => act(useCosmetic(s, item.id)),
    'primary',
    state === 'equipped' || state === 'locked' || poor,
  );
  const labels = { equipped: 'Equipped ✓', owned: 'Owned', buyable: '', locked: '' };
  return h(
    'div',
    'style-shop',
    h(
      'aside',
      'style-preview',
      livePreview(wearing(s, item), {
        ball: item.kind === 'ball' ? { a: item.a, b: item.b } : undefined,
        aura: item.kind === 'aura' ? item.a : undefined,
      }),
      h('h2', '', item.name),
      h('small', '', poor ? `${item.cost - s.coins} coins missing` : 'Drag to rotate'),
      buy,
    ),
    h(
      'section',
      'list',
      h('p', 'help', `Tap an item to try it on. ★ ${totalStars(s)} stars unlock more.`),
      ...(Object.keys(names) as (keyof typeof names)[]).flatMap((kind) => [
        h('h2', '', names[kind]),
        h(
          'div',
          'style-grid',
          ...COSMETICS.filter((c) => c.kind === kind).map((c) => {
            const st = cosmeticState(s, c.id);
            const swatch = h('i', 'swatch');
            swatch.style.background = `linear-gradient(135deg, ${c.a} 55%, ${c.b} 55%)`;
            const card = button(
              null,
              () => {
                picked = c.id;
                redraw();
              },
              `cosmetic ${st}${c.id === item.id ? ' chosen' : ''}`,
            );
            card.setAttribute('aria-pressed', String(c.id === item.id));
            card.append(
              kind === 'hair' ? '' : swatch,
              h('b', '', c.name),
              h(
                'small',
                '',
                labels[st] ||
                  (st === 'buyable' ? `🪙 ${c.cost}` : c.legend ? '🔒 Legend' : `🔒 ★ ${c.stars}`),
              ),
            );
            return card;
          }),
        ),
      ]),
    ),
  );
}
