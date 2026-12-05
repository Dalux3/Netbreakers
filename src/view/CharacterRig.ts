import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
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
}

export const HIP = 0.97;
const OUTLINE = 0.035;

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
    const box = (parent: THREE.Object3D, color: string, size: number[], pos: number[], rz = 0): void => {
      const n = new THREE.Object3D();
      n.position.set(pos[0]!, pos[1]!, pos[2]!);
      n.scale.set(size[0]!, size[1]!, size[2]!);
      n.rotation.z = rz;
      parent.add(n);
      this.parts.push({ node: n, color: new THREE.Color(color), size: n.scale });
    };
    const body = joint('body', this.root, 0, HIP);
    box(body, look.shorts, [0.43, 0.2, 0.28], [0, 0, 0]);
    const spine = joint('spine', body, 0, 0.06);
    box(spine, look.jersey, [0.5, 0.56, 0.29], [0, 0.3, 0]);
    box(spine, look.trim, [0.515, 0.07, 0.3], [0, 0.5, 0]);
    const neck = joint('neck', spine, 0, 0.6);
    box(neck, look.skin, [0.42, 0.4, 0.4], [0, 0.22, 0]);
    for (const h of HAIR_STYLES[look.hair]!.boxes) box(neck, look.hair === 'headband' ? look.trim : look.hairColor, [h[3], h[4], h[5]], [h[0], 0.22 + h[1], h[2]], h[6] ?? 0);
    for (const [side, s] of [['L', 1], ['R', -1]] as const) {
      const arm = joint(`arm${side}`, spine, s * 0.33, 0.52);
      box(arm, look.jersey, [0.16, 0.2, 0.17], [0, -0.07, 0]);
      box(arm, look.skin, [0.13, 0.22, 0.14], [0, -0.24, 0]);
      const fore = joint(`fore${side}`, arm, 0, -0.34);
      box(fore, look.skin, [0.125, 0.32, 0.135], [0, -0.15, 0]);
      box(fore, look.skin, [0.14, 0.13, 0.15], [0, -0.36, 0]);
      const leg = joint(`leg${side}`, body, s * 0.125, -0.05);
      box(leg, look.shorts, [0.2, 0.26, 0.22], [0, -0.1, 0]);
      box(leg, look.skin, [0.17, 0.24, 0.18], [0, -0.32, 0]);
      const shin = joint(`shin${side}`, leg, 0, -0.45);
      box(shin, look.trim, [0.19, 0.12, 0.21], [0, -0.01, 0]);
      box(shin, look.skin, [0.155, 0.34, 0.175], [0, -0.21, 0]);
      box(shin, '#f2f2f2', [0.2, 0.13, 0.31], [0, -0.41, 0.055]);
    }
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.27), new THREE.MeshBasicMaterial({ map: faceTexture('neutral'), transparent: true }));
    this.face.position.set(0, 0.19, 0.206);
    neck.add(this.face);
    const back = new THREE.PlaneGeometry(0.36, 0.36).rotateY(Math.PI).translate(0, 0.25, -0.154);
    const front = new THREE.PlaneGeometry(0.17, 0.17).translate(0, 0.32, 0.154);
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

const boxGeometry = new RoundedBoxGeometry(1, 1, 1, 2, 0.14);

/** Alle Körperteile aller Figuren in zwei InstancedMeshes (Körper + Inverted-Hull-Outline) */
export class CharacterBatch {
  readonly group = new THREE.Group();
  private body: THREE.InstancedMesh;
  readonly outline: THREE.InstancedMesh;
  private m = new THREE.Matrix4();
  private s = new THREE.Matrix4();

  constructor(readonly rigs: Rig[]) {
    const count = rigs.reduce((n, r) => n + r.parts.length, 0);
    this.body = new THREE.InstancedMesh(boxGeometry, rimToon(0xffffff), count);
    this.outline = new THREE.InstancedMesh(boxGeometry, new THREE.MeshBasicMaterial({ color: 0x140d12, side: THREE.BackSide }), count);
    let i = 0;
    for (const r of rigs) {
      for (const p of r.parts) this.body.setColorAt(i++, p.color);
      this.group.add(r.root);
    }
    this.body.frustumCulled = this.outline.frustumCulled = false;
    this.body.castShadow = false;
    this.group.add(this.body, this.outline);
  }

  update(): void {
    let i = 0;
    for (const r of this.rigs) {
      r.root.updateMatrixWorld(true);
      for (const p of r.parts) {
        this.body.setMatrixAt(i, p.node.matrixWorld);
        this.s.makeScale(1 + OUTLINE / p.size.x, 1 + OUTLINE / p.size.y, 1 + OUTLINE / p.size.z);
        this.outline.setMatrixAt(i++, this.m.multiplyMatrices(p.node.matrixWorld, this.s));
      }
    }
    this.body.instanceMatrix.needsUpdate = this.outline.instanceMatrix.needsUpdate = true;
  }

  /** Schnappschuss einer Figur als leuchtende Geisterkopie (Nachbild, Geistergestalt) */
  ghost(index: number, color: string, opacity: number): THREE.InstancedMesh {
    const r = this.rigs[index]!;
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
    const mesh = new THREE.InstancedMesh(boxGeometry, mat, r.parts.length);
    r.root.updateMatrixWorld(true);
    r.parts.forEach((p, i) => mesh.setMatrixAt(i, p.node.matrixWorld));
    mesh.frustumCulled = false;
    return mesh;
  }
}
