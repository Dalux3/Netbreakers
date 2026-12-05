import type { TimeScale } from '../core/TimeScale';
import { TEXTS } from '../data/texts';
import type { Command } from '../sim/Commands';
import type { Match } from '../sim/Match';

/** Erste 60 Sekunden (§15.1): Hinweise im Spiel, breite Fenster, garantierter Power Spike */
export class Tutorial {
  hint = '';
  private points = 0;
  private spiked = false;

  constructor(
    private m: Match,
    private timeScale: TimeScale,
  ) {
    m.assist = 2;
    m.autoSet = true;
    m.guaranteeSpike = true;
    m.events.on('point', () => {
      if (++this.points >= 3) {
        m.assist = 1.35;
        this.hint = this.points === 3 ? TEXTS.tutorial.done : '';
      }
    });
    m.events.on('contact', (e) => {
      if (e.kind === 'spike' && m.isHuman(m.player(e.playerId))) this.spiked = true;
    });
  }

  /** Liefert zusätzliche Commands (Power Spike wird beim ersten Zuspiel bereitgelegt) */
  update(): Command[] {
    const m = this.m;
    if (this.points >= 3) return [];
    const t = TEXTS.tutorial;
    const p = m.player(m.control.playerId);
    const plan = m.brains[0].plan;
    const out: Command[] = [];
    if (m.phase === 'serve') this.hint = m.serverId === p.id ? t.serve : t.move;
    else if (m.phase === 'rally') {
      const mine = plan.primary === p.id;
      const attacking = m.touches.side === 0 && m.touches.count === 2 && m.setPlan?.team === 0;
      if (attacking) {
        const armed = m.abilities.state[0].armed[0];
        if (!this.spiked && !armed && m.abilities.ready(0, 0)) out.push({ type: 'ability', team: 0, slot: 0 });
        this.hint = this.spiked ? t.jump : t.power;
      } else if (m.touches.side === 0 && m.touches.count === 1) this.hint = t.setter;
      else if (mine) this.hint = Math.hypot(plan.x - p.x, plan.z - p.z) > 0.9 ? t.move : t.press;
      else this.hint = '';
      const w = p.window;
      if (w && !p.pending && w.tick - m.tick < 24 && w.tick - m.tick > -4) this.timeScale.set('tutorial', 0.55, 0.1);
    } else this.hint = '';
    return out;
  }
}
