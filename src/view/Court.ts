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
  const floor = canvasTexture(256, 512, (g) => {
    g.fillStyle = def.court;
    g.fillRect(0, 0, 256, 512);
    if (sand) {
      for (let i=0; i<6400; i++) {
        g.fillStyle = i%2 ? '#fff4cb60' : '#a16b282b';
        g.fillRect(Math.sin(i*31)*128+128, Math.cos(i*27)*256+256, i%4+1, 1);
      }
    } else for (let x = 0; x < 256; x += 12) {
      g.fillStyle = `rgba(0,0,0,${0.03 + ((x * 7) % 5) * 0.012})`;
      g.fillRect(x, 0, 11, 512);
      g.fillStyle = 'rgba(0,0,0,.14)';
      g.fillRect(x, (x * 53) % 512, 12, 2);
    }
    g.strokeStyle = def.line;
    g.lineWidth = 4;
    g.strokeRect(2, 2, 252, 508);
    if (!sand) for (const z of [256 - 85, 256, 256 + 85]) {
      g.beginPath();
      g.moveTo(0, z);
      g.lineTo(256, z);
      g.stroke();
    }
  });
  const court = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2, halfL * 2).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({map:floor,specular:sand ? 0 : 0x889abf,shininess:38}));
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
  const net = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2 + 0.4, 1), new THREE.MeshBasicMaterial({ map: mesh, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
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
    for (let i = 0; i < 8; i++) b.box(i % 2 ? '#ffffff' : '#e02b2b', 0.035, 0.225, 0.035, s * halfW, netH - 1 + 0.11 + i * 0.225, 0, 'basic');
  }
  b.build(netGroup);
  return group;
}
