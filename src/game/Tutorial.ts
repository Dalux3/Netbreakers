import { required } from '../core/required';
import { BALANCE } from '../data/balance';
import type { TimeScale } from '../core/TimeScale';
import type { Command } from '../sim/Commands';
import { windowScale } from '../sim/Contacts';
import type { Match } from '../sim/Match';
import { solveVelocity } from '../sim/Ball';
import { jumpVelocity, setAnim, steer } from '../sim/Player';
import { startServe } from '../sim/Serve';

/**
 * Ein einziger Ballwechsel: Gegner schlägt auf, annehmen, zustellen, schmettern.
 * spot = Treffpunkt des Balls, flight = Flugzeit dorthin in Sekunden, offset = Startplatz neben dem Ring.
 */
const STEPS = [
  {
    name: 'Receive',
    icon: '🏐',
    kind: 'bump',
    player: 5,
    spot: [-1.6, 1.15, 5.3],
    flight: 1.75,
    offset: [-1.5, 0.3],
  },
  {
    name: 'Set',
    icon: '✋',
    kind: 'set',
    player: 0,
    spot: [0.8, 2.25, 1.6],
    flight: 1.75,
    offset: [-1.3, 0.5],
  },
  {
    name: 'Spike',
    icon: '✊',
    kind: 'spike',
    player: 1,
    spot: [2.65, 3.0, 1.35],
    flight: 1.6,
    offset: [0, 1.5],
  },
] as const;
const SERVER = 6;
/** Übrige Mitspieler stehen neben den Laufwegen und nicht vor der Kamera */
const OTHERS = [
  [2, -3.4, 2.2],
  [3, 3.4, 5.6],
  [4, -4, 7],
] as const;
const TEXT = [
  'The rival serves. {move} into the mint ring, then {action} when told.',
  'Now you are the setter. {move} under the ball, {action} when told.',
  'Now you are the spiker. {move} under the ball. Hold {action} to aim, then hit again to smash.',
];
/** Mit der Maus läuft die Figur selbst, der Spieler achtet nur auf den Moment */
const TEXT_AUTO = [
  'The rival serves. Your player runs to the ball. {action} when told.',
  'Now you are the setter. {action} when told.',
  'Now you are the spiker. Hold {action} to aim, then {action} again to smash.',
];
/** Zielzone des Angriffs im Gegnerfeld */
export const ZONE = { x: -2.4, z: -6 };
const RING = 1.0;
/** So viele Schritte fliegt der Ball weiter, bevor die nächste Karte ihn anhält */
const RELAY = 16;
const MISSES_BEFORE_DEMO = 5;

export interface TutorialView {
  title: string;
  text: string;
  /** Jetzt drücken */
  prompt: 'hit' | 'hold' | null;
  card: boolean;
}

type Phase = 'intro' | 'drill' | 'relay' | 'flight' | 'learned' | 'retry' | 'done';

/** Drei geführte Schritte in einem Ballwechsel. Ein Schritt zählt nur mit richtiger Aktion zur richtigen Zeit. */
export class Tutorial {
  index = 0;
  misses = 0;
  /** Figur läuft ohne Bewegungseingabe selbst in den Ring (Maus) */
  autoRun = false;
  phase: Phase = 'intro';
  prompt: TutorialView['prompt'] = null;
  private wait = 0;
  private message = '';
  /** Ballposition beim letzten Kontakt: Ein neuer Versuch beginnt genau dort */
  private from = [0, 0, 0];
  private tossed = false;
  /** Angriff wird gezielt (halten), bzw. wurde in diesem Versuch gezielt */
  private aiming = false;
  private aimed = false;
  constructor(
    private m: Match,
    private timeScale: TimeScale,
  ) {
    m.practice = m.guided = m.control.fixed = true;
    m.assist = 2.2;
    m.guaranteeSpike = true;
    m.teams[1].name = 'Training Crew';
    m.events.on('contact', (e) => {
      if (this.phase !== 'drill' || e.playerId !== m.control.playerId) return;
      if (e.kind !== STEPS[this.index].kind) return;
      if (this.demo) {
        // Vorführung beendet: ab jetzt mit Hilfe selbst spielen
        this.misses++;
        this.message = 'Your turn. The ring walk is helped.';
        this.to('retry', 90);
      } else if (e.kind === 'spike') this.to('flight', 0);
      else this.learned();
    });
    m.events.on('land', (e) => {
      if (this.phase !== 'flight') return;
      // Links im Gegnerfeld genügt: Die genaue Stelle wählt der Spieler selbst
      if (e.inside && e.x < 0 && e.z < 0) this.learned();
      else this.miss('Almost! Land it on the left half.');
    });
    this.place();
    this.to('intro', 170);
  }

