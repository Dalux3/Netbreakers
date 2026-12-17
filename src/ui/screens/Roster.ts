import { portrait, recruitLook } from '../../view/Portrait';
import { ROLE_NAMES, ROSTER } from '../../data/characters';
import { HERO, PLAYERS, SIGNATURES, type StatKey } from '../../data/players';
import type { Stats } from '../../data/teams';
import { TEXTS } from '../../data/texts';
import { ECONOMY } from '../../game/Economy';
import { bench, buyPlayer, lineup, nameOf, setDrill, squad, statsOf, swapIn, trainees, trainingSlots } from '../../game/Roster';
import type { SaveData } from '../../save/SaveManager';
import { button, h } from '../dom';

type Act = (ok: boolean) => void;

/** Ausgewählte Position für den Tausch */
let pick = 0;

const KEYS = Object.keys(TEXTS.statNames) as StatKey[];
const overall = (st: Stats): number => Math.round(KEYS.reduce((a, k) => a + st[k], 0) / KEYS.length);

function statGrid(st: Stats): HTMLElement {
  return h(
    'div',
    'stats',
    ...KEYS.map((k) => {
      const bar = h('i');
      bar.style.width = `${(st[k] / ECONOMY.maxStat) * 100}%`;
      return h('div', '', h('small', '', `${TEXTS.statNames[k]} ${st[k]}`), h('div', 'meter', bar));
    }),
  );
}

export function rosterTab(s: SaveData, act: Act, redraw: () => void): HTMLElement {
  const court = lineup(s);
  const starters = court.map((id, slot) => {
    const st = statsOf(s, id);
    const selected = slot === pick;
    return h(
      'div',
      `card player${selected ? ' selected' : ''}`,
      h('small', '', ROLE_NAMES[ROSTER[slot]!]),
      h('b', '', id === HERO ? `${nameOf(id)} (YOU)` : nameOf(id)),
      h('span', 'overall', `OVR ${overall(st)}`),
      statGrid(st),
      h(
        'div',
        'row',
        button(selected ? 'Selected ✓' : 'Select', () => {
          pick = slot;
          redraw();
        }, 'small'),
        selected ? null : button('⇄ Swap', () => act(swapIn(s, pick, id)), 'small'),
      ),
    );
  });
  const used = trainees(s).length;
  const slots = trainingSlots(s);
  const reserves = bench(s).map((id) => {
    const drill = s.roster.drills[id] ?? '';
    const options = [['', used >= slots && !drill ? 'Training full' : 'Resting'], ...KEYS.map((k) => [k, `Train ${TEXTS.statNames[k]}`])];
    const select = h('select', 'drill', ...options.map(([value, text]) => Object.assign(h('option', '', text!), { value })));
    select.value = drill;
    select.disabled = used >= slots && !drill;
    select.addEventListener('change', () => {
      if (setDrill(s, id, (select.value || null) as StatKey | null)) act(true);
    });
    return h(
      'div',
      `card player${drill ? ' training' : ''}`,
      h('b', '', nameOf(id)),
      h('span', 'overall', `OVR ${overall(statsOf(s, id))}`),
      statGrid(statsOf(s, id)),
      select,
      button(court[pick] === HERO ? 'Select a teammate' : `Play for ${nameOf(court[pick]!)}`, () => act(swapIn(s, pick, id)), 'small primary', court[pick] === HERO),
    );
  });
  return h(
    'div',
    'list',
    h('h2', '', 'On court — rotation order'),
    h('div', 'grid', ...starters),
    h('h2', '', `Bench — training ${used}/${slots}`),
    h('p', 'help', 'Bench players train while the others play: +1 to the chosen skill after every finished match.'),
    h('div', 'grid', ...reserves),
  );
}

export function marketTab(s: SaveData, act: Act): HTMLElement {
  const owned = squad(s);
  return h(
    'div',
    'list',
    h('p', 'help', 'Sign new teammates. The higher the price, the better the player. New players start on the bench.'),
    h(
      'div',
      'grid',
      ...PLAYERS.filter((p) => p.price > 0).map((p) => {
        const mine = owned.includes(p.id);
        const move=SIGNATURES[p.id]![1];
        const rarity = p.price>=5000?'Legendary':p.price>=1600?'Epic':p.price>=650?'Rare':'Common';
        const sign=()=>{
          const bought=buyPlayer(s,p.id);
          act(bought);
          if(!bought) return;
          const modal=h('dialog','reveal '+rarity,h('h2','',p.name),portrait(recruitLook(p),'joy'),
            h('p','',rarity+' · '+move),button('Join team',()=>modal.close(),'primary'));
          modal.onclose=()=>modal.remove();
          document.body.append(modal);
          modal.showModal();
        };
        const st = mine ? statsOf(s, p.id) : p.stats;
        return h(
          'div',
          `card player ${rarity}${mine ? ' selected' : ''}`,
          portrait(recruitLook(p)),h('small','rarity',rarity),
          h('b', '', p.name),
          h('small', '', 'Signature · '+move),
          h('span', 'overall', `OVR ${overall(st)}`),
          statGrid(st),
          button(mine ? 'Signed ✓' : `Buy 🪙 ${p.price}`, sign, mine ? 'small' : 'small primary', mine || s.coins < p.price),
        );
      }),
    ),
  );
}
