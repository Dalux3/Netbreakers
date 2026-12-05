import { describe, expect, it } from 'vitest';
import { ABILITIES } from '../src/data/abilities';
import { TEAMS } from '../src/data/teams';
import { cooldownFor, resolveCounter } from '../src/sim/abilities/AbilitySystem';
import { EFFECTS } from '../src/sim/abilities/effects';
import { sideOf, simulate } from '../src/sim/autoMatch';
import { Match } from '../src/sim/Match';

const strong = sideOf(TEAMS[12]!);
const slotsFor = (id: string) => {
  const slots: (string | null)[] = [null, null, null, null];
  slots[ABILITIES.find((a) => a.id === id)!.slot] = id;
  return { ...strong, name: 'Probe', loadout: { slots, levels: [3, 3, 3, 3] } };
};

describe('AbilitySystem (§7.1)', () => {
  it('24 Fähigkeiten, jede mit eigener Wirkung', () => {
    expect(ABILITIES).toHaveLength(24);
    for (const a of ABILITIES) expect(EFFECTS[a.id], a.id).toBeDefined();
  });

  it('Tier-Konter', () => {
    expect(resolveCounter(0.9, 3, 3, 'ok', 5, false)).toBe(true);
    expect(resolveCounter(0.4, 3, 2, 'ok', 5, false)).toBe(true);
    expect(resolveCounter(0.6, 3, 2, 'ok', 5, false)).toBe(false);
    expect(resolveCounter(0.0, 3, 1, 'good', 20, false)).toBe(false);
    // zu schwache Fähigkeit ist nie schlechter als keine
    for (const roll of [0, 0.2, 0.6]) expect(resolveCounter(roll, 4, 1, 'perfect', 15, false)).toBe(resolveCounter(roll, 4, 0, 'perfect', 15, false));
    expect(resolveCounter(0.0, 2, 0, 'good', 20, false)).toBe(false);
    expect(resolveCounter(0.1, 2, 0, 'perfect', 10, false)).toBe(true);
    expect(resolveCounter(0.0, 5, 4, 'perfect', 20, true)).toBe(false);
    expect(resolveCounter(0.9, 5, 5, 'ok', 1, true)).toBe(true);
  });

  it('Thousand Palms hält schon beim ersten Kontakt', () => {
    const m = new Match({ sides: [slotsFor('thousandPalms'), strong], seed: 1 });
    m.attack = { team: 1, abilityId: 'deadSerious', tier: 5, unblockable: true, level: 1 };
    m.abilities.state[0].armed[3] = true;
    expect(m.abilities.defend(m.player(0), 'ok')).toBe(true);
  });

  it('Cooldown in Ballwechseln, Ultimate braucht Spirit', () => {
    const m = new Match({ sides: [slotsFor('powerSpike'), strong], seed: 1 });
    expect(m.abilities.ready(0, 0)).toBe(true);
    m.abilities.state[0].cooldown[0] = 2;
    expect(m.abilities.ready(0, 0)).toBe(false);
    m.abilities.endRally();
    m.abilities.endRally();
    expect(m.abilities.ready(0, 0)).toBe(true);
    const u = new Match({ sides: [slotsFor('deadSerious'), strong], seed: 1 });
    expect(u.abilities.ready(0, 3)).toBe(false);
    u.abilities.gainSpirit(0, 200);
    expect(u.abilities.ready(0, 3)).toBe(true);
    expect(cooldownFor(ABILITIES[0]!, 5)).toBe(1);
  });

  // Je Fähigkeit ein Sim-Test: sie wird im echten Match eingesetzt und nichts hängt
  it.each(ABILITIES.map((a) => a.id))('%s wird im Match eingesetzt', (id) => {
    let used = 0;
    for (let seed = 1; seed <= 6 && !used; seed++) {
      const r = simulate(slotsFor(id), { ...strong, name: 'Gegner' }, seed);
      expect(r.hung).toBe(false);
      used += r.abilities[id]?.used ?? 0;
    }
    expect(used).toBeGreaterThan(0);
  });
});
