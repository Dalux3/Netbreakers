import { nameOf } from '../../game/Roster';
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
    training ? trainingPanel(app, session) : ['quick','career'].includes(session.config.kind) ? tactics(app, session) : null,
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

function tactics(app: App, s: Session): HTMLElement {
  const b = s.bench;
  if (!b.ready) return h('p','help','Pause before serving to make substitutions or call a timeout.');
  const timeout = button('Timeout · ' + b.breaks, () => {
    if (!b.breaks) return;
    b.breaks--;
    const end = performance.now() + 30000;
    const title = h('h2', '', 'TIMEOUT · 30');
    const tick = () => {
      if (!title.isConnected || !s.paused) return;
      const left = Math.ceil((end-performance.now())/1000);
      if (left <= 0) return s.resume();
      title.textContent = 'TIMEOUT · ' + left;
      requestAnimationFrame(tick);
    };
    app.show(screen('Team break', null, null, title, button('Resume', () => s.resume(), 'primary')));
    requestAnimationFrame(tick);
  }, '', !b.breaks);
  const options = b.ids.flatMap((id, slot) => b.choices(slot).map(incoming =>
    Object.assign(h('option', '', nameOf(id) + ' → ' + nameOf(incoming)), {value: slot + ':' + incoming})));
  const select = h('select', '', ...options);
  return h('div','setting', timeout, select, button('Substitute · ' + b.changes, () => {
    const [slot, id] = select.value.split(':');
    if (b.substitute(Number(slot), id!)) app.show(pauseScreen(app,s));
  }, '', options.length === 0));
}
