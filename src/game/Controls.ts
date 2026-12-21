import * as THREE from 'three';
import type { Input, InputFrame } from '../core/Input';
import type { Slot } from '../data/abilities';
import type { Command } from '../sim/Commands';
import type { Match } from '../sim/Match';
import { isFrontRow } from '../sim/Formation';
import { jumpVelocity, steer } from '../sim/Player';
import type { Point2 } from '../sim/types';
import type { SaveData } from '../save/SaveManager';
import type { GameView } from '../view/GameView';

const ray = new THREE.Raycaster();
const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hit = new THREE.Vector3();
const pointer = new THREE.Vector2();

const clampAim = (x: number, depth: number): Point2 => ({
  x: Math.max(-4.3, Math.min(4.3, x)),
  z: -Math.max(1.2, Math.min(8.8, depth)),
});

/** Zielpunkt: Maus auf dem gegnerischen Feld bzw. Joystick-Richtung (§5.1) */
function aimFrom(input: Input, view: GameView): Point2 | null {
  if (input.pad.active)
    return input.pad.aimX || input.pad.aimY ? clampAim(input.pad.aimX * 4.6, 5 + input.pad.aimY * 3.8) : null;
  if (input.touch)
    return Math.hypot(input.stickX, input.stickY) > 0.35
      ? clampAim(input.stickX * 4.6, 5 + input.stickY * 3.8)
      : null;
  if (!input.mouseX && !input.mouseY) return null;
  ray.setFromCamera(pointer.set(input.mouseX, input.mouseY), view.renderer.camera);
  if (!ray.ray.intersectPlane(ground, hit) || hit.z > 1.5) return null;
  return clampAim(hit.x, -hit.z);
}

/** Übersetzt Eingaben in Commands für die Simulation */
export function commandsFrom(
  m: Match,
  view: GameView,
  input: Input,
  f: InputFrame,
  settings: SaveData['settings'],
): Command[] {
  if (!m.control.human) return [];
  const id = m.control.playerId;
  const p = m.player(id);
  const out: Command[] = [];
  const side = view.director.mode === 'side';
  let dx = side ? -f.moveY : f.moveX;
  let dz = side ? -f.moveX : -f.moveY;
  const idle = !dx && !dz;
  // Zielhilfe: ohne Eingabe läuft der zuständige Spieler die letzten Schritte selbst
  const plan = m.brains[0].plan;
  if (idle && settings.aimAssist && m.phase === 'rally' && plan.primary === id) {
    const back =
      plan.kind === 'attack'
        ? plan.tick - m.tick > (jumpVelocity(p.stats) / 9.81) * 60 + 24
          ? 2.2
          : 0.35
        : 0;
    // Hinterfeld-Angreifer nicht in die Vorderzone führen
    const z = back && !isFrontRow(m, p) ? Math.max(3.4, plan.z + back) : plan.z + back;
    if (Math.hypot(plan.x - p.x, plan.z - p.z) < (back ? 4 : 2.4 * m.assist))
      ({ dx, dz } = steer(p, plan.x, z));
  }
  out.push({ type: 'move', playerId: id, dx, dz });
  const aim =
    aimFrom(input, view) ??
    (plan.kind === 'attack' && settings.aimAssist ? { x: p.x > 0 ? -2.4 : 2.4, z: -6 } : null);
  if (m.beach && aim) {
    aim.x = Math.max(-3.8, Math.min(3.8, aim.x));
    aim.z = Math.max(-7.8, aim.z);
  }
  view.indicators.aim.material.color.set(Math.abs(aim?.x ?? 0) >= 3.8 ? '#ffe400' : '#ff426a');
  view.indicators.aim.visible = aim !== null;
  if (aim) view.indicators.aim.position.set(aim.x, 0.04, aim.z);
  if (f.jumpPressed) out.push({ type: 'jump', playerId: id });
  if (f.actionPressed) out.push({ type: 'action', playerId: id, phase: 'press', aim });
  if (f.actionReleased) out.push({ type: 'action', playerId: id, phase: 'release', aim });
  if (f.ability >= 0) out.push({ type: 'ability', team: 0, slot: f.ability as Slot });
  if (f.switchPressed) out.push({ type: 'switch' });
  return out;
}