  get lesson() {
    return this.phase === 'done' ? 'done' : STEPS[this.index].name;
  }
  /** Während Karten steht die Simulation still. Nach Annahme und Zuspiel fliegt der Ball sichtbar weiter. */
  get hold() {
    return !['drill', 'relay', 'flight'].includes(this.phase);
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
    const card = this.hold;
    if (this.phase === 'learned')
      return { title: '✔ Point!', text: 'Receive, set, spike. That is a rally.', prompt: null, card };
    if (this.phase === 'relay') return { title: this.message, text: 'Nice!', prompt: null, card };
    if (this.phase === 'retry') return { title: n, text: this.message, prompt: null, card };
    let text: string = (this.autoRun ? TEXT_AUTO : TEXT)[this.index];
    if (this.demo) text = 'Watch once. Then it is your turn.';
    else if (this.prompt === 'hold') text = 'HOLD {action} to aim';
    else if (this.prompt) text = this.aimed ? 'TAP {action} AGAIN: SMASH' : 'TAP {action} NOW';
    else if (this.aiming && this.phase === 'drill') text = 'Aim left with {aim}. Wait for the signal…';
    return { title: n, text, prompt: this.prompt, card };
  }

  private to(phase: Phase, wait: number) {
    this.phase = phase;
    this.wait = wait;
    this.prompt = null;
  }
  private learned() {
    this.misses = 0;
    if (this.index === STEPS.length - 1) return this.to('learned', 120);
    this.message = `✔ ${STEPS[this.index].name}`;
    this.to('relay', RELAY);
  }
  private miss(message: string) {
    this.misses++;
    this.message = message;
    this.to('retry', 75);
  }

  /** Aufstellung vor dem Aufschlag des Gegners */
  private place() {
    const m = this.m;
    m.rules.serverIndex = [0, 0];
    m.rules.serving = 1;
    startServe(m);
    m.phase = 'rally';
    for (const { player, spot, offset } of STEPS)
      Object.assign(m.player(player), { x: spot[0] + offset[0], z: spot[2] + offset[1] });
    for (const [id, x, z] of OTHERS) Object.assign(m.player(id), { x, z });
    this.tossed = false;
    this.select();
  }

  private select() {
    const m = this.m;
    const { player, spot } = STEPS[this.index];
    const old = m.player(m.control.playerId);
    old.moveX = old.moveZ = 0;
    m.control.playerId = player;
    m.guideSpot = { x: spot[0], z: spot[2] };
    m.events.emit('switch', { playerId: player });
  }

  /** Ball fliegt von seiner jetzigen Position zum Treffpunkt des aktuellen Schritts */
  private send() {
    const m = this.m;
    const { spot, flight } = STEPS[this.index];
    m.phase = 'rally';
    m.touches.reset(0);
    if (this.index > 0) m.touches.register(0, 5);
    if (this.index > 1) m.touches.register(0, 0);
    m.lastShot = {
      kind: this.index === 0 ? 'serve' : this.index === 1 ? 'bump' : 'set',
      team: this.index === 0 ? 1 : 0,
      playerId: [SERVER, 5, 0][this.index],
      incoming: null,
    };
    const b = m.ball;
    this.from = [b.x, b.y, b.z];
    m.launch(...solveVelocity(b.x, b.y, b.z, spot[0], spot[1], spot[2], flight));
    m.refresh();
  }

  /** Neuer Versuch ab dem letzten Kontakt, nicht ab dem Aufschlag */
  private again() {
    const m = this.m;
    if (this.index === 0) return this.place();
    const { player, spot, offset } = STEPS[this.index];
    const p = m.player(player);
    Object.assign(p, { x: spot[0] + offset[0], y: 0, z: spot[2] + offset[1], vx: 0, vy: 0, vz: 0 });
    Object.assign(p, { moveX: 0, moveZ: 0, stun: 0, whiff: 0, animLock: 0 });
    setAnim(p, 'idle');
    Object.assign(m.ball, { x: this.from[0], y: this.from[1], z: this.from[2] });
    this.send();
  }

  /** Der Gegner wirft den Ball an und schlägt ihn. Liefert true, solange er noch nicht unterwegs ist. */
  private serving() {
    const m = this.m;
    const server = m.player(SERVER);
    if (this.index > 0 || m.lastShot) return false;
    if (!this.tossed) {
      this.tossed = true;
      setAnim(server, 'serveHold');
      m.launch(0, 5.4, 0.3);
      m.refresh();
    } else if (m.ball.vy < 0 && m.ball.y < 2.6) {
      setAnim(server, 'serve', 24);
      this.send();
      return false;
    }
    return true;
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
    const spot = m.pred.descendTo(STEPS[2].spot[1], 1);
    if (!spot) return false;
    const apex = (jumpVelocity(p.stats, m.abilities.jumpMul(0)) * 60) / BALANCE.ball.gravity;
    const left = m.pred.startTick + spot.i - m.tick;
    return left <= apex + 4 && left >= apex - 10;
  }

