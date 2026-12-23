import { required } from '../../core/required';
import { BALANCE } from '../../data/balance';
import { Prediction, type Sample } from '../BallPredictor';
import type { Command } from '../Commands';
import { BUMP_HEIGHT, teamTouches } from '../Contacts';
import { attackersFor, isFrontRow, SET_SPOTS, toWorld } from '../Formation';
import type { Match } from '../Match';
import { other, sign, type TeamId } from '../Rules';
import { arrivalTime, jumpHeight, standReach } from '../Player';
import type { Player, Point2, SetOption } from '../types';
import { thinkAbilities } from './AbilityBrain';
import { reactionTicks, sampleTiming } from './Difficulty';
import { thinkPlayer } from './PlayerBrain';
import { pickServeAim, pickTarget } from './TargetPicker';

export type TaskKind = 'none' | 'receive' | 'set' | 'attack' | 'free' | 'block' | 'defend' | 'cover';

export interface Plan {
  kind: TaskKind;
  primary: number;
  /** Springt ein, wenn der Zuständige zu weit weg ist */
  backup: number;
  x: number;
  z: number;
  tick: number;
  blockers: number[];
  blockX: number;
  blockTick: number;
  errX: number;
  errZ: number;
  /** Zeitfehler beim Drücken in ms, null = verpasst */
  timing: number | null;
  jumpError: number;
  lob: boolean;
  pressed: boolean;
}

const idle = (): Plan => ({
  kind: 'none',
  primary: -1,
  backup: -1,
  x: 0,
  z: 0,
  tick: 0,
  blockers: [],
  blockX: 0,
  blockTick: 0,
  errX: 0,
  errZ: 0,
  timing: 0,
  jumpError: 0,
  lob: false,
  pressed: false,
});

/** Kennt Phase, Formation und Vorhersage und verteilt die Aufgaben (§6.1). */
export class TeamBrain {
  plan: Plan = idle();
  readonly seen = new Prediction();
  private version = -1;
  private reactAt = 0;
  private plannedAt = 0;
  private abilityMemo = { version: -1 };
  serveTarget = -1;
  serveJump = false;

  constructor(
    readonly m: Match,
    readonly team: TeamId,
  ) {}

  think(): Command[] {
    const m = this.m;
    const out: Command[] = [];
    if (m.phase === 'rally') this.updatePlan();
    else if (this.plan.kind !== 'none') this.plan = idle();
    thinkAbilities(m, this.team, this.abilityMemo, out);
    for (const p of m.teamPlayers(this.team)) if (!m.isHuman(p)) thinkPlayer(this, p, out);
    return out;
  }

  private updatePlan(): void {
    const m = this.m;
    if (m.version !== this.version) {
      this.version = m.version;
      const own = m.lastShot?.team === this.team;
      const d = reactionTicks(m.teams[this.team].difficulty);
      this.reactAt =
        m.tick + (own ? Math.round(d * 0.3) : d) + (own ? 0 : Math.min(60, m.blockDelay[this.team]));
      // Eigene alte Aufgabe verfällt sofort
      if (own) this.plan = idle();
      this.plannedAt = -1;
    }
    if (m.tick < this.reactAt) return;
    if (this.plannedAt < 0) this.replan(true);
    // Flugbahnen mit Tricks laufend neu lesen
    else if ((m.ball.kicks.length || m.ball.flutter || m.ball.sy || m.pull) && m.tick - this.plannedAt >= 12)
      this.replan(false);
  }

  private replan(fresh: boolean): void {
    const m = this.m;
    const d = m.teams[this.team].difficulty;
    const side = sign(this.team);
    const decoy = m.decoy?.team === this.team ? m.decoy : null;
    const fooled =
      decoy && m.ball.age < 30 && this.plan.errZ !== 99 && m.rng.chance(0.85 - d.abilityIq * 0.22);
    const pred = this.seen.compute(m.ball, m.tick, false, fooled ? decoy.x : 0, fooled ? decoy.z : 0);
    this.plannedAt = m.tick;
    const old = this.plan;
    const plan = idle();
    if (!fresh)
      Object.assign(plan, {
        errX: old.errX,
        errZ: old.errZ,
        timing: old.timing,
        jumpError: old.jumpError,
        lob: old.lob,
        pressed: old.pressed,
      });
    else {
      const tired = 1 + Math.max(0, m.rallyContacts - BALANCE.fatigue.after) * 0.12;
      plan.errX = m.rng.gauss() * d.posError * 0.32 * tired;
      plan.errZ = m.rng.gauss() * d.posError * 0.32 * tired;
      // Lange Ballwechsel ermüden: Aussetzer werden wahrscheinlicher
      const lapse = Math.max(0, m.rallyContacts - BALANCE.fatigue.after) * BALANCE.fatigue.lapse;
      plan.timing = m.rng.chance(lapse) ? null : sampleTiming(m.rng, d);
      plan.jumpError = Math.round(m.rng.gauss() * (1 - d.perfect) * 5);
      plan.lob = m.rng.chance(0.08);
    }
    this.plan = plan;
    if (pred.landZ * side > 0) this.planOffence(plan, side);
    else this.planDefence(plan);
  }

