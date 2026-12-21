import * as THREE from 'three';
import { poseFor } from './Animations';
import { applyPose } from './Pose';
import { buildArena } from './Arena';
import { BallView } from './BallView';
import { CharacterBatch, Rig } from './CharacterRig';
import { Effects } from './cinematics/fx/Effects';
import { Particles } from './cinematics/fx/Particles';
import { props } from './cinematics/fx/Props';
import { ScreenFX } from './cinematics/fx/ScreenFX';
import type { Renderer } from './Renderer';

/** Thumbnail-Szene (M11.1): Spieler im Dead-Serious-Spike-Moment mit Aura und Speedlines */
export function showThumbnail(renderer: Renderer): void {
  const scene = renderer.scene;
  scene.clear();
  const arena = buildArena('temple', 0.6);
  scene.background = arena.background;
  const rig = new Rig({
    skin: '#f2c198',
    hair: 'flame',
    hairColor: '#1c1712',
    jersey: '#1d6fe0',
    trim: '#ffffff',
    shorts: '#102f66',
    number: 1,
    scale: 1.05,
  });
  const batch = new CharacterBatch([rig]);
  const { pose } = poseFor(
    { x: 0, y: 1.5, z: 0, vx: 0, vy: 0, vz: 0, anim: 'spike', animT: 1 },
    { time: 0, id: 0, blocking: false, power: 1 },
  );
  // Gegenarm zur Seite, damit die Faust das Gesicht nicht verdeckt
  pose.aLx = -1.7;
  pose.aLz = 0.95;
  applyPose(rig, pose, 1);
  rig.setExpression('serious');
  rig.root.position.set(0, 1.5, 3);
  rig.root.rotation.set(-0.08, -0.35, 0.1);
  batch.update();
  const ball = new BallView({ a: '#ffd21f', b: '#1f56d6' });
  const at = new THREE.Vector3(-0.85, 4.05, 3.25);
  ball.update({ ...at, vx: 0, vy: 0, vz: 0 }, 0, [], 0);
  const effects = new Effects();
  const particles = new Particles();
  const follow = () => rig.root.position;
  const LIFE = 1000;
  effects.aura(follow, '#1c0a2e', LIFE, 1.7, 0.85, 0);
  effects.aura(follow, '#ff7a1f', LIFE, 1.3, 0.95);
  props.clouds(effects, '#ffd9c4', false, LIFE, 7);
  scene.add(arena.group, batch.group, ball.group, effects.group, particles.mesh);
  // Blitze nur vom Ball weg (links oben), damit Gesicht und Ball frei bleiben
  for (const [x, y] of [
    [-1.1, 0.2],
    [-0.8, 0.8],
    [-0.2, 0.9],
    [-0.9, -0.6],
  ] as const)
    effects.lightning(at.clone(), at.clone().add(new THREE.Vector3(x, y, 0)), '#ffb43a', LIFE, 0.012);
  // Effekte auf die Mitte ihrer Laufzeit vorspulen, dort sind sie voll sichtbar
  effects.update(LIFE / 2);

  const screen = new ScreenFX(renderer.canvas);
  const title = document.createElement('div');
  title.className = 'thumb-title';
  title.innerHTML = 'SPIKE<b>AWAKENING</b>';
  document.body.append(title);

  let lines = false;
  const frame = (): void => {
    const cam = renderer.camera;
    const portrait = cam.aspect < 1;
    const wide = cam.aspect > 1.3;
    cam.fov = portrait ? 48 : wide ? 40 : 46;
    cam.position.set(1.3, 1.8, portrait ? 8.4 : 8.2);
    // Querformat: Spieler rechts, Titel links; sonst Titel unter den Füssen
    cam.lookAt(wide ? -1.5 : -0.2, portrait ? 2.2 : wide ? 2.55 : 2.2, 3);
    cam.updateProjectionMatrix();
    particles.burst(at.x, at.y, at.z, {
      color: '#ffd36e',
      count: 3,
      speed: 2.4,
      size: 0.07,
      life: 0.7,
      gravity: -1,
    });
    particles.update(1 / 60);
    effects.update(1 / 240);
    // Speedlines einmal zeichnen, damit das Bild ruhig bleibt
    if (!lines) {
      lines = true;
      screen.speedLines('#ffffff', 1e9);
      screen.update(0);
    }
    renderer.render();
    requestAnimationFrame(frame);
  };
  window.addEventListener('resize', () => (lines = false));
  frame();
}
