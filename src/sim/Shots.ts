import { serveDepth, serveWindow } from './Serve';
import { BALANCE } from '../data/balance';
import { type Kick, solveVelocity, stepBall, copyBall, createBall } from './Ball';
import { scorePoint } from './Scoring';
import { setupQuality, teamTouches } from './Contacts';
import { SET_SPOTS, toWorld } from './Formation';
import type { Match } from './Match';
import { other, sign, type TeamId } from './Rules';
import { setAnim } from './Player';
import type { ContactKind, PendingContact, Player, Point2, Quality, SetOption } from './types';

const B = BALANCE.ball;
const NET = BALANCE.court.netH;

/** Beschreibung eines Abschlags; Fähigkeiten verändern diese Werte */
export interface Shot {
  kind: ContactKind;
  quality: Quality;
  tx: number;
  ty: number;
  tz: number;
  /** Bogen mit Scheitelhöhe ... */
  apex: number;
  /** ... oder flacher Schlag mit Tempo (apex = 0) */
  speed: number;
  pressure?: boolean;
  /** false: Ball darf im Netz hängen bleiben */
  clearNet: boolean;
  lob: boolean;
  spinY: number;
  spinX: number;
  flutter: number;
  hover: number;
  kicks: Kick[];
}

const shot = (kind: ContactKind, quality: Quality, tx: number, ty: number, tz: number): Shot => ({
  kind,
  quality,
  tx,
  ty,
  tz,
  apex: 0,
  speed: 0,
  clearNet: true,
  lob: false,
  spinY: 0,
  spinX: 0,
  flutter: 0,
  hover: 0,
  kicks: [],
});

const scratch = createBall();

/** Berechnet die Startgeschwindigkeit und schlägt den Ball ab */
export function fire(m: Match, s: Shot): void {
  const b = m.ball;
  let tx = s.tx;
  let tz = s.tz;
  const solve = (): [number, number, number] => {
    if (s.apex > 0) {
      const up = Math.sqrt((2 * Math.max(0.05, s.apex - b.y)) / B.gravity);
      const down = Math.sqrt((2 * Math.max(0.05, s.apex - s.ty)) / B.gravity);
      return solveVelocity(b.x, b.y, b.z, tx, s.ty, tz, up + down);
    }
    let t = Math.max(0.12, Math.hypot(tx - b.x, s.ty - b.y, tz - b.z) / s.speed);
    for (let i = 0; i < 24; i++) {
      const v = solveVelocity(b.x, b.y, b.z, tx, s.ty, tz, t);
      if (!s.clearNet) return v;
      const clearance = NET + B.radius + (s.pressure ? 0.055 : 0.1);
      if (netHeightOf(b.y, b.z, v) > clearance) {
        if (!s.pressure || !i) return v;
        // Die groben Zeitschritte können den Tempobonus überkompensieren.
        // Zwischen der letzten zu flachen und der ersten sicheren Bahn suchen.
        let low = t / 1.09;
        for (let pass = 0; pass < 9; pass++) {
          const mid = (low + t) / 2;
          if (netHeightOf(b.y, b.z, solveVelocity(b.x, b.y, b.z, tx, s.ty, tz, mid)) > clearance) t = mid;
          else low = mid;
        }
        return solveVelocity(b.x, b.y, b.z, tx, s.ty, tz, t);
      }
      t *= 1.09;
    }
    return solveVelocity(b.x, b.y, b.z, tx, s.ty, tz, t);
  };
  let v = solve();
  if (s.spinY || s.spinX) {
    // Spin verschiebt die Landung: Ziel in zwei Durchgängen nachkorrigieren
    for (let pass = 0; pass < 2; pass++) {
      copyBall(b, scratch);
      Object.assign(scratch, {
        vx: v[0],
        vy: v[1],
        vz: v[2],
        sx: s.spinX,
        sy: s.spinY,
        sz: 0,
        age: 0,
        kicks: [],
        flutter: 0,
        hover: 0,
      });
      for (let i = 0; i < 300 && stepBall(scratch) !== 'floor'; i++);
      tx += (s.tx - scratch.x) * 0.9;
      tz += (s.tz - scratch.z) * 0.9;
      v = solve();
    }
  }
  m.launch(...v);
  b.sx = s.spinX;
  b.sy = s.spinY;
  b.flutter = s.flutter;
  b.hover = s.hover;
  b.kicks = s.kicks;
}

