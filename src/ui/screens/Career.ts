import { strategy } from './Strategy';
import { seasonScreen } from './Season';
import { MENU_TEXT } from '../../data/texts';
import { GUIDES } from '../../data/guides';
import { required } from '../../core/required';
import { guide, skillText } from '../Guide';
import { availableSix, lineup, nameOf } from '../../game/Roster';
import { clubScreen } from './Club';
import { portrait, captainLook } from '../../view/Portrait';
import {
  cupWins,
  cupsWon,
  tournamentMatch,
  worldRounds,
  cupRounds,
  qualified,
} from '../../game/Championship';

import { PLAYERS } from '../../data/players';
import { squad } from '../../game/Roster';
import { ability } from '../../data/abilities';
import { ARENAS } from '../../data/arenas';
import { LEAGUES } from '../../data/leagues';
import { TEAMS, type TeamDef } from '../../data/teams';
import { playFirst } from './FirstMatch';
import { careerConfig, formatFor } from '../../game/Setup';
import { beaten, nextOpponent, teamUnlocked } from '../../game/Unlocks';
import type { App } from '../../game/App';
import { button, h, screen, stars } from '../dom';
import { logo } from '../Logo';

const difficultyStars = (t: TeamDef): HTMLElement => stars(Math.min(5, t.league + (t.boss ? 1 : 0)), 5);

function signature(t: TeamDef): string {
  const ids = t.loadout.slots.filter((x): x is string => !!x);
  const best = ids.map(ability).sort((a, b) => b.tier - a.tier)[0];
  return best ? best.name : 'No abilities';
}

function bracket(app: App, league: number): HTMLElement {
  const s = app.save.data;
  const world = league === 0;
  const rounds = world ? worldRounds : cupRounds;
  const won = world ? s.tour.finals : cupWins(s, league);
  const match = tournamentMatch(s, league);
  const title = world
    ? s.tour.titles
      ? 'Title defence · Season ' + (s.tour.titles + 1)
      : 'World championship'
    : 'League ' + league + ' playoffs';
  const caption = match
    ? match.opponent.name +
      ' · ' +
      (match.kind === 'beach' ? 'Sand 2v2' : ARENAS[match.arena].name) +
      ' · BO' +
      match.bestOf +
      ' to ' +
      match.target
    : world
      ? MENU_TEXT.Career.qualify
      : won === rounds.length
        ? 'Cup won · Trophy added'
        : MENU_TEXT.Career.opener;
  return h(
    'section',
    'bracket' + (world ? ' world' : ''),
    h(
      'div',
      'row',
      h('h2', '', title),
      h('span', 'prize', '+' + (world ? 2500 : 250 * league) + ' title coins'),
    ),
    h(
      'div',
      'stages',
      ...rounds.map((name, i) =>
        h(
          'span',
          i < won ? 'done' : i === won && match ? 'live' : '',
          (i < won ? '✓ ' : i + 1 + '  ') + name,
        ),
      ),
    ),
    h(
      'div',
      'row',
      h('p', '', caption),
      match ? button('Play ' + rounds[won], () => app.startMatch(match), 'primary small') : null,
    ),
  );
}