  private planAttack() {
    const m = this.m;
    const spot = m.pred.descendTo(STEPS[2].spot[1], 1);
    if (!spot) return;
    const { x, z } = required(m.guideSpot, 'guideSpot');
    const tick = m.pred.startTick + spot.i;
    Object.assign(m.brains[0].plan, { kind: 'attack', primary: m.control.playerId, x, z, tick });
  }

  /** Filtert die Eingaben eines Sim-Schritts. */
  update(input: Command[] = [], aiming = false): Command[] {
    const m = this.m;
    this.aiming = aiming;
    // Die KI plant im Tutorial nicht: Nur der Angriff meldet einen Plan, damit SmashAim zielen kann
    const plan = m.brains[0].plan;
    plan.kind = 'none';
    if (this.phase === 'done') return [];
    if (this.hold) {
      this.timeScale.remove('tutorial');
      if (--this.wait > 0) return [];
      if (this.phase === 'learned') {
        this.to('done', 0);
        return [];
      }
      if (this.phase === 'retry') this.again();
      this.aimed = false;
      this.to('drill', 0);
      return [];
    }
    if (this.phase === 'relay') {
      // Derselbe Ball fliegt weiter zum nächsten Spieler, kurz danach erklärt die Karte dessen Aufgabe
      if (this.wait === RELAY) {
        this.index++;
        this.select();
        this.send();
      }
      if (--this.wait <= 0) this.to('intro', 110);
      return [];
    }
    if (this.serving()) {
      this.timeScale.remove('tutorial');
      return [];
    }
    if (this.phase === 'flight') {
      this.timeScale.set('tutorial', 0.5, 0.5);
      return [];
    }
    if (m.phase !== 'rally') {
      if (this.demo) {
        this.misses++;
        this.again();
      } else if (this.index === 2) this.miss('Hold {action} a little earlier.');
      else this.miss(this.inRing() ? 'Almost! Press when told.' : 'Almost! Move into the ring first ➜');
      return [];
    }
    const id = m.control.playerId;
    const p = m.player(id);
    const hit = this.hitNow(),
      jump = this.jumpNow();
    if (this.index === 2) this.planAttack();
    this.aimed ||= aiming;
    const hold = this.index === 2 && !this.aimed && p.y <= 0;
    this.prompt = this.demo ? null : hit ? 'hit' : hold ? 'hold' : null;
    this.timeScale.set('tutorial', this.prompt === 'hit' ? 0.15 : 0.5, 0.5);
    const out: Command[] = [];
    let moved = false;
    for (const c of this.demo ? [] : input) {
      if (c.type === 'move') {
        moved ||= !!(c.dx || c.dz);
        out.push(c);
      } else if (c.type === 'jump' && this.index === 2 && p.y <= 0) {
        // Beim Zielen springt die Figur selbst: zu frühe Sprünge warten, statt als Fehler zu zählen
        if (!jump && this.aimed) continue;
        if (!jump) return (this.miss(this.inRing() ? 'Jump later.' : 'Move under the ball first ➜'), []);
        out.push(c);
      } else if (c.type === 'action' && c.phase === 'press') {
        if (p.pending) continue;
        if (!hit) {
          this.miss(
            this.index < 2 && !this.inRing()
              ? 'Almost! Move into the ring first ➜'
              : this.index === 2 && p.y <= 0
                ? 'Hold {action}, do not just tap.'
                : 'Too early. Wait for the signal.',
          );
          return [];
        }
        // Gezielt: eigenes Ziel. Sonst und mit Hilfe geht der Angriff in die Zone
        const own = this.aimed && !this.assisted && c.aim;
        out.push(this.index === 2 && !own ? { ...c, aim: ZONE } : c);
      }
    }
    const walk = this.assisted || this.autoRun;
    if (this.demo || aiming || (this.assisted && !this.inRing()) || (walk && !moved)) {
      const s = required(m.guideSpot, 'guideSpot');
      out.push({ type: 'move', playerId: id, ...steer(p, s.x, s.z) });
    }
    if (this.demo) {
      if (jump) out.push({ type: 'jump', playerId: id });
      if (hit && !p.pending) out.push({ type: 'action', playerId: id, phase: 'press', aim: ZONE });
    }
    return out;
  }
}
