import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HAIR_STYLES } from '../data/characters';
import { loft } from './body/loft';
import { bandGeometry, capGeometry, muscleGeometry, muscleTexture, SHAPES, tipGeometry, tuftGeometry, type Muscle } from './body/muscles';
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
  /** Muskelmasse (1 = normal) */
  bulk?: number;
}

export type JointName = 'body' | 'spine' | 'neck' | 'armL' | 'armR' | 'foreL' | 'foreR' | 'legL' | 'legR' | 'shinL' | 'shinR';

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
const EYE = { y: 0.173, z: 0.13 };

/** Gelenk-Hierarchie eines Spielers. Gezeichnet wird gesammelt über CharacterBatch. */
export class Rig {
  energy=0;
  private strands:THREE.Object3D[]=[];
  bounce(vy:number,time:number):void {
    this.strands.forEach((n,i)=>n.rotation.x=.18+Math.sin(time*13+i*.6)*.065+Math.max(-.5,Math.min(.5,vy*.062)));
  }
  readonly root = new THREE.Group();
  readonly joints = {} as Record<JointName, THREE.Object3D>;
  readonly parts: Part[] = [];
  /** Gesicht; Ursprung liegt zwischen den Augen */
  readonly face: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private expression: Expression = 'neutral';

  constructor(look: Look) {
    const bulk = look.bulk ?? 1;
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
      this.parts.push({ owner:this,node: n, color: new THREE.Color(color), kind });
      return n;
    };
    const body = joint('body', this.root, 0, HIP);
    part(body, 'pelvis', look.shorts);
    const spine = joint('spine', body, 0, 0.06);
    const build=look.hair==='ponytail'||look.hair==='buns'?0:look.number%4;
    spine.scale.set([.84,.92,1.04,1.12][build]!,[.97,.91,1.1,1][build]!,1);
    part(spine, 'torso', look.jersey, bulk);
    part(spine, 'collar', look.trim, bulk);
    const neck = joint('neck', spine, 0, 0.6);
    part(neck, 'neck', look.skin, bulk);
    part(neck, 'head', look.skin);
    if (look.hair !== 'mohawk') part(neck, 'cap', look.hairColor);
    if (look.hair === 'headband') part(neck, 'band', look.trim);
    for (const h of HAIR_STYLES[look.hair]!.boxes) {
      // flache Deckel ersetzt die Haarschale
      if (h[3] >= 0.4 && h[4] <= 0.12) continue;
      const tip = h[7] !== undefined;
      const n = part(neck, tip ? 'tip' : 'tuft', look.hairColor);
      const size = [h[3] * HAIR_FIT[0], h[4] * HAIR_FIT[1], h[5] * HAIR_FIT[2]] as const;
      n.position.set(h[0] * HAIR_FIT[0], HEAD_Y + h[1] * HAIR_FIT[1], h[2] * HAIR_FIT[2]);
      n.scale.set(size[0]*.78,size[1]*.9,size[2]*.86);
      n.rotation.set(h[7] ?? 0, h[0] * 0.65, (h[6] ?? 0) - h[0] * 0.19);
    }
    if(look.hair!=='crop') for(let i=-5;i<=5;i++){
      const strand=part(neck,'tip',look.hairColor);
      strand.position.set(i*.032,.38-.003*i*i,.065+(i%2)*.036);
      strand.rotation.z=-i*.18-.2;
      strand.scale.set(.068,.16+.032*Math.cos(i*4),.08);
      this.strands.push(strand);
    }
    for (const [side, s] of [['L', 1], ['R', -1]] as const) {
      const arm = joint(`arm${side}`, spine, s * 0.334, 0.52);
      part(arm, 'upperArm', look.skin, bulk*.84);
      const fore = joint(`fore${side}`, arm, 0, -0.34);
      part(fore, 'forearm', look.skin, bulk*.88);
      part(fore, 'fist', look.skin,.85);
      const thumb=part(fore,'fist',look.skin);
      thumb.scale.set(.4,.55,.45);
      thumb.position.set(-s*.048,-.16,.044);
      const fingers=part(fore,'fist',look.skin);
      fingers.scale.set(.68,.62,.8);
      fingers.position.set(0,-.218,0);
      const leg = joint(`leg${side}`, body, s * 0.125, -0.05);
      part(leg, 'thigh', look.skin, bulk);
      part(leg, 'shortsLeg', look.shorts, bulk);
      const shin = joint(`shin${side}`, leg, 0, -0.45);
      part(shin, 'shin', look.skin, bulk);
      part(shin, 'kneepad', look.trim, bulk * 1.08);
      part(shin, 'shoe', '#f2f2f2');
    }
    const facePatch = loft(SHAPES.head, 16, 12, { arc: [-1.05, 1.05], height: [0.062, 0.272], lift: 0.004 }).translate(0, -EYE.y, -EYE.z);
    this.face = new THREE.Mesh(facePatch, new THREE.MeshBasicMaterial({ map: faceTexture('neutral'), transparent: true }));
    this.face.position.set(0, EYE.y, EYE.z);
    neck.add(this.face);
    const back = loft(SHAPES.torso, 12, 10, { arc: [Math.PI - 0.8, Math.PI + 0.8], height: [0.2, 0.52], lift: 0.007 });
    const front = loft(SHAPES.torso, 8, 8, { arc: [-0.55, 0.55], height: [0.24, 0.43], lift: 0.012 });
    const numbers = new THREE.Mesh(mergeGeometries([back, front])!, new THREE.MeshBasicMaterial({ map: numberTexture(look.number, look.trim), transparent: true }));
    numbers.scale.set(bulk, 1, bulk);
    spine.add(numbers);
    this.root.scale.setScalar(look.scale * 0.96);
  }

  setExpression(e: Expression): void {
    if (e === this.expression) return;
    this.expression = e;
    this.face.material.map = faceTexture(e);
    this.face.material.needsUpdate = true;
  }
}

