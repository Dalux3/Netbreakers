import { portrait, captainLook } from '../../view/Portrait';
import { cupWins, cupsWon, tournamentMatch, worldRounds, cupRounds, qualified } from '../../game/Championship';
import type { SaveData } from '../../save/SaveManager';
import { PLAYERS } from '../../data/players';
import { squad } from '../../game/Roster';
import { ability } from '../../data/abilities';
import { ARENAS } from '../../data/arenas';
import { LEAGUES } from '../../data/leagues';
import { TEAMS, type TeamDef } from '../../data/teams';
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

function bracket(app:App, league:number): HTMLElement {
  const s=app.save.data;
  const world=league===0;
  const rounds=world ? worldRounds : cupRounds;
  const won=world ? s.tour.finals : cupWins(s,league);
  const match=tournamentMatch(s,league);
  const title=world ? (s.tour.titles ? 'Title defence · Season '+(s.tour.titles+1) : 'World championship') : 'League '+league+' playoffs';
  const caption=match
    ? match.opponent.name+' · '+(match.kind==='beach'?'Sand 2v2':ARENAS[match.arena]!.name)+' · BO'+match.bestOf+' to '+match.target
    : world ? 'Win all 25 league matches and collect the five cups.' : won===rounds.length ? 'Cup won · Trophy added' : 'Beat the first team in this league to enter.';
  return h('section','bracket'+(world?' world':''),
    h('div','row',h('h2','',title), h('span','prize','+'+(world?2500:250*league)+' title coins')),
    h('div','stages',...rounds.map((name,i)=>h('span',i<won?'done':i===won && match?'live':'',(i<won?'✓ ': (i+1)+'  ')+name))),
    h('div','row',h('p','',caption),match ? button('Play '+rounds[won],()=>app.startMatch(match),'primary small') : null));
}

function route(s:SaveData,current:number,show:(id:number)=>void) {
  const wins=TEAMS.filter((_,i)=>beaten(s,i)).length;
  const nodes=LEAGUES.map(l=>{
    const count=TEAMS.filter((t,i)=>t.league===l.id && beaten(s,i)).length;
    const node=button(null,()=>show(l.id),'milestone'+(l.id===current?' active':'')+(count===5?' done':''),!teamUnlocked(s,(l.id-1)*5));
    node.append(h('span','',cupWins(s,l.id)===3?'★':'0'+l.id),h('b','',l.name),h('small','',count+'/5 wins'));
    return node;
  });
  return h('section','tour',
    h('div','row',h('h2','','ROAD TO THE WORLD TITLE'),h('span','',wins+'/25 wins   ·   '+cupsWon(s)+'/5 cups   ·   '+s.tour.titles+' titles')),
    h('div','tour-track',...nodes));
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
  const cards = TEAMS.map((t, i) => ({ t, i }))
    .filter((x) => x.t.league === current)
    .map(({ t, i }) => {
      const open = teamUnlocked(s, i);
      const card = button(null, () => app.show(preMatch(app, t)), `card team-card${t.boss ? ' boss' : ''}`, !open);
      if (i === nextOpponent(s) && !beaten(s,i)) card.classList.add('next-game');
      card.append(h('small','fixture',beaten(s,i)?'✓ WON':i===nextOpponent(s)?'UP NEXT':'MATCH '+(i+1)), t.boss?portrait(captainLook(t)):logo(t), h('b', '', t.name), t.boss ? h('span', 'tag', 'BOSS · '+t.captain.name) : '', difficultyStars(t), h('small', '', open ? signature(t) : 'Beat the previous team'), stars(s.stars[t.id] ?? 0));
      return card;
    });
  return screen('Career', () => app.go('menu'), s.coins, route(s,current,id=>app.show(careerScreen(app,id))),
    qualified(s)?bracket(app,0):null, h('h2', '', `${def.name} · ${ARENAS[def.arena]!.name} · Best of ${def.bestOf}`), h('div', 'grid path', ...cards),bracket(app,current),qualified(s)?null:bracket(app,0),goal);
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
