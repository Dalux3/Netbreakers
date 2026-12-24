import { required } from '../core/required';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HAIR_STYLES, NAMES } from '../data/characters';
import { loft } from './body/loft';
import {
  bandGeometry,
  capGeometry,
  facetGeometry,
  muscleGeometry,
  muscleTexture,
  SHAPES,
  tipGeometry,
  tuftGeometry,
  type Muscle,
} from './body/muscles';
import { faceTexture, numberTexture, type Expression } from './Faces';
import { FACES } from './FaceTraits';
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
  /** Muskelmasse (1 = normal) */
  bulk?: number;
  identity?: string;
  leftHand?: boolean;
  shoe?: string;
  badge?: string;
}

export type JointName =
  'body' | 'spine' | 'neck' | 'armL' | 'armR' | 'foreL' | 'foreR' | 'legL' | 'legR' | 'shinL' | 'shinR';

type Kind = Muscle | 'cap' | 'band' | 'tuft' | 'tip';

interface Part {
  owner: Rig;
  tint?: number;
  node: THREE.Object3D;
  color: THREE.Color;
  kind: Kind;
}

export const HIP = 0.97;
const OUTLINE = 0.017;
/** Frisurdaten stammen vom grösseren Würfelkopf: auf den neuen Kopf verkleinern */
const HAIR_FIT = [0.72, 0.82, 0.76] as const;
const HEAD_Y = 0.215;
/** Haarkrone: x, y, z, Breite */
const CROWN = [
  [0, 0.352, 0.05, 0.15],
  [-0.07, 0.336, 0.045, 0.12],
  [0.07, 0.336, 0.045, 0.12],
  [0, 0.362, -0.035, 0.17],
  [-0.08, 0.334, -0.04, 0.12],
  [0.08, 0.334, -0.04, 0.12],
  [0, 0.32, -0.115, 0.17],
] as const;
const EYE = { y: 0.173, z: 0.13 };

/** Gelenk-Hierarchie eines Spielers. Gezeichnet wird gesammelt über CharacterBatch. */
export class Rig {
  energy = 0;
  private strands: THREE.Object3D[] = [];
  bounce(vy: number, time: number): void {
    this.strands.forEach(
      (n, i) =>
        (n.rotation.x =
          0.18 + Math.sin(time * 13 + i * 0.6) * 0.065 + Math.max(-0.5, Math.min(0.5, vy * 0.062))),
    );
  }
  readonly root = new THREE.Group();
  readonly joints = {} as Record<JointName, THREE.Object3D>;
  readonly parts: Part[] = [];
  /** Gesicht; Ursprung liegt zwischen den Augen */
  readonly face: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private faceType = 0;
  private expression: Expression = 'neutral';

