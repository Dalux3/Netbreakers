import { TEXTS } from '../../data/texts';
import { beaten, isLegend, nextOpponent, totalStars } from '../../game/Unlocks';
import { TEAMS } from '../../data/teams';
import type { App } from '../../game/App';
import { button, h } from '../dom';

export function mainMenu(app: App): HTMLElement {
  const s = app.save.data;
  const next = beaten(s, nextOpponent(s)) ? null : TEAMS[nextOpponent(s)];
  const menu = h(
    'div',
    'screen menu',
    h(
      'div',
      'title',
      h('h1', '', 'SPIKE'),
      h('h1', 'accent', 'AWAKENING'),
      h('p', '', `${TEXTS.homeTeam}${isLegend(s) ? ' · LEGEND' : ''} · 🪙 ${s.coins} · ★ ${totalStars(s)}`),
      next ? h('p', 'next-up', `Next match · ${next.name}`) : null,
    ),
    h(
      'nav',
      '',
      button('Play', () => app.go('quick')),
      button('Career', () => app.go('career'), 'primary'),
      button('Team', () => app.go('team')),
      button('Shop', () => app.go('shop')),
      button('Settings', () => app.go('settings')),
    ),
  );
  const paths = [
    'M32 5a27 27 0 1 0 .1 0M32 5q15 12 0 27Q19 33 8 44m24-12q4 15 19 19M10 19q16-4 26 3m-9 36q-10-10-9-22m40-9Q45 37 40 42',
    'M14 8h36v12a18 18 0 0 1-36 0ZM14 12H5q0 20 15 18m30-18h9q0 20-15 18M32 38v15M19 56h26',
    'M21 6Q32 20 43 6l16 9-6 13-7-3v32H18V25l-7 3-6-13ZM27 26h10l-6 15',
    'M12 22h40l4 36H8ZM22 28V18a10 10 0 0 1 20 0v10',
    'M32 5v9m0 36v9M5 32h9m36 0h9M13 13l7 7m24 24 7 7M13 51l7-7m24-24 7-7M32 13a19 19 0 1 0 .1 0M32 24a8 8 0 1 0 .1 0',
  ];
  menu.querySelectorAll('button').forEach((b, i) => {
    b.setAttribute('aria-label', b.textContent ?? '');
    b.title = b.textContent ?? '';
    b.insertAdjacentHTML(
      'afterbegin',
      '<svg aria-hidden="true" viewBox="0 0 64 64"><path d="' +
        paths[i] +
        '" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/></svg>',
    );
  });
  return menu;
}
