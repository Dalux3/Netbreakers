import * as THREE from 'three';
import { Rng } from '../core/Rng';
import { ARENAS, type ArenaDef } from '../data/arenas';
import { buildCourt } from './Court';
import { Crowd } from './Crowd';
import { GeoBuilder } from './GeoBuilder';
import { canvasTexture, glow, toon } from './ToonMaterials';

export interface Arena {
  def: ArenaDef;
  group: THREE.Group;
  /** Teile, die bei flachem Hintergrund (Ultimate) ausgeblendet werden */
  scenery: THREE.Group;
  background: THREE.Color | THREE.Texture;
  excite(n: number): void;
  update(dt: number, time: number, awake:boolean): void;
}

export function buildArena(id: string, density: number, colors?: string[]): Arena {
  const def = ARENAS[id] ?? ARENAS.gym!;
  const group = new THREE.Group();
  const scenery = new THREE.Group();
  const b = new GeoBuilder();
  const rng = new Rng(5);
  const animated: ((t: number) => void)[] = [];
  let background: Arena['background'] = new THREE.Color(def.sky);

  const sun = new THREE.DirectionalLight(def.light, 1.55);
  sun.position.set(5, 12, 8);
  group.add(sun, new THREE.HemisphereLight(def.light, def.ambient, 1.05), buildCourt(def), scenery);

  const stands = (color: string): void => {
    for (let r = 0; r < def.crowd; r++) {
      const h = 0.25 + r * 0.55;
      for (const s of [-1, 1]) b.box(color, 0.85, h, 23, s * (9.3 + r * 0.85), h / 2, -2.5);
      b.box(color, 19, h, 0.85, 0, h / 2, -14.2 - r * 0.85);
    }
  };

  if (def.id === 'beach') {
    b.box('#29a7bc', 140, .1, 62, 0, -.12, -46, 'basic');
    for (let i=0; i<45; i++) b.box('#bcf3ed', 1+i%5, .025, .08, 24*Math.sin(i*29), -.055, -16-i*.54, 'basic');
    b.box('#f2ca85', 60, .1, 34, 0,-.09,0);
    const disc = new THREE.Mesh(new THREE.SphereGeometry(3,32,16),new THREE.MeshBasicMaterial({color:'#fff0ac'}));
    disc.position.set(-16,9,-42);
    scenery.add(disc);
    for (const side of [-1,1]) for (const i of [0,1,2]) {
      const x = side*(9+i*3), z = -9-i*3, height=5+i%2*2;
      b.box('#96613d',.34,height,.34,x,height/2,z);
      for (let j=0;j<7;j++) {
        const a=j*Math.PI*2/7;
        const leaf=new THREE.Mesh(new THREE.SphereGeometry(1,9,5),new THREE.MeshPhongMaterial({color:j%2 ? '#409957':'#298570'}));
        leaf.scale.set(1.6,.16,.52);
        leaf.rotation.order='YXZ';
        leaf.rotation.y=-a;
        leaf.rotation.z=-.28;
        leaf.position.set(x+Math.cos(a)*1.16,height-.25,z+Math.sin(a)*1.16);
        scenery.add(leaf);
      }
    }
  } else if (def.id === 'gym') {
    stands('#9c7447');
    b.box('#e7dcc3', 30, 9, 0.5, 0, 4.5, -16);
    b.box('#a8855a', 30, 1.4, 0.55, 0, 0.7, -15.95);
    for (const s of [-1, 1]) {
      b.box('#ddd0b4', 0.5, 9, 34, s * 12.5, 4.5, 0);
      for (let z = -12; z <= 8; z += 5) b.box('#cfe3ee', 0.1, 2.6, 3, s * 12.2, 6, z, 'basic');
    }
    for (let x = -10; x <= 10; x += 4) {
      b.box('#d8ecf7', 2.8, 2.4, 0.1, x, 6.3, -15.7, 'basic');
      b.box('#8a6f4d', 0.1, 2.4, 0.16, x, 6.3, -15.65);
    }
    for (const x of [-7.5, 7.5]) {
      b.box('#ffffff', 1.8, 1.1, 0.12, x, 3.7, -15.1);
      b.box('#ff6b1a', 0.7, 0.07, 0.7, x, 3.35, -14.7);
      b.box('#555f6b', 0.16, 0.16, 0.8, x, 3.9, -15.5);
    }
    ['#2f9e6a', '#c0392b', '#1f8ac0'].forEach((c, i) => b.box(c, 2.2, 1.7, 0.08, -4.4 + i * 4.4, 3.4, -15.65));
    b.box('#7c5b39', 6, 0.5, 0.8, -8, 0.25, -13);
  } else if (def.id === 'city') {
    stands('#3b4759');
    b.box('#273142', 44, 14, 0.5, 0, 7, -19);
    b.box('#0b0f17', 7, 2.4, 0.4, 0, 7.2, -18.4);
    b.box('#ff5252', 2.2, 1.4, 0.05, -1.8, 7.2, -18.1, 'basic');
    b.box('#40c4ff', 2.2, 1.4, 0.05, 1.8, 7.2, -18.1, 'basic');
    for (let x = -12; x <= 12; x += 6) {
      b.box('#8d99ae', 0.18, 1, 0.18, x, 10.4, -10);
      b.box('#ffffff', 1.7, 0.25, 0.7, x, 9.9, -10, 'basic');
    }
  } else if (def.id === 'rooftop') {
    stands('#2b2f4a');
    for (let i = 0; i < 70; i++) {
      const x = rng.range(-60, 60);
      const z = rng.range(-70, -26);
      const h = rng.range(4, 20);
      const w = rng.range(2.5, 6);
      b.box('#141a33', w, h, w, x, h / 2 - 6, z, 'basic');
      for (let k = 0; k < 7; k++) b.box(rng.chance(0.5) ? '#ffd36e' : '#7ee8ff', 0.35, 0.45, 0.05, x + rng.range(-w / 2.4, w / 2.4), rng.range(-4, h - 7), z + w / 2 + 0.05, 'basic');
    }
    for (const s of [-1, 1]) {
      b.box('#ff3cac', 0.08, 0.08, 27, s * 11.8, 1.15, -2.5, 'basic');
      b.box('#4dfff0', 0.08, 0.08, 27, s * 11.8, 0.55, -2.5, 'basic');
      for (let z = -16; z <= 11; z += 3) b.box('#4a4f72', 0.1, 1.2, 0.1, s * 11.8, 0.6, z);
    }
    b.box('#ff3cac', 23.6, 0.1, 0.1, 0, 1.15, -16, 'basic');
    const pts = new Float32Array(900);
    for (let i = 0; i < 900; i += 3) pts.set([rng.range(-90, 90), rng.range(4, 50), rng.range(-90, -40)], i);
    const stars = new THREE.BufferGeometry();
    stars.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    scenery.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: '#ffffff', size: 0.35 })));
  } else if (def.id === 'grand') {
    stands('#2c2440');
    b.box('#191228', 60, 20, 0.5, 0, 10, -23);
    for (let x = -14; x <= 14; x += 3.5) b.box(x % 7 === 0 ? '#ffcf3f' : '#ff4d6d', 2.4, 0.5, 0.1, x, 7.6, -22.6, 'basic');
    const beams: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.8, 14, 16, 1, true), glow(i % 2 ? '#7fb2ff' : '#ffb27f', 0.07));
      cone.position.set(-12 + i * 8, 9, -13);
      scenery.add(cone);
      beams.push(cone);
    }
    animated.push((t) => beams.forEach((c, i) => (c.rotation.z = Math.sin(t * 0.7 + i * 1.6) * 0.4)));
    for (const x of [-8, 8]) b.box('#c9a227', 0.7, 1, 0.7, x, 0.5, -11.5);
  } else {
    background = canvasTexture(4, 256, (g) => {
      const grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#3b2d6b');
      grad.addColorStop(0.45, '#ff8a6b');
      grad.addColorStop(0.62, '#ffd59a');
      grad.addColorStop(1, '#fff0dc');
      g.fillStyle = grad;
      g.fillRect(0, 0, 4, 256);
    });
    stands('#cdbd9c');
    b.box('#b7a583', 24, 1.6, 34, 0, -0.83, 0);
    for (const s of [-1, 1])
      for (let z = -16; z <= 8; z += 6) {
        b.add(new THREE.CylinderGeometry(0.55, 0.65, 7, 10).translate(s * 13.5, 3.5, z), '#efe6d2');
        b.box('#d4af37', 1.6, 0.4, 1.6, s * 13.5, 7.2, z);
      }
    b.add(new THREE.CircleGeometry(7, 32).translate(14, 9, -60), '#fff3c4', 'basic');
    const puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), toon('#fff4ea'), 90);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 90; i++) {
      const x = rng.range(-55, 55);
      const z = rng.range(-60, 15);
      m.makeScale(rng.range(2, 6), rng.range(0.8, 2), rng.range(2, 5)).setPosition(Math.abs(x) < 15 ? x + 30 * Math.sign(x || 1) : x, rng.range(-8, -3), z);
      puffs.setMatrixAt(i, m);
    }
    scenery.add(puffs);
    const stones = Array.from({ length: 9 }, (_, i) => {
      const s = new THREE.Mesh(new THREE.DodecahedronGeometry(rng.range(0.6, 1.6)), toon('#a8977c'));
      s.position.set((i % 2 ? 1 : -1) * rng.range(15, 26), rng.range(2, 10), rng.range(-35, -8));
      scenery.add(s);
      return s;
    });
    animated.push((t) => stones.forEach((s, i) => {
      s.position.y += Math.sin(t * 0.8 + i) * 0.004;
      s.rotation.y = t * 0.1 + i;
    }));
  }
  b.build(scenery);
  const dimmed: [THREE.Color,THREE.Color][]=[];
  scenery.traverse(o=>{
    if(o instanceof THREE.Mesh && o.material.color){
      const c=o.material.color.multiplyScalar(id === 'beach' ? 1 : .34);
      dimmed.push([c,c.clone()]);
    }
  });
  if(background instanceof THREE.Color) dimmed.push([background,background.clone()]);
  let exposure=1;
  const spot=new THREE.SpotLight(0xfff4db,95,22,.85,.84);
  spot.position.set(-2,11,1);
  const dust=new THREE.BufferGeometry();
  const motes=Array.from({length:180},(_,i)=>new THREE.Vector3(Math.sin(i*37)*4,i%31*.21,Math.cos(i*17)*7));
  dust.setFromPoints(motes);
  const haze=new THREE.Points(dust,new THREE.PointsMaterial({size:.028,transparent:true,opacity:.36,depthWrite:false}));
  group.add(spot,haze);

  const crowd = def.crowd ? new Crowd(def.crowd, density, colors) : null;
  if (crowd) scenery.add(crowd.group);

  return {
    def,
    group,
    scenery,
    background,
    excite: (n) => crowd?.excite(n),
    update: (dt, time, awake) => {
      const next=Math.max(.78,Math.min(1,exposure+dt*(awake?-4:2)));
      if(next!==exposure){
        exposure=next;
        for(const [c,original] of dimmed) c.copy(original).multiplyScalar(exposure);
        spot.intensity=95+(1-exposure)*84;
      }
      haze.position.y=.36*Math.sin(time*.64);
      crowd?.update(dt, time);
      for (const a of animated) a(time);
    },
  };
}
