import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HAIR_STYLES } from '../data/characters';
import { faceTexture, numberTexture, type Expression } from './Faces';
import { rimToon } from './ToonMaterials';

export interface Look {
  skin: string;
  hair: string;
  hairColor: string;
  jersey: string;
  trim: string;
  shorts: string;
  number: number;
  scale: number;
}

export type JointName = 'body' | 'spine' | 'neck' | 'armL' | 'armR' | 'foreL' | 'foreR' | 'legL' | 'legR' | 'shinL' | 'shinR';

interface Part {
  node: THREE.Object3D;
  color: THREE.Color;
  size: THREE.Vector3;
  /** Spitze (Pyramide) statt Box: für Stachelhaare */
  tip: boolean;
}

export const HIP = 0.97;
const OUTLINE = 0.038;

/** Gelenk-Hierarchie eines Spielers. Gezeichnet wird gesammelt über CharacterBatch. */
export class Rig {
  readonly root = new THREE.Group();
  readonly joints = {} as Record<JointName, THREE.Object3D>;
  readonly parts: Part[] = [];
  readonly face: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private expression: Expression = 'neutral';

  constructor(look: Look) {
    const joint = (name: JointName, parent: THREE.Object3D, x: number, y: number, z = 0): THREE.Object3D => {
      const j = new THREE.Object3D();
      j.position.set(x, y, z);
      parent.add(j);
      this.joints[name] = j;
      return j;
    };
    const box = (parent: THREE.Object3D, color: string, size: number[], pos: number[], rz = 0, tipRx?: number): void => {
      const n = new THREE.Object3D();
      n.position.set(pos[0]!, pos[1]!, pos[2]!);
      n.scale.set(size[0]!, size[1]!, size[2]!);
      n.rotation.set(tipRx ?? 0, 0, rz);
      parent.add(n);
      this.parts.push({ node: n, color: new THREE.Color(color), size: n.scale, tip: tipRx !== undefined });
    };
    const body = joint('body', this.root, 0, HIP);
    box(body, look.shorts, [0.43, 0.2, 0.28], [0, 0, 0]);
    const spine = joint('spine', body, 0, 0.06);
    // V-Form: schmale Taille, breite Brust
    box(spine, look.jersey, [0.43, 0.25, 0.26], [0, 0.12, 0]);
    box(spine, look.jersey, [0.57, 0.35, 0.31], [0, 0.41, 0]);
    box(spine, look.trim, [0.585, 0.06, 0.32], [0, 0.53, 0]);
    const neck = joint('neck', spine, 0, 0.6);
    box(neck, look.skin, [0.42, 0.4, 0.4], [0, 0.22, 0]);
    for (const h of HAIR_STYLES[look.hair]!.boxes) box(neck, look.hair === 'headband' ? look.trim : look.hairColor, [h[3], h[4], h[5]], [h[0], 0.22 + h[1], h[2]], h[6] ?? 0, h[7]);
    for (const [side, s] of [['L', 1], ['R', -1]] as const) {
      const arm = joint(`arm${side}`, spine, s * 0.36, 0.52);
      box(arm, look.jersey, [0.2, 0.18, 0.21], [0, -0.05, 0]);
      box(arm, look.skin, [0.135, 0.24, 0.145], [0, -0.24, 0]);
      const fore = joint(`fore${side}`, arm, 0, -0.34);
      box(fore, look.skin, [0.125, 0.32, 0.135], [0, -0.15, 0]);
      box(fore, look.skin, [0.16, 0.15, 0.17], [0, -0.36, 0]);
      const leg = joint(`leg${side}`, body, s * 0.125, -0.05);
      box(leg, look.shorts, [0.2, 0.27, 0.22], [0, -0.1, 0]);
      box(leg, look.skin, [0.17, 0.24, 0.18], [0, -0.32, 0]);
      const shin = joint(`shin${side}`, leg, 0, -0.45);
      box(shin, look.trim, [0.19, 0.12, 0.21], [0, -0.01, 0]);
      box(shin, look.skin, [0.155, 0.34, 0.175], [0, -0.21, 0]);
      box(shin, '#f2f2f2', [0.2, 0.13, 0.32], [0, -0.41, 0.055]);
    }
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), new THREE.MeshBasicMaterial({ map: faceTexture('neutral'), transparent: true }));
    this.face.position.set(0, 0.19, 0.206);
    neck.add(this.face);
    const back = new THREE.PlaneGeometry(0.34, 0.34).rotateY(Math.PI).translate(0, 0.31, -0.159);
    const front = new THREE.PlaneGeometry(0.17, 0.17).translate(0, 0.38, 0.159);
    spine.add(new THREE.Mesh(mergeGeometries([back, front])!, new THREE.MeshBasicMaterial({ map: numberTexture(look.number, look.trim), transparent: true })));
    this.root.scale.setScalar(look.scale * 0.96);
  }

  setExpression(e: Expression): void {
    if (e === this.expression) return;
    this.expression = e;
    this.face.material.map = faceTexture(e);
    this.face.material.needsUpdate = true;
  }
}

