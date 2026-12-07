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
      ...TEXTS.howTo.map(([title, keys, text]) => h('div', 'card howto', h('b', '', title), keys ? h('span', 'keys', keys) : null, h('p', '', text))),
    ),
  );
}
