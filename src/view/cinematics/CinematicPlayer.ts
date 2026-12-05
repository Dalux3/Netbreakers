import * as THREE from 'three';
import { audio } from '../../audio/AudioManager';
import type { TimeScale } from '../../core/TimeScale';
import { ability } from '../../data/abilities';
import { glow } from '../ToonMaterials';
import type { Arena } from '../Arena';
import type { CameraDirector } from '../CameraDirector';
import type { CharacterBatch } from '../CharacterRig';
import type { Effects } from './fx/Effects';
import type { Particles, Burst } from './fx/Particles';
import { props } from './fx/Props';
import type { ScreenFX } from './fx/ScreenFX';
import type { Trail } from './fx/Trail';
import { PRESETS } from './presets';
import type { ParticleStyle, Preset, Special } from './presets/types';

export type CinematicMode = 'full' | 'short' | 'off';

export interface Stage {
  scene: THREE.Scene;
  arena: Arena;
  director: CameraDirector;
  screen: ScreenFX;
  effects: Effects;
  particles: Particles;
  trail: Trail;
  batch: CharacterBatch;
  ball: () => THREE.Vector3;
  timeScale: TimeScale;
}

interface Active {
  preset: Preset;
  player: number;
  side: number;
  t: number;
  release: number;
  end: number;
  released: boolean;
  quiet: boolean;
  level: number;
}

const STYLE: Record<ParticleStyle, Omit<Burst, 'color' | 'count'>> = {
  fire: { speed: 2.2, size: 0.13, life: 0.55, gravity: -2.5 },
  spark: { speed: 5, size: 0.06, life: 0.4, gravity: 7 },
  dust: { speed: 1.4, size: 0.2, life: 0.8, gravity: 0.6 },
  shard: { speed: 3.5, size: 0.11, life: 0.7, gravity: 5 },
  mist: { speed: 0.9, size: 0.15, life: 0.7, gravity: -0.5 },
  light: { speed: 2.4, size: 0.08, life: 0.8, gravity: -1.5 },
};

/** Spielt die Presets in den Phasen Anticipation, Release, Travel, Impact, Aftermath ab (§7.3) */
export class CinematicPlayer {
  mode: CinematicMode = 'full';
  /** Aura-Farbe der eigenen Mannschaft (Kosmetik) */
  teamAura: string | null = null;
  private active: Active | null = null;
  private travel = { left: 0, preset: null as Preset | null };
  private uses = new Map<string, number>();

  constructor(private s: Stage) {}

  get busy(): boolean {
    return this.active !== null;
  }

  /** Bei Nahaufnahmen ist nur dieser Spieler zu sehen (-1 = alle) */
  get solo(): number {
    return this.active && !this.active.released && !this.active.quiet && this.active.preset.camera === 'face' ? this.active.player : -1;
  }

  /** Spieler, der gerade seine Fähigkeiten-Pose zeigt */
  get posing(): number {
    return this.active && !this.active.released ? this.active.player : -1;
  }

  play(id: string, player: number, level: number, enemy: boolean): void {
    const preset = PRESETS[id];
    if (!preset) return;
    this.finish();
    const key = `${id}:${enemy}`;
    const count = (this.uses.get(key) ?? 0) + 1;
    this.uses.set(key, count);
    const def = ability(id);
    const short = this.mode === 'short' || count >= 3;
    const quiet = this.mode === 'off';
    const k = short ? 0.4 : 1;
    const release = quiet ? 0 : preset.anticipation * k;
    this.active = { preset, player, side: player < 6 ? 1 : -1, t: 0, release, end: release + (quiet ? 0 : preset.after * k), released: false, quiet, level };
    const { screen, director, timeScale } = this.s;
    screen.title(def.name, preset.color, quiet ? 1 : release + 0.7, enemy);
    if (quiet) return this.doRelease();
    timeScale.set('cine', short ? Math.max(0.2, preset.slow) : preset.slow, release);
    if (preset.camera !== 'none') director.cut(preset.camera, this.position(player), this.active.side);
    if (preset.letterbox) screen.letterbox(true);
    if (preset.dim) screen.darken(this.active.end);
    if (preset.grade) screen.colorGrade(preset.grade, this.active.end + 0.2);
    if (def.tier === 5) audio.duck(release + 0.5);
    audio.play(preset.sound.charge);
    for (const sp of preset.start) this.special(sp, preset, this.active, this.position(player));
  }