  /** Der Ball kommt auf unsere Seite */
  private planOffence(plan: Plan, side: number): void {
    const m = this.m;
    const pred = this.seen;
    const touches = m.touches.side === this.team ? m.touches.count : 0;
    plan.kind = 'cover';
    if (touches >= 3 || (m.lastShot?.team === this.team && m.lastShot.kind === 'serve')) return;
    const fromOpp = m.lastShot?.team !== this.team;
    if (fromOpp && !pred.landsIn) {
      const outBy = Math.max(
        Math.abs(pred.landX) - (m.beach ? 4 : 4.5),
        Math.abs(pred.landZ) - (m.beach ? 8 : 9),
      );
      // Ausbälle liegen lassen, mit menschlichem Lesefehler
      if (pred.antenna || outBy + m.rng.gauss() * m.teams[this.team].difficulty.posError * 0.25 > 0.2) return;
    }
    const low: Sample = pred.descendTo(BUMP_HEIGHT, side) ?? pred.at(pred.n);
    const players = m
      .teamPlayers(this.team)
      .filter((p) => m.touches.canTouch(this.team, p.id) && p.stun < 20);
    const fastest = (s: Sample, bias: (p: Player) => number): Player =>
      players.reduce((a, b) =>
        arrivalTime(a, a.stats, s.x, s.z) + bias(a) <= arrivalTime(b, b.stats, s.x, s.z) + bias(b) ? a : b,
      );
    if (!players.length) return;

    if (touches === 0) {
      const p = fastest(low, (q) => (!m.beach && q.role === 'S' ? 0.35 : 0));
      this.assign(plan, 'receive', p, low);
    } else if (touches === 1) {
      const high = pred.descendTo(2.15, side) ?? low;
      const setter = players.find((p) => p.role === 'S');
      const time = (high.i - 6) / 60;
      const p =
        setter && arrivalTime(setter, setter.stats, high.x, high.z) < time + 0.2
          ? setter
          : fastest(high, () => 0);
      this.assign(plan, 'set', p, high);
    } else {
      const planned = m.setPlan?.team === this.team ? m.setPlan.attackerId : -1;
      let p = players.find((q) => q.id === planned) ?? null;
      p ??= fastest(low, (q) => (isFrontRow(m, q) ? 0 : 0.3));
      const reach = standReach(p) + jumpHeight(p.stats) * 0.9;
      const high = pred.descendTo(reach, side);
      // Hinterfeld greift nur von hinter der 3-m-Linie an
      const legal = p.id !== m.libero && high && (isFrontRow(m, p) || Math.abs(high.z) > 3.1);
      if (legal && Math.abs(high.z) < 5.5 && arrivalTime(p, p.stats, high.x, high.z) < high.i / 60 + 0.1)
        this.assign(plan, 'attack', p, high);
      else
        this.assign(
          plan,
          'free',
          fastest(low, () => 0),
          low,
        );
    }
    const others = players.filter((q) => q.id !== plan.primary);
    if (plan.primary >= 0 && others.length) {
      plan.backup = others.reduce((a, b) =>
        arrivalTime(a, a.stats, plan.x, plan.z) <= arrivalTime(b, b.stats, plan.x, plan.z) ? a : b,
      ).id;
    }
  }

  private assign(plan: Plan, kind: TaskKind, p: Player, s: Sample): void {
    plan.kind = kind;
    plan.primary = p.id;
    plan.x = s.x;
    plan.z = s.z;
    plan.tick = this.seen.startTick + s.i;
  }

