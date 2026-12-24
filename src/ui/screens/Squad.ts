import { MENU_TEXT } from '../../data/texts';
import { HERO, recruit } from '../../data/players';
import { ROLE_NAMES, ROSTER } from '../../data/characters';
import { chemistry, strain, unavailable } from '../../game/Development';
import { identity } from '../../game/Identity';
import {
  bench,
  fits,
  lineup,
  nameOf,
  offer,
  sell,
  specialty,
  squad,
  statsForSlot,
  statsOf,
  swapIn,
} from '../../game/Roster';
import type { SaveData } from '../../save/SaveManager';
import { button, h, toast } from '../dom';
import { condition } from '../Guide';
import { comparison, headshot, overall, statGrid } from './PlayerStats';

type Act = (ok: boolean) => void;

let chosen: string | null = null;
let undo: string[] | null = null;

/** Tauscht zwei Spieler, egal ob Feld oder Bank */
export function swapPlayers(s: SaveData, a: string, b: string): boolean {
  const court = lineup(s);
  const slot = court.indexOf(a);
  return slot >= 0 ? swapIn(s, slot, b) : court.includes(b) && swapIn(s, court.indexOf(b), a);
}

/** Spielerkachel mit Gesicht, überall gleich (Kader, Training, Pause) */
export function faceTile(
  s: SaveData,
  id: string,
  onClick: () => void,
  opts: { selected?: boolean; badge?: string; note?: string; rating?: string; disabled?: boolean } = {},
): HTMLButtonElement {
  const tile = button(null, onClick, 'face-tile' + (opts.selected ? ' chosen' : ''), opts.disabled);
  const load = h('i');
  load.style.width = strain(s, id) + '%';
  tile.append(
    h('span', 'badge', opts.badge ?? specialty(id)),
    headshot(s, id),
    h('b', '', nameOf(id) + (s.club.captain === id ? ' ★' : '')),
    h('small', '', opts.note ?? 'OVR ' + (opts.rating ?? overall(statsOf(s, id)))),
    h('span', 'load' + (strain(s, id) >= 68 ? ' risk' : ''), load),
  );
  tile.dataset.player = id;
  tile.setAttribute('aria-pressed', String(!!opts.selected));
  return tile;
}

export function squadTab(
  s: SaveData,
  act: Act,
  redraw: () => void,
  train: (id: string) => void,
): HTMLElement {
  const court = lineup(s);
  if (chosen && !squad(s).includes(chosen)) chosen = null;
  const tap = (id: string): void => {
    if (!chosen || chosen === id || (!court.includes(chosen) && !court.includes(id))) {
      chosen = chosen === id ? null : id;
      return redraw();
    }
    const first = chosen;
    const before = [...court];
    if (!swapPlayers(s, first, id)) {
      toast([first, id].includes(HERO) ? 'Ace always stays on the court' : 'That player needs rest first');
      return;
    }
    chosen = null;
    undo = before;
    act(true);
    toast(`✓ ${nameOf(first)} ↔ ${nameOf(id)}`);
  };
  const tile = (id: string, slot = -1) => {
    const out = unavailable(s, id);
    const el = faceTile(s, id, () => tap(id), {
      selected: chosen === id,
      badge: slot < 0 ? specialty(id) : ROSTER[slot] + (fits(id, slot) ? ' ✓' : ' !'),
      note: out ? 'Injured' : undefined,
      rating: slot < 0 ? undefined : overall(statsForSlot(s, id, slot)),
    });
    const partner = chosen && chosen !== id && (court.includes(chosen) || court.includes(id)) && !out;
    if (partner) el.classList.add('target');
    if (slot >= 0 && !fits(id, slot)) el.classList.add('off-role');
    el.draggable = !out;
    el.ondragstart = (e) => e.dataTransfer?.setData('text/plain', id);
    el.ondragover = (e) => e.preventDefault();
    el.ondrop = (e) => {
      e.preventDefault();
      const other = e.dataTransfer?.getData('text/plain') ?? '';
      if (other && other !== id) act(swapPlayers(s, other, id));
    };
    return el;
  };
  const help = h(
    'p',
    'swap-help',
    chosen
      ? `${nameOf(chosen)} selected. Now tap the player to swap with.`
      : 'Tap two players to swap them. ✓ = right position.',
  );
  help.setAttribute('role', 'status');
  const revert = undo;
  return h(
    'div',
    'squad',
    h(
      'section',
      'squad-main',
      h(
        'div',
        'squad-head',
        help,
        revert
          ? button(
              '↶ Undo',
              () => {
                s.roster.lineup = revert;
                undo = null;
                act(true);
              },
              'small',
            )
          : null,
      ),
      h(
        'div',
        'court-board',
        h('small', 'net-label', 'NET'),
        ...[3, 2, 1, 4, 5, 0].map((slot) => tile(court[slot], slot)),
      ),
      h('h2', '', 'Bench'),
      h('div', 'bench-row', ...bench(s).map((id) => tile(id))),
    ),
    playerPanel(s, chosen ?? HERO, act, redraw, train),
  );
}

