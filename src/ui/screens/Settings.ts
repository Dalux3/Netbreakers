import type { Settings } from '../../save/SaveManager';
import type { App } from '../../game/App';
import { button, h, screen } from '../dom';

export function settingsPanel(app: App, redraw: () => void): HTMLElement {
  const s = app.save.data.settings;
  const apply = (): void => {
    app.save.save();
    app.applySettings();
  };
  const slider = (label: string, key: 'music' | 'sfx'): HTMLElement => {
    const input = h('input');
    Object.assign(input, { type: 'range', min: '0', max: '1', step: '0.05', value: String(s[key]) });
    input.addEventListener('input', () => {
      s[key] = Number(input.value);
      apply();
    });
    return h('label', 'setting', h('span', '', label), input);
  };
  const choice = <K extends keyof Settings>(label: string, key: K, values: [Settings[K], string][]): HTMLElement =>
    h(
      'div',
      'setting',
      h('span', '', label),
      h('div', 'row', ...values.map(([v, text]) => button(text, () => {
        s[key] = v;
        apply();
        redraw();
      }, `small ${s[key] === v ? 'primary' : ''}`))),
    );
  return h(
    'div',
    'list',
    slider('Music', 'music'),
    slider('Effects', 'sfx'),
    choice('Quality', 'quality', [['auto', 'Auto'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']]),
    choice('Camera', 'camera', [['broadcast', 'Broadcast'], ['side', 'Side']]),
    choice('Player switch', 'switchMode', [['auto', 'Auto'], ['manual', 'Manual'], ['both', 'Both']]),
    choice('Cinematics', 'cinematics', [['full', 'Full'], ['short', 'Short'], ['off', 'Off']]),
    choice('Aim assist', 'aimAssist', [[true, 'On'], [false, 'Off']]),
    choice('Match format', 'format', [['short', 'Short (15)'], ['official', 'Official (25, best of 5)']]),
    choice('Language', 'language', [['en', 'English']]),
  );
}

export function settingsScreen(app: App): HTMLElement {
  let armed = false;
  const reset = button('Reset progress', () => {
    if (!armed) {
      armed = true;
      reset.textContent = 'Tap again to erase everything';
      return;
    }
    app.save.reset();
    app.go('menu');
  }, 'danger');
  return screen('Settings', () => app.go('menu'), null, settingsPanel(app, () => app.show(settingsScreen(app))), reset);
}