  /** Der Gegner hat den Ball: Block lesen und Abwehr stellen */
  private planDefence(plan: Plan): void {
    const m = this.m;
    const opp = other(this.team);
    const d = m.teams[this.team].difficulty;
    plan.kind = 'defend';
    const theirs = m.touches.side === opp ? m.touches.count : 0;
    if (theirs < 1 || m.lastShot?.kind !== 'set') return;
    const high = this.seen.descendTo(3.05, sign(opp));
    if (!high) return;
    plan.kind = 'block';
    plan.blockX = high.x + (m.beach && !this.team ? m.beachCall * 0.36 : 0);
    plan.blockTick = this.seen.startTick + high.i;
    if (m.rng.chance(d.blockError)) {
      plan.blockX += (m.rng.chance(0.5) ? 1 : -1) * m.rng.range(1.2, 2.6);
      plan.jumpError += Math.round(m.rng.range(-14, 14));
    }
    // Nur die beiden schnellsten Spieler schliessen den Block. Die Zuordnung
    // bleibt während des Anlaufs stabil, auch wenn jemand die Mitte kreuzt.
    const eta = (p: Player) => arrivalTime(p, p.stats, plan.blockX, 0.55 * sign(this.team));
    plan.blockers = m
      .teamPlayers(this.team)
      .filter((p) => isFrontRow(m, p))
      .sort((a, b) => eta(a) - eta(b))
      .slice(0, m.beach ? 1 : !this.team && m.plan === 4 ? 3 : 2)
      .map((p) => p.id);
  }

  /** Spieler, den der Mensch als Nächstes steuern sollte (§5.4) */
  focusPlayer(): number {
    const m = this.m;
    const plan = this.plan;
    if (m.phase !== 'rally') return -1;
    if (m.autoSet && plan.kind === 'set') {
      const hitter = (['left', 'quick', 'right'] as const)
        .flatMap((o) => attackersFor(m, this.team, o))
        .find((id) => id !== plan.primary);
      if (hitter !== undefined) return hitter;
    }
    if (plan.primary >= 0) return plan.primary;
    if (plan.kind === 'block') {
      return plan.blockers[0];
    }
    return -1;
  }

  chooseSet(setter: Player, wanted: SetOption | null): { option: SetOption; attackerId: number } {
    const m = this.m;
    if (m.beach) {
      const mate = required(
        m.teamPlayers(this.team).find((p) => p !== setter),
        'entry in m.teamPlayers(this.team)',
      );
      return { option: wanted ?? (mate.x * sign(this.team) < 0 ? 'left' : 'right'), attackerId: mate.id };
    }
    const usable = (o: SetOption): number =>
      attackersFor(m, this.team, o).find((id) => id !== setter.id) ?? -1;
    if (wanted) {
      // ohne Angreifer auf dieser Seite spielt der Zuspieler ins Hinterfeld
      const option = usable(wanted) < 0 ? 'back' : wanted;
      return { option, attackerId: usable(option) };
    }
    const human = m.control.human && this.team === 0 ? m.control.playerId : -1;
    const iq = m.teams[this.team].difficulty.abilityIq;
    const opp = other(this.team);
    let best: SetOption = 'left';
    let bestScore = -99;
    for (const option of Object.keys(SET_SPOTS) as SetOption[]) {
      const spot = SET_SPOTS[option];
      const at = toWorld(this.team, spot.lx, spot.depth);
      let score = m.rng.range(0, 1.6);
      if (!this.team && m.plan === 3 && option === 'quick') score += 1.1;
      if (option === 'left') score += 0.35;
      if (option === 'back') score -= 0.35;
      // Gegnerischer Block steht schon dort
      if (iq > 0)
        score -=
          m.teamPlayers(opp).filter((q) => Math.abs(q.z) < 1.3 && Math.abs(q.x - at.x) < 1).length * 0.3 * iq;
      if (option === 'quick' && Math.abs(setter.z) > 2.5) score -= 2;
      if (usable(option) < 0) score -= 9;
      if (attackersFor(m, this.team, option).includes(human)) score += 3;
      if (score > bestScore) {
        bestScore = score;
        best = option;
      }
    }
    const ids = attackersFor(m, this.team, best);
    return { option: best, attackerId: ids.includes(human) && human !== setter.id ? human : usable(best) };
  }

  pickAttack(p: Player): Point2 {
    return pickTarget(this.m, p);
  }

  serveAim(): Point2 {
    return pickServeAim(this.m, this.team);
  }

  get ownTouches(): number {
    return teamTouches(this.m, this.m.player(this.team * this.m.size));
  }
}
