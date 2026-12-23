import type { TimeScale } from '../core/TimeScale';
import type { Command } from '../sim/Commands';
import type { Match } from '../sim/Match';
import { startServe } from '../sim/Serve';

const drills = ['receive', 'set', 'attack', 'match'] as const;
export type Lesson = (typeof drills)[number];
const prompts = [
  'Move into the ring · {action} as the ball drops',
  '{action} above your head to set for the spiker',
  '{jump} then {action} · Aim at the glowing zone',
  'One free point · Play!',
];

export class Tutorial {
  private index = 0;
  private attempts = 0;
  private resetAt = 0;
  private solved = false;
  get lesson(): Lesson {
    return drills[this.index];
  }
  get hint() {
    return (this.index < 3 ? this.index + 1 + '/3 · ' : '') + prompts[this.index];
  }
  constructor(
    private m: Match,
    private timeScale: TimeScale,
    private cheer: (text: string) => void = () => {},
  ) {
    m.practice = true;
    m.assist = 2.2;
    m.guaranteeSpike = true;
    m.teams[1].name = 'Training Crew';
    m.events.on('contact', (e) => {
      if (!m.guided || e.playerId !== m.control.playerId || this.solved) return;
      if (e.kind === ['bump', 'set', 'spike'][this.index]) {
        this.solved = true;
        this.resetAt = m.tick + 30;
        this.cheer('WELL DONE!');
      }
    });
  }
  private feed() {
    const m = this.m;
    m.guided = m.control.fixed = true;
    m.rules.serverIndex = [0, 0];
    startServe(m);
    m.phase = 'rally';
    const id = [5, 0, 1][this.index];
    m.control.playerId = id;
    m.events.emit('switch', { playerId: id });
    const z = [5.4, 2, 1.35][this.index],
      x = [-1.6, 0.8, 2.65][this.index];
    Object.assign(m.player(id), { x: x - (this.index === 0 ? 0.95 : 0), z });
    m.touches.reset(0);
    if (this.index > 0) m.touches.register(0, 5);
    if (this.index > 1) m.touches.register(0, 0);
    m.lastShot = {
      kind: this.index === 0 ? 'serve' : this.index === 1 ? 'bump' : 'set',
      team: this.index === 0 ? 1 : 0,
      playerId: [6, 5, 0][this.index],
      incoming: null,
    };
    Object.assign(m.ball, { x, y: 4.7, z: this.index === 0 ? -3 : z });
    m.launch(0, 3, this.index === 0 ? 6.7 : 0);
    m.refresh();
  }
  update(): Command[] {
    const m = this.m;
    if (this.lesson === 'match') return [];
    if (!m.guided) this.feed();
    if (!this.resetAt && m.phase === 'point') this.resetAt = m.tick + 24;
    if (this.resetAt && m.tick >= this.resetAt) {
      if (this.solved || ++this.attempts === 5) {
        if (!this.solved) this.cheer(['Wait for gold', 'Hit before it drops', 'Jump earlier'][this.index]);
        this.index++;
        this.attempts = 0;
      }
      this.solved = false;
      this.resetAt = 0;
      if (this.index === 3) {
        m.control.fixed = m.guided = m.practice = m.guaranteeSpike = false;
        m.rules.serverIndex = [0, 0];
        m.rules.serving = 0;
        m.control.playerId = 0;
        startServe(m);
        this.timeScale.remove('tutorial');
        return [];
      }
      this.feed();
    }
    if (!this.resetAt) this.timeScale.set('tutorial', 0.4, 0.1);
    return [];
  }
}
