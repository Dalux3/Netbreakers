import * as THREE from 'three';
import { BallView, type BallSkin } from './BallView';
import { CharacterBatch, Rig, type Look } from './CharacterRig';
import { applyPose, base } from './Pose';

let renderer: THREE.WebGLRenderer | undefined;
let stop: (() => void) | undefined;

/** Drehbare 3D-Vorschau (Kauf und Kisten). Es läuft immer höchstens eine; sie endet, sobald sie aus der Seite fällt. */
export function livePreview(look: Look, extra: { ball?: BallSkin; aura?: string } = {}): HTMLElement {
  stop?.();
  const box = document.createElement('div');
  box.className = 'live-preview';
  renderer ??= new THREE.WebGLRenderer({ alpha: true, antialias: true });
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label', 'Preview. Drag to rotate');
  box.append(canvas);
  if (extra.aura) box.style.setProperty('--aura', extra.aura);
  box.classList.toggle('has-aura', !!extra.aura);

  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight(0xffecde, 2.3);
  key.position.set(3, 5, 4);
  scene.add(key, new THREE.HemisphereLight(0xffffff, 0x8a7ad8, 1.5));
  const camera = new THREE.PerspectiveCamera(30, 0.8, 0.1, 20);
  const rig = new Rig({ ...look, scale: 1 });
  const batch = new CharacterBatch([rig]);
  const pivot = new THREE.Group();
  const ball = extra.ball ? new BallView(extra.ball) : null;
  scene.add(pivot, batch.group);
  if (ball) {
    // Beim Ball zählt der Ball: gross und nah
    batch.group.visible = false;
    ball.group.scale.setScalar(4);
    pivot.add(ball.group);
    camera.position.set(0, 0.2, 4);
    camera.lookAt(0, 0, 0);
  } else {
    camera.position.set(0, 1.15, 4.6);
    camera.lookAt(0, 1.02, 0);
  }
  let yaw = -0.35;
  let drag: number | null = null;
  canvas.onpointerdown = (e) => {
    drag = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (drag === null) return;
    yaw += (e.clientX - drag) * 0.012;
    drag = e.clientX;
  };
  canvas.onpointerup = canvas.onpointercancel = () => (drag = null);
  let frame = 0;
  let seen = false;
  let last = performance.now();
  const started = last;
  const dispose = (): void => {
    cancelAnimationFrame(frame);
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      if (o instanceof THREE.InstancedMesh) o.dispose();
      else if (!o.geometry.userData.shared) o.geometry.dispose();
      o.material.dispose();
    });
    stop = undefined;
  };
  const tick = (now: number): void => {
    if (box.isConnected) seen = true;
    else if (seen || now - started > 4000) return dispose();
    frame = requestAnimationFrame(tick);
    if (!seen || !renderer) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const { clientWidth: w, clientHeight: h } = box;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (drag === null) yaw += dt * 0.4;
    const pose = base();
    pose.spine += Math.sin(now / 700) * 0.02;
    pose.aLz = 0.3;
    pose.aRz = -0.3;
    applyPose(rig, pose, 1);
    rig.root.rotation.y = pivot.rotation.y = yaw;
    batch.update();
    ball?.update({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }, 0, [], 0);
    renderer.render(scene, camera);
  };
  frame = requestAnimationFrame(tick);
  stop = dispose;
  return box;
}
