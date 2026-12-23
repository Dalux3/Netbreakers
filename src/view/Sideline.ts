import { required } from '../core/required';
import * as THREE from 'three';
import { Rig } from './CharacterRig';
import { TEAMS } from '../data/teams';
import { boardTitle } from './Board';
import type { Match } from '../sim/Match';
import { GeoBuilder } from './GeoBuilder';
import { canvasTexture } from './ToonMaterials';

/** Offizielle, Bank und Banner teilen sich die Geometrie je Farbe. */
export function sideline(
  group: THREE.Group,
  m: Match,
  colors: string[],
  reserves: string[],
  officials: Rig[],
): (aspect: number, height: number, camera: THREE.Camera) => void {
  if (m.beach) return () => {};
  const b = new GeoBuilder();
  const starters = m.teamPlayers(0).map((p) => p.name);
  const names = [...starters, ...reserves];
  const navy = '#19213e',
    skin = '#de996a',
    white = '#fff6dc';
  const person = (x: number, z: number, jersey: string, base = 0, seat = false) => {
    const r = new Rig({
      jersey,
      trim: '#ffae48',
      skin,
      shorts: navy,
      hair: 'crop',
      hairColor: navy,
      scale: 0.92,
      number: 0,
    });
    r.root.position.set(x, base, z);
    r.root.rotation.y = Math.atan2(-x, seat ? 0 : -z);
    r.joints.armR.rotation.z = -0.22;
    r.joints.armL.rotation.z = 0.22;
    if (seat) {
      r.joints.body.position.y = 0.64;
      r.joints.legL.rotation.x = r.joints.legR.rotation.x = -1.57;
      r.joints.shinL.rotation.x = r.joints.shinR.rotation.x = 1.57;
    }
    officials.push(r);
  };
  b.box(navy, 0.8, 1.35, 0.8, -5.54, 0.675, 0);
  person(-5.54, 0, white, 1.35);
  for (const side of [-1, 1]) {
    person(side * 5.75, side * 10.45, white);
    b.box('#ed4c43', 0.32, 0.38, 0.04, side * 5.5, 0.87, side * 10.45 + 0.3);
    b.box(colors[side > 0 ? 1 : 0], 1.5, 3.4, 0.09, side * 5.4, 5.3, -13.55);
    b.box(white, 1.5, 0.18, 0.12, side * 5.4, 4, -13.55);
  }
  person(6.85, 1.4, navy);
  b.box(navy, 0.6, 0.48, 4.1, 7.15, 0.24, 4.8);
  reserves.slice(0, 4).forEach((_, i) => person(7.15, 3.35 + i * 0.94, colors[0], 0, true));
  b.build(group);
  const map = canvasTexture(768, 240, () => {});
  const g = required(map.image.getContext('2d'), "map.image.getContext('2d')");
  const board = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2), new THREE.MeshBasicMaterial({ map }));
  board.position.set(0, 5.15, -13.2);
  group.add(board);
  let last = '';
  m.events.on('substitution', () => {
    last = '';
  });
  return (aspect, height, camera) => {
    // Auf kurzen Displays hat der feste Spielstand Vorrang vor der zweiten Anzeige.
    board.visible = aspect >= 0.8 || (height >= 750 && aspect < 0.52);
    if (!board.visible) return;
    // Schmale Geräte: Tafel unter der festen Anzeige, über den Zuschauern.
    board.position.y = aspect < 0.8 ? THREE.MathUtils.clamp(4.15 - (aspect - 0.46) * 16, 2.35, 4.15) : 5.15;
    board.scale.setScalar(aspect < 0.8 ? 0.86 : 1);
    const y = board.position.y;
    const top = new THREE.Vector3(0, y + board.scale.y, -13.2).project(camera);
    const bottom = new THREE.Vector3(0, y - board.scale.y, -13.2).project(camera);
    board.visible = top.y < 1 - 210 / height && bottom.y > -0.88 && Math.abs(top.x) < 0.74;
    if (!board.visible) return;
    const r = m.rules;
    const flipped = r.courtSide;
    const score = boardTitle(m);
    const key = flipped + '/' + score + '/' + r.history.length;

    if (last === key) return;
    last = key;
    const active = m.teamPlayers(0).map((p) => p.name);
    const bench = names.filter((n) => !active.includes(n)).slice(0, 4);
    g.fillStyle = navy;
    g.fillRect(0, 0, 768, 240);
    g.fillStyle = white;
    g.textAlign = 'center';
    g.font = 'bold 100px monospace';
    g.fillText(score, 384, 153, 690);
    for (const team of [0, 1]) {
      const x = team === flipped ? 0 : 384;
      g.fillStyle = colors[team];
      g.fillRect(x, 0, 384, 10);
      g.fillStyle = white;
      g.font = 'bold 32px sans-serif';
      const name = m.teams[team as 0 | 1].name;
      g.beginPath();
      g.arc(x + 31, 37, 22, 0, 7);
      g.fillStyle = colors[team];
      g.fill();
      g.fillStyle = white;
      g.fillText(TEAMS.find((t) => t.name === name)?.logo.symbol ?? name[0], x + 31, 48, 34);
      g.fillText(name.toUpperCase(), x + 213, 49, 310);
    }
    g.font = 'bold 26px sans-serif';
    g.fillStyle = '#ffcb54';
    g.fillText(bench.length ? 'BENCH   /   ' + bench.join('   ·   ') : 'VOLLEYBALL', 384, 212, 735);
    map.needsUpdate = true;
  };
}