const mirrored:Partial<Record<Kind,[number,number,number]>>={
  torso:[.24,.34,.3],head:[.17,.2,.18],upperArm:[.09,.2,-.16],thigh:[.11,.25,-.2],shin:[.085,.22,-.21],
};
const ice=new THREE.Color(.44,2,2),ember=new THREE.Color(2,.2,.01);
const HAIR = { cap: capGeometry, band: bandGeometry, tuft: tuftGeometry, tip: tipGeometry };
const isHair = (k: Kind): k is keyof typeof HAIR => k in HAIR;
const geometryFor = (k: Kind): THREE.BufferGeometry => (isHair(k) ? HAIR[k] : muscleGeometry(k));
/** Skalierte Einzelstücke brauchen eine skalierte Kontur */
const scaled = (k: Kind): boolean => k === 'tuft' || k === 'tip';

/** Tuschekontur: Rückseiten entlang der Normalen nach aussen schieben */
function inkMaterial(extrude: number): THREE.MeshBasicMaterial {
  const mat = new THREE.MeshBasicMaterial({ color: 0x0b0610, side: THREE.BackSide });
  if (extrude) {
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normalize(normal) * ${extrude.toFixed(4)};`);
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
  private reflection?: THREE.InstancedMesh;
  private m = new THREE.Matrix4();
  private s = new THREE.Matrix4();

  constructor(readonly rigs: Rig[]) {
    const kinds = [...new Set(rigs.flatMap((r) => r.parts.map((p) => p.kind)))];
    const hairInk = inkMaterial(0);
    const bodyInk = inkMaterial(OUTLINE);
    this.layers = kinds.map((kind) => {
      const parts = rigs.flatMap((r) => r.parts.filter((p) => p.kind === kind));
      const make = (mat: THREE.Material): THREE.InstancedMesh => {
        const mesh = new THREE.InstancedMesh(geometryFor(kind), mat, parts.length);
        mesh.frustumCulled = false;
        return mesh;
      };
      const mat = rimToon(0xffffff);
      mat.map = isHair(kind)||kind==='torso'||kind==='upperArm'||kind==='forearm' ? null : muscleTexture(kind);
      const body = make(mat);
      const hull = make(scaled(kind) ? hairInk : bodyInk);
      parts.forEach((p, i) => body.setColorAt(i, p.color));
      this.group.add(body);
      this.outline.add(hull);
      return { parts, body, hull, scaled: scaled(kind) };
    });
    for (const r of rigs) this.group.add(r.root);
    this.group.add(this.outline);
    if(rigs.length>=12){
      // Vereinfachtes Spiegelbild aus den Gelenken, ein Drawcall ohne zweiten Renderpass.
      const material=new THREE.ShaderMaterial({
        transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,
        vertexShader:`
          varying vec3 tint;
          varying vec3 floorPos;
          void main(){
            vec3 w=(instanceMatrix*vec4(position,1.)).xyz;
            w.y=-abs(w.y);
            float f=cameraPosition.y/max(0.001,cameraPosition.y-w.y);
            floorPos=mix(cameraPosition,w,f);
            tint=instanceColor;
            gl_Position=projectionMatrix*viewMatrix*vec4(floorPos.x,.005,floorPos.z,1.);
          }`,
        fragmentShader:`
          varying vec3 tint;
          varying vec3 floorPos;
          void main(){
            if(abs(floorPos.x)>4.5 || abs(floorPos.z)>9.) discard;
            gl_FragColor=vec4(tint,.055);
            #include <colorspace_fragment>
          }`,
      });
      this.reflection=new THREE.InstancedMesh(new THREE.SphereGeometry(1,7,5),material,12*8);
      this.reflection.frustumCulled=false;
      this.group.add(this.reflection);
    }
  }

  update(): void {
    for (const r of this.rigs) r.root.updateMatrixWorld(true);
    const r=this.reflection;
    if(r){
      let i=0;
      for(let a=0;a<12;a++) for(const part of this.rigs[a]!.parts){
        const shape=mirrored[part.kind];
        if(!shape) continue;
        const [w,h,y]=shape;
        this.s.makeScale(w,h,w).setPosition(0,y,0);
        r.setMatrixAt(i,this.m.multiplyMatrices(part.node.matrixWorld,this.s));
        r.setColorAt(i++,part.color);
      }
      r.count=i;
      r.instanceMatrix.needsUpdate=true;
    }
    for (const { parts, body, hull, scaled } of this.layers) {
      parts.forEach((p, i) => {
        if(p.kind==='cap'||p.kind==='tip'||p.kind==='tuft'||p.kind==='collar'||p.kind==='kneepad'){
          const tint=p.owner.energy;
          if((p.tint??0)!==tint){
            p.tint=tint;
            body.setColorAt(i,tint===2?ice:tint===1&&!isHair(p.kind)?ember:p.color);
            body.instanceColor!.needsUpdate=true;
          }
        }
        body.setMatrixAt(i, p.node.matrixWorld);
        if (!scaled) return hull.setMatrixAt(i, p.node.matrixWorld);
        const s = p.node.scale;
        this.s.makeScale(1 + 0.04 / s.x, 1 + 0.04 / s.y, 1 + 0.04 / s.z);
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
