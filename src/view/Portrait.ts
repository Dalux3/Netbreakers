import { required } from '../core/required';
import * as THREE from 'three';
import type { Recruit } from '../data/players';
import type { TeamDef } from '../data/teams';
import { CharacterBatch, Rig, type Look } from './CharacterRig';
import type { Expression } from './Faces';

export const captainLook = (t: TeamDef): Look => ({
  hair: ['flame', 'long', 'headband', 'spikes', 'mohawk'][t.league - 1],
  identity: t.captain.name,
  hairColor: ['#412c21', '#8d5937', '#282122', '#b48754', '#241918'][t.league - 1],
  skin: ['#d99c6c', '#ffd9b8', '#a86f48', '#f2c198', '#7a4b30'][t.league - 1],
  jersey: t.primary,
  trim: '#ffcf54',
  shorts: '#19182b',
  number: 2,
  scale: 1,
});

export const recruitLook = (p: Recruit): Look => ({
  identity: p.name,
  hair: p.hair,
  hairColor: p.hairColor,
  skin: p.skin,
  jersey: '#204eaa',
  trim: '#75fffc',
  shorts: '#131b40',
  number: 7,
  scale: 1,
  bulk: 0.94 + p.stats.power * 0.011,
});

let renderer: THREE.WebGLRenderer | undefined;
const cache = new Map<string, string>();

/** Ein gemeinsames Studio rendert die Spielmodelle einmal je Karte. */
export function portrait(
  look: Look,
  expression: Expression = 'determined',
  framing: 'bust' | 'face' = 'bust',
): HTMLImageElement {
  const img = new Image();
  const face = framing === 'face';
  img.className = face ? 'portrait headshot' : 'portrait';
  img.draggable = false;
  img.alt = '';
  const key = JSON.stringify([look, expression, framing]);
  if (!cache.has(key)) {
    renderer ??= new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(320, 320, false);
    const scene = new THREE.Scene();
    const r = face ? 0.275 : 0.64;
    const cam = new THREE.OrthographicCamera(-r, r, r, -r, 0.1, 10);
    const rig = new Rig({ ...look, scale: 1 });
    cam.position.set(
      0,
      face
        ? rig.joints.neck.getWorldPosition(new THREE.Vector3()).y +
            (look.hair === 'cloud' ? 0.257 : ['spikes', 'flame', 'mohawk'].includes(look.hair) ? 0.23 : 0.204)
        : 1.55,
      3,
    );
    rig.root.rotation.y = -0.4;
    rig.joints.neck.rotation.y = face && expression === 'grin' ? 0.57 : 0.32;
    rig.joints.armL.rotation.z = 0.34;
    rig.joints.armR.rotation.z = -0.39;
    rig.joints.foreR.rotation.x = expression === 'joy' ? -2.35 : -1.3;
    rig.setExpression(expression);
    const batch = new CharacterBatch([rig]);
    batch.update();
    const keyLight = new THREE.DirectionalLight(0xffecde, 2.2);
    keyLight.position.set(4, 5, 3);
    scene.add(batch.group, keyLight, new THREE.HemisphereLight(0xffffff, 0x9684e1, 1.5));
    renderer.render(scene, cam);
    if (cache.size >= 64) cache.delete(required(cache.keys().next().value, 'cache.keys().next().value'));
    cache.set(key, renderer.domElement.toDataURL());
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        if (o instanceof THREE.InstancedMesh) o.dispose();
        else o.geometry.dispose();
        o.material.dispose();
      }
    });
  }
  img.src = required(cache.get(key), 'cache.get(key)');
  return img;
}