  constructor(readonly look: Look) {
    const bulk = Math.min(1.08, look.bulk ?? 1);
    const seed = Array.from(look.identity ?? look.hair + look.skin).reduce(
      (n, c) => (n * 31 + c.charCodeAt(0)) >>> 0,
      0,
    );
    // Namen geben jedem ein eigenes Gesicht; aufeinanderfolgende Namen wiederholen sich nie
    const named = NAMES.indexOf(look.identity ?? '');
    this.faceType = (named >= 0 ? named : seed) % FACES.length;
    const traits = FACES[this.faceType];
    const hair =
      (
        {
          '#6b2f7d': '#6e2a3c',
          '#2f4a8f': '#1d2a45',
          '#2f7d5a': '#34463a',
          '#b8402e': '#a8432a',
          '#dfe3e8': '#c9c4ba',
          '#f2d36b': '#d9b45f',
        } as Record<string, string>
      )[look.hairColor] ?? look.hairColor;
    const joint = (name: JointName, parent: THREE.Object3D, x: number, y: number, z = 0): THREE.Object3D => {
      const j = new THREE.Object3D();
      j.position.set(x, y, z);
      parent.add(j);
      this.joints[name] = j;
      return j;
    };
    const part = (parent: THREE.Object3D, kind: Kind, color: string, thick = 1): THREE.Object3D => {
      const n = new THREE.Object3D();
      n.scale.set(thick, 1, thick);
      parent.add(n);
      this.parts.push({ owner: this, node: n, color: new THREE.Color(color), kind });
      return n;
    };
    const body = joint('body', this.root, 0, HIP);
    part(body, 'pelvis', look.shorts);
    const spine = joint('spine', body, 0, 0.06);
    const build = seed % 4;
    spine.scale.set([0.86, 0.9, 0.96, 1][build], [0.98, 0.96, 1.035, 1][build], 1);
    part(spine, 'torso', look.jersey, bulk);
    part(spine, 'collar', look.trim, bulk);
    const neck = joint('neck', spine, 0, 0.6);
    part(neck, 'neck', look.skin, bulk);
    neck.scale.set(0.87 + 0.026 * (seed % 4), 0.92 + 0.018 * (seed % 3), 0.93);
    // Alles am Kopf hängt am selben skalierten Schädel, sonst schaut bei breiten Köpfen die Haut durch das Haar
    const skull = new THREE.Object3D();
    skull.scale.set(traits.width, traits.length, 1);
    neck.add(skull);
    part(skull, 'head', look.skin);
    for (const sign of [-1, 1]) {
      const ear = part(skull, 'head', look.skin);
      ear.scale.set(0.17, 0.27, 0.18);
      ear.position.set(sign * 0.133, 0.125, -0.008);
      ear.rotation.z = -sign * 0.14;
    }
    // Keil statt Knubbel: kantiger Nasenrücken
    const nose = part(skull, 'tip', look.skin);
    nose.scale.set(0.034 * traits.nose, 0.066, 0.042 * traits.nose);
    nose.position.set(0, 0.138, 0.144 * 1.01);
    nose.rotation.x = -0.16;
    // Beim Irokesen bleibt ein kurz rasierter, dunklerer Ansatz stehen: keine Glatze
    part(
      skull,
      'cap',
      look.hair === 'mohawk' ? '#' + new THREE.Color(hair).multiplyScalar(0.55).getHexString() : hair,
    );
    if (look.hair === 'headband') part(skull, 'band', look.trim);
    for (const h of HAIR_STYLES[look.hair].boxes) {
      // flache Deckel ersetzt die Haarschale
      if (h[3] >= 0.4 && h[4] <= 0.12) continue;
      const tip = h[7] !== undefined;
      const n = part(skull, tip ? 'tip' : 'tuft', hair);
      const size = [h[3] * HAIR_FIT[0], h[4] * HAIR_FIT[1], h[5] * HAIR_FIT[2]] as const;
      n.position.set(h[0] * HAIR_FIT[0], HEAD_Y + h[1] * HAIR_FIT[1] * 0.84, h[2] * HAIR_FIT[2]);
      n.scale.set(size[0] * 0.78, size[1] * 0.73, size[2] * 0.86);
      n.rotation.set(h[7] ?? 0, h[0] * 0.65, (h[6] ?? 0) - h[0] * 0.19);
    }
    // Volle Krone: überlappende Schöpfe von der Stirn bis zum Hinterkopf
    if (look.hair !== 'mohawk' && look.hair !== 'cloud') {
      const lift = { crop: 0.7, headband: 0.8 }[look.hair] ?? 1;
      for (const [x, y, z, w] of CROWN) {
        const lock = part(skull, 'tuft', hair);
        lock.position.set(x, y, z);
        lock.scale.set(w, 0.085 * lift, 0.12);
        lock.rotation.set(-z * 2.4, x * 2, -x * 3.2);
      }
    }
    if (['spikes', 'flame', 'mohawk', 'ponytail'].includes(look.hair))
      for (let i = -5; i <= 5; i++) {
        const strand = part(skull, 'tip', hair);
        strand.position.set(
          i * (look.hair === 'mohawk' ? 0.01 : 0.032),
          look.hair === 'ponytail' ? 0.31 : 0.38 - 0.003 * i * i,
          0.065 + (i % 2) * 0.036,
        );
        strand.rotation.z = -i * 0.18 - 0.2;
        strand.scale.set(0.068, 0.105 + 0.018 * Math.cos(i * 4), 0.08);
        this.strands.push(strand);
      }
    for (const [side, s] of [
      ['L', 1],
      ['R', -1],
    ] as const) {
      const arm = joint(`arm${side}`, spine, s * 0.334, 0.52);
      part(arm, 'upperArm', look.skin, bulk * 0.84);
      const fore = joint(`fore${side}`, arm, 0, -0.34);
      const sleeve = seed % 3 === 0 && side === 'R';
      part(fore, 'forearm', sleeve ? look.shorts : look.skin, bulk * 0.88);
      if (seed % 2 === 0 || sleeve) {
        const tape = part(fore, 'forearm', sleeve ? look.trim : '#eee9db', bulk * 0.94);
        tape.position.y = -0.157;
        tape.scale.y *= 0.19;
      }
      part(fore, 'fist', look.skin, 0.85);
      const thumb = part(fore, 'fist', look.skin);
      thumb.scale.set(0.4, 0.55, 0.45);
      thumb.position.set(-s * 0.048, -0.16, 0.044);
      const fingers = part(fore, 'fist', look.skin);
      fingers.scale.set(0.58, 0.54, 0.69);
      fingers.position.set(0, -0.218, 0);
      fingers.scale.set(0.84, 0.65, 0.64);
      fingers.position.y = -0.19;
      const leg = joint(`leg${side}`, body, s * 0.125, -0.05);
      part(leg, 'thigh', look.skin, bulk);
      part(leg, 'shortsLeg', look.shorts, bulk * 1.08);
      const shin = joint(`shin${side}`, leg, 0, -0.45);
      part(shin, 'shin', look.skin, bulk);
      part(shin, 'kneepad', look.trim, bulk * 1.08);
      part(shin, 'shoe', look.shoe ?? (seed % 4 === 0 ? look.trim : '#f2f2f2'));
    }
    const facePatch = loft(SHAPES.head, 16, 12, {
      arc: [-1.05, 1.05],
      height: [0.062, 0.272],
      lift: 0.004,
    }).translate(0, -EYE.y, -EYE.z);
    this.face = new THREE.Mesh(
      facePatch,
      new THREE.MeshBasicMaterial({ map: faceTexture('neutral', this.faceType), transparent: true }),
    );
    this.face.position.set(0, EYE.y, EYE.z);
    skull.add(this.face);
    const back = loft(SHAPES.torso, 12, 10, {
      arc: [Math.PI - 0.8, Math.PI + 0.8],
      height: [0.2, 0.52],
      lift: 0.007,
    });
    const front = loft(SHAPES.torso, 8, 8, { arc: [-0.55, 0.55], height: [0.24, 0.43], lift: 0.012 });
    const numbers = new THREE.Mesh(
      required(mergeGeometries([back, front]), 'merged geometry'),
      new THREE.MeshBasicMaterial({
        map: numberTexture(look.number, look.trim, look.badge),
        transparent: true,
      }),
    );
    numbers.scale.set(bulk, 1, bulk);
    spine.add(numbers);
    this.root.scale.setScalar(look.scale * 0.96);
  }

