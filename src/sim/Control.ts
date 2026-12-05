import { BALANCE } from '../data/balance';
import type { Match } from './Match';
import { arrivalTime } from './Player';

export type SwitchMode = 'auto' | 'manual' | 'both';

/** Welcher Spieler wird vom Menschen gesteuert (§5.4) */
export class Control {
  playerId = 0;
  private lastSwitch = -999;
  private lockUntil = 0;

  constructor(
    readonly human: boolean,
    public mode: SwitchMode,
  ) {}

  update(m: Match): void {
    if (!this.human) return;
    if (m.phase === 'serve' && m.rules.serving === 0) return this.set(m, m.serverId);
    if (this.mode === 'manual' || m.tick < this.lockUntil || m.tick - this.lastSwitch < BALANCE.switch.minTicks) return;
    const current = m.player(this.playerId);
    // Nicht mitten in einer eigenen Aktion wechseln
    if (current.pending || (current.y > 0 && current.window)) return;
    const want = m.brains[0].focusPlayer();
    if (want >= 0) this.set(m, want);
  }

  manualSwitch(m: Match): void {
    if (!this.human || this.mode === 'auto' || m.phase === 'serve') return;
    const ref = m.phase === 'rally' ? { x: m.pred.landX, z: Math.max(0.5, m.pred.landZ) } : { x: m.ball.x, z: 4 };
    const ranked = m
      .teamPlayers(0)
      .filter((p) => p.id !== this.playerId)
      .sort((a, b) => arrivalTime(a, m.teams[0].stats, ref.x, ref.z) - arrivalTime(b, m.teams[0].stats, ref.x, ref.z));
    this.set(m, ranked[0]!.id);
    this.lockUntil = m.tick + BALANCE.switch.manualTicks;
  }

  private set(m: Match, id: number): void {
    if (id === this.playerId) return;
    const old = m.player(this.playerId);
    old.moveX = old.moveZ = 0;
    this.playerId = id;
    this.lastSwitch = m.tick;
    m.events.emit('switch', { playerId: id });
  }
}
