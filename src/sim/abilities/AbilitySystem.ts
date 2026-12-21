import { required } from '../../core/required';
import { ability, type AbilityDef, type Slot } from '../../data/abilities';
import { BALANCE } from '../../data/balance';
import type { Match } from '../Match';
import { other, type TeamId } from '../Rules';
import type { Shot } from '../Shots';
import type { Player, Quality } from '../types';
import { EFFECTS } from './effects';
import type { AbilityEffect } from './types';

export interface TeamAbilities {
  cooldown: number[];
  armed: boolean[];
  spirit: number;
  /** Für den laufenden Ballwechsel */
  awakened: boolean;
  palms: number;
  /** Abwehr-Tier gegen den gerade fliegenden Angriff */
  shield: number;
  usedAttack: string | null;
  uses: Record<string, number>;
}

const fresh = (): TeamAbilities => ({
  cooldown: [0, 0, 0, 0],
  armed: [false, false, false, false],
  spirit: 0,
  awakened: false,
  palms: 0,
  shield: 0,
  usedAttack: null,
  uses: {},
});

export const potency = (level: number): number => 1 + (level - 1) * 0.07;
export const cooldownFor = (d: AbilityDef, level: number): number =>
  Math.max(1, d.cd - Math.floor((level - 1) / 2));

/** Slots, Cooldowns in Ballwechseln, Spirit-Leiste, Tier-Konter (§7.1) */
export class AbilitySystem {
  readonly state: [TeamAbilities, TeamAbilities] = [fresh(), fresh()];
  /** Training: keine Cooldowns */
  free = false;

  constructor(private m: Match) {}

  def(team: TeamId, slot: number): AbilityDef | null {
    const id = this.m.teams[team].loadout.slots[slot];
    return id ? ability(id) : null;
  }

  level(team: TeamId, slot: number): number {
    return this.m.teams[team].loadout.levels[slot] ?? 1;
  }

  ready(team: TeamId, slot: number): boolean {
    const d = this.def(team, slot);
    if (!d) return false;
    if (this.free) return true;
    const s = this.state[team];
    return s.cooldown[slot] === 0 && (d.slot !== 3 || s.spirit >= 100);
  }

  toggle(team: TeamId, slot: Slot): void {
    const s = this.state[team];
    if (s.armed[slot]) s.armed[slot] = false;
    else if (this.ready(team, slot)) {
      s.armed[slot] = true;
      const d = required(this.def(team, slot), 'this.def(team, slot)');
      this.m.events.emit('abilityArmed', { id: d.id, team });
      this.afterArm(team);
    }
  }

  private armedList(team: TeamId): { slot: number; def: AbilityDef; fx: AbilityEffect }[] {
    const out: { slot: number; def: AbilityDef; fx: AbilityEffect }[] = [];
    for (let slot = 0; slot < 4; slot++) {
      if (!this.state[team].armed[slot]) continue;
      const def = this.def(team, slot);
      if (def) out.push({ slot, def, fx: EFFECTS[def.id] });
    }
    return out;
  }

  private maxOf(team: TeamId, key: 'reachMul' | 'blockMul' | 'jumpMul'): number {
    let v = 1;
    for (const a of this.armedList(team)) v = Math.max(v, a.fx[key] ?? 1);
    if (this.state[team].palms && key === 'reachMul') v = Math.max(v, 1.9);
    return v;
  }

  reachMul = (team: TeamId): number => this.maxOf(team, 'reachMul');
  blockMul = (team: TeamId): number => this.maxOf(team, 'blockMul');
  jumpMul = (team: TeamId): number => this.maxOf(team, 'jumpMul');
  isAwakened = (team: TeamId): boolean => this.state[team].awakened;

  private spend(team: TeamId, slot: number, p: Player): AbilityEffect {
    const s = this.state[team];
    const d = required(this.def(team, slot), 'this.def(team, slot)');
    const level = this.level(team, slot);
    s.armed[slot] = false;
    if (!this.free) {
      s.cooldown[slot] = cooldownFor(d, level) + 1;
      if (d.slot === 3) s.spirit = 0;
    }
    s.uses[d.id] = (s.uses[d.id] ?? 0) + 1;
    this.m.teams[team].record.abilityUses++;
    this.m.events.emit('ability', { id: d.id, team, playerId: p.id, level });
    const fx = EFFECTS[d.id];
    if (fx.rally === 'awakened') s.awakened = true;
    if (fx.rally === 'palms') s.palms = d.tier;
    if (d.slot === 2 || fx.rally === 'palms') s.shield = Math.max(s.shield, d.tier);
    return fx;
  }

