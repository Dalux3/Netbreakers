import { CRATES, RARITIES, rarityOf, type Crate } from '../../data/crates';
import { ROLE_NAMES } from '../../data/characters';
import { PLAYERS, SIGNATURES, type Recruit } from '../../data/players';
import { openCrate, type Pull } from '../../game/Crates';
import { buyPlayer, specialty, squad, statsOf } from '../../game/Roster';
import { audio } from '../../audio/AudioManager';
import type { SaveData } from '../../save/SaveManager';
import { portrait, recruitLook } from '../../view/Portrait';
import { livePreview } from '../../view/Preview';
import { button, h } from '../dom';
import { headshot, overall, statGrid } from './PlayerStats';

type Act = (ok: boolean) => void;

function dialog(cls: string, ...content: (Node | string | null)[]): HTMLDialogElement {
  const modal = h('dialog', cls, ...content);
  modal.onclose = () => modal.remove();
  document.body.append(modal);
  modal.showModal();
  return modal;
}

/** Auftritt eines neuen Spielers */
export function reveal(p: Recruit, refund = 0): HTMLDialogElement {
  const rarity = rarityOf(p.price);
  audio.play(rarity === 'Common' ? 'good' : 'gong');
  if (rarity !== 'Common') audio.play('cheer');
  const modal = dialog(
    'reveal ' + rarity,
    h('div', 'rays'),
    h('small', 'rarity', rarity.toUpperCase()),
    h('h2', '', p.name),
    livePreview(recruitLook(p)),
    h('p', '', ROLE_NAMES[specialty(p.id)] + ' · OVR ' + overall(p.stats) + ' · ' + SIGNATURES[p.id][1]),
    refund ? h('p', 'refund', `Already in your squad · 🪙 ${refund} back`) : null,
    button(refund ? 'Collect' : 'Join team', () => modal.close(), 'primary'),
  );
  return modal;
}

let filter = 'All';
export function marketTab(s: SaveData, act: Act, redraw: () => void): HTMLElement {
  const owned = squad(s);
  const inspect = (p: Recruit): void => {
    const mine = owned.includes(p.id);
    const modal = dialog(
      'shop-preview',
      h('h2', '', p.name),
      livePreview(recruitLook(p)),
      h('small', '', `${rarityOf(p.price)} · ${ROLE_NAMES[specialty(p.id)]} · ${p.tag}`),
      h('p', '', 'Signature move · ' + SIGNATURES[p.id][1]),
      statGrid(mine ? statsOf(s, p.id) : p.stats),
      h(
        'div',
        'row',
        button('Close', () => modal.close()),
        button(
          mine ? 'Signed ✓' : `Buy 🪙 ${p.price}`,
          () => {
            modal.close();
            buy(p);
          },
          'primary',
          mine || s.coins < p.price,
        ),
      ),
    );
  };
  const buy = (p: Recruit): void => {
    const bought = buyPlayer(s, p.id);
    act(bought);
    if (bought) reveal(p);
  };
  return h(
    'div',
    'list',
    h(
      'div',
      'row filters',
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
      'market-grid',
      ...PLAYERS.filter((p) => p.price > 0 && (filter === 'All' || specialty(p.id) === filter)).map((p) => {
        const mine = owned.includes(p.id);
        const rarity = rarityOf(p.price);
        const view = button(null, () => inspect(p), 'look');
        view.setAttribute('aria-label', 'Preview ' + p.name);
        view.append(headshot(s, p.id), h('span', '', '🔍 Preview'));
        return h(
          'div',
          `card player ${rarity}${mine ? ' selected' : ''}`,
          view,
          h('small', 'rarity', rarity),
          h('b', '', p.name + ' · ' + specialty(p.id)),
          h('span', 'overall', `OVR ${overall(mine ? statsOf(s, p.id) : p.stats)}`),
          h('small', '', p.tag),
          button(
            mine ? 'Signed ✓' : `Buy 🪙 ${p.price}`,
            () => buy(p),
            mine ? 'small' : 'small primary',
            mine || s.coins < p.price,
          ),
        );
      }),
    ),
  );
}

/** Laufband wie bei Fussballspielen: rast los, bremst, hält beim Gewinner */
function spin(crate: Crate, pull: Pull, done: () => void): void {
  const pool = PLAYERS.filter((p) => p.price > 0 && crate.odds[RARITIES.indexOf(rarityOf(p.price))] > 0);
  const WIN = 34;
  const card = (p: Recruit) =>
    h(
      'div',
      'reel-card ' + rarityOf(p.price),
      portrait(recruitLook(p), 'determined', 'face'),
      h('b', '', p.name),
    );
  const strip = h(
    'div',
    'reel-strip',
    ...Array.from({ length: WIN + 5 }, (_, i) =>
      card(i === WIN ? pull.player : pool[Math.floor(Math.random() * pool.length)]),
    ),
  );
  let over = false;
  let ticking = 0;
  const finish = (): void => {
    if (over) return;
    over = true;
    cancelAnimationFrame(ticking);
    modal.close();
    done();
  };
  const modal = dialog(
    'crate-open',
    h('h2', '', crate.name),
    h('div', 'reel', strip, h('i', 'needle')),
    button('Skip', finish, 'small'),
  );
  modal.style.setProperty('--c', crate.color);
  modal.addEventListener('close', finish);
  if (document.body.classList.contains('calm')) return finish();
  const width =
    strip.children[1].getBoundingClientRect().left - strip.children[0].getBoundingClientRect().left;
  const view = strip.parentElement?.clientWidth ?? 600;
  // Hält zufällig innerhalb der Karte, nie auf der Kante
  const end = WIN * width + width / 2 - view / 2 + (Math.random() - 0.5) * width * 0.6;
  const run = strip.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-end}px)` }], {
    duration: 5200,
    easing: 'cubic-bezier(.08,.72,.12,1)',
    fill: 'forwards',
  });
  let last = 0;
  const tick = (): void => {
    const now = Math.floor(-new DOMMatrix(getComputedStyle(strip).transform).m41 / width);
    if (now !== last) audio.play('click');
    last = now;
    if (!over) ticking = requestAnimationFrame(tick);
  };
  tick();
  run.onfinish = () => {
    strip.children[WIN].classList.add('won');
    setTimeout(finish, 750);
  };
}

export function cratesTab(s: SaveData, act: Act): HTMLElement {
  return h(
    'div',
    'list',
    h(
      'p',
      'help',
      'Pull a random player. Paid with match coins only. Duplicates return 35 % of the market price.',
    ),
    h(
      'div',
      'crate-grid',
      ...CRATES.map((c) => {
        const el = h(
          'section',
          'card crate',
          h('div', 'crate-box', h('i'), h('b', '', '★')),
          h('h2', '', c.name),
          h(
            'ul',
            'odds',
            ...RARITIES.map((r, i) =>
              c.odds[i] ? h('li', r, h('span', '', r), h('b', '', c.odds[i] + ' %')) : null,
            ),
          ),
          button(
            `Open 🪙 ${c.price}`,
            () => {
              const pull = openCrate(s, c);
              if (!pull) return;
              act(true);
              spin(c, pull, () => reveal(pull.player, pull.refund));
            },
            'primary',
            s.coins < c.price,
          ),
        );
        el.style.setProperty('--c', c.color);
        return el;
      }),
    ),
  );
}
