import { ABILITIES, type AbilityDef } from '../../data/abilities';
import { ACHIEVEMENTS } from '../../data/achievements';
import { COSMETICS } from '../../data/cosmetics';
import type { Stats } from '../../data/teams';
import { TEXTS } from '../../data/texts';
import { abilityPrice, ECONOMY, trainingCost, upgradeCost } from '../../game/Economy';
import { buyAbility, cosmeticState, equip, train, upgradeAbility, useCosmetic } from '../../game/Shop';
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
    ...(['roster', 'market', 'training', 'abilities', 'style', 'awards'] as const).map((t) => button({ roster: 'Roster', market: 'Shop', training: 'You', abilities: 'Loadout', style: 'Style', awards: 'Awards' }[t], () => app.show(teamScreen(app, t, slot)), t === tab ? 'primary' : '')),
  );
  let body: HTMLElement;
  if (tab === 'roster') body = rosterTab(s, act, redraw);
  else if (tab === 'market') body = marketTab(s, act);
  else if (tab === 'training') {
    body = h(
      'div',
      'list',
      ...(Object.keys(TEXTS.statNames) as (keyof Stats)[]).map((k) => {
        const level = s.training[k];
        const max = level >= ECONOMY.maxStat;
        const bar = h('i');
        bar.style.width = `${(level / ECONOMY.maxStat) * 100}%`;
        return h('div', 'stat', h('div', '', h('b', '', `${TEXTS.statNames[k]} ${level}`), h('small', '', TEXTS.statHelp[k]), h('div', 'meter', bar)), button(max ? 'MAX' : `🪙 ${trainingCost(level)}`, () => act(train(s, k)), 'primary', max || s.coins < trainingCost(level)));
      }),
    );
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
      if (!level) actions.push(button(locked ? `Tier ${a.tier} locked` : `Buy 🪙 ${abilityPrice(a.tier)}`, () => act(buyAbility(s, a.id)), 'primary', locked || s.coins < abilityPrice(a.tier)));
      else {
        actions.push(button(equipped ? 'Equipped ✓' : 'Equip', () => act(equip(s, a.id)), equipped ? 'selected' : '', !slotUnlocked(s, a.slot)));
        if (level < 5) actions.push(button(`Lv ${level + 1} 🪙 ${upgradeCost(a.tier, level + 1)}`, () => act(upgradeAbility(s, a.id)), 'primary', s.coins < upgradeCost(a.tier, level + 1)));
      }
      return h('div', `card ability-card tier${a.tier}${locked && !level ? ' locked' : ''}`, cardPreview(a), h('b', '', a.name), h('small', '', `Tier ${a.tier} · Cooldown ${a.cd} rallies${level ? ` · Lv ${level}` : ''}`), h('p', '', a.desc), h('div', 'row', ...actions));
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
      ...ACHIEVEMENTS.map((a) => h('div', `card award${s.achievements.includes(a.id) ? ' done' : ''}`, h('b', '', `${s.achievements.includes(a.id) ? '🏆' : '🔒'} ${a.name}`), h('small', '', a.desc))),
    );
  }
  return screen('Team', () => app.go('menu'), s.coins, tabs, body);
}