/** Ballhöhe beim Überqueren der Netzebene (99 = überquert nicht) */
function netHeightOf(y: number, z: number, v: [number, number, number]): number {
  const arg = 1 + (z * B.drag) / v[2];
  if (z * v[2] >= 0 || arg <= 0) return 99;
  const t = -Math.log(arg) / B.drag;
  return y + ((v[1] + B.gravity / B.drag) * (1 - Math.exp(-B.drag * t))) / B.drag - (B.gravity * t) / B.drag;
}

function scatter(m: Match, s: Shot, radius: number): void {
  s.tx += m.rng.gauss() * radius * 0.65;
  s.tz += m.rng.gauss() * radius * 0.65;
}

const statFactor = (v: number): number => 1.55 - v / 22;

/** Ablauf eines Ballkontakts: Zählung, Fähigkeiten, Abschlag, Ereignisse */
export function performContact(
  m: Match,
  p: Player,
  pc: PendingContact,
  quality: Quality,
  lob: boolean,
): void {
  const before = teamTouches(m, p);
  // Auch direkte Kontakte ausserhalb der Eingabefenster müssen gültig sein.
  if (m.lastShot?.kind === 'serve' && m.lastShot.team === p.team)
    return scorePoint(m, other(p.team), 'error', 'SERVICE FAULT');
  const fault = m.touches.register(p.team, p.id);
  if (fault)
    return scorePoint(m, other(p.team), 'error', fault === 'double' ? 'DOUBLE CONTACT' : 'FOUR HITS');
  const incoming = m.lastShot && m.lastShot.team !== p.team ? m.lastShot.kind : null;
  if (m.abilities.isAwakened(p.team)) quality = 'perfect';
  if (pc.kind === 'spike' && m.nextPerfect[p.team]) quality = 'perfect';
  if (pc.kind === 'bump') quality = m.abilities.receiveFloor(p.team, quality);

  let s: Shot;
  let shanked = false;
  if (pc.kind === 'spike') {
    s = spikeShot(m, p, pc.aim, quality, lob);
    if (pc.power && !lob) s.speed *= BALANCE.spike.powerJump;
  } else if (pc.kind === 'set') s = setShot(m, p, pc.aim, quality);
  else ({ s, shanked } = bumpShot(m, p, pc.aim, quality, before, incoming));

  m.liberoSet = p.id === m.libero && pc.kind === 'set' && Math.abs(p.z) <= 3;
  // Am äusseren Zielrand bewusst über die Hände ins Aus spielen.
  m.toolSide =
    m.isHuman(p) && pc.kind === 'spike' && !lob && pc.aim && Math.abs(pc.aim.x) >= BALANCE.tactics.edge
      ? Math.sign(pc.aim.x)
      : 0;
  m.lastShot = { team: p.team, kind: s.kind, playerId: p.id, incoming, quality };
  m.attack = null;
  m.decoy = m.pull = null;
  if (incoming) m.blockDelay[p.team] = 0;
  if (pc.kind === 'spike') {
    m.nextPerfect[p.team] = false;
    p.swing = lob ? 0.28 : quality === 'ok' ? 0.64 : quality === 'perfect' ? 1.12 : 0.9;
  }
  finishContact(m, p, s, shanked);
  setAnim(
    p,
    p.anim === 'dive' ? 'dive' : s.kind === 'spike' ? 'spike' : s.kind === 'set' ? 'set' : 'bump',
    22,
  );
}

/** Gemeinsamer Teil für alle Abschläge (auch Aufschlag) */
function finishContact(m: Match, p: Player, s: Shot, shanked: boolean): void {
  const team = p.team;
  const chain = m.combo[team];
  m.combo[other(team)] = 0;
  m.combo[team] =
    s.quality !== 'perfect'
      ? 0
      : s.kind === 'bump'
        ? 1
        : s.kind === 'set' && chain === 1
          ? 2
          : s.kind === 'spike' && chain === 2
            ? 3
            : 0;
  if (s.kind === 'spike' && !s.lob) {
    if (m.combo[team] === 3) s.speed *= 1.1;
    if (!team && m.plan === 1) {
      s.pressure = true;
      s.speed *= 1.1;
      if (s.quality === 'ok') s.tz -= 1.15;
    }
    if (!team && m.plan === 2) s.speed *= 0.91;
    if (m.isHuman(p) && s.quality === 'perfect') {
      s.spinX = sign(team) * 5;
      s.spinY = (p.leftHand ? -1 : 1) * 0.8;
    }
  }
  if (!team && s.kind === 'serve' && m.plan === 5) {
    s.pressure = true;
    s.speed *= 1.12;
    if (s.quality !== 'perfect') s.tz -= s.quality === 'ok' ? 1.8 : 0.65;
  }
  if (m.beach && m.breeze && s.kind !== 'bump') s.tx += m.breeze * (s.apex ? 0.52 : 0.24);
  if (!shanked) m.abilities.onContact(p, s);
  fire(m, s);
  m.rallyContacts++;
  const rec = m.teams[p.team].record;
  if (s.quality === 'perfect') {
    rec.perfects++;
    m.abilities.gainSpirit(p.team, BALANCE.spirit.perfect);
  }
  m.refresh();
  m.events.emit('contact', {
    playerId: p.id,
    team: p.team,
    kind: s.kind,
    quality: s.quality,
    x: m.ball.x,
    y: m.ball.y,
    z: m.ball.z,
    speed: Math.hypot(m.ball.vx, m.ball.vy, m.ball.vz),
    lob: s.lob,
  });
  if (s.kind === 'serve' || s.kind === 'spike') m.abilities.afterAttack(other(p.team));
}

