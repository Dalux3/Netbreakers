import * as THREE from 'three';
import { windowScale, qualityFor } from '../sim/Contacts';
import { Prediction } from '../sim/BallPredictor';
import type { Match } from '../sim/Match';
import type { Frame } from './Frame';
import { glow } from './ToonMaterials';

const ring = (
  inner: number,
  outer: number,
  color: string,
  opacity: number,
): THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial> =>
  new THREE.Mesh(
    new THREE.RingGeometry(inner, outer, 36).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

/** Landemarker, Spieler-Ring, Timing-Ring und Zielmarke */
export class Indicators {
  readonly group = new THREE.Group();
  private markers = [
    ring(0.34, 0.46, '#ffffff', 0.9),
    ring(0.34, 0.46, '#c58cff', 0.8),
    ring(0.34, 0.46, '#c58cff', 0.8),
  ];
  private destination = ring(0.28, 0.37, '#7afae0', 0.9);
  private second = ring(0.47, 0.61, '#47ffd0', 1);
  private control = ring(0.56, 0.76, '#ffe14d', 1);
  private arrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.23, 0.42, 4).rotateX(Math.PI),
    new THREE.MeshBasicMaterial({ color: 0xffde64, depthWrite: false }),
  );
  private next = ring(0.59, 0.69, '#4ceaff', 0.94);
  private lane = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 0.16), glow('#44ffff', 0.95));
  private timing = ring(0.93, 1, '#ffffff', 0.95);
  private perfect = ring(0.5, 0.56, '#ffd700', 0.7);
  readonly aim = ring(0.22, 0.3, '#ff5d5d', 0.85);
  /** Gross und pulsierend, solange der Mensch bewusst zielt */
  aiming = false;
  private pred = new Prediction();
  private version = -1;
  private computedAt = 0;

  teamColor(color: string) {
    this.control.material.color.set(color).lerp(new THREE.Color('white'), 0.25);
  }
  constructor() {
    this.group.add(
      this.destination,
      this.second,
      this.next,
      this.lane,
      ...this.markers,
      this.control,
      this.arrow,
      this.timing,
      this.perfect,
      this.aim,
    );
    for (const m of this.group.children) m.renderOrder = 2;
  }

  update(m: Match, f: Frame, time: number): void {
    this.second.visible = m.secondId >= 0;
    const opponent = f.actors[m.secondId];
    if (opponent) this.second.position.set(opponent.x, 0.04, opponent.z);
    const rally = m.phase === 'rally';
    // Marker zeigt, was ein Zuschauer liest: ohne geplante Tricks, mit Täuschung
    if (
      rally &&
      (m.version !== this.version || ((m.ball.kicks.length || m.pull) && m.tick - this.computedAt > 5))
    ) {
      this.version = m.version;
      this.computedAt = m.tick;
      this.pred.compute(m.ball, m.tick, false);
    }
    const left = Math.max(0, (this.pred.startTick + this.pred.n - m.tick) / 60);
    const decoy = m.decoy?.team === 0 ? m.decoy : null;
    const offsets = decoy ? [decoy.x * 0.0, ...(decoy.ghosts.length ? decoy.ghosts : [decoy.x])] : [0];
    const wobble = m.ball.flutter ? Math.sin(time * 13) * 0.45 * Math.min(1, left) : 0;
    this.markers.forEach((mk, i) => {
      const off = offsets[i];
      mk.visible = rally && !m.guided && off !== undefined && left > 0.02;
      if (!mk.visible) return;
      mk.position.set(
        this.pred.landX + off + wobble,
        0.02 + i * 0.002,
        this.pred.landZ + (decoy && !decoy.ghosts.length && i ? decoy.z : 0),
      );
      mk.scale.setScalar((0.75 + Math.min(1.4, left) * 0.7) * (1 + Math.sin(time * 11) * 0.08));
      if (i === 0)
        mk.material.color.set(this.pred.landsIn ? (this.pred.landZ > 0 ? '#ff6b4a' : '#ffffff') : '#8d93a6');
    });

    const human = m.control.human;
    this.control.visible = human;
    this.arrow.visible = human && !m.guided && (rally || m.rules.serving !== 0);
    this.timing.visible = this.perfect.visible = false;
    this.aim.visible = this.aim.visible && human && (rally || m.phase === 'serve');
    this.destination.visible = false;
    if (!human) return;
    const p = m.player(m.control.playerId);
    const a = f.actors[p.id];
    const plan = m.brains[0].plan;
    const block = plan.kind === 'block' && plan.blockers.includes(p.id);
    const tx = block ? plan.blockX : plan.x,
      tz = block ? 0.58 : plan.z;
    if (rally && !p.pending && (block || plan.primary === p.id) && Math.hypot(tx - p.x, tz - p.z) > 0.85) {
      this.destination.visible = true;
      this.destination.position.set(tx, 0.042, tz);
    }
    if (m.guided && m.guideSpot) {
      this.destination.visible = true;
      this.destination.position.set(m.guideSpot.x, 0.04, m.guideSpot.z);
      // Beim Zielen zeigt der Ring das eigene Ziel, sonst die Goldzone
      if (this.aiming) this.aim.scale.setScalar(2.5);
      else if (m.touches.count === 2) {
        this.aim.visible = true;
        this.aim.scale.setScalar(3);
        this.aim.position.set(-2.4, 0.03, -6);
        this.aim.material.color.set('#ffdc32');
      }
    } else {
      this.aim.scale.setScalar(this.aiming ? 2.2 + 0.3 * Math.sin(time * 9) : 1);
    }
    const next = m.control.preview(m);
    this.next.visible = rally && next >= 0 && next !== p.id;
    if (this.next.visible) this.next.position.set(f.actors[next].x, 0.04, f.actors[next].z);
    this.lane.visible = rally && plan.kind === 'block' && plan.blockers.includes(p.id);
    const lean = p.y > 0 ? m.blockLean : Math.abs(p.moveX) > 0.35 ? Math.sign(p.moveX) : 0;
    this.lane.position.set(a.x + lean * 0.45, a.y + 2.28, a.z);
    this.arrow.material.depthTest = false;
    this.arrow.renderOrder = 8;
    this.control.position.set(a.x, 0.03, a.z);
    this.control.rotation.y = time * 2;
    this.arrow.position.set(a.x, a.y + 2.55 + Math.sin(time * 6) * 0.07, a.z);
    const w = p.window;
    if (!w || !rally || p.pending) return;
    const dt = (w.tick - m.tick) / 60;
    if (dt > 1 || dt < -0.2) return;
    this.timing.visible = this.perfect.visible = true;
    const y = a.y + 0.13;
    const q = qualityFor(dt * 1000, windowScale(m, p));
    this.perfect.scale.setScalar(1.35);
    this.timing.material.depthTest = this.perfect.material.depthTest = false;
    this.timing.position.set(a.x, y, a.z);
    this.perfect.position.set(a.x, y, a.z);
    this.timing.scale.setScalar(0.73 + (q === 'perfect' ? 0 : Math.abs(dt) * 2));
    this.timing.material.color.set(q === 'perfect' ? '#ffd700' : q === 'good' ? '#35eaff' : '#ffffff');
  }
}
