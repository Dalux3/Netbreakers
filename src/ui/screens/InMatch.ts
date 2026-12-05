import { ABILITIES } from '../../data/abilities';
import { TEXTS } from '../../data/texts';
import type { App } from '../../game/App';
import type { Session } from '../../game/Session';
import { button, h, screen } from '../dom';
import { settingsPanel } from './Settings';

export function pauseScreen(app: App, session: Session): HTMLElement {
  const training = session.config.kind === 'training';
  return screen(
    'Paused',
    null,
    null,
    h('div', 'row', button('Resume', () => session.resume(), 'primary'), button(training ? 'Leave training' : 'Quit match', () => app.quitMatch(), 'danger')),
    training ? trainingPanel(app, session) : null,
    h('p', 'help', 'PC: WASD move · SPACE / left click action · SHIFT / right click jump · mouse aims · 1–4 abilities · Q switch'),
    settingsPanel(app, () => app.show(pauseScreen(app, session))),
  );
}

/** Übungshalle: Fähigkeiten frei wählen, Übungen starten (§9) */
function trainingPanel(app: App, session: Session): HTMLElement {
  const loadout = session.match.teams[0].loadout;
  const selects = TEXTS.slots.map((name, slot) => {
    const select = h('select', '', ...ABILITIES.filter((a) => a.slot === slot).map((a) => Object.assign(h('option', '', `T${a.tier} ${a.name}`), { value: a.id })));
    select.value = loadout.slots[slot] ?? '';
    select.addEventListener('change', () => session.setAbility(slot, select.value));
    return h('label', 'setting', h('span', '', name), select);
  });
  return h(
    'div',
    'list',
    h('h2', '', 'Drills'),
    h('div', 'row', button('Serve practice', () => session.drill(0)), button('Receive & attack', () => session.drill(1)), button('Replay tutorial', () => app.startTutorial())),
    h('h2', '', 'Abilities (no cooldown)'),
    ...selects,
  );
}
