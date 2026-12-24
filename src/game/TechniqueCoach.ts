import type { TimeScale } from '../core/TimeScale';
import type { InputFrame } from '../core/Input';
import { BALANCE } from '../data/balance';
import { REPS, type ComboKey, type Technique } from '../data/techniques';
import type { Match } from '../sim/Match';
import { servePower, serveWindow, startServe } from '../sim/Serve';
import { performContact } from '../sim/Shots';
import { apexTicks, POWER_JUMP, type SmashAim } from './SmashAim';

export interface ComboView {
  title: string;
  text: string;
  keys: { key: ComboKey; state: 'done' | 'now' | 'next' }[];
  card: boolean;
}

type Phase = 'card' | 'play' | 'result' | 'done';

/** Vorführung, dann drei eigene Versuche: erst fast angehalten, dann langsam, dann beinahe in Echtzeit */
const AID = [0.07, 0.3, 0.6];

/** Bringt eine Technik mit Tastenkombination bei. Filtert die Eingaben, bevor sie zu Befehlen werden. */
export class TechniqueCoach {
  phase: Phase = 'card';
  demo = true;
  count = 0;
  private step = 0;
  private wait = 100;
  private message = 'Watch first';
  private good = false;
  private hit = false;
  private off: (() => void)[];

  constructor(
    private m: Match,
    readonly tech: Technique,
    private smash: SmashAim,
    private timeScale: TimeScale,
    private credit: () => void,
  ) {
    this.off = [
      m.events.on('contact', (e) => {
        if (this.phase !== 'play' || e.team || !m.isHuman(m.player(e.playerId))) return;
        if (tech.kind === 'serve' ? e.kind !== 'serve' : e.kind !== 'spike') return;
        this.hit = true;
        const all = this.step >= tech.combo.length - 1;
        const inside = m.pred.landsIn && m.pred.landZ < 0;
        this.good = all && (inside || tech.kind === 'attack') && (tech.id !== 'tip' || e.lob);
        this.finish(
          this.good
            ? this.demo
              ? 'That is how it works'
              : 'Great!'
            : !all
              ? 'Follow the keys in order'
              : 'Missed the court. Let go in the gold zone',
          70,
        );
      }),
    ];
    this.feed();
  }

  get done(): boolean {
    return this.phase === 'done';
  }
  /** Während der Karte steht das Spiel still */
  get hold(): boolean {
    return this.phase === 'card' || this.phase === 'done';
  }
  get view(): ComboView {
    const { name, combo, steps } = this.tech;
    const who = this.demo ? 'Watch' : `Your turn ${Math.min(REPS, this.count + 1)}/${REPS}`;
    return {
      title: `${name} · ${this.done ? 'Learned ✔' : who}`,
      text: this.phase === 'play' ? steps[Math.min(this.step, steps.length - 1)] : this.message,
      keys: combo.map((key, i) => ({
        key,
        state:
          i < this.step || this.done ? 'done' : i === this.step && this.phase === 'play' ? 'now' : 'next',
      })),
      card: this.phase !== 'play',
    };
  }

  private finish(message: string, wait: number): void {
    this.message = message;
    this.phase = 'result';
    this.wait = wait;
    this.step = this.good ? this.tech.combo.length : this.step;
  }

  /** Stellt die Übungssituation her: eigener Aufschlag oder ein perfektes Zuspiel */
  private feed(): void {
    const m = this.m;
    this.step = 0;
    this.good = this.hit = false;
    this.smash.aiming = this.smash.float = false;
    m.rules.serving = 0;
    m.rules.serverIndex[0] = this.tech.kind === 'serve' ? m.hero : 0;
    startServe(m);
    if (this.tech.kind === 'serve') return;
    const setter = m.teamPlayers(0).find((p) => p.role === 'S') ?? m.player(0);
    m.phase = 'rally';
    m.touches.reset(0);
    m.touches.register(0, m.teamPlayers(0).find((p) => p !== setter)?.id ?? 1);
    m.lastShot = { kind: 'bump', team: 0, playerId: -1, incoming: null };
    Object.assign(setter, { x: 0.8, z: 1.2 });
    Object.assign(m.ball, { x: 0.8, y: 2.3, z: 1.2, vx: 0, vy: 0, vz: 0 });
    const pc = {
      kind: 'set' as const,
      tick: m.tick,
      x: 0.8,
      y: 2.3,
      z: 1.2,
      err: 0,
      pressTick: m.tick,
      runTick: m.tick,
      aim: { x: -3, z: -5 },
      released: false,
    };
    performContact(m, setter, pc, 'perfect', false);
    // Der Angreifer steht anlaufbereit und wird sofort gesteuert
    const id = m.setPlan?.attackerId ?? -1;
    const hitter = m.players[id];
    if (!hitter) return;
    Object.assign(hitter, { x: -2.6, z: 3.8 });
    m.control.playerId = id;
    m.events.emit('switch', { playerId: id });
  }

