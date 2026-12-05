import * as THREE from 'three';
import { Prediction } from '../sim/BallPredictor';
import type { Match } from '../sim/Match';
import type { Frame } from './Frame';
import { glow } from './ToonMaterials';

const ring = (inner: number, outer: number, color: string, opacity: number): THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial> =>
  new THREE.Mesh(
    new THREE.RingGeometry(inner, outer, 36).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }),
  );

/** Landemarker, Spieler-Ring, Timing-Ring und Zielmarke */
export class Indicators {
  readonly group = new THREE.Group();
  private markers = [ring(0.34, 0.46, '#ffffff', 0.9), ring(0.34, 0.46, '#c58cff', 0.8), ring(0.34, 0.46, '#c58cff', 0.8)];
  private control = ring(0.46, 0.6, '#ffe14d', 0.95);
  private arrow = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.32, 4).rotateX(Math.PI), glow('#ffe14d', 0.95));
  private timing = ring(0.93, 1, '#ffffff', 0.95);
  private perfect = ring(0.5, 0.56, '#ffd700', 0.7);
  readonly aim = ring(0.22, 0.3, '#ff5d5d', 0.85);
  private pred = new Prediction();
  private version = -1;
  private computedAt = 0;
  showAim = false;

  constructor() {
    this.group.add(...this.markers, this.control, this.arrow, this.timing, this.perfect, this.aim);
    for (const m of this.group.children) m.renderOrder = 2;
  }

  update(m: Match, f: Frame, time: number): void {
    const rally = m.phase === 'rally';
    // Marker zeigt, was ein Zuschauer liest: ohne geplante Tricks, mit Täuschung
    if (rally && (m.version !== this.version || ((m.ball.kicks.length || m.pull) && m.tick - this.computedAt > 5))) {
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
      mk.visible = rally && off !== undefined && left > 0.02;
      if (!mk.visible) return;
      mk.position.set(this.pred.landX + off! + wobble, 0.02 + i * 0.002, this.pred.landZ + (decoy && !decoy.ghosts.length && i ? decoy.z : 0));
      mk.scale.setScalar((0.75 + Math.min(1.4, left) * 0.7) * (1 + Math.sin(time * 11) * 0.08));
      if (i === 0) mk.material.color.set(this.pred.landsIn ? (this.pred.landZ > 0 ? '#ff6b4a' : '#ffffff') : '#8d93a6');
    });

    const human = m.control.human;
    this.control.visible = this.arrow.visible = human;
    this.timing.visible = this.perfect.visible = false;
    this.aim.visible = this.aim.visible && this.showAim && human;
    if (!human) return;
    const p = m.player(m.control.playerId);
    const a = f.actors[p.id]!;
    this.control.position.set(a.x, 0.03, a.z);
    this.control.rotation.y = time * 2;
    this.arrow.position.set(a.x, a.y + 2.55 + Math.sin(time * 6) * 0.07, a.z);
    const w = p.window;
    if (!w || !rally || p.pending) return;
    const dt = (w.tick - m.tick) / 60;
    if (dt > 1 || dt < -0.2) return;
    this.timing.visible = this.perfect.visible = true;
    const y = w.kind === 'spike' ? a.y + 0.1 : 0.05;
    this.timing.position.set(a.x, y, a.z);
    this.perfect.position.set(a.x, y, a.z);
    this.timing.scale.setScalar(0.53 + Math.max(0, dt) * 1.9);
    this.timing.material.color.set(Math.abs(dt) <= 0.05 * m.assist ? '#ffd700' : Math.abs(dt) <= 0.12 * m.assist ? '#7dff7a' : '#ffffff');
  }
}