  private position(player: number): THREE.Vector3 {
    return this.s.batch.rigs[player]!.root.position;
  }

  private doRelease(): void {
    const a = this.active!;
    a.released = true;
    const p = a.preset;
    const { screen, director, timeScale, trail, particles } = this.s;
    audio.play(p.sound.hit);
    trail.style(p.trail.color, p.trail.width * (1 + (a.level >= 3 ? 0.3 : 0) + (a.level >= 5 ? 0.3 : 0)), 2.2);
    this.travel = { left: 1.4, preset: p };
    if (a.quiet) return;
    this.s.arena.scenery.visible = true;
    this.s.scene.background = this.s.arena.background;
    if (p.frame) screen.impactFrame(p.frame, p.anticipation > 2 ? 0.16 : 0.09);
    if (p.lines) screen.speedLines('#ffffff', 0.45);
    director.shake(p.shake);
    timeScale.set('hit', 0.04, p.hitStop);
    if (p.travel) director.cut(p.travel, this.position(a.player), a.side);
    const b = this.s.ball();
    particles.burst(b.x, b.y, b.z, { ...STYLE[p.particles], color: p.color, count: 26 + a.level * 6 });
    for (const sp of p.release) this.special(sp, p, a, b);
  }

  /** Aufprall am Boden oder an der Abwehr */
  impact(id: string, x: number, z: number, defended: boolean): void {
    const p = PRESETS[id];
    if (!p) return;
    const { effects, particles, director, screen } = this.s;
    const y = defended ? 1.2 : 0.1;
    this.travel.left = 0;
    effects.shockwave(x, z, p.color, defended ? 2.4 : 4.5);
    effects.shockwave(x, z, '#ffffff', defended ? 1.4 : 2.6, 0.35, 0.08);
    particles.burst(x, y, z, { ...STYLE[p.particles], color: defended ? '#ffffff' : p.color, count: 40, speed: 5, up: 2 });
    particles.burst(x, 0.1, z, { ...STYLE.dust, color: '#d8c8aa', count: 18, spread: 0.8 });
    if (this.mode === 'off') return;
    director.shake(p.shake * 0.8);
    screen.flash(defended ? '#bfe4ff' : p.color, 0.22);
    audio.play(defended ? 'block' : 'boom', 0.8);
    if (!defended) for (const sp of p.impact) this.special(sp, p, null, new THREE.Vector3(x, 0, z));
  }

