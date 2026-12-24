import { surface } from './Surface';
import { required } from '../core/required';
import * as THREE from 'three';
import { BALANCE } from '../data/balance';
import { audio } from '../audio/AudioManager';
import type { TimeScale } from '../core/TimeScale';
import type { Match } from '../sim/Match';
import { sideline } from './Sideline';
import { buildArena, type Arena } from './Arena';
import { PlayerAnimation } from './PlayerAnimation';

import { BallView, type BallSkin } from './BallView';
import { CameraDirector } from './CameraDirector';
import { CharacterBatch, Rig, type Look } from './CharacterRig';
import { CinematicPlayer } from './cinematics/CinematicPlayer';
import { Effects } from './cinematics/fx/Effects';
import { Particles } from './cinematics/fx/Particles';
import { ScreenFX } from './cinematics/fx/ScreenFX';
import { blend, capture, type Frame } from './Frame';
import { Indicators } from './Indicators';
import { juice } from './Juice';
import { eyeGlint, impactStar } from './cinematics/fx/AuraFX';
import { looksFor, type Kit } from './Looks';
import { Popups } from './Popups';
import { CONTACT, DURATION, FOCUS, Replay, type Clip, type Impact } from './Replay';
import type { Renderer } from './Renderer';

export interface ViewOptions {
  arena: string;
  beachStage?: number;
  kits: [Kit, Kit];
  ball: BallSkin;
  /** Debug/Qualität */
  outline: boolean;
  crowd: number;
  reserves?: string[];
  boss?: boolean;
}