  /** Beim Abschlag: passende scharfgestellte Fähigkeiten auslösen */
  onContact(p: Player, shot: Shot): void {
    const team = p.team;
    for (const { slot, def } of this.armedList(team)) {
      const firstTouch = shot.kind === 'bump' && this.m.touches.side === team && this.m.touches.count === 1;
      const match =
        def.trigger === 'any' ||
        def.trigger === shot.kind ||
        (def.trigger === 'attack' && (shot.kind === 'serve' || shot.kind === 'spike')) ||
        (def.trigger === 'receive' && firstTouch);
      if (!match) continue;
      const fx = this.spend(team, slot, p);
      const level = this.level(team, slot);
      fx.apply?.({ match: this.m, player: p, level, k: potency(level), shot });
      const sure =
        def.id === 'powerSpike' && this.m.guaranteeSpike && shot.kind === 'spike' && this.m.isHuman(p);
      if (sure)
        Object.assign(shot, {
          lob: false,
          apex: 0,
          clearNet: true,
          tx: shot.tx > 0 ? 3.2 : -3.2,
          tz: -6.5,
          ty: 0.1,
        });
      if (shot.kind === 'serve' || shot.kind === 'spike') {
        if (def.slot !== 2) {
          this.state[team].usedAttack = def.id;
          if (def.trigger !== 'any')
            this.m.attack = {
              team,
              abilityId: def.id,
              tier: def.tier,
              unblockable: def.id === 'deadSerious',
              level,
            };
          if (sure) {
            this.m.attack = { team, abilityId: def.id, tier: 5, unblockable: true, level };
            this.m.guaranteeSpike = false;
          }
        }
      }
      if (def.slot === 1) this.state[team].usedAttack = def.id;
    }
    // Awakened Spirit macht jeden Angriff zu einem Fähigkeiten-Angriff
    if (this.state[team].awakened && (shot.kind === 'spike' || shot.kind === 'serve') && !this.m.attack) {
      this.m.attack = { team, abilityId: 'awakenedSpirit', tier: 4, unblockable: false, level: 1 };
      this.state[team].usedAttack = 'awakenedSpirit';
    }
  }

  /** Nach einem Abschlag: Abwehr-Fähigkeiten reagieren auf den fliegenden Angriff */
  afterAttack(defender: TeamId): void {
    this.state[defender].shield = this.state[defender].palms;
    this.afterArm(defender);
  }

  /** Fähigkeiten mit onIncoming greifen auch, wenn sie erst während des Flugs aktiviert werden */
  private afterArm(team: TeamId): void {
    const shot = this.m.lastShot;
    if (
      this.m.phase !== 'rally' ||
      !shot ||
      shot.team === team ||
      (shot.kind !== 'spike' && shot.kind !== 'serve')
    )
      return;
    for (const { slot, fx } of this.armedList(team)) {
      if (!fx.onIncoming?.(this.m, team, this.level(team, slot))) continue;
      this.spend(team, slot, this.m.player(team * this.m.size));
      for (const p of this.m.players) p.window = p.pending = null;
    }
  }

  receiveFloor(team: TeamId, q: Quality): Quality {
    const good = this.state[team].palms > 0 || this.armedList(team).some((a) => a.fx.goodReceive);
    return good && q === 'ok' ? 'good' : q;
  }

  onBlock(p: Player, _q: Quality): { forceStuff: boolean; rebound: number } {
    let forceStuff = false;
    let rebound = 1;
    for (const { slot, def } of this.armedList(p.team)) {
      if (def.trigger !== 'block') continue;
      const fx = this.spend(p.team, slot, p);
      if (fx.rebound) {
        forceStuff = true;
        rebound = fx.rebound;
      } else if (def.id === 'skyFortress') forceStuff = this.m.rng.chance(0.6);
    }
    return { forceStuff, rebound };
  }

