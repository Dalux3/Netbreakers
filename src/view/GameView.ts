import { required } from '../core/required';
import * as THREE from 'three';
import { BALANCE } from '../data/balance';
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
import { DURATION, Replay, type Clip, type Impact } from './Replay';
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
  private replay: Replay | null = null;
  private clip: Clip | null = null;
  private impacts: Impact[] = [];
  private liveFov = 42;
  private time = 0;
  private board: (aspect: number, height: number) => void;
  entrance = 0;
  focusId = -1;
  focusTime = 0;
  clutch = false;
  focus(id: number, duration: number, clutch = false): void {
    this.focusId = id;
    this.focusTime = duration;
    this.clutch = clutch;
  }
  private yaw: number[] = [];
  private wasAir: boolean[] = [];
  private squash: number[] = [];

  constructor(
    readonly renderer: Renderer,
    readonly match: Match,
    readonly timeScale: TimeScale,
    opts: ViewOptions,
  ) {
    const colors = opts.kits.map((k) => k.primary);
    this.arena = buildArena(opts.arena, opts.crowd, colors);
    const officials: Rig[] = [];
    this.board = sideline(this.arena.scenery, match, colors, opts.reserves ?? [], officials);
    this.entrance = opts.boss ? 2 : 0;
    match.events.on('ability', () => this.arena.excite(0.9));
    this.batch = new CharacterBatch(
      looksFor(match, opts.kits)
        .map((l) => new Rig(l))
        .concat(officials),
    );
    this.batch.outline.visible = opts.outline;
    this.ball = new BallView(opts.ball);
    this.director = new CameraDirector(renderer.camera);
    this.screen = sharedScreen(renderer.canvas);
    this.screen.clear();
    this.root.add(
      this.arena.group,
      this.batch.group,
      this.ball.group,
      this.indicators.group,
      this.effects.group,
      this.particles.mesh,
    );
    renderer.scene.add(this.root);
    renderer.scene.background = this.arena.background;
    const ballPos = new THREE.Vector3();
    this.cinematics = new CinematicPlayer({
      scene: renderer.scene,
      arena: this.arena,
      director: this.director,
      screen: this.screen,
      effects: this.effects,
      particles: this.particles,
      trail: this.ball.trail,
      batch: this.batch,
      timeScale,
      ball: () => ballPos.set(match.ball.x, match.ball.y, match.ball.z),
    });
    this.history.push(capture(match));
    this.yaw = match.players.map((p) => (p.team === 0 ? Math.PI : 0));
    match.events.on('serveReady', () => {
      this.history = [capture(match)];
      this.clip = null;
      this.impacts = [];
    });
    match.events.on('contact', (e) => {
      if (e.kind === 'spike' || e.kind === 'serve')
        this.impacts[e.team] = {
          ...e,
          tick: match.tick,
          block: false,
          perfect: e.quality === 'perfect' && !e.lob,
        };
    });
    match.events.on('block', (e) => {
      this.impacts[e.team] = { ...e, tick: match.tick, block: true, perfect: e.quality === 'perfect' };
    });
    match.events.on('point', (e) => {
      const hit = this.impacts[e.team];
      if (!hit || e.reason === 'error' || hit.block !== (e.reason === 'block')) return;
      const flight = match.tick - hit.tick;
      const frames = this.history.slice(-flight - 39);
      const index = frames.length - flight;
      if (index < 1 || flight < 1) return;
      frames.push(capture(match));
      this.clip = { frames, hit: index, impact: hit };
    });
    juice(this);
  }

  /** Nach jedem Sim-Schritt aufrufen */
  capture(): void {
    this.history.push(capture(this.match));
    if (this.history.length > HISTORY) this.history.shift();
  }

  get perfectFinish(): boolean {
    return !!this.clip?.impact.perfect;
  }

  get replaying(): boolean {
    return this.replay !== null;
  }

  startReplay(done: () => void): void {
    const clip = this.clip;
    if (!clip || this.director.calm || this.cinematics.mode === 'off') return done();
    this.cinematics.finish();
    this.replay = new Replay(clip.frames, clip.hit, clip.impact, done);
    this.liveFov = this.renderer.camera.fov;
    this.focusId = -1;
    this.ball.clear();
    this.effects.clear();
    this.particles.mesh.visible = false;
    this.screen.clear();
    this.screen.letterbox(true);
    this.popups.clear();
  }

  endReplay(mode: CameraDirector['mode']): void {
    const r = this.replay;
    if (!r) return;
    this.replay = null;
    this.particles.mesh.visible = true;
    this.renderer.camera.fov = this.liveFov;
    this.renderer.camera.updateProjectionMatrix();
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
    if (!this.replay) this.time += dt;
    const m = this.match;
    const n = this.history.length;
    let frame = n > 1 ? blend(this.history[n - 2], this.history[n - 1], alpha) : this.history[0];
    let replayDt = 0;
    const r = this.replay;
    if (r) {
      const previous = r.index;
      r.t += dt;
      if (r.t >= DURATION) this.endReplay(this.standard);
      else {
        frame = r.sample(this.renderer.camera);
        replayDt = (r.index - previous) / 60;
      }
    }
    const scaled = this.replay ? replayDt : dt * Math.max(0.15, this.timeScale.value);
    const d = this.director;
    this.focusTime -= dt;
    if (this.focusTime <= 0 || m.phase === 'serve') this.focusId = -1;
    const live = !this.replay && d.mode !== 'menu' && !this.cinematics.busy;
    d.controlled = live && m.phase === 'rally' && m.control.human ? frame.actors[m.control.playerId] : null;
    d.shoulder =
      live && m.phase === 'serve' && m.rules.serving === 0 && m.control.human && !this.entrance
        ? frame.actors[m.serverId]
        : null;
    d.attacker =
      live && m.phase === 'rally' && m.setPlan?.team === 0 && m.lastShot?.kind === 'set'
        ? (frame.actors[m.setPlan.attackerId] ?? null)
        : null;
    d.spotlight = live && this.focusId >= 0 ? frame.actors[this.focusId] : null;
    if (live && this.entrance > 0.45 && !d.calm) {
      this.focusId = 7;
      const a = frame.actors[7];
      d.spotlight = { ...a, z: a.z - 6 * (this.entrance / 2) ** 2 };
    }
    d.orbit = this.clutch ? (this.focusTime - 0.25) * 3.4 : 0.24 * Math.sin(this.focusTime * 3);
    this.updatePlayers(frame, scaled, dt);
    const decoy = m.decoy;
    const progress = Math.min(1, m.ball.age / 45);
    const b = frame.ball;
    if (
      !m.practice &&
      !d.calm &&
      m.phase === 'rally' &&
      !this.replay &&
      Math.hypot(b.vx, b.vy, b.vz) >= BALANCE.momentum.burnSpeed
    ) {
      this.particles.burst(b.x, b.y, b.z, {
        count: 1,
        color: '#ff8d27',
        life: 0.14,
        size: 0.06,
        speed: 1.5,
        gravity: -3,
      });
    }
    this.ball.update(
      frame.ball,
      scaled,
      this.replay || m.phase !== 'rally' ? [] : (decoy?.ghosts ?? []),
      progress,
    );
    this.indicators.group.visible = !d.spotlight && !this.replay && !this.cinematics.busy;
    this.indicators.update(m, frame, this.time);
    this.board(this.renderer.camera.aspect, this.renderer.canvas.clientHeight);
    this.entrance = Math.max(0, this.entrance - dt);
    this.arena.update(
      dt,
      this.time,
      m.momentum.awake.some((t) => t > 0),
    );
    this.cinematics.update(dt);
    this.effects.update(dt);
    this.particles.update(scaled);
    this.screen.update(dt);
    this.director.portraitHero = this.cinematics.heroShot;
    if (!this.replay) this.director.update(dt, frame.ball);
    // Auch beim Übergang aus einer Nahaufnahme darf das Netz die Linse nicht verdecken.
    const eye = this.renderer.camera.position;
    const nearNet = Math.abs(eye.z) < 2.7 && eye.y < 3.6;
    required(this.arena.group.getObjectByName('net'), "this.arena.group.getObjectByName('net')").visible =
      (!this.replay || this.replay.landing) && !nearNet && !this.cinematics.frontal && !d.spotlight;
    this.popups.update(dt, this.renderer.camera);
    this.renderer.render();
  }

  private updatePlayers(frame: Frame, dt: number, realDt: number): void {
    const m = this.match;
    const posing = this.cinematics.posing;
    const solo = this.cinematics.solo;
    const star = this.director.spotlight ? this.focusId : -1;
    this.batch.rigs.forEach((rig, i) => {
      if (i >= m.players.length) return;
      const a = frame.actors[i];
      const p = m.players[i];
      const net = p.team === 0 ? Math.PI : 0;
      const attacking = frame.attacking === p.team;
      const posed = posing === i;
      const { pose, face, snap } = poseFor(a, {
        time: this.replay ? this.replay.index / 60 : this.time,
        id: i,
        blocking: Math.abs(a.z) < 1.4 && !attacking,
        power: posed ? 1 : 0,
        style: this.cinematics.pose,
      });
      // die Fähigkeiten-Pose schnappt trotz Zeitlupe sofort ein
      if (this.entrance && p.team === 1) {
        pose.aRx = Math.sin(this.time * 11 + i);
        pose.lL = -pose.aRx * 0.65;
        pose.lR = -pose.lL;
      }
      if (p.id === frame.blocker && a.y > 0 && Math.abs(a.z) < 1.4) pose.aLz = pose.aRz = -frame.lean * 0.45;
      if (!posed && a.y <= 0.05 && this.squash[i] > 0) {
        const flex = 0.46 * Math.sin((this.squash[i] / 0.18) * Math.PI);
        pose.y -= 0.24 * flex;
        pose.sL += flex;
        pose.sR += flex;
        pose.lL -= flex * 0.55;
        pose.lR -= flex * 0.55;
        pose.spine += flex * 0.28;
      }
      // Die Armkorrektur der Nahaufnahme darf nicht in der nächsten Pose bleiben.
      rig.joints.armR.rotation.y = rig.joints.armL.rotation.y = 0;
      applyPose(rig, pose, this.replay ? 1 : 1 - Math.exp(-(posed ? realDt : dt) * snap));
      const awake = m.momentum.awake[p.team] > 0;
      const fire = m.momentum.hot(p.team);
      const fallen = star === i && p.team === 1 && m.phase === 'over' && m.rules.sets[0] > m.rules.sets[1];
      if (fallen) {
        const slump = Math.min(1, Math.max(0, (1.8 - this.focusTime) * 1.6));
        rig.joints.spine.rotation.x = 0.12 + 0.45 * slump;
        rig.joints.neck.rotation.x = 0.18 * slump;
        rig.joints.armL.rotation.z = 0.13;
        rig.joints.armR.rotation.z = -0.13;
        rig.joints.body.position.y = 0.97 - 0.22 * slump;
        rig.joints.shinL.rotation.x = slump;
        rig.joints.legL.rotation.x = -slump;
      }
      rig.energy = awake ? 2 : fire ? 1 : 0;
      rig.bounce(a.vy, this.time);
      if (fire && i % 6 === 0) this.arena.excite(0.03);
      if (star === i && a.anim === 'cheer') rig.joints.neck.rotation.x = 0;
      rig.setExpression(
        fallen
          ? this.focusTime > 1.4
            ? 'shocked'
            : 'blank'
          : awake
            ? 'aura'
            : a.anim === 'spike'
              ? 'roar'
              : star === i && p.team === 1
                ? 'grin'
                : a.anim === 'block'
                  ? 'teeth'
                  : a.anim === 'dive'
                    ? 'sweat'
                    : face,
      );
      let want = Math.atan2(frame.ball.x - a.x, frame.ball.z - a.z);
      // grundsätzlich zum Netz ausgerichtet, zum Ball hin leicht gedreht
      let diff = Math.atan2(Math.sin(want - net), Math.cos(want - net));
      diff = Math.max(-1.1, Math.min(1.1, diff));
      if (a.anim === 'run' && Math.hypot(a.vx, a.vz) > 3.2)
        diff =
          Math.atan2(Math.sin(Math.atan2(a.vx, a.vz) - net), Math.cos(Math.atan2(a.vx, a.vz) - net)) * 0.65;
      if (a.anim === 'cheer' && p.team === 0) diff = Math.PI * 0.85;
      want = star === i ? 0 : net + (solo === i || (this.entrance && p.team) ? 0 : diff);
      this.yaw[i] +=
        Math.atan2(Math.sin(want - this.yaw[i]), Math.cos(want - this.yaw[i])) *
        (this.replay ? 1 : Math.min(1, star === i ? realDt * 21 : dt * 11));
      const air = a.y > 0.05;
      if (this.wasAir[i] && !air) this.squash[i] = 0.18;
      this.wasAir[i] = air;
      this.squash[i] = Math.max(0, (this.squash[i] ?? 0) - dt);
      // Squash & Stretch
      const stretch = air
        ? 1 + Math.max(-0.03, Math.min(0.04, a.vy * 0.012))
        : 1 - Math.sin((this.squash[i] / 0.18) * Math.PI) * 0.065;
      const size = p.scale * 0.96;
      rig.root.scale.set(
        (size * (2 - stretch) + size) / 2,
        size * stretch,
        (size * (2 - stretch) + size) / 2,
      );
      if (solo >= 0 && solo !== i) rig.root.scale.setScalar(0);
      if (star >= 0 && i !== star && Math.hypot(a.x - frame.actors[star].x, a.z - frame.actors[star].z) < 3.5)
        rig.root.scale.setScalar(0);
      rig.root.position.set(a.x, a.y, a.z - (p.team ? 6 * (this.entrance / 2) ** 2 : 0));
      rig.root.rotation.y = this.yaw[i];
      if (this.replay) {
        if (this.replay.impact.playerId === i) this.replay.reach(rig, frame.ball);
        else if (this.replay.occludes(this.renderer.camera, i, new THREE.Vector3(a.x, a.y + 1.4, a.z)))
          rig.root.scale.setScalar(0);
      }
    });
    this.batch.update();
  }

  projectFloor(x: number, z: number) {
    const v = new THREE.Vector3(x, 0.2, z).project(this.renderer.camera);
    return { x: ((v.x + 1) * innerWidth) / 2, y: ((1 - v.y) * innerHeight) / 2 };
  }

  changePlayer(kits: [Kit, Kit], id: number): void {
    const old = this.batch;
    this.root.remove(old.group);
    const rigs = [...old.rigs];
    rigs[id] = new Rig(looksFor(this.match, kits)[id]);
    this.batch = new CharacterBatch(rigs);
    this.batch.outline.visible = old.outline.visible;
    this.root.add(this.batch.group);
    this.cinematics.setBatch(this.batch);
    old.group.traverse((o) => {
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
