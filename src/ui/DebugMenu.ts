import { required } from '../core/required';
import * as THREE from 'three';
import { ABILITIES, ability } from '../data/abilities';
import { TEAMS } from '../data/teams';
import type { App } from '../game/App';
import { careerConfig } from '../game/Setup';
import { h } from './dom';

/** Debug-Menü (F1), nur bei DEBUG = true geladen */
export function installDebugMenu(app: App): void {
  const info = h('pre');
  const panel = h('div', 'debug', info);
  const lines = new THREE.LineSegments(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: '#00ffcc', depthTest: false }),
  );
  const path = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: '#ff00aa', depthTest: false }),
  );
  const boxes = new THREE.Group();
  const flags = { ai: false, path: false, hitbox: false, slow: false };
  const btn = (label: string, fn: () => void): void => {
    const b = h('button', '', label);
    b.addEventListener('click', fn);
    panel.append(b);
  };
  btn('AI intentions', () => (flags.ai = !flags.ai));
  btn('Landing prediction', () => (flags.path = !flags.path));
  btn('Hitboxes (H)', () => (flags.hitbox = !flags.hitbox));
  btn('Slow motion', () => (app.timeScale.base = (flags.slow = !flags.slow) ? 0.25 : 1));
  btn('+10000 coins', () => {
    app.save.data.coins += 10000;
    app.save.save();
  });
  btn('Unlock everything', () => {
    for (const a of ABILITIES) app.save.data.abilities[a.id] ??= 1;
    for (const t of TEAMS) app.save.data.stars[t.id] ??= 1;
    app.save.save();
  });
  const opponent = h(
    'select',
    '',
    ...TEAMS.map((t) => Object.assign(h('option', '', t.name), { value: t.id })),
  );
  opponent.addEventListener('change', () =>
    app.startMatch(
      careerConfig(
        required(
          TEAMS.find((t) => t.id === opponent.value),
          'entry in TEAMS',
        ),
      ),
    ),
  );
  const trigger = h(
    'select',
    '',
    h('option', '', 'Trigger ability…'),
    ...ABILITIES.map((a) => Object.assign(h('option', '', a.name), { value: a.id })),
  );
  trigger.addEventListener('change', () => {
    const s = app.session;
    if (!s) return;
    if (!trigger.value) return;
    const def = ability(trigger.value);
    const m = s.match;
    const slot = def.slot;
    const state = m.abilities.state[0];
    const team = m.teams[0];
    team.loadout = { slots: [...team.loadout.slots], levels: [...team.loadout.levels] };
    team.loadout.slots[slot] = def.id;
    team.loadout.levels[slot] = 5;
    state.armed[slot] = false;
    state.cooldown[slot] = 0;
    if (slot === 3) state.spirit = 100;
    m.abilities.toggle(0, slot);
    s.hud?.banner(def.name + ' armed · ' + def.trigger, 'good');
    trigger.value = '';
  });
  panel.append(opponent, trigger);
  btn('Thumbnail (T)', () => (location.search = '?thumb'));
  window.addEventListener('keydown', (e) => {
    if (e.code === 'F1') {
      e.preventDefault();
      panel.isConnected ? panel.remove() : document.body.append(panel);
    }
    if (e.code === 'KeyH') flags.hitbox = !flags.hitbox;
    if (e.code === 'KeyT') location.search = '?thumb';
  });
  const box = new THREE.BoxGeometry(1, 1, 1);
  const boxMat = new THREE.MeshBasicMaterial({ color: '#ffff00', wireframe: true });
  for (let i = 0; i < 12; i++) boxes.add(new THREE.Mesh(box, boxMat));

  setInterval(() => {
    const s = app.session;
    if (!s) return;
    const m = s.match;
    app.renderer.scene.add(lines, path, boxes);
    info.textContent = [
      `FPS ${app.loop.fps.toFixed(0)}  draws ${app.renderer.drawCalls}`,
      `phase ${m.phase}  tick ${m.tick}  touches ${m.touches.count}`,
      `ball ${m.ball.x.toFixed(1)} ${m.ball.y.toFixed(1)} ${m.ball.z.toFixed(1)}`,
      ...m.brains.map((b, i) => `T${i}: ${b.plan.kind} #${b.plan.primary}`),
    ].join('\n');
    lines.visible = flags.ai;
    path.visible = flags.path;
    boxes.visible = flags.hitbox;
    const pts: THREE.Vector3[] = [];
    for (const b of m.brains) {
      if (b.plan.primary < 0) continue;
      const p = m.player(b.plan.primary);
      pts.push(new THREE.Vector3(p.x, 0.1, p.z), new THREE.Vector3(b.plan.x, 0.1, b.plan.z));
    }
    lines.geometry.setFromPoints(pts.length ? pts : [new THREE.Vector3(), new THREE.Vector3()]);
    path.geometry.dispose();
    path.geometry = new THREE.BufferGeometry().setFromPoints(
      Array.from(
        { length: m.pred.n + 1 },
        (_, i) => new THREE.Vector3(m.pred.xs[i], m.pred.ys[i], m.pred.zs[i]),
      ),
    );
    boxes.children.forEach((c, i) => {
      const p = m.players[i];
      c.position.set(p.x, p.y + 1.15, p.z);
      c.scale.set(m.abilities.reachMul(p.team) * 2.3, 2.3, m.abilities.reachMul(p.team) * 2.3);
    });
  }, 100);
}
