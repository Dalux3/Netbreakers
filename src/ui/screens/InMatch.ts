import { reps, learnedJump } from '../../game/Academy';
import { maxTier } from '../../game/Unlocks';
import { ROLE_NAMES, ROSTER } from '../../data/characters';
import { fits, specialty, nameOf } from '../../game/Roster';
import { ABILITIES } from '../../data/abilities';
import { TEXTS } from '../../data/texts';
import type { App } from '../../game/App';
import type { Session } from '../../game/Session';
import { button, h, screen } from '../dom';
import { teamScreen } from './Team';
import { settingsPanel } from './Settings';

export function pauseScreen(app: App, session: Session): HTMLElement {
  const training = session.config.kind === 'training';
  return screen(
    'Paused',
    null,
    null,
    h(
      'div',
      'row',
      button('Resume', () => session.resume(), 'primary'),
      button(training ? 'Leave training' : 'Quit match', () => app.quitMatch(), 'danger'),
    ),
    session.contestResult ? h('h2', '', session.contestResult) : null,
    training
      ? trainingPanel(app, session)
      : !session.config.draft && ['quick', 'career'].includes(session.config.kind)
        ? tactics(app, session)
        : null,
    h(
      'p',
      'help',
      'PC: WASD move · SPACE / left click action · SHIFT / right click jump · mouse aims · 1–4 abilities · Q switch',
    ),
    settingsPanel(app, () => app.show(pauseScreen(app, session))),
  );
}

/** Übungshalle: Fähigkeiten frei wählen, Übungen starten (§9) */
function trainingPanel(app: App, session: Session): HTMLElement {
  const loadout = session.match.teams[0].loadout;
  const selects = TEXTS.slots.map((name, slot) => {
    const select = h(
      'select',
      '',
      ...ABILITIES.filter((a) => a.slot === slot).map((a) =>
        Object.assign(
          h(
            'option',
            '',
            `T${a.tier} ${a.name} · ${app.save.data.abilities[a.id] ? 'Learned' : a.tier > maxTier(app.save.data) ? 'Trial only' : (app.save.data.practice[a.id] ?? 0) + '/' + reps(a.id)}`,
          ),
          { value: a.id },
        ),
      ),
    );
    select.value = loadout.slots[slot] ?? '';
    select.addEventListener('change', () => session.setAbility(slot, select.value));
    return h('label', 'setting', h('span', '', name), select);
  });
  return h(
    'div',
    'list',
    h(
      'h2',
      '',
      'Drills · Jump serve ' +
        (learnedJump(app.save.data) ? '✓' : (app.save.data.practice.jumpServe ?? 0) + '/3'),
    ),
    h(
      'p',
      'help',
      'Land 3 jump serves to learn the jump serve. Arm a skill and use it in practice to learn it within your career tier. Serve skills must land in.',
    ),
    button('Gym & skill training', () => {
      app.quitMatch();
      app.show(teamScreen(app, 'training'));
    }),
    h(
      'div',
      'row',
      button('Serve practice', () => session.drill(0)),
      button('Receive & attack', () => session.drill(1)),
      button('Replay tutorial', () => app.startTutorial()),
    ),
    h('h2', '', 'Abilities (no cooldown)'),
    ...selects,
  );
}

function tactics(app: App, s: Session): HTMLElement {
  const b = s.bench;
  if (!b.ready) return h('p', 'help', 'Pause before serving to make substitutions or call a timeout.');
  const timeout = button(
    'Timeout · ' + b.breaks,
    () => {
      if (!b.breaks) return;
      b.breaks--;
      b.recover();
      const end = performance.now() + 30000;
      const title = h('h2', '', 'TIMEOUT · 30');
      const tick = () => {
        if (!title.isConnected || !s.paused) return;
        const left = Math.ceil((end - performance.now()) / 1000);
        if (left <= 0) return s.resume();
        title.textContent = 'TIMEOUT · ' + left;
        requestAnimationFrame(tick);
      };
      app.show(
        screen(
          'Team break',
          null,
          null,
          title,
          button('Resume', () => s.resume(), 'primary'),
        ),
      );
      requestAnimationFrame(tick);
    },
    '',
    !b.breaks,
  );
  const rows = b.ids.map((id, slot) => {
    const energy = Math.round(b.remaining(id));
    const choices = b.choices(slot).filter((id) => b.remaining(id) > 0);
    const select = h(
      'select',
      '',
      ...choices.map((incoming) =>
        Object.assign(
          h(
            'option',
            '',
            nameOf(incoming) +
              ' · ' +
              specialty(incoming) +
              ' · ' +
              Math.round(b.remaining(incoming)) +
              '%' +
              (fits(incoming, slot) ? ' ✓' : ' (off role)'),
          ),
          { value: incoming },
        ),
      ),
    );
    return h(
      'div',
      'swap-line',
      h(
        'b',
        energy < 30 ? 'tired' : '',
        nameOf(id) + ' · ' + ROLE_NAMES[ROSTER[slot]] + ' · ' + energy + '%',
      ),
      choices.length
        ? select
        : h('small', '', id === 'you' && energy > 25 ? 'Ace · swap below 26%' : 'No rested reserve'),
      button(
        'Swap',
        () => {
          if (b.substitute(slot, select.value)) app.show(pauseScreen(app, s));
        },
        'small',
        !choices.length,
      ),
    );
  });
  return h(
    'div',
    'list',
    h(
      'div',
      'row',
      timeout,
      h('small', '', b.changes + ' changes left · Timeout restores energy · ✓ role match'),
    ),
    ...rows,
  );
}
