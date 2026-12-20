import { nameOf, lineup } from '../../game/Roster';
import { HERO } from '../../data/players';
import { dailyMatch } from '../../game/Daily';
import { BALANCE } from '../../data/balance';
import { LEAGUES } from '../../data/leagues';
import { TEAMS } from '../../data/teams';
import { teamUnlocked } from '../../game/Unlocks';
import type { App } from '../../game/App';
import { button, h, screen } from '../dom';
import { logo } from '../Logo';

interface Choice {
  team: number;
  points: number;
  bestOf: number;
}

export function quickScreen(app: App, c: Choice = { team: 0, points: 15, bestOf: 1 }): HTMLElement {
  const s = app.save.data;
  const daily = dailyMatch();
  const today = s.daily.day === daily.daily!.day;
  const redraw = (patch: Partial<Choice>): void => app.show(quickScreen(app, { ...c, ...patch }));
  const options = <K extends keyof Choice>(label: string, key: K, values: number[]): HTMLElement =>
    h('div', 'row', h('span', '', label), ...values.map((v) => button(String(v), () => redraw({ [key]: v }), c[key] === v ? 'primary' : '')));
  const cards = TEAMS.flatMap((t, i) => {
    if (!teamUnlocked(s, i)) return [];
    const card = button(null, () => redraw({ team: i }), `card team-card${c.team === i ? ' selected' : ''}`);
    card.append(logo(t), h('b', '', t.name), h('small', '', `League ${t.league}`));
    return [card];
  });
  const t = TEAMS[c.team]!;
  return screen(
    'Quick Match',
    () => app.go('menu'),
    s.coins,
    s.settings.format === 'official' ? h('p','', 'Official · Best of 5 · Sets to 25') : options('Points per set', 'points', [7, 15, 25]),
    s.settings.format === 'official' ? null : options('Best of', 'bestOf', [1, 3]),
    button(`PLAY vs ${t.name}`, () => app.startMatch({ kind: 'quick', opponent: t, bestOf: c.bestOf, target: c.points, cap: c.points + 6, arena: LEAGUES[t.league - 1]!.arena }), 'primary wide'),
    h('div', 'card sand-card', h('b', '', 'SUNSET BEACH   /   2 VS 2'),
      h('p', '', 'Ace + '+nameOf(lineup(s).find(id=>id!==HERO)!)+' · First to 11, win by two. Sand slows your steps and jumps. A block counts as a touch.'),
      button('Play beach vs ' + t.name, () => app.startMatch({kind:'beach', opponent:t, bestOf:1, target:11, cap:Infinity, arena:'beach'}), 'primary')),
    h('div', 'card', h('b', '', 'DAILY CHALLENGE · ' + daily.daily!.day + ' UTC'),
      h('p', '', 'First to 7 · Fixed squad · ' + Math.round(daily.daily!.pace * 100) + '% speed'),
      h('small', '', 'Win +100 · Ace +25 · Block +15 · Perfect +10 · Point +5'),
      button('Play vs ' + daily.opponent.name, () => app.startMatch(daily), 'primary'),
      h('span', '', 'Best ' + (today ? s.daily.best : 0) + (today && s.daily.wins ? ' · Reward claimed' : ' · First win +' + BALANCE.daily.prize + ' coins'))),
    h('div', 'grid', ...cards),
  );
}
