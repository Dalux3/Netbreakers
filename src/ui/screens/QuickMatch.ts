import { MENU_TEXT } from '../../data/texts';
import { contestModes, contestLabels } from '../../game/Contest';
import { modes, challenge, draftChoices, type Challenge } from '../../game/Challenges';
import { ROSTER } from '../../data/characters';
import { nameOf, specialty } from '../../game/Roster';
import { dailyMatch } from '../../game/Daily';
import { BALANCE } from '../../data/balance';
import { LEAGUES } from '../../data/leagues';
import { TEAMS } from '../../data/teams';
import { teamUnlocked } from '../../game/Unlocks';
import type { App } from '../../game/App';
import { beachPair } from '../../game/Roster';
import { button, h, screen } from '../dom';
import { logo } from '../Logo';

interface Choice {
  team: number;
  points: number;
  bestOf: number;
}

export function quickScreen(app: App, c: Choice = { team: 0, points: 8, bestOf: 1 }): HTMLElement {
  const s = app.save.data;
  const daily = dailyMatch();
  const today = s.daily.day === daily.daily.day;
  const redraw = (patch: Partial<Choice>): void => app.show(quickScreen(app, { ...c, ...patch }));
  const options = <K extends keyof Choice>(label: string, key: K, values: number[]): HTMLElement =>
    h(
      'div',
      'row',
      h('span', '', label),
      ...values.map((v) => button(String(v), () => redraw({ [key]: v }), c[key] === v ? 'primary' : '')),
    );
  const cards = TEAMS.flatMap((t, i) => {
    if (!teamUnlocked(s, i)) return [];
    const card = button(null, () => redraw({ team: i }), `card team-card${c.team === i ? ' selected' : ''}`);
    card.append(logo(t), h('b', '', t.name), h('small', '', `League ${t.league}`));
    return [card];
  });
  const t = TEAMS[c.team];
  return screen(
    'Play',
    () => app.go('menu'),
    s.coins,
    h(
      'div',
      'row',
      button('Training', () => app.startTraining()),
      button('How to Play', () => app.go('help')),
    ),
    s.settings.format === 'official'
      ? h('p', '', 'Official · Best of 5 · Sets to 25')
      : options('Points per set', 'points', [8, 15, 25]),
    s.settings.format === 'official' ? null : options('Best of', 'bestOf', [1, 3]),
    button(
      `PLAY vs ${t.name}`,
      () =>
        app.startMatch({
          kind: 'quick',
          opponent: t,
          bestOf: c.bestOf,
          target: c.points,
          cap: c.points + 6,
          arena: LEAGUES[t.league - 1].arena,
        }),
      'primary wide',
    ),
    h(
      'div',
      'card sand-card',
      h('b', '', 'SUNSET BEACH   /   2 VS 2'),
      h('p', '', beachPair(s).map(nameOf).join(' + ') + MENU_TEXT.QuickMatch.beach),
      button(
        'Play beach vs ' + t.name,
        () =>
          app.startMatch({
            kind: 'beach',
            opponent: t,
            bestOf: 1,
            target: 11,
            cap: Infinity,
            arena: 'beach',
          }),
        'primary',
      ),
    ),
    h(
      'div',
      'card',
      h('b', '', 'DAILY CHALLENGE · ' + daily.daily.day + ' UTC'),
      h('p', '', 'First to 7 · Fixed squad · ' + Math.round(daily.daily.pace * 100) + '% speed'),
      h('small', '', MENU_TEXT.QuickMatch.scoring),
      button('Play vs ' + daily.opponent.name, () => app.startMatch(daily), 'primary'),
      h(
        'span',
        '',
        'Best ' +
          (today ? s.daily.best : 0) +
          (today && s.daily.wins ? ' · Reward claimed' : ' · First win +' + BALANCE.daily.prize + ' coins'),
      ),
    ),
    h('div', 'grid', ...cards),
    h('h2', '', 'Training challenges · 10 rallies'),
    h('p', 'help', MENU_TEXT.QuickMatch.drills),
    h(
      'div',
      'row',
      ...contestModes.map((mode) =>
        button(
          contestLabels[mode],
          () => {
            app.startTraining();
            app.session?.contest(mode);
          },
          'small',
        ),
      ),
    ),
    h('h2', '', MENU_TEXT.QuickMatch.arcade),
    h(
      'div',
      'grid',
      ...(Object.keys(modes) as Challenge[]).map((mode) =>
        h(
          'section',
          'card',
          h('b', '', mode),
          h('small', '', modes[mode]),
          h(
            'small',
            '',
            s.club.records[mode] ? 'Best stage · ' + s.club.records[mode] : 'Exhibition · no fatigue or XP',
          ),
          button(
            'Play ' + mode,
            () => {
              if (mode === 'Draft') {
                const picks = draftChoices(),
                  ids = picks.map((pair) => pair[0]);
                app.show(
                  screen(
                    'Draft',
                    () => redraw({}),
                    null,
                    h(
                      'p',
                      'help',
                      'Choose a player for each slot. The rival claims the other player from each pair.',
                    ),
                    ...picks.map((pair, i) => {
                      const select = h(
                        'select',
                        'drill',
                        ...pair.map((id) =>
                          Object.assign(h('option', '', nameOf(id) + ' · ' + specialty(id)), { value: id }),
                        ),
                      );
                      select.onchange = () => {
                        ids[i] = select.value;
                      };
                      return h('label', 'setting', h('span', '', ROSTER[i]), select);
                    }),
                    button(
                      'Start draft',
                      () =>
                        app.startMatch({
                          ...challenge(mode, c.team, 0, undefined, ids),
                          awayDraft: picks.map((pair, i) => pair.find((id) => id !== ids[i]) ?? 'aiko'),
                        }),
                      'primary',
                    ),
                  ),
                );
              } else if (mode === 'Cup') {
                const draw = [0, 1, 2];
                app.show(
                  screen(
                    'Create cup',
                    () => redraw({}),
                    null,
                    ...draw.map((n, i) => {
                      const select = h(
                        'select',
                        'drill',
                        ...TEAMS.map((team, j) =>
                          Object.assign(h('option', '', team.name), { value: String(j) }),
                        ),
                      );
                      select.selectedIndex = n;
                      select.onchange = () => {
                        draw[i] = select.selectedIndex;
                      };
                      return h('label', 'setting', h('span', '', 'Round ' + (i + 1)), select);
                    }),
                    button('Start cup', () => app.startMatch(challenge(mode, c.team, 0, draw)), 'primary'),
                  ),
                );
              } else app.startMatch(challenge(mode, c.team));
            },
            'small',
          ),
        ),
      ),
    ),
  );
}
