import { required } from '../core/required';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Rng } from '../core/Rng';
import { SKIN_COLORS, HAIR_COLORS } from '../data/characters';
import { canvasTexture, toon } from './ToonMaterials';

const SHIRTS = ['#e8505b', '#f9d56e', '#14b1ab', '#7952b3', '#f3f3f3', '#3a86ff', '#ff9f1c', '#43aa8b'];
const FLASHES = 70;

interface Fan {
  x: number;
  y: number;
  z: number;
  ry: number;
  phase: number;
  size: number;
  /** Fahnenschwenker und Dauerjubler */
  keen: number;
}

const facet = (g: THREE.BufferGeometry): THREE.BufferGeometry => {
  const flat = g.index ? g.toNonIndexed() : g;
  flat.computeVertexNormals();
  return flat;
};

/** Instanziertes Publikum: Oberkörper, Köpfe, Haare, hochgerissene Arme und Blitzlichter (§11) */
export class Crowd {
  readonly group = new THREE.Group();
  private fans: Fan[] = [];
  private body: THREE.InstancedMesh;
  private head: THREE.InstancedMesh;
  private hair: THREE.InstancedMesh;
  private arms: THREE.InstancedMesh;
  private flashes: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private root = new THREE.Matrix4();
  private part = new THREE.Matrix4();
  private signs: THREE.Mesh[] = [];
  private cheer = 0;
  private idleT = 0;

