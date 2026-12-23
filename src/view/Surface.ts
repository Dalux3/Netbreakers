import * as THREE from 'three';
import type { Match } from '../sim/Match';
import type { Particles } from './cinematics/fx/Particles';
export function surface(m: Match, group: THREE.Group, particles: Particles) {
  const net = group.getObjectByName('weave') as THREE.Mesh;
  let wave = -1,
    center = 0,
    dir = 1;
  m.events.on('netHit', (e) => {
    wave = 0;
    center = e.x;
    dir = Math.sign(m.ball.vz) || 1;
  });
  const marks = m.beach
    ? new THREE.InstancedMesh(
        new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xa36630, transparent: true, opacity: 0.36, depthWrite: false }),
        64,
      )
    : null;
  const last = m.players.map(() => ({ x: 0, z: 0, y: 0, side: 1 }));
  const stamps: { x: number; z: number; age: number; angle: number }[] = [];
  const dummy = new THREE.Object3D();
  if (marks) {
    marks.count = 0;
    marks.frustumCulled = false;
    group.add(marks);
  }
  return (dt: number, quiet: boolean) => {
    if (wave >= 0) {
      wave += dt;
      const pos = net.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        const dx = Math.abs(pos.getX(i) - center);
        const pulse = Math.sin(wave * 28 - dx * 2) * Math.exp(-wave * 6 - dx * 0.8);
        pos.setZ(i, wave > 0.9 || quiet ? 0 : dir * 0.21 * pulse * (1 - 4 * pos.getY(i) ** 2));
      }
      pos.needsUpdate = true;
      if (wave > 0.9) wave = -1;
    }
    if (!marks) return;
    marks.visible = !quiet;
    if (quiet) return;
    for (const p of m.players) {
      const prev = last[p.id],
        landing = prev.y > 0.025 && p.y <= 0.025;
      prev.y = p.y;
      if (p.y > 0.025 || m.phase !== 'rally' || (!landing && Math.hypot(p.x - prev.x, p.z - prev.z) < 0.68))
        continue;
      prev.x = p.x;
      prev.z = p.z;
      prev.side *= -1;
      stamps.push({ x: p.x + 0.12 * prev.side, z: p.z, age: 0, angle: Math.atan2(p.vx, p.vz) });
      if (landing || p.anim === 'dive')
        particles.burst(p.x, 0.06, p.z, {
          color: '#f6d89e',
          count: 13,
          speed: 1.4,
          up: 1.1,
          size: 0.042,
          life: 0.38,
          gravity: 6,
        });
    }
    while (stamps.length > 64 || stamps[0]?.age > 5) stamps.shift();
    marks.count = stamps.length;
    stamps.forEach((s, i) => {
      s.age += dt;
      const k = Math.min(1, Math.max(0, 5 - s.age));
      dummy.position.set(s.x, 0.018, s.z);
      dummy.scale.set(0.069 * k, 1, 0.16 * k);
      dummy.rotation.y = s.angle;
      dummy.updateMatrix();
      marks.setMatrixAt(i, dummy.matrix);
    });
    marks.instanceMatrix.needsUpdate = true;
  };
}
