import { required } from '../src/core/required';
import { describe, expect, it } from 'vitest';
import { ABILITIES } from '../src/data/abilities';
import { TEAMS } from '../src/data/teams';
import { cooldownFor, resolveCounter } from '../src/sim/abilities/AbilitySystem';
import { EFFECTS } from '../src/sim/abilities/effects';
import { sideOf, simulate } from '../src/sim/autoMatch';
import { Match } from '../src/sim/Match';

const strong = sideOf(TEAMS[12]);
const slotsFor = (id: string) => {
  const slots: (string | null)[] = [null, null, null, null];
  slots[
    required(
      ABILITIES.find((a) => a.id === id),
      'entry in ABILITIES',
    ).slot
  ] = id;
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
    for (const roll of [0, 0.2, 0.6])
      expect(resolveCounter(roll, 4, 1, 'perfect', 15, false)).toBe(
        resolveCounter(roll, 4, 0, 'perfect', 15, false),
      );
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
    expect(cooldownFor(ABILITIES[0], 5)).toBe(1);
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

describe('Abwehr mit und ohne Aktivierung', () => {
  it.each([
    'rollingDig',
    'wallUp',
    'guardianAura',
    'skyFortress',
    'absoluteReceive',
    'thousandPalms',
    'ironPalms',
    'mirrorStep',
  ])('%s wirkt vor der Punktewertung', (id) => {
    const m = new Match({ sides: [slotsFor(id), strong], seed: 1 });
    m.abilities.free = true;
    expect(m.abilities.reachMul(0)).toBe(1);
    expect(m.abilities.blockMul(0)).toBe(1);
    m.phase = 'rally';
    m.lastShot = { team: 1, kind: 'spike', playerId: 6, incoming: null };
    m.pred.landX = 3.23;
    m.pred.landZ = 5.31;
    const slot = ABILITIES.find((a) => a.id === id)?.slot;
    if (slot === undefined) throw Error(id);
    m.abilities.toggle(0, slot);
    if (id === 'mirrorStep') expect(m.teamPlayers(0).some((p) => p.x === 3.23 && p.z === 5.31)).toBe(true);
    else if (id === 'ironPalms')
      expect(m.abilities.onBlock(m.player(0), 'good')).toEqual({ forceStuff: true, rebound: 2 });
    else if (id === 'wallUp' || id === 'skyFortress') expect(m.abilities.blockMul(0)).toBeGreaterThan(1);
    else {
      expect(m.abilities.reachMul(0)).toBeGreaterThan(1);
      if (id !== 'rollingDig') expect(m.abilities.receiveFloor(0, 'ok')).toBe('good');
    }
  });
});
