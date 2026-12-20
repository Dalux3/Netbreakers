import { badgeBook,claimBadges } from '../../game/ClubGoals';
import { guide, skillText } from '../Guide';
import { ABILITIES, type AbilityDef } from '../../data/abilities';
import { ACHIEVEMENTS } from '../../data/achievements';
import { COSMETICS } from '../../data/cosmetics';
import { gym } from './Gym';
import { reps } from '../../game/Academy';
import { TEXTS } from '../../data/texts';
import { abilityPrice, upgradeCost } from '../../game/Economy';
import { buyAbility, cosmeticState, equip, upgradeAbility, useCosmetic } from '../../game/Shop';
import { maxTier, slotUnlocked, totalStars } from '../../game/Unlocks';
import { checkAchievements } from '../../game/Career';
import type { App } from '../../game/App';
import { audio } from '../../audio/AudioManager';
import { button, h, screen } from '../dom';
import { cardPreview } from '../CardPreview';
import { marketTab, rosterTab } from './Roster';

export type TeamTab = 'roster' | 'market' | 'training' | 'abilities' | 'style' | 'awards';

let lastTab: TeamTab = 'roster';
let lastSlot = 0;

export function teamScreen(app: App, tab: TeamTab = lastTab, slot = lastSlot): HTMLElement {
  lastTab = tab;
  lastSlot = slot;
  const s = app.save.data;
  const redraw = (): void => {
    const old = document.querySelector('.screen .content')?.scrollTop ?? 0;
    const next = teamScreen(app, tab, slot);
    app.show(next);
    next.querySelector('.content')!.scrollTop = old;
  };
  /** Kauf ausführen, speichern, neu zeichnen */
  const act = (ok: boolean): void => {
    if (!ok) return;
    audio.play('coin');
    checkAchievements(s);
    app.save.save();
    redraw();
  };
  const tabs = h(
    'div',
    'tabs',
    ...(['roster', 'market', 'training', 'abilities', 'style', 'awards'] as const).map((t) => button({ roster: 'Roster', market: 'Shop', training: 'Gym', abilities: 'Loadout', style: 'Style', awards: 'Awards' }[t], () => app.show(teamScreen(app, t, slot)), t === tab ? 'primary' : '')),
  );
  let body: HTMLElement;
  if (tab === 'roster') body = rosterTab(s, act, redraw);
  else if (tab === 'market') body = marketTab(s, act, redraw);
  else if (tab === 'training') {
    body = gym(app,act);
  } else if (tab === 'abilities') {
    const slots = h(
      'div',
      'tabs',
      ...TEXTS.slots.map((name, i) => {
        const open = slotUnlocked(s, i as AbilityDef['slot']);
        const id = s.equipped[i];
        const label = open ? `${name}: ${ABILITIES.find((a) => a.id === id)?.name ?? '—'}` : `${name} 🔒`;
        return button(label, () => app.show(teamScreen(app, tab, i)), i === slot ? 'selected' : '');
      }),
    );
    const cards = ABILITIES.filter((a) => a.slot === slot).map((a) => {
      const level = s.abilities[a.id] ?? 0;
      const locked = a.tier > maxTier(s);
      const equipped = s.equipped[a.slot] === a.id;
      const actions: HTMLElement[] = [];
      if (!level && !locked) actions.push(button('Practice '+(s.practice[a.id]??0)+'/'+reps(a.id),()=>app.startTraining(a.id),'small'));
      if (!level) actions.push(button(locked ? `Tier ${a.tier} locked` : `Buy 🪙 ${abilityPrice(a.tier)}`, () => act(buyAbility(s, a.id)), 'primary', locked || s.coins < abilityPrice(a.tier)));
      else {
        actions.push(button(equipped ? 'Equipped ✓' : 'Equip', () => act(equip(s, a.id)), equipped ? 'selected' : '', !slotUnlocked(s, a.slot)));
        if (level < 5) actions.push(button(`Lv ${level + 1} 🪙 ${upgradeCost(a.tier, level + 1)}`, () => act(upgradeAbility(s, a.id)), 'primary', s.coins < upgradeCost(a.tier, level + 1)));
      }
      return h('div', `card ability-card tier${a.tier}${locked && !level ? ' locked' : ''}`, cardPreview(a), h('b', '', a.name), h('small', '', `Tier ${a.tier} · Cooldown ${a.cd} rallies${level ? ` · Lv ${level}` : ''}`), h('p', '', skillText(s,a.id)), h('div', 'row', ...actions));
    });
    body = h('div', '', slots, h('div', 'grid', ...cards));
  } else if (tab === 'style') {
    const names = { jersey: 'Jerseys', hair: 'Ace Hairstyle', aura: 'Aura', ball: 'Balls' };
    body = h(
      'div',
      '',
      h('p', '', `★ ${totalStars(s)} stars unlock more items.`),
      ...(Object.keys(names) as (keyof typeof names)[]).flatMap((kind) => [
        h('h2', '', names[kind]),
        h(
          'div',
          'grid small',
          ...COSMETICS.filter((c) => c.kind === kind).map((c) => {
            const state = cosmeticState(s, c.id);
            const swatch = h('i', 'swatch');
            swatch.style.background = `linear-gradient(135deg, ${c.a} 55%, ${c.b} 55%)`;
            const info = state === 'equipped' ? 'Equipped ✓' : state === 'owned' ? 'Use' : state === 'buyable' ? `🪙 ${c.cost}` : c.legend ? 'Legend only' : `★ ${c.stars}`;
            const card = button(null, () => act(useCosmetic(s, c.id)), `card cosmetic ${state === 'equipped' ? 'selected' : ''}`, state === 'locked' || (state === 'buyable' && s.coins < c.cost));
            card.append(kind === 'hair' ? '' : swatch, h('b', '', c.name), h('small', '', info));
            return card;
          }),
        ),
      ]),
    );
  } else {
    body = h(
      'div',
      'grid',
      h('section','card',h('b','','Tour badges · '+totalStars(s)+'/75'),
        h('p','help','Each star gives a badge. Earn 10, 20 or 30 coins for each new star.'),
        button('Claim badges',()=>act(claimBadges(s)),'primary',!badgeBook(s).some(t=>t.medals.some(m=>m.earned&&!s.achievements.includes(m.id))))),
      ...ACHIEVEMENTS.map((a) => h('div', `card award${s.achievements.includes(a.id) ? ' done' : ''}`, h('b', '', `${s.achievements.includes(a.id) ? '🏆' : '🔒'} ${a.name}`), h('small', '', a.desc))),
    );
  }
  if(tab==='awards') {
    body.append(...badgeBook(s).map(t=>h('section','card',h('b','',t.name),
      ...t.medals.map(m=>h('small',m.earned?'fit':'',(m.earned?'★ ':'☆ ')+m.title)))));
  }
  const intro = tab==='market' ? guide(app,tab,'Scout cards',[
    'Buy a card for 320 coins. Draw now or save it. Every draw adds a new reserve. The odds are on each player.',
    'Need a setter? Filter by position and sign one directly. If all remaining players are reserved by cards, draw first.',
    'Sell signed reserves in Roster. The offer rises with XP. Your original squad stays with the club.'
  ]) : tab==='roster' ? guide(app,tab,'Your starting six',[
    'Choose a position, then tap Play for… on a reserve. You can also drag a player onto a position.',
    'S sets, OP attacks opposite the setter, MB blocks, OH attacks and receives. A ✓ means the role fits.',
    'Pause before serving to swap tired players. Load carries over between games. At 100% a player sits out for three minutes.'
  ]) : tab==='training' ? guide(app,tab,'Player growth',[
    'Select a player and train in the gold zone. Each drill gives +1 skill and 15 XP. A match gives 18–25 XP. Cross a 50 XP mark in a match to raise a skill.',
    'Each drill adds 32 load. Rest reduces load by 1 every six seconds. Stop before 100 to avoid injury.'
  ]) : tab==='abilities' ? guide(app,tab,'Learn a move',[
    'Choose a slot. Practice for free or buy a move. Higher tiers open after league bosses.',
    'Equip one move per slot. Tap its lit button before the matching contact. A number on a card counts rallies until it is ready.'
  ]) : null;
  const fresh=tab==='abilities' ? ABILITIES.find(a=>a.slot===slot && s.abilities[a.id] && !s.club.seen.includes('skill/'+a.id)) : null;
  return screen('Team', () => app.go('menu'), s.coins, tabs, fresh ? guide(app,'skill/'+fresh.id,fresh.name,[skillText(s,fresh.id),'Try the move in training. When ready, equip it in Loadout.']) : intro, body);
}
