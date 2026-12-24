import { required } from '../core/required';
import { BALANCE } from '../data/balance';
import type { TimeScale } from '../core/TimeScale';
import type { Command } from '../sim/Commands';
import { windowScale } from '../sim/Contacts';
import type { Match } from '../sim/Match';
import { jumpVelocity, steer } from '../sim/Player';
import { startServe } from '../sim/Serve';

const STEPS = [
  { name: 'Receive', icon: '🏐', kind: 'bump', height: 1.15, player: 5, offset: [-1.6, 0] },
  { name: 'Set', icon: '✋', kind: 'set', height: 2.25, player: 0, offset: [-1.3, 0.4] },
  { name: 'Spike', icon: '✊', kind: 'spike', height: 3.0, player: 1, offset: [0, 1.5] },
] as const;
const TEXT = [
  '{move} into the mint ring. Press {action} when told.',
  '{move} under the ball. {action} sets it to your spiker.',
  '{move} under the set. {jump}, then {action} into the gold zone.',
];
/** Mit der Maus läuft die Figur selbst, der Spieler achtet nur auf den Moment */
const TEXT_AUTO = [
  'Your player runs to the mint ring. {action} when told.',
  'Your player runs under the ball. {action} sets it to your spiker.',
  'Your player runs under the set. {jump}, then {action} into the gold zone.',
];
/** Zielzone des Angriffs im Gegnerfeld */
export const ZONE = { x: -2.4, z: -6, radius: 2.4 };
const RING = 1.0;
const MISSES_BEFORE_DEMO = 5;

export interface TutorialView {
  title: string;
  text: string;
  /** Jetzt drücken */
  prompt: 'hit' | 'jump' | null;
  card: boolean;
}

type Phase = 'intro' | 'drill' | 'flight' | 'learned' | 'retry' | 'done';

/** Drei geführte Übungen. Ein Schritt zählt nur mit richtiger Aktion zur richtigen Zeit. */
export class Tutorial {
  index: number;
  misses = 0;
  /** Figur läuft ohne Bewegungseingabe selbst in den Ring (Maus) */
  autoRun = false;
  phase: Phase = 'intro';
  prompt: TutorialView['prompt'] = null;
  private wait = 0;
  private message = '';
  private fed = false;
  constructor(
    private m: Match,
    private timeScale: TimeScale,
    start = 0,
    private progress: (step: number) => void = () => {},
  ) {
    this.index = start >= 0 && start < STEPS.length ? Math.floor(start) : 0;
    m.practice = m.guided = m.control.fixed = true;
    m.assist = 2.2;
    m.guaranteeSpike = true;
    m.teams[1].name = 'Training Crew';
    m.events.on('contact', (e) => {
      if (this.phase !== 'drill' || e.playerId !== m.control.playerId) return;
      if (e.kind !== STEPS[this.index].kind) return;
      if (this.demo) return;
      if (e.kind === 'spike') this.to('flight', 0);
      else this.learned();
    });
    m.events.on('land', (e) => {
      if (this.phase !== 'flight') return;
      if (Math.hypot(e.x - ZONE.x, e.z - ZONE.z) <= ZONE.radius) this.learned();
      else this.miss('Almost! Land it in the gold zone.');
    });
  }

  get lesson() {
    return this.phase === 'done' ? 'done' : STEPS[this.index].name;
  }
  /** Während Karten steht die Simulation still */
  get hold() {
    return this.phase !== 'drill' && this.phase !== 'flight';
  }
  get done() {
    return this.phase === 'done';
  }
  /** Nach 5 Fehlern zeigt ein Durchlauf, wie es geht */
  get demo() {
    return this.misses === MISSES_BEFORE_DEMO;
  }
  get assisted() {
    return this.misses > MISSES_BEFORE_DEMO;
  }

  get view(): TutorialView {
    const step = STEPS[this.index];
    const n = `${this.index + 1}/3 · ${step.icon} ${step.name}`;
    const card = this.phase === 'intro' || this.phase === 'learned' || this.phase === 'retry';
    if (this.phase === 'learned')
      return { title: `✔ ${step.name} learned`, text: step.icon, prompt: null, card };
    if (this.phase === 'retry') return { title: n, text: this.message, prompt: null, card };
    let text: string = (this.autoRun ? TEXT_AUTO : TEXT)[this.index];
    if (this.demo) text = 'Watch once. Then it is your turn.';
    else if (this.prompt) text = this.prompt === 'jump' ? 'TAP {jump} NOW' : 'TAP {action} NOW';
    return { title: n, text, prompt: this.prompt, card };
  }

  private to(phase: Phase, wait: number) {
    this.phase = phase;
    this.wait = wait;
    this.prompt = null;
  }
  private learned() {
    this.to('learned', 90);
    this.misses = 0;
  }
  private miss(message: string) {
    this.misses++;
    this.message = message;
    this.to('retry', 75);
  }

