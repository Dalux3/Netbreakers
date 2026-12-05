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
    options('Points per set', 'points', [7, 15, 25]),
    options('Best of', 'bestOf', [1, 3]),
    button(`PLAY vs ${t.name}`, () => app.startMatch({ kind: 'quick', opponent: t, bestOf: c.bestOf, target: c.points, cap: c.points + 6, arena: LEAGUES[t.league - 1]!.arena }), 'primary wide'),
    h('div', 'grid', ...cards),
  );
}
