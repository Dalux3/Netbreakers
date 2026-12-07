import type { TimeScale } from '../core/TimeScale';
import { TEXTS } from '../data/texts';
import type { Command } from '../sim/Commands';
import type { Match } from '../sim/Match';
import type { TeamId } from '../sim/Rules';

export type Lesson = 'serve' | 'receive' | 'attack' | 'block' | 'match';

const ORDER: Lesson[] = ['serve', 'receive', 'attack', 'block', 'match'];
/** Welches Team in der jeweiligen Lektion aufschlägt */
const SERVER: Record<Lesson, TeamId> = { serve: 0, receive: 1, attack: 1, block: 0, match: 1 };
/** Nach so vielen Ballwechseln geht es auch ohne Erfolg weiter: niemand bleibt hängen */
const MAX_TRIES = 6;

/** Erste Minuten (§15.1): Aufschlag, Annahme, Angriff, Block einzeln üben, dann ein kurzer Satz */
export class Tutorial {
  lesson: Lesson = 'serve';
  hint = '';
  private tries = 0;
  private solved = false;
  private spiked = false;
  private points = 0;
  private opponent;

  constructor(
    private m: Match,
    private timeScale: TimeScale,
    private cheer: (text: string) => void = () => {},
  ) {
    this.opponent = m.teams[1].difficulty;
    // Übungsgegner spielt sauber genug, damit es etwas zu blocken gibt
    m.teams[1].difficulty = { ...this.opponent, reactionMs: 260, perfect: 0.55, good: 0.4, posError: 0.25 };
    m.practice = true;
    m.assist = 2.2;
    m.autoSet = true;
    m.guaranteeSpike = true;
    m.events.on('contact', (e) => {
      const mine = m.isHuman(m.player(e.playerId));
      if (e.kind === 'spike' && mine) this.spiked = true;
      if (this.lesson === 'serve' && e.team === 1) this.solve();
      if (this.lesson === 'receive' && mine && e.kind === 'bump') this.solve();
      if (this.lesson === 'attack' && mine && e.kind === 'spike') this.solve();
    });
    m.events.on('block', (e) => {
      if (this.lesson === 'block' && e.team === 0) this.solve();
    });
    m.events.on('point', (e) => this.rallyOver(e.team));
  }

  private solve(): void {
    if (this.solved) return;
    this.solved = true;
    this.cheer('WELL DONE!');
  }

  private rallyOver(winner: TeamId): void {
    const m = this.m;
    if (this.lesson === 'match') {
      if (++this.points >= 2) this.hint = '';
      if (this.points >= 3) m.assist = 1.6;
      return;
    }
    if (this.lesson === 'serve' && winner === 0) this.solve();
    if (this.solved || ++this.tries >= MAX_TRIES) this.next();
    m.rules.serving = SERVER[this.lesson];
  }

  private next(): void {
    const m = this.m;
    this.lesson = ORDER[ORDER.indexOf(this.lesson) + 1]!;
    this.solved = false;
    this.tries = 0;
    if (this.lesson !== 'match') return;
    m.practice = false;
    m.rules.points = [0, 0];
    m.teams[1].difficulty = this.opponent;
    m.assist = 2;
    this.hint = TEXTS.tutorial.match;
  }

  /** Liefert zusätzliche Commands (Power Spike wird beim Angriff bereitgelegt) */
  update(): Command[] {
    const m = this.m;
    if (this.lesson === 'match') return [];
    const t = TEXTS.tutorial;
    const p = m.player(m.control.playerId);
    const out: Command[] = [];
    this.hint = t[this.lesson];
    if (m.phase !== 'rally') return out;
    if (this.lesson === 'attack') {
      const attacking = m.touches.side === 0 && m.touches.count === 2 && m.setPlan?.team === 0;
      if (attacking && !this.spiked && !m.abilities.state[0].armed[0] && m.abilities.ready(0, 0)) out.push({ type: 'ability', team: 0, slot: 0 });
    }
    // Block zählt auch ohne Ballberührung, wenn Absprung und Ort stimmen
    if (this.lesson === 'block' && m.lastShot?.team === 1 && m.lastShot.kind === 'spike' && p.y > 0.2 && p.z < 1.5) this.solve();
    const w = p.window;
    if (w && !p.pending && w.tick - m.tick < 30 && w.tick - m.tick > -4) {
      this.timeScale.set('tutorial', 0.45, 0.1);
      this.hint = w.kind === 'spike' ? t.nowSpike : t.now;
    }
    return out;
  }
}