function bumpShot(
  m: Match,
  p: Player,
  aim: Point2 | null,
  q: Quality,
  before: number,
  incoming: ContactKind | null,
): { s: Shot; shanked: boolean } {
  const stats = p.stats;
  const b = m.ball;
  const speed = Math.hypot(b.vx, b.vy, b.vz);
  const hard = incoming === 'serve' || incoming === 'spike' || incoming === 'block';
  let extra = 0;
  let shanked = false;

  if (m.attack && m.attack.team !== p.team) {
    if (m.abilities.defend(p, q)) q = q === 'ok' ? 'good' : q;
    else shanked = true;
    m.blast(b.x, b.z, shanked ? -1 : p.id);
  } else if (hard && !m.abilities.isAwakened(p.team)) {
    const R = BALANCE.receive;
    const tired = Math.max(0, m.rallyContacts - BALANCE.fatigue.after) * BALANCE.fatigue.perContact;
    const excess = speed + tired - (R.threshold + stats.reception * R.perReception + R.qual[q]);
    if (excess > 0) {
      extra = excess * R.shank;
      shanked = m.rng.chance((excess - 2.5) / 7);
    }
  }

  let s: Shot;
  if (before >= 2) {
    // Dritte Berührung: Ball rüberspielen
    const t = aim ?? toWorld(other(p.team), m.rng.range(-3, 3), m.rng.range(4.5, 7.5));
    s = shot('bump', q, t.x, B.radius, t.z);
    s.apex = 4.4;
  } else {
    const t = before === 0 ? toWorld(p.team, 0.8, 1.15) : toWorld(p.team, -3.1, 1.4);
    s = shot('bump', q, t.x, before === 0 ? 2.2 : 2.8, t.z);
    s.apex = before === 0 ? m.rng.range(4.4, 5.2) : 4.6;
  }
  scatter(m, s, BALANCE.error.bump[q] * statFactor(stats.reception) + extra);
  if (shanked) {
    // Ball springt unkontrolliert weg
    const side = sign(p.team);
    s.tx = b.x + m.rng.range(-7, 7);
    s.tz = side * m.rng.range(-1, 12);
    s.ty = B.radius;
    s.apex = Math.max(b.y + 0.5, m.rng.range(2, 4.5));
  } else if (before < 2) s.clearNet = false;
  return { s, shanked };
}

function setShot(m: Match, p: Player, aim: Point2 | null, q: Quality): Shot {
  const choice = m.brains[p.team].chooseSet(p, aim ? optionFromAim(p.team, aim) : null);
  const spot = SET_SPOTS[choice.option];
  const t = toWorld(p.team, spot.lx * (m.beach ? 0.58 : 1), spot.depth);
  const s = shot('set', q, t.x, 2.95, t.z);
  s.apex = spot.apex - (!p.team && m.plan === 3 ? 0.36 : 0);
  s.clearNet = false;
  scatter(m, s, BALANCE.error.set[q] * statFactor(p.stats.setting));
  s.tz = sign(p.team) * Math.max(0.45, s.tz * sign(p.team));
  m.setPlan = { team: p.team, option: choice.option, attackerId: choice.attackerId };
  return s;
}

export function optionFromAim(team: TeamId, aim: Point2): SetOption {
  const lx = aim.x * sign(team);
  if (Math.abs(aim.z) > 6.5 && Math.abs(lx) < 2.5) return 'back';
  return lx < -1.4 ? 'left' : lx > 1.4 ? 'right' : 'quick';
}

