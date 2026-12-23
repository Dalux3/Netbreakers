import { PLAYERS } from '../../data/players';
import { identity } from '../../game/Identity';
import { nameOf, squad, specialty } from '../../game/Roster';
import { recruitLook, portrait } from '../../view/Portrait';
import type { App } from '../../game/App';
import { h, button } from '../dom';
import { clubScreen } from './Club';

import { badges, soles } from '../../game/Identity';
export function clubhouse(app: App) {
  const s = app.save.data,
    log = s.club.records;
  const refresh = () => {
    app.save.save();
    app.show(clubScreen(app));
  };
  const owned = squad(s);
  const ranks = ['Rookie', 'Champion', 'Icon', 'Dynasty'];
  const unlocked = Math.min(
    3,
    Number(s.totals.wins >= 1) + Number(s.totals.wins >= 10) + Number(s.tour.titles > 0),
  );
  return h(
    'section',
    'standings',
    h(
      'div',
      'row',
      h('b', 'crest', badges[log.badge || 0]),
      h('h2', '', 'Club studio · ' + ranks[Math.min(3, s.tour.titles)]),
    ),
    h('small', '', 'Earn a new boot colour after 1 win, 10 wins and the world title.'),
    h(
      'div',
      'row',
      ...badges.map((badge, i) =>
        button(
          badge + ' Crest',
          () => {
            log.badge = i;
            refresh();
          },
          i === (log.badge || 0) ? 'primary' : '',
        ),
      ),
    ),
    h(
      'div',
      'row',
      ...soles.map((colour, i) => {
        const b = button(
          ['White', 'Ember', 'Mint', 'Gold'][i],
          () => {
            log.shoe = i;
            refresh();
          },
          i === (log.shoe || 0) ? 'primary' : '',
          i > unlocked,
        );
        b.style.borderBottom = '5px solid ' + colour;
        return b;
      }),
    ),
    h(
      'div',
      'row',
      button(
        'Team celebration · ' + ['Signature', 'Fist pump', 'Wings'][log.celebrate || 0],
        () => {
          log.celebrate = ((log.celebrate || 0) + 1) % 3;
          refresh();
        },
        '',
        !s.totals.wins,
      ),
    ),
    h(
      'details',
      '',
      h('summary', '', 'Player album · ' + owned.length + ' / ' + (PLAYERS.length + 1)),
      h(
        'div',
        'grid',
        ...['you', ...PLAYERS.map((p) => p.id)].map((id) => {
          const p = PLAYERS.find((x) => x.id === id);
          return h(
            'div',
            'card',
            owned.includes(id) && p ? portrait(recruitLook(p), 'joy') : null,
            h('b', '', nameOf(id) + ' · ' + specialty(id)),
            h(
              'small',
              '',
              owned.includes(id)
                ? identity(nameOf(id)).trait + ' · ' + (log['pts/' + id] || 0) + ' pts'
                : 'Scout in Squad → Shop',
            ),
          );
        }),
      ),
    ),
  );
}
