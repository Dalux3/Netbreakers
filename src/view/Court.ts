import * as THREE from 'three';
import { BALANCE } from '../data/balance';
import type { ArenaDef } from '../data/arenas';
import { GeoBuilder } from './GeoBuilder';
import { canvasTexture, toon } from './ToonMaterials';

const { netH } = BALANCE.court;

/** Spielfeld, Netz und Antennen in Originalmassen */
export function buildCourt(def: ArenaDef): THREE.Group {
  const sand = def.id === 'beach';
  const halfW = sand ? 4 : BALANCE.court.halfW;
  const halfL = sand ? 8 : BALANCE.court.halfL;
  const group = new THREE.Group();
  // Versetzte Parkettstösse, Holzfasern und Hallenlicht in einer Textur.
  const floor = canvasTexture(512, 1024, (g) => {
    g.fillStyle = def.court;
    g.fillRect(0, 0, 512, 1024);
    let seed = 357;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    if (sand) {
      for (let i = 0; i < 24000; i++) {
        g.fillStyle = i % 2 ? '#fff4cb60' : '#a16b282b';
        g.fillRect(rand() * 512, rand() * 1024, 1 + rand() * 4, 1);
      }
      for (let i = 0; i < 120; i++) {
        g.fillStyle = '#9d623116';
        g.beginPath();
        g.ellipse(rand() * 512, rand() * 1024, 3, 7, rand() * 2 - 1, 0, Math.PI * 2);
        g.fill();
      }
    } else {
      for (let x = 0; x < 512; x += 16)
        for (let y = -rand() * 118; y < 1024; y += 118) {
          g.fillStyle = 'rgba(46,20,8,' + rand() * 0.085 + ')';
          g.fillRect(x, y, 16, 118);
          g.strokeStyle = '#50250023';
          g.lineWidth = 0.7;
          g.strokeRect(x, y, 16, 118);
          for (let i = 0; i < 14; i++) {
            const u = x + rand() * 16,
              v = y + rand() * 64;
            g.strokeStyle = i % 2 ? '#fff9ce18' : '#43261311';
            g.beginPath();
            g.moveTo(u, v);
            g.quadraticCurveTo(u + rand() * 3 - 1.5, v + 20, u, v + 50);
            g.stroke();
          }
        }
      const sheen = g.createLinearGradient(0, 0, 512, 80);
      for (const x of [0, 0.2, 0.5, 0.8, 1])
        sheen.addColorStop(x, x === 0.2 || x === 0.8 ? '#fff9e821' : '#14234a09');
      g.fillStyle = sheen;
      g.fillRect(0, 0, 512, 1024);
      g.fillStyle = '#fff7db11';
      g.fillRect(0, 341, 512, 342);
      for (const side of [-1, 1]) {
        g.save();
        g.translate(256, 512 + side * 417);
        g.scale(side, side);
        g.strokeStyle = '#ffffff39';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, 0, 45, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = '#ffffff42';
        g.beginPath();
        g.moveTo(-26, 4);
        g.lineTo(18, -33);
        g.lineTo(5, -5);
        g.lineTo(27, -5);
        g.lineTo(-16, 33);
        g.lineTo(-6, 4);
        g.fill();
        g.restore();
      }
    }
    if (!sand) {
      g.save();
      g.filter = 'blur(8px)';
      g.fillStyle = '#fffbd625';
      for (const x of [50, 430]) for (let y = 70; y < 970; y += 210) g.fillRect(x, y, 32, 92);
      g.restore();
    }
    g.strokeStyle = def.line;
    g.lineWidth = sand ? 4 : 3;
    g.strokeRect(2, 2, 508, 1020);
    if (!sand)
      for (const z of [341, 512, 683]) {
        g.beginPath();
        g.moveTo(0, z);
        g.lineTo(512, z);
        g.stroke();
      }
  });
  floor.anisotropy = 4;
  const court = new THREE.Mesh(
    new THREE.PlaneGeometry(halfW * 2, halfL * 2).rotateX(-Math.PI / 2),
    new THREE.MeshPhongMaterial({ map: floor, specular: sand ? 0 : 0x889abf, shininess: 38 }),
  );
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(24, 34).rotateX(-Math.PI / 2), toon(def.outer));
  outer.position.y = -0.012;
  group.add(court, outer);

  const mesh = canvasTexture(64, 64, (g) => {
    g.strokeStyle = 'rgba(30,30,40,.95)';
    g.lineWidth = 4;
    g.strokeRect(0, 0, 64, 64);
  });
  mesh.wrapS = mesh.wrapT = THREE.RepeatWrapping;
  mesh.repeat.set(60, 7);
  const net = new THREE.Mesh(
    new THREE.PlaneGeometry(halfW * 2 + 0.4, 1, 48, 8),
    new THREE.MeshBasicMaterial({ map: mesh, transparent: true, side: THREE.DoubleSide, depthWrite: false }),
  );
  net.name = 'weave';
  net.position.set(0, netH - 0.5, 0);
  const netGroup = new THREE.Group();
  netGroup.name = 'net';
  netGroup.add(net);
  group.add(netGroup);

  const b = new GeoBuilder();
  b.box('#ffffff', halfW * 2 + 0.4, 0.09, 0.05, 0, netH - 0.045, 0);
  b.box('#ffffff', halfW * 2 + 0.4, 0.04, 0.03, 0, netH - 1, 0);
  for (const s of [-1, 1]) {
    b.box('#39424e', 0.14, netH + 0.12, 0.14, s * (halfW + 0.45), (netH + 0.12) / 2, 0);
    b.box('#2d6cdf', 0.34, 1.3, 0.34, s * (halfW + 0.45), 0.65, 0);
    for (let i = 0; i < 8; i++)
      b.box(
        i % 2 ? '#ffffff' : '#e02b2b',
        0.035,
        0.225,
        0.035,
        s * halfW,
        netH - 1 + 0.11 + i * 0.225,
        0,
        'basic',
      );
  }
  for (const s of [-1, 1]) {
    const x = s * (halfW + 0.45);
    for (const h of [0.17, 1.15]) b.box('#ffffff', 0.354, 0.043, 0.354, x, h, 0);
    for (const h of [netH - 0.99, netH - 0.04]) b.box('#39424e', 0.28, 0.025, 0.025, s * (halfW + 0.3), h, 0);
    b.box('#ffffff', 0.05, 1, 0.024, s * halfW, netH - 0.5, 0);
  }
  b.build(netGroup);
  return group;
}