function spikeShot(m: Match, p: Player, aim: Point2 | null, q: Quality, lob: boolean): Shot {
  const stats = p.stats;
  const opp = other(p.team);
  let t = aim ?? m.brains[p.team].pickAttack(p);
  if (lob) t = toWorld(opp, (aim ? aim.x : m.rng.range(-3, 3)) * sign(opp), m.rng.range(2.2, 3.4));
  const s = shot('spike', q, t.x, B.radius, t.z);
  const high = m.ball.y > NET + 0.2;
  s.speed =
    (BALANCE.spike.base + stats.power * BALANCE.spike.perPower) * BALANCE.spike.qual[q] * (high ? 1 : 0.75);
  const setup = setupQuality(m, p);
  if (!lob) {
    const depth = Math.abs(t.z);
    const limit = m.beach ? 8 : 9;
    const height = Math.max(0, Math.min(1, (m.ball.y - NET - B.radius) / 0.68));
    const angle = q === 'perfect' ? 0.42 : q === 'good' ? 0.12 : 0;
    // Ein hoher Treffpunkt nahe am Netz erlaubt den steilen Abschluss.
    // Bei tiefem Kontakt oder langem Anlauf aus dem Hinterfeld bleibt der Ball länger.
    const steep = (angle * height) / Math.max(1, Math.abs(m.ball.z));
    const carry = q === 'ok' ? Math.max(0, limit - 0.7 - depth) * 0.52 : 0;
    s.tz = sign(opp) * (depth - Math.max(0, depth - 1.6) * steep + carry);
    s.speed *= setup === 'perfect' ? 1.12 : setup === 'ok' ? 0.89 : 1;
  }
  if (m.momentum.awake[p.team]) s.speed *= BALANCE.momentum.spike;
  if (m.abilities.isAwakened(p.team)) s.speed *= 1.5;
  scatter(
    m,
    s,
    BALANCE.error.spike[q] *
      (p.trait === 'Sniper' ? 0.72 : 1) *
      statFactor(stats.power) *
      (!lob && setup === 'perfect' ? 0.8 : 1),
  );
  if (lob) {
    s.lob = true;
    s.apex = Math.max(NET + 1.25, m.ball.y + 0.3);
  } else if (q === 'ok' && m.rng.chance(BALANCE.spike.netFaultOk)) {
    s.clearNet = false;
    s.tz *= 0.5;
  }
  return s;
}

export function serveShot(
  m: Match,
  p: Player,
  power: number,
  jumped: boolean,
  aim: Point2,
  float = false,
): void {
  const S = BALANCE.serve;
  const stats = p.stats;
  const off = Math.abs(power - S.sweet);
  let q: Quality = off <= (m.isHuman(p) ? serveWindow(m) : 0.05) ? 'perfect' : off <= 0.13 ? 'good' : 'ok';
  if (m.abilities.isAwakened(p.team)) q = 'perfect';
  const opp = other(p.team);
  const side = sign(opp);
  const s = shot('serve', q, aim.x, B.radius, aim.z);
  s.speed = S.base + S.bonus[q] + (jumped ? S.jumpBonus : 0) + stats.serve * 0.15;
  m.ball.y = 2.35 + (jumped ? p.y : 0) + (q === 'perfect' ? 0.28 : 0);
  scatter(m, s, { perfect: 0.25, good: 0.65, ok: 1.25 }[q] * (jumped ? 1.5 : 1) * statFactor(stats.serve));
  if (m.serveChallenge && m.isHuman(p)) {
    // Länger gehalten = weiter und härter: zu kurz bleibt im Netz, zu lang fliegt ins Aus
    s.tz += side * serveDepth(m, power) - aim.z;
    s.speed += (power - S.sweet) * S.perPower + (q === 'perfect' ? 1.5 : 0);
    if (power < S.short) {
      s.clearNet = false;
      // Mitten ins Netzband, nicht darunter durch
      s.tz = side * 0.15;
      s.ty = NET - 0.45;
      s.speed = 9 + power * 6;
    }
  } else {
    if (power > 0.86) s.tz += side * (power - 0.86) * 30;
    if (power < 0.55 && !m.abilities.isAwakened(p.team)) {
      s.clearNet = false;
      s.tz -= side * (0.55 - power) * 14;
    }
  }
  if (float) {
    s.flutter = S.float;
    s.speed *= 0.92;
  }
  m.touches.register(p.team, p.id);
  // Nach dem Aufschlag darf der Gegner dreimal spielen
  m.lastShot = { team: p.team, kind: 'serve', playerId: p.id, incoming: null };
  finishContact(m, p, s, false);
}
