import { portrait, captainLook } from '../../view/Portrait';
import { PLAYERS } from '../../data/players';
import { squad } from '../../game/Roster';
import { ability } from '../../data/abilities';
import { ARENAS } from '../../data/arenas';
import { LEAGUES } from '../../data/leagues';
import { TEAMS, type TeamDef } from '../../data/teams';
import { careerConfig, formatFor } from '../../game/Setup';
import { nextOpponent, teamUnlocked } from '../../game/Unlocks';
import type { App } from '../../game/App';
import { button, h, screen, stars } from '../dom';
import { logo } from '../Logo';

const difficultyStars = (t: TeamDef): HTMLElement => stars(Math.min(5, t.league + (t.boss ? 1 : 0)), 5);

function signature(t: TeamDef): string {
  const ids = t.loadout.slots.filter((x): x is string => !!x);
  const best = ids.map(ability).sort((a, b) => b.tier - a.tier)[0];
  return best ? best.name : 'No abilities';
}

export function careerScreen(app: App, league?: number): HTMLElement {
  const s = app.save.data;
  const current = league ?? TEAMS[nextOpponent(s)]!.league;
  const def = LEAGUES[current - 1]!;
  const target=PLAYERS.find(p=>p.price && !squad(s).includes(p.id));
  const progress=h('progress');
  progress.max=target?.price??1;
  progress.value=s.coins;
  const goal=target ? h('div','level',progress,s.coins>=target.price ? `Ready to sign ${target.name}` : `${target.price-s.coins} coins to ${target.name}`,button('Shop',()=>app.go('shop'),'small')) : null;
  const tabs = h(
    'div',
    'tabs',
    ...LEAGUES.map((l) => button(`League ${l.id}`, () => app.show(careerScreen(app, l.id)), l.id === current ? 'primary' : '', !teamUnlocked(s, (l.id - 1) * 5))),
  );
  const cards = TEAMS.map((t, i) => ({ t, i }))
    .filter((x) => x.t.league === current)
    .map(({ t, i }) => {
      const open = teamUnlocked(s, i);
      const card = button(null, () => app.show(preMatch(app, t)), `card team-card${t.boss ? ' boss' : ''}`, !open);
      card.append(t.boss?portrait(captainLook(t)):logo(t), h('b', '', t.name), t.boss ? h('span', 'tag', 'BOSS · '+t.captain.name) : '', difficultyStars(t), h('small', '', open ? signature(t) : 'Beat the previous team'), stars(s.stars[t.id] ?? 0));
      return card;
    });
  return screen('Career', () => app.go('menu'), s.coins, tabs,goal, h('h2', '', `${def.name} · ${ARENAS[def.arena]!.name} · Best of ${def.bestOf}`), h('div', 'grid path', ...cards));
}

export function preMatch(app: App, t: TeamDef): HTMLElement {
  const config = formatFor(careerConfig(t), app.save.data.settings.format);
  const moves = t.loadout.slots.flatMap((id, i) => (id ? [`${ability(id).name} Lv ${t.loadout.levels[i]}`] : []));
  return screen(
    t.boss ? 'Boss Match' : 'Match',
    () => app.go('career'),
    app.save.data.coins,
    h(
      'div',
      'prematch',
      t.boss?portrait(captainLook(t)):logo(t),
      h('h2', '', t.name),
      difficultyStars(t),
      h('blockquote', '', `“${t.captain.lines[0]} ${t.captain.lines[1]}”`, h('cite', '', `— Captain ${t.captain.name}`)),
      h('p', '', moves.length ? `Moves: ${moves.join(' · ')}` : 'Moves: none'),
      h('p', '', `${ARENAS[config.arena]!.name} · Best of ${config.bestOf} · Sets to ${config.target}`),
      h('div', 'row', button('Loadout', () => app.go('team')), button('PLAY', () => app.startMatch(careerConfig(t)), 'primary')),
    ),
  );
}
