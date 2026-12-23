import {
  scoringLeader,
  season,
  fixture,
  paths,
  nextSeason,
  prospects,
  signProspect,
  type Path,
} from '../../game/Season';
import { LEAGUES } from '../../data/leagues';
import { specialty } from '../../game/Roster';
import type { App } from '../../game/App';
import { h, screen, button } from '../dom';
import { strategy } from './Strategy';

const chapters = [
  ['The first whistle', 'Five rivals stand between your school and the district. Learn to read the block.'],
  ['Away days', 'The district scouts are watching. Change lanes before defenders start shifting.'],
  ['Above the city', 'Faster teams close the net. Send a pipe attack behind your front line.'],
  ['Under the lights', 'The national crowd demands a medal. Rotate your bench before energy runs out.'],
  ['A seat among legends', 'Win the circuit, then come back to defend your crown.'],
];
export function seasonScreen(app: App, path: Path = paths[app.save.data.club.records.path] ?? 'Squad') {
  const s = app.save.data,
    t = season(s),
    log = s.club.records;
  const refresh = (mode = path) => {
    log.path = paths.indexOf(mode);
    app.save.save();
    app.show(seasonScreen(app, mode));
  };
  const c = fixture(s, path);
  const [title, intro] = chapters[t.division - 1];
  const line = (values: (string | number)[], cls = '') =>
    h('div', 'standing ' + cls, ...values.map((v) => h('span', '', String(v))));
  const rival = c && s.club.rivals[c.opponent.id];
  return screen(
    'Season ' + t.n,
    () => app.go('career'),
    s.coins,
    h(
      'div',
      'league-shell',
      h(
        'section',
        'league-lead',
        h('small', '', 'CHAPTER 0' + t.division + '   /   ' + LEAGUES[t.division - 1].name),
        h('h2', '', title),
        h(
          'p',
          '',
          t.round === 4
            ? 'Final day · ' +
                (t.rank <= 2
                  ? 'Protect your place in the top two.'
                  : t.rank === 6
                    ? 'Last chance to escape sixth.'
                    : 'Take the fight to the league captain.')
            : intro,
        ),
        h('small', '', 'TOP TWO · +' + t.division * 100 + ' coins  /  CHAMPION · +' + t.division * 200),
        h('div', 'row', ...paths.map((p) => button(p, () => refresh(p), p === path ? 'primary' : ''))),
        h(
          'p',
          '',
          path === 'Coach'
            ? 'Manage tactics and substitutions from pause. Your team plays automatically.'
            : path === 'My Player'
              ? 'Stay with Ace throughout. Teammates play every other position.'
              : 'Switch players as usual. All three roles share one season.',
        ),
        c
          ? h(
              'div',
              '',
              h('b', '', 'ROUND ' + (t.round + 1) + ' / 5   ·   ' + c.opponent.name),
              h(
                'p',
                '',
                rival
                  ? 'Head to head · ' +
                      rival.join(' – ') +
                      ' · Rival training +' +
                      Math.min(3, Math.floor(rival[0] / 2))
                  : 'First meeting · Best of 3 to 11',
              ),
              strategy(app),
              button('Play fixture', () => app.startMatch(c), 'primary wide'),
            )
          : h(
              'div',
              '',
              h(
                'h2',
                '',
                t.rank === 1
                  ? 'League champions'
                  : t.next > t.division
                    ? 'Promoted'
                    : t.next < t.division
                      ? 'Relegated'
                      : 'Division retained',
              ),
              h('p', '', 'Finished #' + t.rank + ' · Next season · ' + LEAGUES[t.next - 1].name),
              h(
                'b',
                '',
                log['intake/' + t.n]
                  ? 'ACADEMY · Signing complete'
                  : prospects(s).length
                    ? 'ACADEMY WINDOW · One discounted signing before the new season'
                    : 'ACADEMY · All prospects signed',
              ),
              ...prospects(s).map((p) =>
                button(
                  p.name + ' · ' + specialty(p.id) + ' · ' + Math.ceil(p.price * 0.65) + ' coins',
                  () => {
                    signProspect(s, p.id);
                    app.save.save();
                    refresh();
                  },
                  '',
                  s.coins < Math.ceil(p.price * 0.65),
                ),
              ),
              button(
                'Start season ' + (t.n + 1),
                () => {
                  nextSeason(s);
                  app.save.save();
                  refresh();
                },
                'primary wide',
              ),
            ),
      ),
      h(
        'section',
        'standings',
        h('h2', '', 'Table · ' + t.round + '/5'),
        line(['#', 'Club', 'W', 'L', 'Sets', 'Pts'], 'heading'),
        ...t.rows.map((r, i) =>
          line([i + 1, r.name, r.won, r.lost, r.for + '–' + r.against, r.pts], r.id ? '' : 'home'),
        ),
        h(
          'p',
          'help',
          '2–0 earns 3 points. A deciding set splits points 2–1. Ties use wins, set difference, then seed. Top two go up and sixth goes down within the five divisions.',
        ),
      ),
    ),
    scoringLeader(s, t.n) ? h('p', 'help', 'Top scorer · ' + scoringLeader(s, t.n)) : null,
    h('h2', '', 'Schedule'),
    ...t.fixtures.map((v, i) =>
      line([i + 1, v.team.name, '', '', v.result || '—', ''], i === t.round ? 'home' : ''),
    ),
    h('h2', '', 'Honours · ' + (log.crowns || 0) + ' league titles · ' + s.tour.titles + ' world titles'),
    ...Array.from({ length: Math.min(10, t.n) }, (_, i) => t.n - i)
      .filter((i) => log['rank/' + i])
      .map((i) =>
        h(
          'p',
          '',
          'Season ' +
            i +
            ' · Division ' +
            log['tier/' + i] +
            ' · #' +
            log['rank/' + i] +
            ' · ' +
            scoringLeader(s, i),
        ),
      ),
  );
}
