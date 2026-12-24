import type { InputFrame } from '../core/Input';
import { BALANCE } from '../data/balance';
import { windowScale } from '../sim/Contacts';
import { isFrontRow } from '../sim/Formation';
import type { Match } from '../sim/Match';
import { jumpVelocity } from '../sim/Player';

/** So lange gehalten (Ticks) gilt der Druck als «zielen» statt «pass» */
const HOLD = 12;
/** Fenster um den idealen Absprung für den Power Smash */
export const POWER_JUMP = 5;

export interface SmashOutput {
  jump: boolean;
  press: boolean;
  release: boolean;
  power: boolean;
}

/** Ticks vom Absprung bis zum höchsten Punkt */
export const apexTicks = (m: Match, id: number): number =>
  Math.round((jumpVelocity(m.player(id).stats, m.abilities.jumpMul(0)) * 60) / BALANCE.ball.gravity);

/**
 * Antippen = Pass, halten = zielen (Figur läuft und springt selbst), nochmals drücken = Smash.
 * Übersetzt nur Eingaben, die Simulation bleibt unverändert.
 */
export class SmashAim {
  aiming = false;
  /** Float Serve: Wechseltaste beim Laden gedrückt */
  float = false;
  private held = -1;
  private waiting = false;
  private muted = false;
  private timedJump = false;

  /** Eigener Angriff ist geplant und die Figur steht am Boden */
  private canAttack(m: Match): boolean {
    const id = m.control.playerId;
    const plan = m.brains[0].plan;
    return m.phase === 'rally' && !m.guided && plan.kind === 'attack' && plan.primary === id;
  }

  update(m: Match, f: InputFrame): SmashOutput {
    const p = m.player(m.control.playerId);
    const out: SmashOutput = { jump: f.jumpPressed, press: false, release: false, power: false };
    if (f.actionPressed) {
      this.held = 0;
      this.float = false;
    } else if (this.held >= 0) this.held++;
    const attack = this.canAttack(m);
    if (this.aiming && !attack) this.reset(this.held);

    if (this.aiming) {
      const plan = m.brains[0].plan;
      const left = plan.tick - m.tick;
      const apex = apexTicks(m, p.id);
      if (p.y <= 0) {
        const legal = isFrontRow(m, p) || p.z > 3.05;
        const near = Math.hypot(plan.x - p.x, plan.z - p.z) < 2;
        if (f.jumpPressed) this.timedJump = Math.abs(left - apex) <= POWER_JUMP;
        // Springt erst nach dem Power-Fenster selbst ab
        else if (legal && near && left <= apex - POWER_JUMP + 1) out.jump = true;
      } else if (f.actionPressed) {
        out.press = true;
        out.power = this.timedJump;
        this.reset(this.held);
        this.muted = true;
      } else if (f.jumpPressed && p.window?.kind === 'spike') {
        // Täuschung: Sprungtaste in der Luft
        out.jump = false;
        out.press = out.release = true;
        this.reset(this.held);
        this.muted = true;
      }
      if (f.actionReleased) this.held = -1;
      return out;
    }

    if (f.actionPressed) {
      this.muted = false;
      const w = p.window;
      const now =
        w && (Math.abs(w.tick - m.tick) * 1000) / 60 <= BALANCE.timing.ok * windowScale(m, p) && !p.pending;
      if (attack && p.y <= 0 && !now) this.waiting = true;
      else out.press = true;
    } else if (attack && p.y <= 0 && !p.pending && this.held >= HOLD) {
      this.aiming = true;
      this.waiting = this.timedJump = false;
      this.muted = true;
    }
    if (f.actionReleased) {
      this.held = -1;
      if (this.waiting) out.press = true;
      else if (!this.muted) out.release = true;
      this.waiting = false;
    }
    return out;
  }

  private reset(held: number): void {
    this.aiming = this.waiting = this.timedJump = false;
    this.held = held;
  }
}