function playerPanel(s: SaveData, id: string, act: Act, redraw: () => void, train: (id: string) => void) {
  const court = lineup(s);
  const slot = court.indexOf(id);
  const bio = identity(nameOf(id));
  const log = s.club.records;
  const veteran = s.totals.wins >= 3;
  const canSell =
    !!recruit(id)?.price &&
    slot < 0 &&
    !unavailable(s, id) &&
    squad(s).filter((p) => !unavailable(s, p)).length > 6;
  const confirmSale = () => {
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
  return h(
    'aside',
    'player-panel',
    h(
      'div',
      'panel-head',
      headshot(s, id),
      h(
        'div',
        '',
        h('h2', '', nameOf(id)),
        h('small', '', ROLE_NAMES[specialty(id)] + (slot < 0 ? ' · Bench' : ' · On court')),
        h('strong', '', 'OVR ' + overall(statsOf(s, id))),
      ),
    ),
    condition(s, id, redraw),
    statGrid(statsOf(s, id)),
    button('Train ' + nameOf(id), () => train(id), 'primary'),
    recruit(id)?.price ? button('Sell · 🪙 ' + offer(s, id), confirmSale, 'small', !canSell) : null,
    h(
      'details',
      'more',
      h('summary', '', 'More'),
      h(
        'p',
        'help',
        `${bio.trait} · ${bio.left ? 'Left' : 'Right'} handed · ${bio.height} cm · Potential ${bio.potential}/20 · ` +
          `${log['pts/' + id] || 0} points · ${log['aces/' + id] || 0} aces · ${log['blocks/' + id] || 0} blocks`,
      ),
      slot >= 0 ? h('p', 'help', 'Chemistry ' + chemistry(s, id, court) + MENU_TEXT.Roster.chemistry) : null,
      veteran && slot >= 0
        ? h(
            'div',
            'row',
            button(
              s.club.captain === id ? 'Captain ✓' : 'Make captain',
              () => {
                s.club.captain = id;
                act(true);
              },
              'small',
            ),
            button(
              s.club.partner === id ? 'Beach partner ✓' : 'Beach partner',
              () => {
                s.club.partner = id;
                act(true);
              },
              'small',
              id === HERO || !!unavailable(s, id),
            ),
          )
        : null,
      veteran
        ? h(
            'div',
            'row',
            button(
              'Save this six',
              () => {
                s.club.presets.unshift([...court]);
                s.club.presets.length = Math.min(3, s.club.presets.length);
                act(true);
              },
              'small',
            ),
            ...s.club.presets.map((ids, i) =>
              button(
                'Load six ' + (i + 1),
                () => {
                  s.roster.lineup = [...ids];
                  act(true);
                },
                'small',
              ),
            ),
          )
        : null,
      slot >= 0 ? comparison(s, slot, act) : null,
    ),
  );
}
