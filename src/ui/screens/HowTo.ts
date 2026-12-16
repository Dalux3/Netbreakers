import { TEXTS } from '../../data/texts';
import type { App } from '../../game/App';
import { button, h, screen } from '../dom';

/** Anleitung: womit man angreift, verteidigt, blockt (jederzeit aus dem Menü) */
export function howToScreen(app: App): HTMLElement {
  return screen(
    'How to Play',
    () => app.go('menu'),
    null,
    button('▶ Play the tutorial', () => app.startTutorial(), 'primary wide'),
    h(
      'div',
      'grid',
      h('div', 'card howto', h('b', '', 'Read the court'), h('p', '', 'You have a gold arrow. Cyan marks the next player. Hit when the two rings meet.')),
      h('div', 'card howto', h('b', '', 'Beat the block'), h('p', '', 'Aim at the gold edge and hold hit to deflect off the block. On defense, move left or right at takeoff to reach that way.')),
      ...TEXTS.howTo.map(([title, keys, text]) => h('div', 'card howto', h('b', '', title), keys ? h('span', 'keys', keys) : null, h('p', '', text))),
    ),
  );
}