function atlas(app: App) {
  const s = app.save.data;
  const rows = LEAGUES.map((l) => {
    const games = TEAMS.flatMap((team, i) => {
      if (team.league !== l.id) return [];
      const done = beaten(s, i),
        live = !done && i === nextOpponent(s);
      const node = button(
        null,
        () => app.show(preMatch(app, team)),
        'atlas-node ' + (live ? 'here' : done ? 'won' : ''),
        !teamUnlocked(s, i),
      );
      node.append(
        h(
          'div',
          'opponent-emblem',
          logo(team),
          team.boss ? portrait(captainLook(team), 'determined', 'face') : null,
        ),
        h(
          'small',
          '',
          live
            ? 'YOU ARE HERE'
            : done
              ? '★'.repeat(s.stars[team.id])
              : team.boss
                ? 'BOSS'
                : 'STAGE ' + (i + 1),
        ),
        h('b', '', team.name),
        stars(s.stars[team.id] ?? 0),
      );
      return [node];
    });
    const cup = tournamentMatch(s, l.id);
    return h(
      'section',
      'continent',
      h(
        'div',
        'row',
        h('h2', '', l.name),
        h('small', '', ARENAS[l.arena].name),
        button(
          'View league ' + l.id,
          () => app.show(careerScreen(app, l.id)),
          'small',
          !teamUnlocked(s, (l.id - 1) * 5),
        ),
      ),
      h('div', 'atlas-chain', ...games),
      h(
        'div',
        'atlas-branch',
        h('small', '', '↳  CUP   /   ' + cupWins(s, l.id) + ' OF 3'),
        cup
          ? button(
              required(cup.tournament, 'cup.tournament').name +
                ' · ' +
                (cup.kind === 'beach' ? 'Sand' : 'Indoor'),
              () => app.startMatch(cup),
              'small',
            )
          : h('small', '', cupWins(s, l.id) === 3 ? '🏆 Collected' : 'Win the opener'),
      ),
    );
  });
  return screen(
    'Tour map',
    () => app.go('career'),
    s.coins,
    h(
      'div',
      'tour-title',
      h('h2', '', 'Road to the World Title'),
      h(
        'b',
        '',
        TEAMS.filter((_, i) => beaten(s, i)).length +
          '/25 wins · ' +
          cupsWon(s) +
          '/5 cups · ' +
          s.tour.titles +
          ' titles',
      ),
    ),
    h('p', 'help', MENU_TEXT.Career.atlas),
    ...rows,
    qualified(s) ? bracket(app, 0) : null,
  );
}

export function careerScreen(app: App, league?: number): HTMLElement {
  const s = app.save.data;
  const unfinished = LEAGUES.find((l) => cupWins(s, l.id) < 3);
  const destination = TEAMS.every((_, i) => beaten(s, i))
    ? (unfinished?.id ?? 5)
    : TEAMS[nextOpponent(s)].league;
  const current = league ?? destination;
  const rounds =
    TEAMS.filter((_, i) => beaten(s, i)).length +
    LEAGUES.reduce((a, l) => a + cupWins(s, l.id), 0) +
    s.tour.finals;
  const next = !beaten(s, nextOpponent(s)) ? TEAMS[nextOpponent(s)] : null;
  const cup = tournamentMatch(s, qualified(s) ? 0 : destination);
  const progressBar = h('progress', 'journey');
  progressBar.setAttribute('aria-label', 'Progress to world title');
  progressBar.max = 45;
  progressBar.value = rounds;
  const marker = h(
    'div',
    'destination',
    h(
      'div',
      '',
      h(
        'small',
        '',
        'YOU ARE HERE   /   SEASON ' +
          (1 + s.tour.titles) +
          '   /   ' +
          Math.floor((rounds / 45) * 100) +
          '%',
      ),
      h(
        'b',
        '',
        next
          ? next.name
          : (qualified(s) ? 'World · ' : LEAGUES[destination - 1].name + ' · ') + cup?.tournament?.name,
      ),
      progressBar,
      h('small', '', rounds + MENU_TEXT.Career.stages),
    ),
    h(
      'div',
      'row',
      button('Tour map', () => app.show(atlas(app)), 'small'),
      button('Season league', () => app.show(seasonScreen(app)), 'small'),
      button('My club', () => app.show(clubScreen(app)), 'small'),
      button(
        'Continue',
        () => (next ? app.show(preMatch(app, next)) : cup && app.startMatch(cup)),
        'primary',
      ),
    ),
  );
  const def = LEAGUES[current - 1];
  const target = PLAYERS.find((p) => p.price && !squad(s).includes(p.id));
  const progress = h('progress');
  progress.max = target?.price ?? 1;
  progress.value = s.coins;
  const goal = target
    ? h(
        'div',
        'level',
        progress,
        s.coins >= target.price
          ? `Ready to sign ${target.name}`
          : `${target.price - s.coins} coins to ${target.name}`,
        button('Shop', () => app.go('shop'), 'small'),
      )
    : null;
  const cards = TEAMS.map((t, i) => ({ t, i }))
    .filter((x) => x.t.league === current)
    .map(({ t, i }) => {
      const open = teamUnlocked(s, i);
      const card = button(
        null,
        () => app.show(preMatch(app, t)),
        `card team-card${t.boss ? ' boss' : ''}`,
        !open,
      );
      if (i === nextOpponent(s) && !beaten(s, i)) card.classList.add('next-game');
      card.append(
        h(
          'small',
          'fixture',
          beaten(s, i) ? '✓ WON' : i === nextOpponent(s) ? 'UP NEXT' : 'MATCH ' + (i + 1),
        ),
        t.boss ? portrait(captainLook(t)) : logo(t),
        h('b', '', t.name),
        t.boss ? h('span', 'tag', 'BOSS · ' + t.captain.name) : '',
        difficultyStars(t),
        h('small', '', open ? signature(t) : 'Beat the previous team'),
        stars(s.stars[t.id] ?? 0),
      );
      return card;
    });
  return screen(
    'Career',
    () => app.go('menu'),
    s.coins,
    marker,

    h('h2', '', `${def.name} · ${ARENAS[def.arena].name} · Best of ${def.bestOf}`),
    h('div', 'grid path', ...cards),
    guide(app, 'map', GUIDES.map.title, GUIDES.map.steps),

    // Die Weltmeisterschaft erscheint erst nach der Qualifikation, davor steht der Weg schon in der Kopfzeile
    qualified(s) ? bracket(app, 0) : null,
    bracket(app, current),
    goal,
  );
}