  setExpression(e: Expression): void {
    if (e === this.expression) return;
    this.expression = e;
    this.face.material.map = faceTexture(e, this.faceType);
    this.face.material.needsUpdate = true;
  }
}

const gold = new THREE.Color(1, 0.62, 0.06),
  ember = new THREE.Color(2, 0.2, 0.01);
const HAIR = { cap: capGeometry, band: bandGeometry, tuft: tuftGeometry, tip: tipGeometry };
const isHair = (k: Kind): k is keyof typeof HAIR => k in HAIR;
const geometryFor = (k: Kind): THREE.BufferGeometry => (isHair(k) ? HAIR[k] : facetGeometry(k));
const hullFor = (k: Kind): THREE.BufferGeometry => (isHair(k) ? HAIR[k] : muscleGeometry(k));
/** Skalierte Einzelstücke brauchen eine skalierte Kontur */
const scaled = (k: Kind): boolean => k === 'tuft' || k === 'tip';

/** Tuschekontur: Rückseiten entlang der Normalen nach aussen schieben */
function inkMaterial(extrude: number): THREE.MeshBasicMaterial {
  const mat = new THREE.MeshBasicMaterial({ color: 0x0b0610, side: THREE.BackSide });
  if (extrude) {
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n transformed += normalize(normal) * ${extrude.toFixed(4)};`,
      );
    };
    mat.customProgramCacheKey = () => `ink${extrude}`;
  }
  return mat;
}

/** Alle Körperteile aller Figuren instanziert: je Form ein Aufruf plus Tuschekontur */
export class CharacterBatch {
  readonly group = new THREE.Group();
  readonly outline = new THREE.Group();
  private layers: { parts: Part[]; body: THREE.InstancedMesh; hull: THREE.InstancedMesh; scaled: boolean }[];
  private contactShadows?: THREE.InstancedMesh;
  private m = new THREE.Matrix4();
  private s = new THREE.Matrix4();

  constructor(readonly rigs: Rig[]) {
    const kinds = [...new Set(rigs.flatMap((r) => r.parts.map((p) => p.kind)))];
    const hairInk = inkMaterial(0);
    const bodyInk = inkMaterial(OUTLINE);
    this.layers = kinds.map((kind) => {
      const parts = rigs.flatMap((r) => r.parts.filter((p) => p.kind === kind));
      const make = (mat: THREE.Material, geo = geometryFor(kind)): THREE.InstancedMesh => {
        const mesh = new THREE.InstancedMesh(geo, mat, parts.length);
        mesh.frustumCulled = false;
        return mesh;
      };
      const mat = rimToon(0xffffff);
      mat.map =
        isHair(kind) || kind === 'torso' || kind === 'upperArm' || kind === 'forearm'
          ? null
          : muscleTexture(kind);
      const body = make(mat);
      const hull = make(scaled(kind) ? hairInk : bodyInk, hullFor(kind));
      parts.forEach((p, i) => body.setColorAt(i, p.color));
      this.group.add(body);
      this.outline.add(hull);
      return { parts, body, hull, scaled: scaled(kind) };
    });
    for (const r of rigs) this.group.add(r.root);
    this.group.add(this.outline);
    if (rigs.length >= 4) {
      // Nur ein weicher Lichtfleck am Boden. Keine gespiegelten Körperteile.
      const material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: `
          varying vec2 offset;
          void main(){
            offset=uv*2.-1.;
            gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
          }`,
        fragmentShader: `
          varying vec2 offset;
          void main(){
            float falloff=max(0.,1.-dot(offset,offset));
            gl_FragColor=vec4(.012,.008,.035,.32*falloff*falloff);
            #include <colorspace_fragment>
          }`,
      });
      this.contactShadows = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
        material,
        rigs.length >= 12 ? 12 : 4,
      );
      this.contactShadows.frustumCulled = false;
      this.group.add(this.contactShadows);
    }
  }

  update(): void {
    for (const r of this.rigs) r.root.updateMatrixWorld(true);
    const r = this.contactShadows;
    if (r) {
      for (let a = 0; a < r.count; a++) {
        const { position, scale } = this.rigs[a].root;
        const width = scale.x / (1 + Math.max(0, position.y) * 0.32);
        r.setMatrixAt(
          a,
          this.s.makeScale(width * 1.7, 1, width * 1.05).setPosition(position.x, 0.007, position.z),
        );
      }
      r.instanceMatrix.needsUpdate = true;
    }
    for (const { parts, body, hull, scaled } of this.layers) {
      parts.forEach((p, i) => {
        if (p.kind === 'collar' || p.kind === 'kneepad') {
          const tint = p.owner.energy;
          if ((p.tint ?? 0) !== tint) {
            p.tint = tint;
            body.setColorAt(i, tint === 2 ? gold : tint === 1 ? ember : p.color);
            if (body.instanceColor) body.instanceColor.needsUpdate = true;
          }
        }
        body.setMatrixAt(i, p.node.matrixWorld);
        if (!this.outline.visible) return;
        if (!scaled) return hull.setMatrixAt(i, p.node.matrixWorld);
        const s = p.node.scale;
        this.s.makeScale(1 + 0.04 / s.x, 1 + 0.04 / s.y, 1 + 0.04 / s.z);
        hull.setMatrixAt(i, this.m.multiplyMatrices(p.node.matrixWorld, this.s));
      });
      body.instanceMatrix.needsUpdate = true;
      if (this.outline.visible) hull.instanceMatrix.needsUpdate = true;
    }
  }

  /** Schnappschuss einer Figur als leuchtende Geisterkopie (Nachbild, Geistergestalt) */
  ghost(index: number, color: string, opacity: number): { obj: THREE.Group; mat: THREE.MeshBasicMaterial } {
    const r = this.rigs[index];
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const obj = new THREE.Group();
    r.root.updateMatrixWorld(true);
    for (const kind of new Set(r.parts.map((p) => p.kind))) {
      const parts = r.parts.filter((p) => p.kind === kind);
      const mesh = new THREE.InstancedMesh(geometryFor(kind), mat, parts.length);
      parts.forEach((p, i) => mesh.setMatrixAt(i, p.node.matrixWorld));
      mesh.frustumCulled = false;
      obj.add(mesh);
    }
    return { obj, mat };
  }
}
