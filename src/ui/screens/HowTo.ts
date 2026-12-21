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
      h(
        'div',
        'card howto',
        h('b', '', 'Read the court'),
        h('p', '', 'You have a gold arrow. Cyan marks the next player. Hit when the two rings meet.'),
      ),
      h(
        'div',
        'card howto',
        h('b', '', 'Beat the block'),
        h(
          'p',
          '',
          'Aim at the gold edge and hold hit to deflect off the block. On defense, move left or right at takeoff to reach that way.',
        ),
      ),
      h(
        'div',
        'card howto',
        h('b', '', 'One-shot serve'),
        h(
          'p',
          '',
          'Release in gold. Too early hits the net, too late goes long. Your teammates cannot rescue a serve.',
        ),
      ),
      h(
        'div',
        'card howto',
        h('b', '', 'Build your squad'),
        h(
          'p',
          '',
          'S sets, OP attacks opposite the setter, OH hits outside, MB blocks in the middle. Pause before serving to swap tired players.',
        ),
      ),
      h(
        'div',
        'card howto',
        h('b', '', 'Learn skills'),
        h(
          'p',
          '',
          'Team → Gym for strength and jump serves. Team → Loadout for free practice. Arm the skill and trigger it repeatedly. Win league finals to access higher tiers.',
        ),
      ),
      h(
        'div',
        'card howto',
        h('b', '', 'Sunset Beach'),
        h(
          'p',
          '',
          'Quick Match → Play beach. Both players can attack and block. Cover more ground by starting early on sand.',
        ),
      ),
      ...TEXTS.howTo.map(([title, keys, text]) =>
        h('div', 'card howto', h('b', '', title), keys ? h('span', 'keys', keys) : null, h('p', '', text)),
      ),
    ),
  );
}