export function preMatch(app: App, t: TeamDef): HTMLElement {
  const config = formatFor(careerConfig(t), app.save.data.settings.format);
  const record = app.save.data.club.rivals[t.id] ?? [0, 0];
  const memory =
    record[0] > record[1] ? MENU_TEXT.Career.rivalLoss : record[1] > 0 ? MENU_TEXT.Career.rivalAgain : '';
  const moves = t.loadout.slots.flatMap((id, i) =>
    id ? [`${ability(id).name} Lv ${t.loadout.levels[i]}`] : [],
  );
  return screen(
    t.boss ? 'Boss Match' : 'Match',
    () => app.go('career'),
    app.save.data.coins,
    h(
      'div',
      'prematch',
      t.boss ? portrait(captainLook(t)) : logo(t),
      h('h2', '', t.name),
      difficultyStars(t),
      h('p', '', 'Head to head · ' + (app.save.data.club.rivals[t.id] ?? [0, 0]).join(' W / ') + ' L'),
      ...availableSix(app.save.data).flatMap((id, i) =>
        id === lineup(app.save.data)[i]
          ? []
          : [h('p', 'risk', nameOf(lineup(app.save.data)[i]) + ' resting · ' + nameOf(id) + ' starts')],
      ),
      h(
        'blockquote',
        '',
        `“${memory || t.captain.lines.join(' ')}”`,
        h('cite', '', `— Captain ${t.captain.name}`),
      ),
      guide(app, 'play', GUIDES.play.title, GUIDES.play.steps),
      ...(app.save.data.club.seen.includes('play') ? app.save.data.equipped : [])
        .flatMap((id) =>
          id && app.save.data.abilities[id] && !app.save.data.club.seen.includes('skill/' + id)
            ? [
                guide(app, 'skill/' + id, ability(id).name, [
                  skillText(app.save.data, id),
                  MENU_TEXT.Career.activation,
                ]),
              ]
            : [],
        )
        .slice(0, 1),
      strategy(app),
      h('p', '', moves.length ? `Moves: ${moves.join(' · ')}` : 'Moves: none'),
      h('p', '', `${ARENAS[config.arena].name} · Best of ${config.bestOf} · Sets to ${config.target}`),
      h(
        'div',
        'row',
        button('Loadout', () => app.go('team')),
        button('PLAY', () => playFirst(app, () => void app.startMatch(careerConfig(t))), 'primary'),
      ),
    ),
  );
}