  private special(kind: Special, p: Preset, a: Active | null, at: THREE.Vector3): void {
    const { effects, particles, batch } = this.s;
    const side = a?.side ?? 1;
    const life = a ? Math.max(1.2, a.end + 0.6) : 1.2;
    const player = a?.player ?? 0;
    const follow = (): THREE.Vector3 => this.position(player);
    const color = player < 6 && this.teamAura && kind === 'aura' ? this.teamAura : p.color;
    const strong = (a?.level ?? 1) >= 3;
    switch (kind) {
      case 'aura':
        effects.aura(follow, color, life, 1);
        if (strong) effects.aura(follow, '#ffffff', life, 1.25, 0.28);
        if ((a?.level ?? 1) >= 5) effects.shockwave(at.x, at.z, color, 3, 0.9);
        break;
      case 'dome':
        effects.dome(at.x, at.z, color, color === '#2f7bff' ? 3.2 : 1.8, life + 0.8);
        break;
      case 'wall':
        props.wall(effects, at.x, side * 0.2, color, life);
        break;
      case 'dragon':
        props.dragon(effects, at.clone().setY(at.y + 1), color, life);
        break;
      case 'blackhole':
        props.blackHole(effects, () => (a?.released ? this.s.ball() : at.clone().setY(3.2)), life);
        break;
      case 'palms':
        props.palms(effects, at.x, at.z, side, color, life + 0.5);
        break;
      case 'rings':
        effects.rings(this.s.ball, color, life + 0.4);
        break;
      case 'beam':
        props.beam(effects, at.x, at.z, color, life);
        break;
      case 'clouds':
        props.clouds(effects, '#fff6e0', false, life);
        break;
      case 'split':
        props.clouds(effects, '#e8ecf5', true, 2.6, 5.6);
        break;
      case 'storm':
        props.clouds(effects, '#39405c', false, life + 0.5, 7.5);
        for (let i = 0; i < 4; i++) this.bolt(new THREE.Vector3((Math.random() - 0.5) * 12, 0, -3 - Math.random() * 6), p.color, 0.7);
        break;
      case 'crater':
        props.crater(effects, at.x, at.z);
        break;
      case 'flat': {
        // Hintergrund wird zu flachen Farbflächen
        this.s.arena.scenery.visible = false;
        this.s.scene.background = new THREE.Color('#e9e4da');
        const slab = new THREE.Mesh(new THREE.PlaneGeometry(60, 5), new THREE.MeshBasicMaterial({ color: '#15101a' }));
        slab.position.set(at.x, 1, at.z + side * 6 * -1);
        slab.rotation.z = 0.22;
        effects.add(slab, a?.release ?? 1);
        break;
      }
      case 'hands':
        for (const s of [-0.3, 0.3]) {
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), glow(color, 0.55));
          effects.add(orb, life + 0.4, (k) => {
            const f = follow();
            orb.position.set(f.x + s, f.y + 2.35, f.z);
            orb.scale.setScalar(1 + Math.sin(k * 60) * 0.18);
          });
        }
        break;
      case 'lightning':
        this.bolt(at, color, 0.4);
        break;
      case 'afterimage':
        for (let i = 0; i < 3; i++) this.ghost(player, color, 0.5 - i * 0.12, (i + 1) * 0.55);
        break;
      case 'spirit': {
        const ghost = batch.ghost(player, color, 0.55);
        const origin = follow().clone();
        effects.add(ghost, life + 0.8, (k, t) => {
          const s = 2.9 + Math.sin(t * 3) * 0.06;
          ghost.scale.setScalar(s);
          ghost.position.set(origin.x * (1 - s), origin.y * (1 - s) - 0.3, origin.z * (1 - s) + side * 1.3);
          (ghost.material as THREE.MeshBasicMaterial).opacity = 0.55 * Math.min(1, k * 4) * Math.min(1, (1 - k) * 3);
        });
        break;
      }
      case 'sparks':
        particles.burst(at.x, at.y + 0.4, at.z, { ...STYLE.spark, color: '#ffe9a0', count: 50, speed: 7, up: 3 });
        break;
    }
  }

  private bolt(at: THREE.Vector3, color: string, life: number): void {
    this.s.effects.lightning(new THREE.Vector3(at.x + (Math.random() - 0.5) * 3, 10, at.z), at.clone(), color, life, 0.09);
  }

  /** Nachbild einer Figur */
  ghost(player: number, color: string, opacity: number, offset = 0, from?: { x: number; z: number }): void {
    const mesh = this.s.batch.ghost(player, color, opacity);
    const at = this.position(player);
    const dx = from ? from.x - at.x : offset * (player % 2 ? 1 : -1);
    const dz = from ? from.z - at.z : 0;
    this.s.effects.add(mesh, 0.7, (k) => {
      mesh.position.set(dx, 0, dz);
      (mesh.material as THREE.MeshBasicMaterial).opacity = opacity * (1 - k);
    });
  }

  update(dt: number): void {
    const t = this.travel;
    if (t.left > 0 && t.preset && this.active?.released !== false) {
      t.left -= dt;
      const b = this.s.ball();
      this.s.particles.burst(b.x, b.y, b.z, { ...STYLE[t.preset.particles], color: t.preset.color, count: 2, speed: 0.8 });
    }
    const a = this.active;
    if (!a) return;
    a.t += dt;
    if (!a.released && a.t >= a.release) this.doRelease();
    if (a.released && a.t >= a.end) this.finish();
  }

  finish(): void {
    this.active = null;
    this.s.director.release();
    this.s.screen.letterbox(false);
    this.s.arena.scenery.visible = true;
    this.s.scene.background = this.s.arena.background;
    this.s.timeScale.remove('cine');
  }

  reset(): void {
    this.finish();
    this.uses.clear();
    this.travel.left = 0;
  }
}
