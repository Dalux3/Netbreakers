import * as THREE from 'three';
import { canvasTexture, glow } from '../../ToonMaterials';
import type { Effects } from './Effects';

type Follow = () => THREE.Vector3Like;

const fade = (k: number): number => Math.min(1, k * 9) * Math.min(1, (1 - k) * 4);

/**
 * Gezackte Anime-Flamme als kamerazugewandtes Rechteck hinter der Figur:
 * harte Farbstufen (Tintenrand, weisse Kante, Farbe, durchscheinender Kern), ruckartig im 14-Hz-Takt.
 */
export function flameMesh(
  color: string,
  width: number,
  height: number,
  hot: number,
): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      color: { value: new THREE.Color(color) },
      hot: { value: hot },
      time: { value: 0 },
      fade: { value: 1 },
      seed: { value: Math.random() * 9 },
      size: { value: new THREE.Vector2(width, height) },
    },
    vertexShader: `uniform vec2 size; varying vec2 vUv;
      void main(){ vUv = uv; vec4 c = modelViewMatrix*vec4(0.0,0.0,0.0,1.0);
        c.xyz += normalize(c.xyz)*0.55; // hinter die Figur schieben
        c.xy += position.xy*size; gl_Position = projectionMatrix*c; }`,
    fragmentShader: `uniform vec3 color; uniform float time; uniform float fade; uniform float seed; uniform float hot; varying vec2 vUv;
      float tri(float x){ return abs(fract(x)-0.5)*2.0; }
      float hash(float n){ return fract(sin(n)*43758.5453); }
      void main(){
        vec2 q = vUv*2.0-1.0;
        float frame = floor(time*14.0);
        vec2 d = vec2(q.x, (q.y+0.4)*(q.y > -0.4 ? 0.6 : 1.6));
        float a = atan(d.x, d.y); // 0 = oben
        float up = 0.5+0.5*cos(a);
        float flow = abs(a) + time*1.5; // Zacken wandern nach oben
        float x = flow*3.1 + seed + (a < 0.0 ? 40.0 : 0.0);
        float tooth = pow(1.0-tri(x), 2.4) * (0.35+0.65*hash(floor(x)+frame*7.13));
        float fine = pow(1.0-tri(flow*8.0 - time*2.0 + seed), 2.0);
        float R = 0.46 + tooth*(0.14+0.4*up) + fine*0.07*(0.3+up);
        float r = length(d)/R;
        if (r > 1.0) discard;
        vec4 col;
        if (r > 0.93) col = vec4(color*0.06, 0.9);
        else if (r > 0.82) col = vec4(mix(color, vec3(1.0), hot)*(1.0+hot*0.12), 0.95);
        else if (r > 0.63) col = vec4(color, 0.82);
        else col = vec4(color, 0.1 + 0.24*step(0.62, fract(q.y*2.6 - time*5.5 + q.x*q.x*2.5)));
        gl_FragColor = vec4(col.rgb, col.a*fade);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  return mesh;
}

/** Aufsteigende Gesteinssplitter rund um die Figur */
export function debris(fx: Effects, follow: Follow, color: string, life: number): void {
  const N = 22;
  const mesh = new THREE.InstancedMesh(
    new THREE.TetrahedronGeometry(1),
    new THREE.MeshBasicMaterial({ transparent: true }),
    N,
  );
  mesh.frustumCulled = false;
  const dark = new THREE.Color('#191020');
  const lit = new THREE.Color(color);
  const seeds = Array.from({ length: N }, (_, i) => {
    mesh.setColorAt(i, i % 3 ? dark : lit);
    return {
      a: Math.random() * Math.PI * 2,
      r: 0.7 + Math.random() * 1.5,
      phase: Math.random(),
      s: 0.04 + Math.random() * 0.085,
    };
  });
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  fx.add(mesh, life, (k, t) => {
    const f = follow();
    seeds.forEach((d, i) => {
      const h = (d.phase + t * 0.55) % 1;
      v.set(f.x + Math.cos(d.a) * d.r, h * h * 3.2 + 0.05, f.z + Math.sin(d.a) * d.r);
      q.setFromEuler(e.set(t * 3 + d.a, t * 2 + d.phase * 6, 0));
      mesh.setMatrixAt(i, m.compose(v, q, s.setScalar(d.s * (1 - h * 0.6) * fade(k))));
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
}

/** Knisternde Kurzblitze am Körper */
export function crackle(fx: Effects, follow: Follow, color: string, life: number): void {
  let last = -1;
  const around = (f: THREE.Vector3Like): THREE.Vector3 =>
    new THREE.Vector3(
      f.x + (Math.random() - 0.5) * 1.7,
      f.y + Math.random() * 2.3,
      f.z + (Math.random() - 0.5) * 1.2,
    );
  fx.add(new THREE.Group(), life, (_, t) => {
    const step = Math.floor(t * 11);
    if (step === last) return;
    last = step;
    const f = follow();
    const from = around(f);
    fx.lightning(from, from.clone().lerp(around(f), 0.75), color, 0.1, 0.018);
  });
}

let star: THREE.CanvasTexture | null = null;
let burst: THREE.CanvasTexture | null = null;

/** Spitzer Stern mit n Zacken, abwechselnd lang und kurz */
function spikes(n: number, inner: number, jitter: number): THREE.CanvasTexture {
  return canvasTexture(256, 256, (g) => {
    g.translate(128, 128);
    g.fillStyle = '#fff';
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 ? inner : 126 * (1 - Math.random() * jitter);
      const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
  });
}

const sprite = (map: THREE.Texture, color: string, depthTest: boolean): THREE.Sprite =>
  new THREE.Sprite(
    new THREE.SpriteMaterial({
      map,
      color,
      transparent: true,
      depthWrite: false,
      depthTest,
      blending: THREE.AdditiveBlending,
    }),
  );

/** Gezackter Trefferblitz */
export function impactStar(fx: Effects, at: THREE.Vector3Like, color: string, size: number): void {
  burst ??= spikes(11, 34, 0.5);
  const turn = Math.random() * Math.PI;
  for (const [c, scale] of [
    [color, 1],
    ['#ffffff', 0.55],
  ] as const) {
    const s = sprite(burst, c, false);
    s.position.set(at.x, at.y, at.z);
    s.material.rotation = turn + scale;
    fx.add(s, 0.17, (k) => {
      s.scale.setScalar(size * scale * (0.55 + 0.75 * Math.min(1, k * 3.5)));
      s.material.opacity = 1 - k * k;
    });
  }
}

/** Augenblitz: Stern auf beiden Augen und ein waagrechter Lichtstrich */
export function eyeGlint(fx: Effects, face: THREE.Object3D, color: string, life: number): void {
  star ??= spikes(4, 11, 0);
  for (const x of [-0.062, 0.062, 0]) {
    const s = sprite(star, x ? color : '#ffffff', true);
    fx.add(s, life, (k, t) => {
      face.localToWorld(s.position.set(x, 0.004, 0.05));
      const pulse = Math.min(1, k * 5) * (1 + 0.25 * Math.sin(t * 34)) * Math.min(1, (1 - k) * 5);
      if (x) s.scale.set(0.22 * pulse, 0.13 * pulse, 1);
      else s.scale.set(1.1 * pulse, 0.028, 1);
      s.material.opacity = x ? 1 : 0.7;
    });
  }
}

/** Leuchtende Kristall-Fäuste (Block-Fähigkeiten) */
export function hands(fx: Effects, follow: Follow, color: string, life: number): void {
  for (const side of [-0.3, 0.3]) {
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.19), glow(color, 0.45));
    fx.add(shard, life, (k, t) => {
      const f = follow();
      shard.position.set(f.x + side, f.y + 2.35, f.z);
      shard.rotation.set(t * 7, t * 9 * Math.sign(side), 0);
      shard.scale.setScalar((1 + Math.sin(t * 40) * 0.22) * fade(k));
    });
  }
}
