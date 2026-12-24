import { MENU_TEXT } from '../../data/texts';
import { keys, bind, keyName } from '../../core/Bindings';
import type { Settings } from '../../save/SaveManager';
import type { App } from '../../game/App';
import { button, h, screen, toast } from '../dom';

export function settingsPanel(app: App, redraw: () => void): HTMLElement {
  const s = app.save.data.settings;
  const apply = (): void => {
    app.save.save();
    app.applySettings();
    toast('Saved ✓');
  };
  const slider = (label: string, key: 'music' | 'sfx' | 'crowd'): HTMLElement => {
    const input = h('input');
    Object.assign(input, { type: 'range', min: '0', max: '1', step: '0.05', value: String(s[key]) });
    input.addEventListener('input', () => {
      s[key] = Number(input.value);
      apply();
    });
    return h('label', 'setting', h('span', '', label), input);
  };
  const choice = <K extends keyof Settings>(
    label: string,
    key: K,
    values: [Settings[K], string][],
  ): HTMLElement =>
    h(
      'div',
      'setting',
      h('span', '', label),
      h(
        'div',
        'row',
        ...values.map(([v, text]) =>
          button(
            text,
            () => {
              s[key] = v;
              apply();
              redraw();
            },
            `small ${s[key] === v ? 'primary' : ''}`,
          ),
        ),
      ),
    );
  return h(
    'div',
    'list',
    h('p', 'help', MENU_TEXT.Settings.menu),
    slider('Music', 'music'),
    slider('Effects', 'sfx'),
    slider('Crowd', 'crowd'),
    choice('Difficulty · next match', 'difficulty', [
      ['easy', 'Rookie'],
      ['normal', 'Normal'],
      ['hard', 'Pro'],
    ]),
    choice('Quality', 'quality', [
      ['auto', 'Auto'],
      ['high', 'High'],
      ['medium', 'Medium'],
      ['low', 'Low'],
    ]),
    choice('Camera', 'camera', [
      ['broadcast', 'Broadcast'],
      ['side', 'Side'],
    ]),
    choice('Player switch', 'switchMode', [
      ['auto', 'Auto'],
      ['manual', 'Manual'],
      ['both', 'Both'],
    ]),
    choice('Cinematics', 'cinematics', [
      ['full', 'Full'],
      ['short', 'Short'],
      ['off', 'Off'],
    ]),
    h('p', 'help', MENU_TEXT.Settings.light),
    choice('Reduce flashes & shake', 'calm', [
      [true, 'On'],
      [false, 'Off'],
    ]),
    choice('Camera shake', 'shake', [
      [true, 'On'],
      [false, 'Off'],
    ]),
    choice('Text size', 'bigText', [
      [false, 'Normal'],
      [true, 'Large'],
    ]),
    choice('Left-handed touch controls', 'lefty', [
      [false, 'Off'],
      [true, 'On'],
    ]),
    choice('Haptics', 'haptics', [
      [true, 'On'],
      [false, 'Off'],
    ]),
    choice('High contrast teams · next match', 'contrast', [
      [true, 'On'],
      [false, 'Off'],
    ]),
    choice('Assist timing & aim', 'aimAssist', [
      [true, 'On'],
      [false, 'Off'],
    ]),
    choice('Match format', 'format', [
      ['short', 'Short (8 / 15)'],
      ['official', 'Official (25, best of 5)'],
    ]),
    h('p', 'help', MENU_TEXT.Settings.controller),
    h('h2', '', 'Controls'),
    h('p', 'help', MENU_TEXT.Settings.mouse),
    choice('Play with', 'controls', [
      ['mouse', 'Mouse · recommended'],
      ['keyboard', 'Keyboard'],
    ]),
    h(
      'div',
      'mouse-map',
      ...(
        [
          ['left', 'Left click', 'Tap to pass. Hold to aim, click again to smash. Hold and let go to serve'],
          ['right', 'Right click', 'Jump and block'],
          ['wheel', 'Wheel click', 'Switch player'],
          ['', 'Move the mouse', 'Aim'],
        ] as const
      ).map(([part, name, text]) =>
        h(
          'div',
          '',
          h('i', 'mouse ' + part, h('u', 'l'), h('u', 'r'), h('u', 'w')),
          h('span', '', h('b', '', name), h('small', '', text)),
        ),
      ),
    ),
    h('h2', '', 'Keyboard keys'),
    h(
      'div',
      'row',
      ...Object.entries(keys).map(([code, label]) => {
        const b = button(
          label + ' · ' + keyName(s.keys[code] ?? code),
          () => {
            b.textContent = 'Press a key';
            b.focus();
            b.onkeydown = (e) => {
              e.preventDefault();
              e.stopPropagation();
              if (e.repeat || !e.code || e.metaKey || e.ctrlKey || e.altKey) return;
              bind(s.keys, code, e.code);
              apply();
              redraw();
            };
            b.onblur = () => {
              b.onkeydown = null;
              b.textContent = label + ' · ' + keyName(s.keys[code] ?? code);
            };
          },
          'small',
        );
        return b;
      }),
      button(
        'Default keys',
        () => {
          s.keys = {};
          apply();
          redraw();
        },
        'small',
      ),
    ),
    choice('Language', 'language', [['en', 'English']]),
  );
}

export function settingsScreen(app: App): HTMLElement {
  let armed = false;
  const reset = button(
    'Reset progress',
    () => {
      if (!armed) {
        armed = true;
        reset.textContent = 'Tap again to erase everything';
        return;
      }
      app.save.reset();
      app.go('menu');
    },
    'danger',
  );
  return screen(
    'Settings',
    () => app.go('menu'),
    null,
    settingsPanel(app, () => app.show(settingsScreen(app))),
    button('Replay tutorial', () => app.startTutorial()),
    reset,
  );
}
