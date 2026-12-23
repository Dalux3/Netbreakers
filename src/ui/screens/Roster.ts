import { identity } from '../../game/Identity';
import { MENU_TEXT } from '../../data/texts';
import { required } from '../../core/required';
import { condition } from '../Guide';
import { sell, offer, availableSix } from '../../game/Roster';
import { chemistry, unavailable } from '../../game/Development';
import { portrait, recruitLook } from '../../view/Portrait';
import { ROLE_NAMES, ROSTER } from '../../data/characters';
import { HERO, HERO_LOOK, recruit, PLAYERS, SIGNATURES, type StatKey } from '../../data/players';
import type { Stats } from '../../data/teams';
import { TEXTS } from '../../data/texts';
import { ECONOMY } from '../../game/Economy';
import {
  fits,
  specialty,
  bench,
  buyPlayer,
  lineup,
  nameOf,
  setDrill,
  squad,
  statsOf,
  swapIn,
  trainees,
  trainingSlots,
} from '../../game/Roster';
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

function playerBio(id: string, log: Record<string, number>) {
  const bio = identity(nameOf(id));
  return h(
    'div',
    'card',
    h('b', '', bio.trait + ' · ' + (bio.left ? 'Left' : 'Right') + ' handed'),
    h(
      'small',
      '',
      bio.height +
        ' cm · ' +
        bio.weight +
        ' kg · Reach ' +
        bio.reach +
        ' cm · Potential ' +
        bio.potential +
        '/20',
    ),
    h(
      'small',
      '',
      (log['pts/' + id] || 0) +
        ' career points · ' +
        (log['aces/' + id] || 0) +
        ' aces · ' +
        (log['blocks/' + id] || 0) +
        ' scoring blocks',
    ),
  );
}
export function rosterTab(s: SaveData, act: Act, redraw: () => void): HTMLElement {
  const court = lineup(s);
  const active = availableSix(s);
  const starters = court.map((id, slot) => {
    const st = statsOf(s, id);
    const selected = slot === pick;
    const look =
      id === HERO
        ? { ...required(recruit('ren'), "recruit('ren')"), ...HERO_LOOK, stats: st }
        : required(recruit(id), 'recruit(id)');
    const tile = button(
      null,
      () => {
        pick = slot;
        redraw();
      },
      'slot' + (selected ? ' chosen' : ''),
    );
    tile.append(
      portrait(recruitLook(look)),
      h(
        'div',
        '',
        h('small', '', ROSTER[slot] + (fits(id, slot) ? ' ✓' : ' ! ' + specialty(id))),
        h('b', '', nameOf(id) + (s.club.captain === id ? ' ★' : '')),
        h('small', '', unavailable(s, id) ? 'OUT · ' + nameOf(active[slot]) : 'OVR ' + overall(st)),
      ),
    );
    tile.draggable = !unavailable(s, id);
    tile.ondragstart = (e) => e.dataTransfer?.setData('text/plain', id);
    tile.ondragover = (e) => e.preventDefault();
    tile.ondrop = (e) => {
      e.preventDefault();
      act(swapIn(s, slot, e.dataTransfer?.getData('text/plain') ?? ''));
    };
    return h(
      'div',
      'slot-wrap',
      tile,
      selected ? h('span', 'picked', 'Selected') : button('⇄ Swap', () => act(swapIn(s, pick, id)), 'small'),
    );
  });
  const used = trainees(s).length;
  const slots = trainingSlots(s);
  const reserves = bench(s)
    .sort((a, b) => Number(fits(b, pick)) - Number(fits(a, pick)))
    .map((id) => {
      const drill = s.roster.drills[id] ?? '';
      const options = [
        ['', used >= slots && !drill ? 'Training full' : 'Resting'],
        ...KEYS.map((k) => [k, `Train ${TEXTS.statNames[k]}`]),
      ];
      const select = h(
        'select',
        'drill',
        ...options.map(([value, text]) => Object.assign(h('option', '', text), { value })),
      );
      select.value = drill;
      select.disabled = used >= slots && !drill;
      select.addEventListener('change', () => {
        if (setDrill(s, id, (select.value || null) as StatKey | null)) act(true);
      });
      select.disabled ||= !!unavailable(s, id);
      const sellBtn = () => {
        const modal = h(
          'dialog',
          'gym-modal',
          h('h2', '', 'Sell ' + nameOf(id) + '?'),
          h('p', '', 'Receive ' + offer(s, id) + MENU_TEXT.Roster.sale),
          h(
            'div',
            'row',
            button('Keep', () => modal.close()),
            button(
              'Confirm sale',
              () => {
                modal.close();
                act(sell(s, id));
              },
              'danger',
            ),
          ),
        );
        modal.onclose = () => modal.remove();
        document.body.append(modal);
        modal.showModal();
      };
      const card = h(
        'div',
        `card player reserve${drill ? ' training' : ''}`,
        portrait(recruitLook(required(recruit(id), 'recruit(id)'))),
        h('small', 'fit', ROLE_NAMES[specialty(id)] + (fits(id, pick) ? ' ✓' : '')),
        h('b', '', nameOf(id)),
        h('span', 'overall', `OVR ${overall(statsOf(s, id))}`),
        statGrid(statsOf(s, id)),
        condition(s, id, redraw),
        select,
        button(
          court[pick] === HERO ? 'Select a teammate' : `Play for ${nameOf(court[pick])}`,
          () => act(swapIn(s, pick, id)),
          'small primary',
          court[pick] === HERO || !!unavailable(s, id),
        ),
        recruit(id)?.price
          ? button(
              'Sell · ' + offer(s, id),
              sellBtn,
              'small',
              !!unavailable(s, id) || squad(s).filter((p) => !unavailable(s, p)).length <= 6,
            )
          : null,
      );
      card.draggable = !unavailable(s, id);
      card.ondragstart = (e) => e.dataTransfer?.setData('text/plain', id);
      return card;
    });
  return h(
    'div',
    'squad-layout',
    h(
      'section',
      'list',
      h('p', 'help', MENU_TEXT.Roster.role),
      h(
        'div',
        'lineup-board',
        h('small', '', 'NET'),
        h('div', 'six', ...[3, 2, 1, 4, 5, 0].map((i) => starters[i])),
      ),
      h(
        'div',
        'row',
        h('b', '', nameOf(court[pick]) + ' · ' + ROLE_NAMES[ROSTER[pick]]),
        h('div', 'player selected-stats', statGrid(statsOf(s, court[pick]))),
      ),
      playerBio(court[pick], s.club.records),
      condition(s, court[pick], redraw),
      h('small', 'help', 'Chemistry ' + chemistry(s, court[pick], court) + MENU_TEXT.Roster.chemistry),
      h(
        'div',
        'row',
        button(
          'Save six',
          () => {
            s.club.presets.unshift([...court]);
            s.club.presets.length = Math.min(3, s.club.presets.length);
            act(true);
          },
          'small',
        ),
        ...s.club.presets.map((ids, i) =>
          button(
            'Six ' + (i + 1),
            () => {
              s.roster.lineup = [...ids];
              for (const id of ids) delete s.roster.drills[id];
              act(true);
            },
            'small',
          ),
        ),
        button(
          s.club.captain === court[pick] ? 'Captain ✓' : 'Make captain',
          () => {
            s.club.captain = court[pick];
            act(true);
          },
          'small',
        ),
        button(
          s.club.partner === court[pick] ? 'Beach partner ✓' : 'Beach partner',
          () => {
            s.club.partner = court[pick];
            act(true);
          },
          'small',
          court[pick] === HERO || !!unavailable(s, court[pick]),
        ),
      ),
    ),
    h(
      'section',
      'list',
      h('h2', '', `Bench — training ${used}/${slots}`),
      h('p', 'help', MENU_TEXT.Roster.bench),
      h('div', 'reserve-list', ...reserves),
    ),
  );
}

