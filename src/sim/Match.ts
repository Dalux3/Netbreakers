import { Momentum } from './Momentum';
import { BALANCE } from '../data/balance';
import { HAIR_COLORS, HAIR_IDS, NAMES, ROSTER, SKIN_COLORS } from '../data/characters';
import type { Difficulty, Loadout, Stats } from '../data/teams';
import { EventBus } from '../core/EventBus';
import { Rng } from '../core/Rng';
import { createBall, isInCourt, launchBall, stepBall } from './Ball';
import { Prediction } from './BallPredictor';
import type { Command } from './Commands';
import type { SimEvents } from './events';
import { formationSpot, roleSpot } from './Formation';
import { Rules, TouchCounter, other, sign, type TeamId } from './Rules';
import { jump, setAnim, stepPlayer } from './Player';
import {
  emptyStats,
  type AttackInfo,
  type ContactKind,
  type Member,
  type Player,
  type Quality,
  type SetOption,
  type TeamState,
} from './types';
import { AbilitySystem } from './abilities/AbilitySystem';
import { TeamBrain } from './ai/TeamBrain';
import { checkBlock } from './Block';
import { pressAction, releaseAction, runPending, updateWindows } from './Contacts';
import { Control, type SwitchMode } from './Control';
import { holdBall, releaseServe, startServe, stepServe } from './Serve';
import { endByBall, nextAfterPause, scorePoint } from './Scoring';

export interface SideSetup {
  name: string;
  difficulty: Difficulty;
  stats: Stats;
  loadout: Loadout;
  /** Eigener Kader in Rotationsreihenfolge; ohne Angabe gelten die Teamwerte für alle */
  players?: Member[];
  /** Index des eigenen Charakters im Kader */
  hero?: number;
}

export interface MatchOptions {
  beach?: boolean;
  sides: [SideSetup, SideSetup];
  bestOf?: number;
  target?: number;
  cap?: number;
  seed?: number;
  /** Team 0 wird von einem Menschen gesteuert */
  human?: boolean;
  switchMode?: SwitchMode;
  firstServe?: TeamId;
  /** Balltempo (1 = normal) */
  pace?: number;
}

export type Phase = 'serve' | 'rally' | 'point' | 'setEnd' | 'over';

export interface LastShot {
  quality?: Quality;
  team: TeamId;
  kind: ContactKind;
  playerId: number;
  /** Art des Balls, den dieser Kontakt entschärft hat */
  incoming: ContactKind | null;
}

export class Match {
  guided = false;
  /** Tutorial: Laufziel der laufenden Übung */
  guideSpot: { x: number; z: number } | null = null;
  plan = 0;
  celebrate = 0;
  beachCall = 0;
  libero = -1;
  liberoSet = false;
  combo = [0, 0];
  breeze = 0;
  secondId = -1;
  defenseShift = 0;
  shortCover = 0;
  tick = 0;
  phase: Phase = 'serve';
  phaseT = 0;
  readonly ball = createBall();
  /** Zählt jede Bahnänderung (neuer Kontakt) */
  version = 0;
  readonly pred = new Prediction();
  readonly rules: Rules;
  readonly touches = new TouchCounter();
  readonly rng: Rng;
  readonly events = new EventBus<SimEvents>();
  readonly players: Player[] = [];
  readonly teams: [TeamState, TeamState];
  readonly abilities: AbilitySystem;
  readonly brains: [TeamBrain, TeamBrain];
  readonly control: Control;

  lastShot: LastShot | null = null;
  attack: AttackInfo | null = null;
  setPlan: { team: TeamId; option: SetOption; attackerId: number } | null = null;
  /** Täuschung für das verteidigende Team (Phantom/Feint) */
  decoy: { team: TeamId; x: number; z: number; ghosts: number[] } | null = null;
  /** Black Hole: zieht Verteidiger vom Landepunkt weg */
  pull: { team: TeamId; ticks: number } | null = null;
  /** Schockwelle beim Aufprall (Dragon Spike) */
  knockback: { team: TeamId } | null = null;
  readonly blockDelay: [number, number] = [0, 0];
  readonly nextPerfect: [boolean, boolean] = [false, false];
  rallyContacts = 0;
  rallyTicks = 0;
  serverId = 0;
  /** -1 = nicht am Laden, sonst Ticks seit Druck */
  serveCharge = -1;
  /** Zeitfenster-Faktor für den Menschen (Zielhilfe/Tutorial) */
  assist = 1;
  /** Tutorial: erster Fähigkeiten-Spike des Menschen ist sicher ein Punkt */
  strictServe = false;
  blockLean = 0;
  blockerId = -1;
  toolSide = 0;
  guaranteeSpike = false;
  /** Tutorial: das Zuspiel übernimmt die KI, der Mensch wird Angreifer */
  autoSet = false;
  /** Training: keine Punktezählung */
  practice = false;
  /** Spieler-ID des eigenen Charakters */
  readonly hero: number;
  readonly momentum: Momentum;
  timeouts = 0;

