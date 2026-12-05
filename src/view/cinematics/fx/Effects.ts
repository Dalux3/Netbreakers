import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { glow } from '../../ToonMaterials';

/** Ein kurzlebiges Objekt in der Szene: update bekommt den Fortschritt 0..1 */
interface Live {
  obj: THREE.Object3D;
  t: number;
  life: number;
  update(k: number, t: number): void;
}

/** Verwaltet Effekt-Objekte und räumt sie nach Ablauf auf */
export class Effects {
  readonly group = new THREE.Group();
  private live: Live[] = [];

  add(obj: THREE.Object3D, life: number, update: (k: number, t: number) => void = () => {}): void {
    this.group.add(obj);
    this.live.push({ obj, t: 0, life, update });
    update(0, 0);
  }

  update(dt: number): void {
    this.live = this.live.filter((l) => {
      l.t += dt;
      if (l.t >= l.life) {
        this.drop(l.obj);
        return false;
      }
      l.update(l.t / l.life, l.t);
      return true;
    });
  }

  clear(): void {
    for (const l of this.live) this.drop(l.obj);
    this.live = [];
  }

  get count(): number {
    return this.live.length;
  }

  private drop(obj: THREE.Object3D): void {
    this.group.remove(obj);
    obj.traverse((o) => {
      const mesh = o as THREE.Mesh;
      // Die geteilte Figuren-Geometrie (Nachbilder) bleibt erhalten
      if (mesh.geometry && mesh.geometry.type !== 'RoundedBoxGeometry') mesh.geometry.dispose();
      (mesh.material as THREE.Material | undefined)?.dispose?.();
    });
  }

  /** Ring am Boden, der sich ausbreitet */
  shockwave(x: number, z: number, color: string, radius = 3.5, life = 0.55, y = 0.05): void {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 48).rotateX(-Math.PI / 2), glow(color));
    m.position.set(x, y, z);
    this.add(m, life, (k) => {
      m.scale.setScalar(0.1 + radius * (1 - (1 - k) ** 3));
      (m.material as THREE.MeshBasicMaterial).opacity = 1 - k;
    });
  }

  /** Animierte Fresnel-Aura um eine Figur */
  aura(follow: () => { x: number; y: number; z: number }, color: string, life: number, size = 1, strength = 0.75): void {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { color: { value: new THREE.Color(color) }, time: { value: 0 }, fade: { value: strength } },
      vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY; uniform float time;
        void main(){ vec3 p = position; float w = sin(p.y*9.0 - time*14.0 + p.x*7.0)*0.09*(p.y+1.0);
          p.x *= 1.0 + w; p.z *= 1.0 + w; vY = position.y;
          vec4 mv = modelViewMatrix*vec4(p,1.0); vV = -mv.xyz; vN = normalMatrix*normal; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vV; varying float vY; uniform vec3 color; uniform float time; uniform float fade;
        void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6);
          float s = 0.65 + 0.35*sin(vY*14.0 - time*22.0);
          gl_FragColor = vec4(color, f*s*fade*(1.0 - smoothstep(0.35, 1.0, vY))); }`,
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), mat);
    m.scale.set(0.75 * size, 1.55 * size, 0.75 * size);
    this.add(m, life, (k, t) => {
      const p = follow();
      m.position.set(p.x, p.y + 1.15 * size, p.z);
      mat.uniforms.time!.value = t;
      mat.uniforms.fade!.value = strength * Math.min(1, k * 8) * Math.min(1, (1 - k) * 4);
    });
  }

  /** Zackiger Blitz zwischen zwei Punkten */
  lightning(from: THREE.Vector3, to: THREE.Vector3, color: string, life = 0.25, width = 0.06): void {
    const parts: THREE.BufferGeometry[] = [];
    const dummy = new THREE.Object3D();
    let prev = from.clone();
    for (let i = 1; i <= 9; i++) {
      const next = from.clone().lerp(to, i / 9);
      if (i < 9) next.add(new THREE.Vector3().randomDirection().multiplyScalar(0.45));
      dummy.position.copy(prev).lerp(next, 0.5);
      dummy.scale.set(width, width, prev.distanceTo(next));
      dummy.lookAt(next);
      dummy.updateMatrix();
      parts.push(new THREE.BoxGeometry(1, 1, 1).applyMatrix4(dummy.matrix));
      prev = next;
    }
    const mat = glow(color);
    const bolt = new THREE.Mesh(mergeGeometries(parts)!, mat);
    this.add(bolt, life, (k) => {
      mat.opacity = 1 - k;
      bolt.visible = Math.floor(k * 14) % 4 !== 2;
    });
  }

  /** Halbkugel-Kuppel */
  dome(x: number, z: number, color: string, radius: number, life: number): void {
    const g = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), glow(color, 0.2));
    const wire = new THREE.Mesh(new THREE.SphereGeometry(1.01, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity: 0.45 }));
    g.add(shell, wire);
    g.position.set(x, 0, z);
    this.add(g, life, (k, t) => {
      g.scale.setScalar(radius * Math.min(1, k * 6) * (1 + Math.sin(t * 9) * 0.025));
      g.rotation.y = t * 0.8;
      wire.material.opacity = 0.45 * Math.min(1, (1 - k) * 4);
      (shell.material as THREE.MeshBasicMaterial).opacity = 0.2 * Math.min(1, (1 - k) * 4);
    });
  }

  /** Ringe, die einen Punkt umkreisen (Gravity Set) */
  rings(follow: () => THREE.Vector3Like, color: string, life: number): void {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) g.add(new THREE.Mesh(new THREE.TorusGeometry(0.4 + i * 0.22, 0.018, 6, 40), glow(color)));
    this.add(g, life, (k, t) => {
      g.position.copy(follow());
      g.children.forEach((c, i) => c.rotation.set(t * (2 + i), t * (1.3 - i), i));
      g.scale.setScalar(Math.min(1, k * 7) * Math.min(1, (1 - k) * 5));
    });
  }
}
