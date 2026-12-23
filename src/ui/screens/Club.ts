import { clubhouse } from './Clubhouse';
import { modes } from '../../game/Challenges';
import { MENU_TEXT } from '../../data/texts';
import type { App } from '../../game/App';
import { contract, signContract } from '../../game/ClubGoals';
import { cupWins } from '../../game/Championship';
import { LEAGUES } from '../../data/leagues';
import { button, h, screen } from '../dom';

export function clubScreen(app: App): HTMLElement {
  const s = app.save.data,
    club = s.club;
  const refresh = () => {
    app.save.save();
    app.show(clubScreen(app));
  };
  const week = String(Math.floor((Date.now() + 3 * 86400000) / 604800000));
  const wins = week === club.weekly ? club.weekWins : 0;
  const deal = contract(s);
  const facilities = [
    ['gym', 'Academy', '+2 player XP per match'],
    ['clinic', 'Recovery room', '0.5 seconds less per load point'],
    ['stadium', 'Home arena', '+10 coins per match'],
  ] as const;
  return screen(
    'My club',
    () => app.go('career'),
    s.coins,
    h(
      'div',
      'destination',
      h(
        'div',
        '',
        h('small', '', 'WEEKLY   /   ' + wins + ' OF 3 WINS'),
        h('b', '', 'Win 3 matches · 250 coins'),
      ),
      button(
        week === club.weekly && club.claimed ? 'Claimed' : 'Claim',
        () => {
          if (club.claimed || wins < 3) return;
          s.coins += 250;
          club.claimed = true;
          refresh();
        },
        'primary',
        wins < 3 || club.claimed,
      ),
    ),
    deal
      ? h(
          'section',
          'coach',
          h('div', '', h('b', '', 'Sponsor offer · ' + deal.chapter), h('p', '', MENU_TEXT.Club.camp)),
          h(
            'div',
            'row',
            button(
              '+' + deal.gold + ' coins',
              () => {
                signContract(s, false);
                refresh();
              },
              'small primary',
            ),
            button(
              '−' + deal.load + ' load',
              () => {
                signContract(s, true);
                refresh();
              },
              'small',
            ),
          ),
        )
      : h('p', 'help', MENU_TEXT.Club.sponsor),
    clubhouse(app),
    h('h2', '', 'Club grounds'),
    h(
      'div',
      'grid',
      ...facilities.map(([key, title, desc]) => {
        const n = club.facilities[key] ?? 0,
          cost = 300 * (n + 1);
        return h(
          'section',
          'card',
          h('b', '', title + ' · ' + n + '/3'),
          Object.assign(h('progress'), { value: n, max: 3 }),
          h('p', '', desc + ' per level'),
          button(
            n === 3 ? 'Max' : 'Upgrade · ' + cost,
            () => {
              if (s.coins < cost || n >= 3) return;
              s.coins -= cost;
              club.facilities[key] = n + 1;
              refresh();
            },
            'small',
            n === 3 || s.coins < cost,
          ),
        );
      }),
    ),
    h('h2', '', 'Trophy room · ' + s.tour.titles + ' world titles'),
    h(
      'div',
      'stages',
      ...LEAGUES.map((l) =>
        h(
          'span',
          cupWins(s, l.id) === 3 ? 'done' : '',
          (cupWins(s, l.id) === 3 ? '🏆 ' : '') + l.name + ' · ' + cupWins(s, l.id) + '/3',
        ),
      ),
    ),
    h('h2', '', 'Arcade records'),
    h(
      'div',
      'stages',
      ...Object.entries(club.records)
        .filter(([name, n]) => n > 0 && (Object.hasOwn(modes, name) || name.startsWith('contest.')))
        .map(([name, n]) => h('span', 'done', name + ' · ' + n)),
    ),
    button('Choose an event', () => app.go('quick'), 'small'),
    h('h2', '', 'Last matches'),
    ...club.history.map((line) => h('p', 'help', line)),
    !club.history.length ? h('p', 'help', 'Finish a match to add it here.') : null,
  );
}