  readonly beach: boolean;
  readonly size: number;
  jumpServe = true;
  floatServe = false;
  powerSmash = false;
  serveChallenge = false;

  constructor(opts: MatchOptions) {
    this.beach = this.ball.beach = !!opts.beach;
    this.size = this.beach ? 2 : 6;
    this.rng = new Rng(opts.seed ?? 1);
    this.rules = new Rules(
      opts.bestOf ?? 1,
      opts.target ?? BALANCE.rules.setPoints,
      opts.cap ?? BALANCE.rules.setCap,
      opts.firstServe ?? 0,
      this.size,
    );
    this.teams = [0, 1].map((i) => {
      const s = opts.sides[i as TeamId];
      return {
        id: i as TeamId,
        name: s.name,
        difficulty: s.difficulty,
        stats: s.stats,
        loadout: s.loadout,
        record: emptyStats(),
      };
    }) as [TeamState, TeamState];
    for (const t of [0, 1] as TeamId[])
      this.createPlayers(t, new Rng(hash(opts.sides[t].name)), opts.sides[t]);
    this.ball.pace = opts.pace ?? 1;
    this.abilities = new AbilitySystem(this);
    this.brains = [new TeamBrain(this, 0), new TeamBrain(this, 1)];
    this.control = new Control(opts.human ?? false, opts.switchMode ?? 'both');
    this.hero = opts.sides[0].hero ?? 0;
    this.control.playerId = this.hero;
    this.momentum = new Momentum(this);
    startServe(this);
    if (this.control.human && this.rules.serving === 0) this.control.playerId = this.serverId;
  }

  private createPlayers(team: TeamId, rng: Rng, side: SideSetup): void {
    const offset = rng.int(NAMES.length);
    ROSTER.slice(0, this.size).forEach((role, i) => {
      const pos = formationSpot('defense', team, roleSpot(role, i >= 1 && i <= 3));
      const member = side.players?.[i];
      const look = {
        name: NAMES[(offset + i) % NAMES.length],
        hair: rng.pick(HAIR_IDS),
        hairColor: rng.pick(HAIR_COLORS),
        skin: rng.pick(SKIN_COLORS),
      };
      this.players.push({
        id: team * this.size + i,
        team,
        role,
        number: 1 + i + rng.int(2) * 6,
        ...look,
        ...member,
        stats: { ...(member?.stats ?? side.stats) },
        scale: (role === 'MB' ? 1.06 : 1) * rng.range(0.98, 1.02),
        x: pos.x,
        y: 0,
        z: pos.z,
        vx: 0,
        vy: 0,
        vz: 0,
        moveX: 0,
        moveZ: 0,
        anim: 'idle',
        animT: rng.int(100),
        animLock: 0,
        stun: 0,
        whiff: 0,
        jumpTick: 0,
        takeoff: 9,
        window: null,
        pending: null,
      });
    });
  }

  substitute(slot: number, member: Member): void {
    if (slot < 0 || slot >= this.size || (this.phase !== 'point' && this.phase !== 'serve')) return;
    Object.assign(this.player(slot), member);
    this.events.emit('substitution', { playerId: slot });
  }

  teamPlayers(team: TeamId): Player[] {
    return this.players.slice(team * this.size, team * this.size + this.size);
  }

  player(id: number): Player {
    return this.players[id];
  }

  isHuman(p: Player): boolean {
    return p.id === this.secondId || (this.control.human && p.id === this.control.playerId);
  }

  /** Ballbahn hat sich geändert: neu vorhersagen, offene Kontaktfenster verwerfen */
  refresh(): void {
    this.version++;
    this.pred.compute(this.ball, this.tick);
    for (const p of this.players) p.window = p.pending = null;
  }

  launch(vx: number, vy: number, vz: number): void {
    launchBall(this.ball, vx, vy, vz);
  }