/** Von allen Figuren und Nachbildern geteilt: darf nie freigegeben werden */
const shared = <T extends THREE.BufferGeometry>(g: T): T => {
  g.userData.shared = true;
  return g;
};
const boxGeometry = shared(new THREE.BoxGeometry(1, 1, 1));
const tipGeometry = shared(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).toNonIndexed());
tipGeometry.computeVertexNormals();

const geometryFor = (tip: boolean): THREE.BufferGeometry => (tip ? tipGeometry : boxGeometry);

/** Alle Körperteile aller Figuren instanziert: Boxen und Spitzen, je mit Inverted-Hull-Outline */
export class CharacterBatch {
  readonly group = new THREE.Group();
  readonly outline = new THREE.Group();
  private layers: { parts: Part[]; body: THREE.InstancedMesh; hull: THREE.InstancedMesh }[];
  private m = new THREE.Matrix4();
  private s = new THREE.Matrix4();

  constructor(readonly rigs: Rig[]) {
    const skin = rimToon(0xffffff);
    const ink = new THREE.MeshBasicMaterial({ color: 0x0b0610, side: THREE.BackSide });
    this.layers = [false, true].map((tip) => {
      const parts = rigs.flatMap((r) => r.parts.filter((p) => p.tip === tip));
      const make = (mat: THREE.Material): THREE.InstancedMesh => {
        const mesh = new THREE.InstancedMesh(geometryFor(tip), mat, Math.max(1, parts.length));
        mesh.count = parts.length;
        mesh.frustumCulled = false;
        return mesh;
      };
      const body = make(skin);
      const hull = make(ink);
      parts.forEach((p, i) => body.setColorAt(i, p.color));
      this.group.add(body);
      this.outline.add(hull);
      return { parts, body, hull };
    });
    for (const r of rigs) this.group.add(r.root);
    this.group.add(this.outline);
  }

  update(): void {
    for (const r of this.rigs) r.root.updateMatrixWorld(true);
    for (const { parts, body, hull } of this.layers) {
      parts.forEach((p, i) => {
        body.setMatrixAt(i, p.node.matrixWorld);
        const w = p.tip ? OUTLINE * 1.5 : OUTLINE;
        this.s.makeScale(1 + w / p.size.x, 1 + w / p.size.y, 1 + w / p.size.z);
        hull.setMatrixAt(i, this.m.multiplyMatrices(p.node.matrixWorld, this.s));
      });
      body.instanceMatrix.needsUpdate = hull.instanceMatrix.needsUpdate = true;
    }
  }

  /** Schnappschuss einer Figur als leuchtende Geisterkopie (Nachbild, Geistergestalt) */
  ghost(index: number, color: string, opacity: number): { obj: THREE.Group; mat: THREE.MeshBasicMaterial } {
    const r = this.rigs[index]!;
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
    const obj = new THREE.Group();
    r.root.updateMatrixWorld(true);
    for (const tip of [false, true]) {
      const parts = r.parts.filter((p) => p.tip === tip);
      if (!parts.length) continue;
      const mesh = new THREE.InstancedMesh(geometryFor(tip), mat, parts.length);
      parts.forEach((p, i) => mesh.setMatrixAt(i, p.node.matrixWorld));
      mesh.frustumCulled = false;
      obj.add(mesh);
    }
    return { obj, mat };
  }
}
