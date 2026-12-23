import { required } from '../../core/required';
import { ROLE_NAMES, ROSTER } from '../../data/characters';
import { HERO, HERO_LOOK, recruit, type StatKey } from '../../data/players';
import type { Stats } from '../../data/teams';
import { TEXTS } from '../../data/texts';
import { unavailable } from '../../game/Development';
import { ECONOMY } from '../../game/Economy';
import { bench, fits, lineup, nameOf, specialty, statsForSlot, statsOf, swapIn } from '../../game/Roster';
import type { SaveData } from '../../save/SaveManager';
import type { Expression } from '../../view/Faces';
import { portrait, recruitLook } from '../../view/Portrait';
import { button, h } from '../dom';

export const KEYS = Object.keys(TEXTS.statNames) as StatKey[];
export const overall = (st: Stats) => (KEYS.reduce((a, k) => a + st[k], 0) / KEYS.length).toFixed(1);

export function headshot(s: SaveData, id: string) {
  const look = recruitLook(required(recruit(id === HERO ? 'ren' : id), 'player'));
  if (id === HERO)
    Object.assign(look, {
      identity: HERO_LOOK.name,
      skin: HERO_LOOK.skin,
      hairColor: HERO_LOOK.hairColor,
      hair: s.cosmetics.hair.split(':')[1],
    });
  const mood: Record<string, Expression> = {
    you: 'grin',
    ren: 'neutral',
    aiko: 'grin',
    dax: 'serious',
    noa: 'neutral',
    tess: 'grin',
    goro: 'serious',
    lumen: 'grin',
    vera: 'neutral',
    titan: 'serious',
    zero: 'grin',
  };
  return portrait(look, mood[id] ?? 'determined', 'face');
}

function track(n: number, max: number) {
  const bar = h('i');
  bar.style.width = (n / max) * 100 + '%';
  return h('div', 'skill-track', bar);
}
export function statGrid(st: Stats) {
  const best = Math.max(...KEYS.map((k) => st[k]));
  return h(
    'div',
    'stats',
    ...KEYS.map((k) =>
      h(
        'div',
        st[k] === best ? 'best' : '',
        h('small', 'skill-name', TEXTS.statNames[k], h('strong', '', String(st[k]))),
        track(st[k], ECONOMY.maxStat),
      ),
    ),
  );
}

export function comparison(s: SaveData, slot: number, act: (ok: boolean) => void) {
  const court = lineup(s);
  const starter = court[slot];
  const rank = (id: string) => (unavailable(s, id) ? 2 : 0) + (fits(id, slot) ? 0 : 1);
  const candidates = [...bench(s).sort((a, b) => rank(a) - rank(b)), ...court.filter((id) => id !== starter)];
  const select = h(
    'select',
    'drill',
    ...candidates.map((id) =>
      Object.assign(
        h(
          'option',
          '',
          nameOf(id) +
            ' · ' +
            (id === HERO ? 'You' : specialty(id)) +
            ' · ' +
            (unavailable(s, id) ? 'Out' : court.includes(id) ? 'On court' : 'Bench'),
        ),
        { value: id },
      ),
    ),
  );
  select.setAttribute('aria-label', 'Compare with');
  const chart = h('div', 'duel');
  chart.setAttribute('aria-live', 'polite');
  const update = () => {
    const other = select.value;
    const a = statsForSlot(s, starter, slot),
      b = statsForSlot(s, other, slot);
    const max = Math.ceil(Math.max(...KEYS.flatMap((k) => [a[k], b[k]])) / 5) * 5;
    function profile(id: string, st: Stats) {
      const raw = statsOf(s, id);
      const loss = KEYS.find((k) => raw[k] > st[k]);
      return h(
        'div',
        'duelist',
        headshot(s, id),
        h('b', '', nameOf(id) + ' · OVR ' + overall(st)),
        h(
          'small',
          loss || unavailable(s, id) ? 'tired' : '',
          unavailable(s, id)
            ? 'Out'
            : loss
              ? 'Off role · ' + TEXTS.statNames[loss] + ' −' + (raw[loss] - st[loss])
              : fits(id, slot)
                ? 'Role fit'
                : 'Off role',
        ),
      );
    }
    const locked = starter === HERO && !court.includes(other);
    chart.replaceChildren(
      h('div', 'duel-pair', profile(starter, a), profile(other, b)),
      h(
        'div',
        'duel-scale',
        'Scale 0–' + max + ' · Max ' + ECONOMY.maxStat,
        h('strong', '', nameOf(other) + ' vs ' + nameOf(starter)),
      ),
      ...KEYS.map((k) => {
        const d = b[k] - a[k];
        const row = h(
          'div',
          'skill-row',
          h('span', '', TEXTS.statNames[k]),
          h('b', '', String(a[k])),
          h('div', 'dual-bars', track(a[k], max), track(b[k], max)),
          h('b', '', String(b[k])),
          h('strong', d > 0 ? 'gain' : d < 0 ? 'loss' : '', d > 0 ? '+' + d : d < 0 ? '−' + -d : '='),
        );
        return row;
      }),
      button(
        locked ? 'Ace stays on court' : '⇄ Swap ' + nameOf(starter) + ' & ' + nameOf(other),
        () => act(swapIn(s, slot, other)),
        'small',
        locked || !!unavailable(s, other),
      ),
    );
  };
  select.onchange = update;
  update();
  return h(
    'section',
    'comparison',
    h('div', 'compare-heading', h('h2', '', ROLE_NAMES[ROSTER[slot]]), select),
    chart,
  );
}