let filter = 'All';
export function marketTab(s: SaveData, act: Act, redraw: () => void): HTMLElement {
  const owned = squad(s);
  return h(
    'div',
    'list',

    h(
      'div',
      'row',
      ...['All', 'S', 'MB', 'OP', 'OH'].map((r) =>
        button(
          r === 'All' ? 'All' : ROLE_NAMES[r as keyof typeof ROLE_NAMES],
          () => {
            filter = r;
            redraw();
          },
          'small ' + (filter === r ? 'primary' : ''),
        ),
      ),
    ),
    h(
      'div',
      'grid',
      ...PLAYERS.filter((p) => p.price > 0 && (filter === 'All' || specialty(p.id) === filter)).map((p) => {
        const mine = owned.includes(p.id);
        const move = SIGNATURES[p.id][1];
        const rarity =
          p.price >= 5000 ? 'Legendary' : p.price >= 1600 ? 'Epic' : p.price >= 650 ? 'Rare' : 'Common';
        const sign = () => {
          const bought = buyPlayer(s, p.id);
          act(bought);
          if (!bought) return;
          const modal = h(
            'dialog',
            'reveal ' + rarity,
            h('h2', '', p.name),
            portrait(recruitLook(p), 'joy'),
            h('p', '', rarity + ' · ' + move),
            button('Join team', () => modal.close(), 'primary'),
          );
          modal.onclose = () => modal.remove();
          document.body.append(modal);
          modal.showModal();
        };
        const st = mine ? statsOf(s, p.id) : p.stats;
        return h(
          'div',
          `card player ${rarity}${mine ? ' selected' : ''}`,
          portrait(recruitLook(p)),
          h('small', 'rarity', rarity),
          h('b', '', p.name + ' · ' + specialty(p.id)),
          h('small', '', 'Signature · ' + move),
          h('span', 'overall', `OVR ${overall(st)}`),
          statGrid(st),
          button(
            mine ? 'Signed ✓' : `Buy 🪙 ${p.price}`,
            sign,
            mine ? 'small' : 'small primary',
            mine || s.coins < p.price,
          ),
        );
      }),
    ),
  );
}
