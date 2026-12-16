import * as THREE from 'three';
import { audio } from '../audio/AudioManager';
import { ROSTER } from '../data/characters';
import { impactStar } from './cinematics/fx/AuraFX';
import type { GameView } from './GameView';

const PITCH = { perfect: 1.18, good: 1, ok: 0.86 };

/** Rückmeldung für jeden Ballkontakt, Punkt und Effekt (§13) */
export function juice(view: GameView): void {
  const m = view.match;
  const { particles, popups, effects, director } = view;
  let lastShout = 0;
  /** Der letzte Schlag war hart: Bodeneinschlag wird grösser */
  let heavy = false;
  const shout = (player: number, text: string): void => {
    if (m.tick - lastShout < 150) return;
    lastShout = m.tick;
    const p = m.player(player);
    popups.add(text, 'shout', p.x, p.y + 2.65, p.z, 1);
  };
  /** Risse im Boden rund um den Einschlag */
  const cracks = (x: number, z: number, color: string): void => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.random();
      const r = 0.8 + Math.random() * 0.9;
      effects.lightning(new THREE.Vector3(x, 0.05, z), new THREE.Vector3(x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r), color, 0.45, 0.03);
    }
  };

  m.events.on('contact', (e) => {
    const p = m.player(e.playerId);
    const mine = m.isHuman(p);
    const perfect = e.quality === 'perfect';
    const hard = (e.kind === 'spike' && !e.lob) || (e.kind === 'serve' && e.speed > 17);
    heavy = hard;
    audio.play(e.kind, PITCH[e.quality]);
    particles.burst(e.x, e.y, e.z, { color: perfect ? '#ffd700' : '#ffffff', count: perfect ? 26 : 12, speed: 3, size: 0.065, life: 0.35 });
    if (mine || !m.control.human) popups.add(e.quality.toUpperCase(), `timing ${e.quality}`, e.x, e.y + 0.7, e.z);
    if (mine && perfect) {
      audio.play('perfect');
      view.screen.flash('#ffd700', 0.18);
      view.timeScale.set('perfect', 0.45, 0.22);
    }
    // Jeder Kontakt hat seine eigene Handschrift
    if (e.kind === 'bump') {
      effects.shockwave(e.x, e.z, perfect ? '#ffd24a' : '#9fd8ff', perfect ? 1.1 : 0.65, 0.25, e.y);
      if (p.anim === 'dive') particles.burst(p.x, 0.1, p.z, { color: '#d8c8aa', count: 18, speed: 2.4, size: 0.13, life: 0.6, gravity: 1.2, spread: 0.8 });
      if (perfect) effects.dome(p.x, p.z, '#7fe9ff', 1.1, 0.35);
    } else if (e.kind === 'set') {
      effects.shockwave(e.x, e.z, '#c8a8ff', 0.8, 0.35, e.y);
      particles.burst(e.x, e.y, e.z, { color: '#c8a8ff', count: 14, speed: 1.4, size: 0.08, life: 0.7, gravity: -1.5 });
    }
    if (e.kind === 'serve') {
      effects.shockwave(e.x, e.z, '#ffffff', 1, 0.3, e.y);
      impactStar(effects, e, perfect ? '#ffb21f' : '#9fd8ff', hard ? 1.6 : 0.9);
    }
    if (hard) {
      view.ball.trail.style(perfect ? '#ff9d1f' : '#6fd6ff', perfect ? 0.14 : 0.09, 0.9);
      director.shake(0.14 + Math.max(0, e.speed - 18) * 0.012);
    }
    if (e.kind === 'spike' && !e.lob) {
      view.timeScale.set('spike', 0.05, 0.06);
      director.punch(perfect ? 0.28 : 0.12);
      impactStar(effects, e, perfect ? '#ffb21f' : '#9fd8ff', perfect ? 2.4 : 1.6);
      effects.lightning(new THREE.Vector3(e.x, e.y, e.z), new THREE.Vector3(p.x, p.y + 1.4, p.z), perfect ? '#ffd24a' : '#9fd8ff', 0.18, 0.035);
      // nicht über dem Menü-Hintergrund
      if (m.control.human) view.screen.speedLines(perfect ? '#ffd24a' : '#ffffff', perfect ? 0.45 : 0.25);
      if (!view.cinematics.busy) {
        // Aura-Stoss des Angreifers
        const rig = view.batch.rigs[e.playerId]!;
        effects.aura(() => rig.root.position, p.team === 0 ? '#ffc21a' : '#ff4d5e', perfect ? 0.7 : 0.4, perfect ? 1 : 0.75);
        view.cinematics.ghost(e.playerId, '#ffd24a', 0.4, 0.4);
      }
    }
    const left = m.touches.count;
    if (e.kind === 'bump' && left === 1 && e.playerId % 2 === 0) shout(e.playerId, 'Mine!');
    if (e.kind === 'set' && m.setPlan) {
      const words = { left: 'Left!', quick: 'Quick!', right: 'Right!', back: 'Back!' };
      if (m.setPlan.attackerId >= 0) shout(m.setPlan.attackerId, words[m.setPlan.option]);
    }
  });
  m.events.on('whiff', (e) => {
    const p = m.player(e.playerId);
    if (!m.isHuman(p)) return;
    audio.play('whiff');
    popups.add(e.reason ?? 'MISS', 'timing miss', p.x, p.y + 2.4, p.z);
  });
  m.events.on('jump', (e) => {
    const p = m.player(e.playerId);
    if (m.isHuman(p)) audio.play('jump');
    particles.burst(p.x, 0.05, p.z, { color: '#d8c8aa', count: 8, speed: 1.5, size: 0.1, life: 0.4, gravity: 1 });
    effects.shockwave(p.x, p.z, '#d8c8aa', 0.75, 0.28);
  });
  m.events.on('block', (e) => {
    if (m.isHuman(m.player(e.playerId)) && !e.stuff) popups.add('TOUCH', 'timing good', e.x, e.y + 0.8, e.z);
    audio.play('block', e.stuff ? 1.2 : 1);
    director.shake(e.stuff ? 0.26 : 0.1);
    particles.burst(e.x, e.y, e.z, { color: '#ffffff', count: 24, speed: 4.5, size: 0.07, life: 0.35 });
    impactStar(effects, e, '#7fd4ff', e.stuff ? 2.6 : 1.3);
    effects.shockwave(e.x, e.z, '#7fd4ff', e.stuff ? 1.8 : 0.9, 0.35, e.y);
    if (e.stuff) {
      director.punch(0.25);
      if (m.control.human) view.screen.speedLines('#7fd4ff', 0.3);
      view.arena.excite(0.6);
      popups.add('BLOCK!', 'timing perfect', e.x, e.y + 0.8, e.z);
      view.timeScale.set('spike', 0.05, 0.09);
    } else shout(e.playerId, 'Block!');
  });
  m.events.on('netHit', (e) => {
    audio.play('net');
    particles.burst(e.x, e.y, e.z, { color: '#ffffff', count: 8, speed: 1.6, size: 0.05, life: 0.3 });
  });
  m.events.on('land', (e) => {
    audio.play('land');
    effects.shockwave(e.x, e.z, e.inside ? '#ffffff' : '#8d93a6', heavy ? 2.6 : 1.3, heavy ? 0.55 : 0.4);
    particles.burst(e.x, 0.1, e.z, { color: '#d8c8aa', count: heavy ? 30 : 14, speed: heavy ? 3.4 : 1.8, size: 0.13, life: 0.6, gravity: 1.5, up: heavy ? 1.8 : 0.6 });
    if (heavy && e.inside) {
      const color = m.lastShot?.team === 0 ? '#ffc21a' : '#ff4d5e';
      impactStar(effects, { x: e.x, y: 0.3, z: e.z }, color, 2.2);
      effects.shockwave(e.x, e.z, color, 1.7, 0.4);
      cracks(e.x, e.z, color);
      director.shake(0.2);
    }
  });
  m.events.on('point', (e) => {
    view.timeScale.set('point', 0.3, e.reason === 'ace' || e.ability ? 0.7 : 0.4);
    view.arena.excite(0.9 + Math.min(1, e.contacts / 14));
    audio.play('whistle');
    audio.play(m.control.human && e.team === 1 ? 'lose' : 'point');
    if (view.arena.def.crowd) audio.play('cheer');
    // Konfetti über der Hälfte des Punktgewinners
    const z = e.team === 0 ? 5 : -5;
    for (const [i, color] of ['#ffcf3f', '#ff4d6d', '#4dd2ff'].entries()) particles.burst((i - 1) * 3, 3.6, z, { color, count: 22, speed: 2.6, size: 0.09, life: 1.6, gravity: 2.4, up: 1.5, spread: 1.4 });
    if (view.arena.def.id === 'grand') for (const x of [-8, 8]) particles.burst(x, 1.2, -11.5, { color: x < 0 ? '#ffcf3f' : '#ff4d6d', count: 70, speed: 4, size: 0.12, life: 2.2, gravity: 2.5, up: 6 });
    const scorer = m.teamPlayers(e.team)[e.contacts % ROSTER.length]!;
    if (e.reason !== 'error') shout(scorer.id, 'Nice!');
  });
  m.events.on('ability', (e) => view.cinematics.play(e.id, e.playerId, e.level, m.control.human && e.team === 1));
  m.events.on('abilityArmed', (e) => {
    if (m.control.human && e.team === 0) audio.play('arm');
  });
  m.events.on('abilityImpact', (e) => view.cinematics.impact(e.id, e.x, e.z, e.defended));
  m.events.on('teleport', (e) => view.cinematics.ghost(e.playerId, '#8ff6ff', 0.65, 0, { x: e.fromX, z: e.fromZ }));
  m.events.on('knockback', (e) => {
    const p = m.player(e.playerId);
    particles.burst(p.x, 0.6, p.z, { color: '#ffd0a0', count: 18, speed: 4, size: 0.12, life: 0.5 });
  });
}
