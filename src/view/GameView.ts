import * as THREE from 'three';
import type { TimeScale } from '../core/TimeScale';
import type { Match } from '../sim/Match';
import { sideline } from './Sideline';
import { buildArena, type Arena } from './Arena';
import { poseFor } from './Animations';
import { applyPose } from './Pose';
import { BallView, type BallSkin } from './BallView';
import { CameraDirector } from './CameraDirector';
import { CharacterBatch, Rig } from './CharacterRig';
import { CinematicPlayer } from './cinematics/CinematicPlayer';
import { Effects } from './cinematics/fx/Effects';
import { Particles } from './cinematics/fx/Particles';
import { ScreenFX } from './cinematics/fx/ScreenFX';
import { blend, capture, type Frame } from './Frame';
import { Indicators } from './Indicators';
import { juice } from './Juice';
import { looksFor, type Kit } from './Looks';
import { Popups } from './Popups';
import type { Renderer } from './Renderer';

export interface ViewOptions {
  arena: string;
  kits: [Kit, Kit];
  ball: BallSkin;
  /** Debug/Qualität */
  outline: boolean;
  crowd: number;
  reserves?: string[];
  boss?: boolean;
}

const HISTORY = 230;

/** Liest den Sim-Zustand und zeichnet ihn. Verändert die Simulation nie. */
export class GameView {
  readonly director: CameraDirector;
  readonly effects = new Effects();
  readonly particles = new Particles();
  readonly popups = new Popups();
  readonly indicators = new Indicators();
  readonly ball: BallView;
  batch: CharacterBatch;
  readonly arena: Arena;
  readonly cinematics: CinematicPlayer;
  readonly screen: ScreenFX;
  private root = new THREE.Group();
  private history: Frame[] = [];
  private replay: { frames: Frame[]; t: number; done: () => void } | null = null;
  private time = 0;
  private board: () => void;
  entrance = 0;
  private yaw: number[] = [];
  private wasAir: boolean[] = [];
  private squash: number[] = [];

  constructor(
    readonly renderer: Renderer,
    readonly match: Match,
    readonly timeScale: TimeScale,
    opts: ViewOptions,
  ) {
    const colors = opts.kits.map(k => k.primary);
    this.arena = buildArena(opts.arena, opts.crowd, colors);
    this.board = sideline(this.arena.scenery, match, colors, opts.reserves ?? []);
    this.entrance = opts.boss ? 2 : 0;
    match.events.on('ability', () => this.arena.excite(0.9));
    this.batch = new CharacterBatch(looksFor(match, opts.kits).map((l) => new Rig(l)));
    this.batch.outline.visible = opts.outline;
    this.ball = new BallView(opts.ball);
    this.director = new CameraDirector(renderer.camera);
    this.screen = sharedScreen(renderer.canvas);
    this.screen.clear();
    this.root.add(this.arena.group, this.batch.group, this.ball.group, this.indicators.group, this.effects.group, this.particles.mesh);
    renderer.scene.add(this.root);
    renderer.scene.background = this.arena.background;
    const ballPos = new THREE.Vector3();
    this.cinematics = new CinematicPlayer({
      scene: renderer.scene, arena: this.arena, director: this.director, screen: this.screen, effects: this.effects,
      particles: this.particles, trail: this.ball.trail, batch: this.batch, timeScale,
      ball: () => ballPos.set(match.ball.x, match.ball.y, match.ball.z),
    });
    this.history.push(capture(match));
    this.yaw = match.players.map((p) => (p.team === 0 ? Math.PI : 0));
    juice(this);
  }

  /** Nach jedem Sim-Schritt aufrufen */
  capture(): void {
    this.history.push(capture(this.match));
    if (this.history.length > HISTORY) this.history.shift();
  }

  get replaying(): boolean {
    return this.replay !== null;
  }

  startReplay(done: () => void): void {
    if (this.history.length < 90) return done();
    this.cinematics.finish();
    this.replay = { frames: this.history.slice(-170), t: 0, done };
    this.director.mode = 'replay';
    this.screen.letterbox(true);
    this.popups.clear();
  }

  endReplay(mode: CameraDirector['mode']): void {
    const r = this.replay;
    if (!r) return;
    this.replay = null;
    this.director.mode = mode;
    this.screen.letterbox(false);
    this.ball.trail.reset();
    r.done();
  }

  private standard: CameraDirector['mode'] = 'broadcast';
  setCamera(mode: CameraDirector['mode']): void {
    this.standard = mode;
    this.director.mode = mode;
  }

  render(dt: number, alpha: number): void {
    this.time += dt;
    const m = this.match;
    const n = this.history.length;
    let frame = n > 1 ? blend(this.history[n - 2]!, this.history[n - 1]!, alpha) : this.history[0]!;
    if (this.replay) {
      this.replay.t += dt * 60 * 0.65;
      const i = Math.floor(this.replay.t);
      const f = this.replay.frames;
      if (i >= f.length - 1) {
        frame = f[f.length - 1]!;
        this.endReplay(this.standard);
      } else frame = blend(f[i]!, f[i + 1]!, this.replay.t - i);
    }
    const scaled = dt * Math.max(0.15, this.timeScale.value);
    this.updatePlayers(frame, scaled, dt);
    const decoy = m.decoy;
    const progress = Math.min(1, m.ball.age / 45);
    this.ball.update(frame.ball, scaled, this.replay || m.phase !== 'rally' ? [] : (decoy?.ghosts ?? []), progress);
    this.indicators.group.visible = !this.replay && !this.cinematics.busy;
    this.indicators.update(m, frame, this.time);
    this.board();
    this.entrance = Math.max(0, this.entrance - dt);
    this.arena.update(dt, this.time);
    this.cinematics.update(dt);
    this.effects.update(dt);
    this.particles.update(scaled);
    this.screen.update(dt);
    this.director.portraitHero = this.cinematics.heroShot;
    this.director.update(dt, frame.ball);
    this.popups.update(dt, this.renderer.camera);
    this.renderer.render();
  }