  /** rows Reihen an den Seiten und hinter der gegnerischen Grundlinie */
  constructor(rows: number, density = 1, teams?: string[]) {
    const rng = new Rng(11);
    const seat = (x: number, y: number, z: number, ry: number): void => {
      this.fans.push({
        x: x + rng.range(-0.08, 0.08),
        y,
        z: z + rng.range(-0.08, 0.08),
        ry: ry + rng.range(-0.3, 0.3),
        phase: rng.range(0, 6.3),
        size: rng.range(0.88, 1.12),
        keen: rng.chance(0.18) ? 1 : 0,
      });
    };
    if (rows > 3) {
      const map = canvasTexture(1024, 256, (g) => {
        for (let row = 0; row < 4; row++)
          for (let j = 0; j < 34; j++) {
            const x = j * 31 + 12 + rng.range(-4, 4),
              y = 22 + row * 65 + rng.range(-6, 6);
            g.fillStyle = '#221e31';
            g.beginPath();
            g.arc(x, y, 11, 0, 7);
            g.fill();
            g.fillStyle = rng.pick(['#25324b', '#1b1832', '#3e283d', '#222238']);
            g.beginPath();
            g.ellipse(x, y + 32, 15, 26, 0, 0, 7);
            g.fill();
          }
      });
      for (const side of [-1, 0, 1]) {
        const backdrop = new THREE.Mesh(
          new THREE.PlaneGeometry(side ? 22 : 19, (rows - 3) * 0.55 + 0.45),
          new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
        );
        backdrop.position.set(side * 12.2, 2.12 + (rows - 3) * 0.275, side ? -2.5 : -17.1);
        backdrop.rotation.y = (-side * Math.PI) / 2;
        this.group.add(backdrop);
      }
    }
    if (rows)
      for (const side of [-1, 1]) {
        for (const flag of [true, false]) {
          const map = canvasTexture(256, 128, (g) => {
            g.fillStyle = teams?.[side > 0 ? 1 : 0] ?? '#1661ac';
            g.fillRect(0, 0, 256, 128);
            g.fillStyle = 'white';
            g.font = 'italic 900 64px Arial';
            g.textAlign = 'center';
            g.fillText(flag ? '★' : 'GO!', 128, 87);
          });
          const sign = new THREE.Mesh(
            new THREE.PlaneGeometry(1.25, 0.64),
            new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }),
          );
          sign.position.set(side * (flag ? 6 : 3.4), 2, -14.05);
          sign.userData.flag = flag;
          this.signs.push(sign);
          this.group.add(sign);
        }
      }
    for (let r = 0; r < Math.min(rows, 3); r++) {
      const y = 0.5 + r * 0.55;
      for (let z = -13; z <= 8; z += 0.66 / density) {
        seat(-9.3 - r * 0.85, y, z, Math.PI / 2);
        seat(9.3 + r * 0.85, y, z, -Math.PI / 2);
      }
      for (let x = -9; x <= 9; x += 0.66 / density) seat(x, y, -14.2 - r * 0.85, 0);
    }
    const mesh = (geo: THREE.BufferGeometry, colors: readonly string[], dim: number): THREE.InstancedMesh => {
      const silhouette = toon(0xffffff);
      silhouette.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          float edge=pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.0);
          outgoingLight=vec3(.009,.009,.018)+diffuseColor.rgb*(.16+.065*normal.y+.035*edge);
          #include <opaque_fragment>`,
        );
      };
      const m = new THREE.InstancedMesh(geo, silhouette, Math.max(1, this.fans.length));
      m.count = this.fans.length;
      m.frustumCulled = false;
      const c = new THREE.Color();
      for (let i = 0; i < this.fans.length; i++)
        m.setColorAt(
          i,
          c
            .set(teams && colors === SHIRTS && i % 4 ? teams[Number(this.fans[i].x > 0)] : rng.pick(colors))
            .multiplyScalar(rng.range(dim, 1)),
        );
      this.group.add(m);
      return m;
    };
    // Trapez-Oberkörper mit breiten Schultern, kantiger Kopf mit Kinn
    const torso = new THREE.CylinderGeometry(0.24, 0.15, 0.52, 6).scale(1.12, 1, 0.7);
    this.body = mesh(facet(torso), SHIRTS, 0.65);
    this.head = mesh(
      facet(new THREE.IcosahedronGeometry(0.145, 1).scale(0.92, 1.12, 0.95).translate(0, 0.45, 0)),
      SKIN_COLORS,
      0.8,
    );
    this.hair = mesh(
      facet(
        new THREE.SphereGeometry(0.16, 7, 3, 0, Math.PI * 2, 0, Math.PI * 0.55)
          .rotateX(-0.45)
          .translate(0, 0.49, -0.012),
      ),
      HAIR_COLORS,
      0.8,
    );
    // Arme mit Fäusten, Drehpunkt an den Schultern
    const limbs = [-1, 1].flatMap((s) => [
      new THREE.CapsuleGeometry(0.052, 0.32, 1, 5).rotateZ(-s * 0.35).translate(s * 0.27, 0.19, 0),
      new THREE.SphereGeometry(0.075, 5, 4).translate(s * 0.34, 0.39, 0),
    ]);
    this.arms = mesh(required(mergeGeometries(limbs), 'merged geometry'), SKIN_COLORS, 0.8);

    const points = new THREE.BufferGeometry();
    points.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FLASHES * 3).fill(-99), 3));
    this.flashes = new THREE.Points(
      points,
      new THREE.PointsMaterial({
        color: '#ffffff',
        size: 0.105,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.flashes.frustumCulled = false;
    this.group.add(this.flashes);
    this.place(0);
  }

  excite(amount: number): void {
    this.cheer = Math.min(1.8, this.cheer + amount);
  }

  update(dt: number, time: number): void {
    this.cheer = Math.max(0, this.cheer - dt * 0.4);
    this.idleT += dt;
    // Ohne Jubel reicht ein gemächlicher Takt
    if (this.cheer <= 0 && this.idleT < 0.12) return;
    this.idleT = 0;
    this.place(time);
  }

  private place(time: number): void {
    const mood = Math.min(1, this.cheer);
    this.signs.forEach((s, i) => {
      s.rotation.z = Math.sin(time * 3 + i) * (s.userData.flag ? 0.35 : 0.07);
      s.position.y = 1.95 + mood * 0.48 + 0.08 * Math.sin(time * 4 + i);
    });
    this.fans.forEach((f, i) => {
      const type = i % 6,
        motion = i % 4;
      const wave = Math.max(0, Math.sin(time * 9 + (f.x + f.z) * 0.55 + f.phase * 0.2));
      const sway = Math.sin(time * (motion === 1 ? 3 : 1.6) + f.phase) * (motion === 1 ? 0.09 : 0.035);
      this.root
        .makeRotationY(f.ry)
        .setPosition(
          f.x + sway,
          f.y + wave * mood * (motion === 2 ? 0.52 : 0.22) + 0.03 * Math.sin(time * (motion + 1) + f.phase),
          f.z,
        );
      this.root.multiply(this.part.makeScale(f.size, f.size, f.size));
      this.body.setMatrixAt(
        i,
        this.part.makeScale(0.79 + 0.09 * type, 1 + (type % 3) * 0.06, 1).premultiply(this.root),
      );
      this.head.setMatrixAt(i, this.root);
      this.hair.setMatrixAt(
        i,
        this.part
          .makeScale(0.94 + (type % 3) * 0.1, 1 + type * 0.08, 1)
          .setPosition(0, -0.035 * type, 0)
          .premultiply(this.root),
      );
      // Arme: im Schoss klein, beim Jubel ganz nach oben
      const raise = Math.max(
        f.keen * (0.6 + 0.4 * Math.sin(time * 5 + f.phase)),
        mood * (motion === 3 ? 0.6 + 0.4 * Math.cos(time * 13) : 0.55 + 0.45 * wave),
      );
      this.part.makeScale(0.55 + raise * 0.45, 0.12 + raise * 0.95, 1).setPosition(0, 0.16, 0.03);
      this.arms.setMatrixAt(i, this.part.premultiply(this.root));
    });
    for (const m of [this.body, this.head, this.hair, this.arms]) m.instanceMatrix.needsUpdate = true;
    const pos = this.flashes.geometry.getAttribute('position') as THREE.BufferAttribute;
    const calm = document.body.classList.contains('calm');
    for (let i = 0; i < FLASHES; i++) {
      const f = this.fans[Math.floor(Math.random() * this.fans.length)];
      if (!calm && f && Math.random() < mood * 0.22) pos.setXYZ(i, f.x, f.y + 0.7, f.z);
      else pos.setXYZ(i, 0, -99, 0);
    }
    pos.needsUpdate = true;
  }
}