  private feed() {
    const m = this.m;
    const step = STEPS[this.index];
    m.rules.serverIndex = [0, 0];
    startServe(m);
    m.phase = 'rally';
    const id = step.player;
    m.control.playerId = id;
    m.events.emit('switch', { playerId: id });
    const z = [5.4, 2, 1.35][this.index],
      x = [-1.6, 0.8, 2.65][this.index];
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
    const spot = m.pred.descendTo(step.height, 1);
    m.guideSpot = { x: spot?.x ?? x, z: spot?.z ?? z };
    const me = m.player(id);
    Object.assign(me, { x: m.guideSpot.x + step.offset[0], z: m.guideSpot.z + step.offset[1] });
    // Mitspieler räumen die Übungsfläche, damit nie zwei Figuren aufeinander stehen
    for (const p of m.teamPlayers(0)) {
      if (p === me) continue;
      const near = [me, m.guideSpot].some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 1.8);
      if (near) p.x = m.guideSpot.x > 0 ? m.guideSpot.x - 3.2 : m.guideSpot.x + 3.2;
    }
  }

  private inRing() {
    const p = this.m.player(this.m.control.playerId),
      s = required(this.m.guideSpot, 'guideSpot');
    return Math.hypot(p.x - s.x, p.z - s.z) <= RING;
  }
  /** Gleiche Bedingung für den Hinweis und für die Annahme des Tastendrucks */
  private hitNow() {
    const m = this.m;
    const p = m.player(m.control.playerId);
    const w = p.window;
    if (!w || w.kind !== STEPS[this.index].kind || (this.index < 2 && !this.inRing())) return false;
    return (Math.abs(w.tick - m.tick) * 1000) / 60 <= BALANCE.timing.good * windowScale(m, p);
  }
  private jumpNow() {
    const m = this.m;
    const p = m.player(m.control.playerId);
    if (this.index !== 2 || p.y > 0 || !this.inRing()) return false;
    const spot = m.pred.descendTo(STEPS[2].height, 1);
    if (!spot) return false;
    const apex = (jumpVelocity(p.stats, m.abilities.jumpMul(0)) * 60) / BALANCE.ball.gravity;
    const left = m.pred.startTick + spot.i - m.tick;
    return left <= apex + 4 && left >= apex - 10;
  }

  /** Filtert die Eingaben eines Sim-Schritts. */
  update(input: Command[] = []): Command[] {
    const m = this.m;
    if (this.phase === 'done') return [];
    if (this.hold) {
      this.timeScale.remove('tutorial');
      // Die Anweisung steht, bevor sich der Ball bewegt
      if (this.phase === 'intro' && !this.fed) {
        this.feed();
        this.fed = true;
      }
      if (--this.wait > 0) return [];
      if (this.phase === 'learned') {
        if (++this.index === STEPS.length) {
          this.index = STEPS.length - 1;
          this.to('done', 0);
          this.progress(STEPS.length);
          return [];
        }
        this.progress(this.index);
        this.fed = false;
        this.to('intro', 90);
        return [];
      }
      if (this.phase === 'retry') this.feed();
      this.to('drill', 0);
      return [];
    }
    if (this.phase === 'flight') {
      this.timeScale.set('tutorial', 0.5, 0.5);
      return [];
    }
    if (m.phase !== 'rally') {
      if (this.demo) {
        this.misses++;
        this.feed();
      } else this.miss(this.inRing() ? 'Almost! Press when told.' : 'Almost! Move into the ring first ➜');
      return [];
    }
    const id = m.control.playerId;
    const p = m.player(id);
    const hit = this.hitNow(),
      jump = this.jumpNow();
    this.prompt = this.demo ? null : hit ? 'hit' : jump ? 'jump' : null;
    this.timeScale.set('tutorial', this.prompt ? 0.15 : 0.5, 0.5);
    const out: Command[] = [];
    let moved = false;
    for (const c of this.demo ? [] : input) {
      if (c.type === 'move') {
        moved ||= !!(c.dx || c.dz);
        out.push(c);
      } else if (c.type === 'jump' && this.index === 2 && p.y <= 0) {
        if (!jump) return (this.miss(this.inRing() ? 'Jump later.' : 'Move under the ball first ➜'), []);
        out.push(c);
      } else if (c.type === 'action' && c.phase === 'press') {
        if (p.pending) continue;
        if (!hit) {
          this.miss(
            this.index < 2 && !this.inRing()
              ? 'Almost! Move into the ring first ➜'
              : 'Too early. Wait for the signal.',
          );
          return [];
        }
        // Angriff immer hart und in die Zone: Antippen reicht, Loslassen wird ignoriert
        out.push(this.index === 2 ? { ...c, aim: ZONE } : c);
      }
    }
    if (this.demo || (this.assisted && !this.inRing()) || ((this.assisted || this.autoRun) && !moved)) {
      const s = required(m.guideSpot, 'guideSpot');
      out.push({ type: 'move', playerId: id, ...steer(p, s.x, s.z) });
    }
    if (this.demo) {
      if (jump) out.push({ type: 'jump', playerId: id });
      if (hit && !p.pending) out.push({ type: 'action', playerId: id, phase: 'press', aim: ZONE });
      if (p.pending) {
        // Vorführung beendet: ab jetzt mit Hilfe selbst spielen
        this.misses++;
        this.message = 'Your turn. The ring walk is helped.';
        this.to('retry', 90);
      }
    }
    return out;
  }
}
