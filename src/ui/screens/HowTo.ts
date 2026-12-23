import { MENU_TEXT } from '../../data/texts';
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
      h('div', 'card howto', h('b', '', 'Read the court'), h('p', '', MENU_TEXT.HowTo.movement)),
      h('div', 'card howto', h('b', '', 'Beat the block'), h('p', '', MENU_TEXT.HowTo.block)),
      h('div', 'card howto', h('b', '', 'One-shot serve'), h('p', '', MENU_TEXT.HowTo.serve)),
      h('div', 'card howto', h('b', '', 'Build your squad'), h('p', '', MENU_TEXT.HowTo.squad)),
      h('div', 'card howto', h('b', '', 'Learn skills'), h('p', '', MENU_TEXT.HowTo.training)),
      h('div', 'card howto', h('b', '', 'Sunset Beach'), h('p', '', MENU_TEXT.HowTo.beach)),
      ...TEXTS.howTo.map(([title, keys, text]) =>
        h('div', 'card howto', h('b', '', title), keys ? h('span', 'keys', keys) : null, h('p', '', text)),
      ),
    ),
  );
}