  step(external: Command[] = []): void {
    if (this.phase === 'over') return;
    this.momentum.tick();
    this.tick++;
    this.phaseT++;
    const commands = this.guided
      ? external
      : [...external, ...this.brains[0].think(), ...this.brains[1].think()];
    for (const c of commands) this.apply(c);
    for (const p of this.players) stepPlayer(p, p.stats, this.beach);
    if (this.strictServe && this.phase === 'rally') {
      // Nur aktive Sprünge mit Vorwärtsbewegung an der Netzgrenze zählen.
      for (const p of this.players) {
        const side = sign(p.team);
        if (p.y > 0.15 && p.z * side <= 0.22 && p.vz * side < -1 && Math.abs(p.x) < 4.5)
          return scorePoint(this, other(p.team), 'error', 'NET TOUCH');
      }
    }

    if (this.phase === 'serve') {
      holdBall(this);
      stepServe(this);
    } else if (this.phase === 'rally') this.stepRally();
    else {
      stepBall(this.ball);
      nextAfterPause(this);
    }
    this.control.update(this);
  }

  private apply(c: Command): void {
    if (c.type === 'switch') return this.control.manualSwitch(this);
    if (c.type === 'ability') return this.abilities.toggle(c.team, c.slot);
    const p = this.player(c.playerId);
    if (c.type === 'move') {
      if (p.stun > 0) return;
      p.moveX = c.dx;
      p.moveZ = c.dz;
    } else if (c.type === 'jump') {
      if (this.phase === 'serve' && p.id !== this.serverId) return;
      if (this.phase === 'serve' && !p.team && !this.jumpServe) return;
      if (jump(p, p.stats, this.abilities.jumpMul(p.team) * (this.beach ? 0.86 : 1))) {
        if (this.isHuman(p)) {
          this.blockerId = p.id;
          this.blockLean = Math.abs(p.moveX) > 0.35 ? Math.sign(p.moveX) : 0;
        }
        this.events.emit('jump', { playerId: p.id });
      }
    } else if (this.phase === 'serve') {
      if (p.id !== this.serverId) return;
      if (c.phase === 'press') {
        if (this.serveCharge < 0) {
          this.serveCharge = 0;
          setAnim(p, 'serveHold');
        }
      } else releaseServe(this, c.aim ?? null, c.float);
    } else if (this.phase === 'rally') {
      if (c.phase === 'press') pressAction(this, p, c.aim ?? null, c.power && this.powerSmash);
      else releaseAction(p);
    }
  }

  private stepRally(): void {
    const b = this.ball;
    const prevZ = b.z;
    const hovering = b.hover;
    updateWindows(this);
    const hit = stepBall(b);
    if (hovering && !b.hover) this.pred.compute(b, this.tick);
    this.rallyTicks++;
    this.stepPull();
    // Erst ein gegnerischer Kontakt setzt die Zählung zurück, kein Überflug.
    if (hit === 'net' || hit === 'netcord') {
      this.events.emit('netHit', { x: b.x, y: b.y, z: b.z });
      if (hit === 'net' && this.lastShot?.kind === 'serve')
        return scorePoint(this, other(this.lastShot.team), 'error', 'SERVICE FAULT');
      this.refresh();
    }
    const version = this.version;
    runPending(this);
    // Ein Regelverstoss beim Kontakt oder Block beendet den Ballwechsel sofort
    if (this.phase !== 'rally') return;
    if (version === this.version) checkBlock(this, prevZ);
    if (version !== this.version || (this.phase as Phase) !== 'rally') return;
    if (hit === 'floor') {
      this.events.emit('land', { x: b.x, z: b.z, inside: isInCourt(b.x, b.z, this.beach) });
      endByBall(this, false);
    } else if (hit === 'antenna') endByBall(this, true);
    else if (this.rallyTicks > 60 * 60) {
      this.timeouts++;
      endByBall(this, true);
    }
  }

  private stepPull(): void {
    const pull = this.pull;
    if (!pull || pull.ticks-- <= 0) {
      this.pull = null;
      return;
    }
    const lx = this.pred.landX;
    const lz = this.pred.landZ;
    for (const p of this.teamPlayers(pull.team)) {
      const dx = p.x - lx;
      const dz = p.z - lz;
      const d = Math.hypot(dx, dz);
      if (d > 0.05 && d < 3.5) {
        p.x += (dx / d) * 0.04;
        p.z += (dz / d) * 0.04;
      }
    }
  }

  /** Dragon Spike: Verteidiger am Aufprall werden zurückgestossen */
  blast(x: number, z: number, except = -1): void {
    if (!this.knockback) return;
    for (const p of this.teamPlayers(this.knockback.team)) {
      const d = Math.hypot(p.x - x, p.z - z);
      if (p.id === except || d > 3) continue;
      p.vx += ((p.x - x) / (d || 1)) * 7;
      p.vz += sign(p.team) * 4;
      p.stun = 45;
      setAnim(p, 'stunned', 45);
      this.events.emit('knockback', { playerId: p.id });
    }
    this.knockback = null;
  }

  opponent(team: TeamId): TeamState {
    return this.teams[other(team)];
  }
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
