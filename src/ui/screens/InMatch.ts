import { strategy } from './Strategy';
import { MENU_TEXT } from '../../data/texts';
import { reps } from '../../game/Academy';
import { maxTier } from '../../game/Unlocks';
import { ROSTER } from '../../data/characters';
import { fits, specialty, nameOf } from '../../game/Roster';
import { TECHNIQUES } from '../../data/techniques';
import { faceTile } from './Squad';
import { ABILITIES } from '../../data/abilities';
import { TEXTS } from '../../data/texts';
import type { App } from '../../game/App';
import type { Session } from '../../game/Session';
import { button, h, screen } from '../dom';
import { teamScreen } from './Team';
import { settingsPanel } from './Settings';

export function pauseScreen(app: App, session: Session): HTMLElement {
  const training = session.config.kind === 'training';
  const back = () => app.show(pauseScreen(app, session));
  const options = () => app.show(screen('Settings', back, null, settingsPanel(app, options)));
  return screen(
    'Paused',
    null,
    null,
    h(
      'div',
      'pause-panel',
      button('Resume', () => session.resume(), 'primary resume'),
      button('Settings', options),
      training || (session.bench.ready && session.config.kind !== 'tutorial')
        ? button(training ? 'Drills & abilities' : 'Team & tactics', () => app.show(teamPause(app, session)))
        : null,
      button(training ? 'Leave training' : 'Quit match', () => app.quitMatch(), 'danger'),
    ),
  );
}
function teamPause(app: App, session: Session) {
  const training = session.config.kind === 'training';
  return screen(
    training ? 'Training' : 'Team & tactics',
    () => app.show(pauseScreen(app, session)),
    null,
    h(
      'div',
      'row',
      button('Resume', () => session.resume(), 'primary resume'),
      button(training ? 'Leave training' : 'Quit match', () => app.quitMatch(), 'danger'),
    ),
    session.bench.ready &&
      !session.match.beach &&
      !training &&
      !session.config.daily &&
      session.config.challenge !== 'Local Duel' &&
      session.config.kind !== 'tutorial'
      ? strategy(app, session)
      : null,
    session.match.beach && session.bench.ready
      ? h(
          'section',
          'strategy',
          h('b', '', 'Beach signals · Block / partner covers opposite'),
          h(
            'div',
            'row',
            ...['Left', 'Read', 'Right'].map((label, i) =>
              button(
                label,
                () => {
                  session.match.beachCall = i - 1;
                  app.show(pauseScreen(app, session));
                },
                session.match.beachCall === i - 1 ? 'primary' : '',
              ),
            ),
          ),
        )
      : null,
    session.contestResult ? h('h2', '', session.contestResult) : null,
    training
      ? trainingPanel(app, session)
      : !session.config.draft &&
          session.config.challenge !== 'Local Duel' &&
          ['quick', 'career'].includes(session.config.kind)
        ? tactics(app, session)
        : null,
    h('p', 'help', MENU_TEXT.InMatch.keys),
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
    h('h2', '', 'Techniques · guided'),
    h(
      'div',
      'row',
      ...TECHNIQUES.map((t) =>
        button(t.name, () => {
          session.learn(t);
          session.resume();
        }),
      ),
    ),
    h('h2', '', 'Free drills'),
    h('p', 'help', MENU_TEXT.InMatch.practice),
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

/** Position, die gerade ausgewechselt wird (-1 = keine) */
let leaving = -1;

function tactics(app: App, s: Session): HTMLElement {
  const b = s.bench;
  if (!b.ready) return h('p', 'help', MENU_TEXT.InMatch.subs);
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
  const refresh = () => app.show(teamPause(app, s));
  const save = app.save.data;
  const choices = leaving < 0 ? [] : b.choices(leaving).filter((id) => b.remaining(id) > 0);
  const energy = (id: string) => Math.round(b.remaining(id));
  const court = b.ids.map((id, slot) =>
    faceTile(
      save,
      id,
      () => {
        leaving = leaving === slot ? -1 : slot;
        refresh();
      },
      { selected: leaving === slot, badge: ROSTER[slot], note: `⚡ ${energy(id)}%` },
    ),
  );
  const reserves = choices.map((id) => {
    const tile = faceTile(
      save,
      id,
      () => {
        if (!b.substitute(leaving, id)) return;
        leaving = -1;
        refresh();
      },
      {
        badge: specialty(id) + (fits(id, leaving) ? ' ✓' : ' !'),
        note: `⚡ ${energy(id)}%`,
      },
    );
    tile.classList.add('target');
    return tile;
  });
  return h(
    'div',
    'list',
    h('div', 'row', timeout, h('small', '', b.changes + MENU_TEXT.InMatch.remaining)),
    b.liberoId
      ? h('p', '', 'Libero · ' + nameOf(b.liberoId) + ' · Automatic middle back-row cover')
      : h(
          'details',
          '',
          h('summary', '', 'Assign libero for this match'),
          h(
            'p',
            '',
            'Replaces a back-row middle automatically. No serving, blocking or high attacks. Selection is final for this match.',
          ),
          ...b.liberoChoices.map((id) =>
            button(nameOf(id), () => {
              b.setLibero(id);
              app.show(teamPause(app, s));
            }),
          ),
        ),
    h('h2', '', '1 · Who leaves the court?'),
    h('div', 'face-row court-row', ...court),
    h('h2', '', '2 · Who comes in?'),
    leaving < 0
      ? h('p', 'help', 'Tap a player above first.')
      : reserves.length
        ? h('div', 'face-row reserve-row', ...reserves)
        : h(
            'p',
            'help',
            b.ids[leaving] === 'you' && energy('you') > 25
              ? 'Ace can only be swapped below 26 % energy.'
              : 'No rested reserve available.',
          ),
  );
}