  autoReceive(): void {
    const m = this.m;
    for (const team of [0, 1] as TeamId[]) {
      if (!this.state[team].palms && !this.armedList(team).some((a) => a.fx.autoReceive)) continue;
      if (!m.lastShot || m.lastShot.team === team || m.teamPlayers(team).some((p) => p.pending)) continue;
      // Bälle, die ins Aus fliegen, nicht automatisch retten
      if (!m.pred.landsIn) continue;
      const p = m
        .teamPlayers(team)
        .find((x) => x.window && x.window.kind === 'bump' && Math.abs(x.window.tick - m.tick) <= 1);
      if (p?.window)
        p.pending = {
          ...p.window,
          err: 0,
          pressTick: m.tick,
          runTick: Math.max(m.tick, p.window.tick),
          aim: null,
          released: false,
          auto: 'good',
        };
    }
  }

  /** Tier-Konter: gelingt die Abwehr des laufenden Fähigkeiten-Angriffs? */
  defend(p: Player, q: Quality): boolean {
    const attack = this.m.attack;
    if (!attack) return true;
    const s = this.state[p.team];
    // Thousand Palms liegt im Ultimate-Slot, schützt aber schon beim ersten Kontakt
    const armed = this.armedList(p.team).filter((a) => a.def.slot === 2 || a.fx.rally === 'palms');
    const shield = Math.max(s.shield, s.palms, ...armed.map((a) => a.def.tier));
    const ok = resolveCounter(
      this.m.rng.next(),
      attack.tier,
      shield,
      q,
      p.stats.reception,
      attack.unblockable,
    );
    if (ok) this.gainSpirit(p.team, BALANCE.spirit.defense);
    this.m.events.emit('abilityImpact', {
      id: attack.abilityId,
      team: attack.team,
      x: this.m.ball.x,
      z: this.m.ball.z,
      defended: ok,
    });
    s.usedAttack = null;
    return ok;
  }

  /** Aufprall ohne Abwehr (Punkt) */
  impact(x: number, z: number, defended: boolean): void {
    const a = this.m.attack;
    if (a) this.m.events.emit('abilityImpact', { id: a.abilityId, team: a.team, x, z, defended });
    this.m.attack = null;
  }

  scoringAbility(team: TeamId): string | null {
    return this.state[team].usedAttack;
  }

  gainSpirit(team: TeamId, n: number): void {
    const s = this.state[team];
    if (!this.def(team, 3) && (team !== 0 || !this.m.control.human || this.m.momentum.awake[0])) return;
    if (s.spirit >= 100) return;
    s.spirit = Math.min(100, s.spirit + n);
    if (s.spirit === 100) {
      this.m.momentum.charge(team);
      if (!this.def(team, 3)) s.spirit = 0;
    }
  }

  startRally(): void {
    for (const s of this.state) {
      s.awakened = false;
      s.palms = s.shield = 0;
      s.usedAttack = null;
    }
  }

  endRally(): void {
    for (const team of [0, 1] as TeamId[]) {
      const s = this.state[team];
      s.cooldown = s.cooldown.map((c) => Math.max(0, c - 1));
    }
  }

  /** Droht gerade ein Fähigkeiten-Angriff? (sichtbar für beide Seiten) */
  incomingTier(team: TeamId): number {
    return this.m.attack && this.m.attack.team === other(team) ? this.m.attack.tier : 0;
  }
}

export function resolveCounter(
  roll: number,
  attackTier: number,
  shield: number,
  q: Quality,
  reception: number,
  unblockable: boolean,
): boolean {
  if (unblockable) return shield >= 5;
  if (shield > 0) {
    if (shield >= attackTier) return true;
    if (attackTier === 4 && roll < BALANCE.tierFourRescue[shield]) return true;
    if (shield === attackTier - 1 && roll < 0.5) return true;
  }
  // Auch mit zu schwacher Fähigkeit bleibt die PERFECT-Chance: eine Abwehr-Fähigkeit schadet nie
  if (q !== 'perfect') return false;
  return roll < BALANCE.abilityDefense[attackTier] * Math.min(1.1, 0.75 + reception / 40);
}
