import { describe, expect, it } from 'vitest';
import { ABILITIES, ability } from '../src/data/abilities';
import { ACHIEVEMENTS } from '../src/data/achievements';
import { COSMETICS } from '../src/data/cosmetics';
import { TEAMS } from '../src/data/teams';
import { applyResult } from '../src/game/Career';
import {
  abilityPrice,
  ECONOMY,
  matchCoins,
  matchStars,
  trainingCost,
  upgradeCost,
  type Outcome,
} from '../src/game/Economy';
import { activeLoadout, buyAbility, equip, train, upgradeAbility, useCosmetic } from '../src/game/Shop';
import { maxTier, nextOpponent, slotUnlocked, teamUnlocked } from '../src/game/Unlocks';
import { defaultSave, SaveManager } from '../src/save/SaveManager';
import { emptyStats } from '../src/sim/types';

const outcome = (over: Partial<Outcome> = {}): Outcome => ({
  won: true,
  sets: [1, 0],
  points: [15, 8],
  stats: emptyStats(),
  league: 1,
  ...over,
});
const beat = (s: ReturnType<typeof defaultSave>, n: number) =>
  TEAMS.slice(0, n).forEach((t) => applyResult(s, t.id, outcome(), 5));

function memory() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

describe('Daten (§8, §19)', () => {
  it('25 Teams, Bosse an Platz 5, 25 Erfolge, Kosmetik-Umfang', () => {
    expect(TEAMS).toHaveLength(25);
    expect(TEAMS.filter((t) => t.boss).map((t) => t.league)).toEqual([1, 2, 3, 4, 5]);
    expect(new Set(TEAMS.map((t) => t.id)).size).toBe(25);
    expect(ACHIEVEMENTS).toHaveLength(25);
    const n = (k: string) => COSMETICS.filter((c) => c.kind === k).length;
    expect([n('jersey'), n('hair'), n('aura'), n('ball')]).toEqual([10, 10, 6, 5]);
  });
});

describe('Ökonomie (§10)', () => {
  it('Münzen und Sterne', () => {
    expect(matchCoins(outcome())).toBe(150);
    expect(matchCoins(outcome({ sets: [2, 1], league: 3 }))).toBe(300);
    expect(matchCoins(outcome({ won: false, sets: [0, 1] }))).toBe(25);
    expect(matchCoins(outcome({ stats: { ...emptyStats(), maxDeficit: 6 } }))).toBe(225);
    expect(matchStars(outcome({ points: [15, 13] }))).toBe(1);
    expect(matchStars(outcome())).toBe(2);
    expect(matchStars(outcome({ stats: { ...emptyStats(), perfects: 10 } }))).toBe(3);
    expect(trainingCost(1)).toBe(80);
    expect(trainingCost(3)).toBe(146);
    expect(upgradeCost(3, 2)).toBe(900);
  });
  it('Training und Fähigkeiten kaufen', () => {
    const s = defaultSave();
    s.abilities = { powerSpike: 1, rollingDig: 1 };
    expect(train(s, 'power')).toBe(false);
    s.coins = 5000;
    expect(train(s, 'power')).toBe(true);
    expect(s.training.power).toBe(3);
    expect(buyAbility(s, 'dragonSpike')).toBe(false);
    expect(buyAbility(s, 'jumpFloat')).toBe(true);
    expect(equip(s, 'jumpFloat')).toBe(true);
    expect(upgradeAbility(s, 'jumpFloat')).toBe(true);
    expect(activeLoadout(s).slots).toEqual(['jumpFloat', null, null, null]);
  });
});

describe('Freischaltungen (§10.1)', () => {
  it('folgen den Siegen', () => {
    const s = defaultSave();
    expect([slotUnlocked(s, 0), slotUnlocked(s, 1), slotUnlocked(s, 2), maxTier(s)]).toEqual([
      true,
      false,
      false,
      1,
    ]);
    expect(teamUnlocked(s, 1)).toBe(false);
    beat(s, 2);
    expect(slotUnlocked(s, 2)).toBe(true);
    expect(nextOpponent(s)).toBe(2);
    beat(s, 5);
    expect([slotUnlocked(s, 1), maxTier(s)]).toEqual([true, 2]);
    beat(s, 15);
    expect([slotUnlocked(s, 3), maxTier(s)]).toEqual([true, 4]);
    beat(s, 25);
    expect(maxTier(s)).toBe(5);
    expect(s.achievements).toContain('league5');
    expect(useCosmetic(s, 'jersey:gold')).toBe(true);
  });

  it('Karriere-Kaufkraft: nie mehr als 2 Matches ohne etwas Kaufbares (§10.4)', () => {
    const s = defaultSave();
    s.abilities = { powerSpike: 1, rollingDig: 1 };
    let dry = 0;
    let worst = 0;
    for (const t of TEAMS) {
      const stats = { ...emptyStats(), perfects: 12, aces: 2, abilityPoints: 3 };
      applyResult(s, t.id, outcome({ stats, league: t.league, sets: [t.league > 2 ? 2 : 1, 0] }), 6);
      // Gieriger Käufer: nimmt immer das billigste Angebot aus Training, Fähigkeiten und Upgrades
      let bought = false;
      for (;;) {
        const offers = [
          ...(Object.keys(s.training) as (keyof typeof s.training)[])
            .filter((k) => s.training[k] < ECONOMY.maxStat)
            .map((k) => ({ cost: trainingCost(s.training[k]), buy: () => train(s, k) })),
          ...ABILITIES.filter((d) => !s.abilities[d.id] && d.tier <= maxTier(s)).map((d) => ({
            cost: abilityPrice(d.tier),
            buy: () => buyAbility(s, d.id),
          })),
          ...Object.entries(s.abilities)
            .filter(([, l]) => l < 5)
            .map(([id, l]) => ({
              cost: upgradeCost(ability(id).tier, l + 1),
              buy: () => upgradeAbility(s, id),
            })),
        ].sort((x, y) => x.cost - y.cost);
        if (!offers[0]?.buy()) break;
        bought = true;
      }
      dry = bought ? 0 : dry + 1;
      worst = Math.max(worst, dry);
    }
    expect(worst).toBeLessThanOrEqual(2);
    expect(s.training.power).toBeGreaterThanOrEqual(8);
  });
});

describe('Speichern (§17)', () => {
  it('speichert und lädt', () => {
    const store = memory();
    const a = new SaveManager(store);
    a.data.coins = 321;
    a.data.stars['maple-hornets'] = 2;
    a.save();
    const b = new SaveManager(store);
    expect(b.data.coins).toBe(321);
    expect(b.data.stars['maple-hornets']).toBe(2);
  });
  it('migriert alte Stände und übersteht kaputte Daten', () => {
    const store = memory();
    store.setItem(
      'spike-awakening-save',
      JSON.stringify({ version: 1, coins: 9, abilities: ['jumpFloat'], training: { power: 'x' } }),
    );
    const s = new SaveManager(store);
    expect(s.data.coins).toBe(9);
    expect(s.data.abilities.jumpFloat).toBe(1);
    expect(s.data.training.power).toBe(2);
    store.setItem('spike-awakening-save', '{kaputt');
    expect(new SaveManager(store).data.coins).toBe(0);
  });
  it('läuft ohne Speicher und bei vollem Speicher weiter', () => {
    expect(() => new SaveManager(null).save()).not.toThrow();
    const full = {
      ...memory(),
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(() => new SaveManager(full).save()).not.toThrow();
  });
});