  /** Ist der aktuelle Schritt jetzt fällig? */
  private due(): boolean {
    const m = this.m;
    const p = m.player(m.control.playerId);
    const key = this.tech.combo[this.step];
    if (this.tech.kind === 'serve') {
      const load = servePower(m);
      if (m.phase !== 'serve') return false;
      if (key === 'hold') return m.serveCharge < 0 && m.phaseT > 20;
      if (key === 'jump') return load >= 0.38 && load <= 0.6 && p.y <= 0;
      if (key === 'switch') return load >= 0.25 && load <= 0.62;
      return Math.abs(load - BALANCE.serve.sweet) <= serveWindow(m);
    }
    const plan = m.brains[0].plan;
    if (key === 'hold') return plan.kind === 'attack' && plan.primary === p.id;
    if (key === 'jump' && this.tech.id === 'powerSmash')
      return p.y <= 0 && Math.abs(plan.tick - m.tick - apexTicks(m, p.id)) < POWER_JUMP;
    return p.y > 0 && p.window?.kind === 'spike' && Math.abs(p.window.tick - m.tick) <= 5;
  }

  /** Wurde der Schritt ausgeführt? Wird nach dem Befehl des letzten Takts geprüft. */
  private passed(): boolean {
    const m = this.m;
    const p = m.player(m.control.playerId);
    switch (this.tech.combo[this.step]) {
      case 'hold':
        return this.tech.kind === 'serve' ? m.serveCharge >= 0 : this.smash.aiming;
      case 'jump':
        return this.tech.id !== 'tip' && p.y > 0;
      case 'switch':
        return this.smash.float;
      default:
        return false;
    }
  }

  frame(f: InputFrame): InputFrame {
    const m = this.m;
    if (this.phase === 'done') return f;
    if (this.phase === 'card') {
      if (--this.wait <= 0) this.phase = 'play';
      return f;
    }
    if (this.phase === 'result') {
      this.timeScale.remove('coach');
      if (--this.wait <= 0) this.next();
      return { ...f, actionPressed: false, jumpPressed: false, switchPressed: false };
    }
    const last = this.tech.combo.length - 1;
    while (this.step < last && this.passed()) this.step++;
    // Fähigkeiten und Spielerwechsel stören die Übung nur
    const out: InputFrame = { ...f, ability: -1 };
    const serve = this.tech.kind === 'serve';
    if ((m.phase !== 'rally' && m.phase !== 'serve') || (!serve && m.lastShot?.kind !== 'set')) {
      if (!this.hit) this.finish('Too late. Press when the key lights up', 70);
      return out;
    }
    const due = this.due();
    const key = this.tech.combo[this.step];
    if (this.demo) {
      Object.assign(out, { moveX: 0, moveY: 0, actionPressed: false, actionReleased: false });
      out.jumpPressed = out.switchPressed = false;
      if (due) {
        if (key === 'hold' && !this.pressed) this.pressed = out.actionPressed = true;
        if (key === 'hit') out.actionPressed = true;
        if (key === 'jump') out.jumpPressed = true;
        if (key === 'switch') out.switchPressed = true;
        if (key === 'release') out.actionReleased = true;
      }
      this.timeScale.set('coach', 0.35, 0.3);
      return out;
    }
    // Zu früh gedrückte Tasten zählen nicht; Hilfe nimmt mit jedem Erfolg ab
    if (!due) {
      if (key === 'jump' || key === 'hit') out.jumpPressed = false;
      if (key === 'hit' || (key === 'jump' && !serve)) out.actionPressed = false;
      if (key === 'switch' || !serve) out.switchPressed = false;
    }
    this.timeScale.set('coach', due ? AID[this.count] : 0.55 + this.count * 0.2, 0.3);
    return out;
  }
  private pressed = false;

  private next(): void {
    this.pressed = false;
    if (this.good) {
      if (this.demo) this.demo = false;
      else {
        this.credit();
        if (++this.count >= REPS) {
          this.message = this.tech.effect;
          this.phase = 'done';
          this.timeScale.remove('coach');
          return;
        }
      }
    }
    this.message = this.demo
      ? 'Watch first'
      : this.count === 0
        ? 'Your turn. The game waits for you at every key'
        : this.count === 1
          ? 'Again, a bit faster'
          : 'Last one, almost full speed';
    this.phase = 'card';
    this.wait = 80;
    this.feed();
  }

  dispose(): void {
    this.off.forEach((stop) => stop());
    this.timeScale.remove('coach');
  }
}
