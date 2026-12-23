import type { Match } from '../sim/Match';
import type { Command } from '../sim/Commands';

/** Zweite Tastaturhälfte, dieselben Simulationsbefehle wie für Team 1. */
export class Duel {
  private held = new Set<string>();
  private edges: string[] = [];
  private down = (e: KeyboardEvent) => {
    if (!e.repeat) {
      this.held.add(e.code);
      this.edges.push(e.code);
    }
  };
  private up = (e: KeyboardEvent) => {
    this.held.delete(e.code);
    if (e.code === 'KeyU') this.edges.push('release');
  };
  private clear = () => {
    this.held.clear();
    this.edges = [];
  };
  constructor(private cooperative = false) {
    window.addEventListener('keydown', this.down);
    window.addEventListener('keyup', this.up);
    window.addEventListener('blur', this.clear);
  }
  commands(m: Match): Command[] {
    const old = m.player(m.secondId >= 0 ? m.secondId : 6);
    const want = m.phase === 'serve' && m.rules.serving === 1 ? m.serverId : m.brains[1].focusPlayer();
    const id = this.cooperative
      ? m.secondId
      : want >= 6 && !old.pending && !(old.y && old.window)
        ? want
        : old.id;
    m.secondId = id;
    const k = (code: string) => Number(this.held.has('Key' + code));
    const dx = this.cooperative ? k('L') - k('J') : k('K') - k('I'),
      dz = this.cooperative ? k('K') - k('I') : k('J') - k('L'),
      length = Math.max(1, Math.hypot(dx, dz));
    const out: Command[] = [{ type: 'move', playerId: id, dx: dx / length, dz: dz / length }];
    for (const code of this.edges) {
      if (code === 'KeyO') out.push({ type: 'jump', playerId: id });
      if (code === 'KeyU' || code === 'release')
        out.push({
          type: 'action',
          playerId: id,
          phase: code === 'release' ? 'release' : 'press',
          aim: { x: dx * 3.4, z: (this.cooperative ? -5 : 5) + dz * 3 },
        });
    }
    this.edges = [];
    return out;
  }
  dispose() {
    window.removeEventListener('keydown', this.down);
    window.removeEventListener('keyup', this.up);
    window.removeEventListener('blur', this.clear);
  }
}
