import { TEAMS } from '../../data/teams';
import type { App } from '../../game/App';
import { careerConfig } from '../../game/Setup';
import { nextOpponent } from '../../game/Unlocks';
import { button, h, screen } from '../dom';

/** Schwierigkeit vor dem ersten echten Match, danach startet es direkt */
export function playFirst(app: App, start: () => void): void {
  const s = app.save.data;
  if (s.club.seen.includes('difficulty') || s.totals.matches > 1) return start();
  const pick = (label: string, help: string, value: typeof s.settings.difficulty) =>
    button(
      h('span', '', h('b', '', label), h('small', '', help)),
      () => {
        s.settings.difficulty = value;
        s.club.seen.push('difficulty');
        app.save.save();
        start();
      },
      `wide choice ${value === 'normal' ? 'primary' : ''}`,
    );
  app.show(
    screen(
      'Difficulty',
      () => app.go('menu'),
      null,
      h(
        'div',
        'first-match',
        h('p', '', 'You can change this later in Settings.'),
        pick('Rookie', 'Bigger timing windows, slower ball', 'easy'),
        pick('Normal', 'The standard game', 'normal'),
        pick('Pro', 'Tighter timing, faster ball', 'hard'),
      ),
    ),
  );
}

export function tutorialComplete(app: App): HTMLElement {
  const next = TEAMS[nextOpponent(app.save.data)];
  return screen(
    'Tutorial complete!',
    () => app.go('menu'),
    null,
    h(
      'div',
      'first-match',
      h('h2', '', 'Ready for your first match?'),
      h('p', '', '✔ Receive   ✔ Set   ✔ Spike'),
      button(
        'Play first match',
        () => playFirst(app, () => void app.startMatch(careerConfig(next))),
        'primary wide',
      ),
      button('Practice again', () => app.startTutorial(), 'wide'),
      button('Main menu', () => app.go('menu'), 'wide'),
    ),
  );
}
