import { TEXTS } from '../../data/texts';
import { beaten, isLegend, nextOpponent, totalStars } from '../../game/Unlocks';
import { TEAMS } from '../../data/teams';
import type { App } from '../../game/App';
import { button, h } from '../dom';

export function mainMenu(app: App): HTMLElement {
  const s = app.save.data;
  const next = beaten(s, nextOpponent(s)) ? null : TEAMS[nextOpponent(s)];
  return h(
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
      button('Career', () => app.go('career'), 'primary'),
      button('Quick Match', () => app.go('quick')),
      button('Training', () => app.startTraining()),
      button('Team', () => app.go('team')),
      button('How to Play', () => app.go('help')),
      button('Settings', () => app.go('settings')),
    ),
  );
}