const HISTORY = 270;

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
  private surface: ReturnType<typeof surface>;
  private replay: Replay | null = null;
  readonly highlights: { rating: number; clip: Clip; label: string }[] = [];
  private snapshots = new WeakMap<Clip, Look[]>();
  private restoreLooks?: Look[];
  private clip: Clip | null = null;
  private impacts: Impact[] = [];
  private liveFov = 42;
  private time = 0;
  private board: ReturnType<typeof sideline>;
  intro = 0;
  entrance = 0;
  faceTime = 0;
  focusId = -1;
  focusTime = 0;
  clutch = false;
  focus(id: number, duration: number, clutch = false): void {
    this.focusId = id;
    this.focusTime = duration;
    this.clutch = clutch;
  }
  private readonly players: PlayerAnimation;
  constructor(
    readonly renderer: Renderer,
    readonly match: Match,
    readonly timeScale: TimeScale,
    opts: ViewOptions,
  ) {
    const colors = opts.kits.map((k) => k.primary);
    this.arena = buildArena(opts.arena, opts.crowd, colors, opts.beachStage);
    this.indicators.teamColor(colors[0]);
    match.events.on('switch', () => (this.director.nudge = 1));
    const officials: Rig[] = [];
    this.board = sideline(this.arena.scenery, match, colors, opts.reserves ?? [], officials);
    this.surface = surface(match, this.arena.group, this.particles);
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
    this.players = new PlayerAnimation(this);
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
      const frames = this.history.slice(-flight - 91);
      const index = frames.length - flight;
      if (index < 1 || flight < 1) return;
      frames.push(capture(match));
      this.clip = { frames, hit: index, impact: hit };
      this.snapshots.set(
        this.clip,
        this.batch.rigs.map((r) => r.look),
      );
      const rating = e.contacts + Number(hit.perfect) * 4 + Number(hit.block) * 3;
      this.highlights.push({
        rating,
        clip: this.clip,
        label:
          match.player(hit.playerId).name + ' · ' + e.reason.toUpperCase() + ' · ' + e.contacts + ' touches',
      });
      this.highlights.sort((a, b) => b.rating - a.rating);
      this.highlights.length = Math.min(3, this.highlights.length);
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

  startReplay(done: () => void, clip = this.clip): void {
    if (!clip || this.director.calm || this.cinematics.mode === 'off') return done();
    this.cinematics.finish();
    const saved = this.snapshots.get(clip);
    if (saved && saved.some((look, i) => this.batch.rigs[i].look !== look)) {
      this.restoreLooks = this.batch.rigs.map((r) => r.look);
      this.swapLooks(saved);
    }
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

  /** Anime-Moment: Fokuslinien und Aura vor dem Kontakt, danach die Entladung */
  private replayMoment(r: Replay, before: number): void {
    const passed = (t: number): boolean => before < t && r.t >= t;
    const { playerId, team, block } = r.impact;
    const color =
      this.cinematics.teamAura && !team ? this.cinematics.teamAura : block ? '#6fd6ff' : '#ffab2e';
    if (passed(FOCUS[0])) {
      const life = FOCUS[1] - FOCUS[0];
      const rig = this.batch.rigs[playerId];
      this.effects.aura(() => rig.root.position, color, life, 0.9, 0.7, 0.3);
      this.screen.darken(life);
      this.screen.speedLines('#ffffff', life);
      this.screen.flash('#ffffff', 0.05);
      audio.play('arm');
    }
    const glint = FOCUS[0] + 0.45;
    if (passed(glint)) {
      eyeGlint(this.effects, this.batch.rigs[playerId].face, color, FOCUS[1] - glint);
      audio.play('perfect', 0.7);
    }
    if (passed(CONTACT)) {
      const { ball } = r.frames[r.hit];
      impactStar(this.effects, ball, color, 1.7);
      this.effects.shockwave(ball.x, ball.z, color, 2, 0.5, ball.y);
      this.screen.impactFrame('invert', 0.12);
      this.screen.flash('#ffffff', 0.05);
      this.screen.speedLines(color, 0.4);
      audio.play(block ? 'block' : 'spike', 0.8);
    }
  }

  endReplay(mode: CameraDirector['mode']): void {
    const r = this.replay;
    if (!r) return;
    this.replay = null;
    this.particles.mesh.visible = true;
    this.renderer.camera.fov = this.liveFov;
    this.renderer.camera.updateProjectionMatrix();
    this.director.mode = mode;
    this.screen.clear();
    this.effects.clear();
    this.ball.trail.reset();
    if (this.restoreLooks) {
      this.swapLooks(this.restoreLooks);
      this.restoreLooks = undefined;
    }
    r.done();
  }

  private standard: CameraDirector['mode'] = 'broadcast';
  setCamera(mode: CameraDirector['mode']): void {
    this.standard = mode;
    this.director.mode = mode;
  }

  render(dt: number, alpha: number): void {
    if (this.faceTime > 0 && (this.faceTime -= dt) <= 0) this.director.release();
    if (!this.replay) this.time += dt;
    const m = this.match;
    const n = this.history.length;
    let frame = n > 1 ? blend(this.history[n - 2], this.history[n - 1], alpha) : this.history[0];
    let replayDt = 0;
    const r = this.replay;
    if (r) {
      const previous = r.index;
      const before = r.t;
      r.t += dt;
      this.replayMoment(r, before);
      if (r.t >= DURATION) this.endReplay(this.standard);
      else {
        frame = r.sample(this.renderer.camera);
        replayDt = (r.index - previous) / 60;
      }
    }
    if (this.intro > 0) {
      const a =
        frame.actors[
          Math.max(
            0,
            m.players.findIndex((p) => p.name === 'Ren'),
          )
        ];
      const u = Math.min(1, this.intro / 5);
      frame = {
        ...frame,
        ball: { x: a.x - 3 * (1 - u) ** 2, y: 0.11, z: a.z - 0.44, vx: 1.2 * (1 - u), vy: 0, vz: 0 },
      };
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
      this.focusId = this.entrance > 1.3 ? m.hero : 7;
      const a = frame.actors[this.focusId];
      d.spotlight = { ...a, z: a.z + (this.focusId === 7 ? -1 : 1) * 6 * (this.entrance / 2) ** 2 };
    }
    d.orbit = this.clutch ? (this.focusTime - 0.25) * 3.4 : 0.24 * Math.sin(this.focusTime * 3);
    this.surface(dt, this.director.calm || !!this.replay);
    this.players.update(frame, scaled, dt, this.time, this.replay);
    if (this.replay?.focused)
      this.replay.closeUp(this.renderer.camera, this.batch.rigs[this.replay.impact.playerId]);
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
    this.ball.group.visible = d.mode !== 'menu';
    this.ball.update(
      frame.ball,
      scaled,
      this.replay || m.phase !== 'rally' ? [] : (decoy?.ghosts ?? []),
      progress,
    );
    this.indicators.group.visible = live && !d.spotlight && !this.replay && !this.cinematics.busy;
    this.indicators.update(m, frame, this.time);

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
    if (this.intro > 0) {
      const cam = this.renderer.camera;
      const u = Math.min(1, this.intro / 6);
      cam.position.set(b.x + 0.8, 0.34 + u * 0.83, b.z - 3.9);
      cam.lookAt(b.x, 0.25 + u, b.z);
      cam.updateMatrixWorld();
      this.indicators.group.visible = false;
    }
    // Auch beim Übergang aus einer Nahaufnahme darf das Netz die Linse nicht verdecken.
    const eye = this.renderer.camera.position;
    const nearNet = Math.abs(eye.z) < 2.7 && eye.y < 3.6;
    required(this.arena.group.getObjectByName('net'), "this.arena.group.getObjectByName('net')").visible =
      this.replay
        ? // In der Wiederholung gehört das Netz ins Bild, ausser die Linse steckt darin
          Math.abs(eye.z) > 0.3 || eye.y > 2.7
        : !nearNet && !this.cinematics.frontal && !d.spotlight;
    this.popups.update(dt, this.renderer.camera);
    this.renderer.camera.updateMatrixWorld();
    this.board(
      this.renderer.camera.aspect,
      d.mode === 'menu' ? 0 : this.renderer.canvas.clientHeight,
      this.renderer.camera,
    );
    this.renderer.render();
  }

  projectFloor(x: number, z: number, y = 0.2) {
    const v = new THREE.Vector3(x, y, z).project(this.renderer.camera);
    return { x: ((v.x + 1) * innerWidth) / 2, y: ((1 - v.y) * innerHeight) / 2 };
  }

  changePlayer(kits: [Kit, Kit], id: number): void {
    const looks = this.batch.rigs.map((r) => r.look);
    looks[id] = looksFor(this.match, kits)[id];
    this.swapLooks(looks);
  }
  private swapLooks(looks: Look[]) {
    const old = this.batch;
    this.root.remove(old.group);
    const rigs = old.rigs.map((r, i) => (r.look === looks[i] ? r : new Rig(looks[i])));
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