  private updatePlayers(frame: Frame, dt: number, realDt: number): void {
    const m = this.match;
    const posing = this.cinematics.posing;
    const solo = this.cinematics.solo;
    // Bei Nahaufnahmen stünde das Netz zwischen Kamera und Gesicht
    this.arena.group.getObjectByName('net')!.visible = !this.cinematics.frontal;
    this.batch.rigs.forEach((rig, i) => {
      const a = frame.actors[i]!;
      const p = m.players[i]!;
      const net = p.team === 0 ? Math.PI : 0;
      const attacking = m.touches.side === p.team && m.touches.count >= 2;
      const posed = posing === i;
      const { pose, face, snap } = poseFor(a, { time: this.time, id: i, blocking: Math.abs(a.z) < 1.4 && !attacking, power: posed ? 1 : 0, style: this.cinematics.pose });
      // die Fähigkeiten-Pose schnappt trotz Zeitlupe sofort ein
      if (this.entrance && p.team === 1) {
        pose.aRx = Math.sin(this.time * 11 + i);
        pose.lL = -pose.aRx * 0.65;
        pose.lR = -pose.lL;
      }
      if (p.id === m.blockerId && a.y > 0 && Math.abs(a.z) < 1.4) pose.aLz = pose.aRz = -m.blockLean * 0.45;
      applyPose(rig, pose, 1 - Math.exp(-(posed ? realDt : dt) * snap));
      rig.setExpression(face);
      let want = Math.atan2(frame.ball.x - a.x, frame.ball.z - a.z);
      // grundsätzlich zum Netz ausgerichtet, zum Ball hin leicht gedreht
      let diff = Math.atan2(Math.sin(want - net), Math.cos(want - net));
      diff = Math.max(-1.1, Math.min(1.1, diff));
      if (a.anim === 'run' && Math.hypot(a.vx, a.vz) > 3.2) diff = Math.atan2(Math.sin(Math.atan2(a.vx, a.vz) - net), Math.cos(Math.atan2(a.vx, a.vz) - net)) * 0.65;
      if (a.anim === 'cheer' && p.team === 0) diff = Math.PI * 0.85;
      want = net + (solo === i ? 0 : diff);
      this.yaw[i]! += Math.atan2(Math.sin(want - this.yaw[i]!), Math.cos(want - this.yaw[i]!)) * Math.min(1, dt * 11);
      const air = a.y > 0.05;
      if (this.wasAir[i] && !air) this.squash[i] = 0.18;
      this.wasAir[i] = air;
      this.squash[i] = Math.max(0, (this.squash[i] ?? 0) - dt);
      // Squash & Stretch
      const stretch = air ? 1 + Math.max(-0.03, Math.min(0.13, a.vy * 0.036)) : 1 - Math.sin((this.squash[i]! / 0.18) * Math.PI) * 0.18;
      const size = p.scale * 0.96;
      rig.root.scale.set((size * (2 - stretch) + size) / 2, size * stretch, (size * (2 - stretch) + size) / 2);
      if (solo >= 0 && solo !== i) rig.root.scale.setScalar(0);
      rig.root.position.set(a.x, a.y, a.z - (p.team ? 6 * (this.entrance / 2) ** 2 : 0));
      rig.root.rotation.y = this.yaw[i]!;
    });
    this.batch.update();
  }

  changePlayer(kits: [Kit, Kit], id: number): void {
    const old = this.batch;
    this.root.remove(old.group);
    const rigs = [...old.rigs];
    rigs[id] = new Rig(looksFor(this.match, kits)[id]!);
    this.batch = new CharacterBatch(rigs);
    this.batch.outline.visible = old.outline.visible;
    this.root.add(this.batch.group);
    this.cinematics.setBatch(this.batch);
    old.group.traverse(o => {
      if (o instanceof THREE.InstancedMesh) o.dispose();
      if (o instanceof THREE.Mesh) {
        if (!o.geometry.userData.shared) o.geometry.dispose();
        o.material.dispose();
      }
    });
  }

  dispose(): void {
    this.cinematics.reset();
    this.screen.clear();
    this.effects.clear();
    this.popups.clear();
    this.renderer.scene.remove(this.root);
    this.root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      const mats = ([] as THREE.Material[]).concat(mesh.material ?? []);
      for (const mat of mats) {
        (mat as THREE.MeshBasicMaterial).map?.dispose();
        mat.dispose();
      }
      if (mesh instanceof THREE.InstancedMesh) mesh.dispose();
      if (mesh.isMesh && !mesh.geometry.userData.shared) mesh.geometry.dispose();
    });
  }
}

let screen: ScreenFX | null = null;
const sharedScreen = (canvas: HTMLCanvasElement): ScreenFX => (screen ??= new ScreenFX(canvas));
