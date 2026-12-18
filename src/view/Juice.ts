import * as THREE from 'three';
import { audio } from '../audio/AudioManager';
import { BALANCE } from '../data/balance';
import { hitTier } from '../sim/Momentum';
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
  let crater = false;
  m.events.on('serveReady', () => {
    view.ball.clear();
    heavy = crater = false;
    audio.drums(m.momentum.hot(0));
  });
  m.events.on('awakening', e => {
    const p = m.player(e.team ? 7 : m.control.playerId);
    effects.shockwave(p.x,p.z,'#81fcff',4,0.65);
    audio.play('gong');
  });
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
    const tier = hitTier(e,m.rules.isMatchPoint(e.team));
    heavy = hard && tier !== 'ok';
    crater = heavy && (perfect || e.speed >= BALANCE.momentum.burnSpeed);
    audio.play(tier === 'ok' ? 'dull' : e.kind, PITCH[e.quality]);
    if (tier && tier !== 'ok') audio.play('gasp');
    if(tier!=='ok') particles.burst(e.x, e.y, e.z, { color: perfect ? '#ffd700' : '#ffffff', count: perfect ? 26 : 12, speed: 3, size: 0.065, life: 0.35 });
    if (mine || !m.control.human) popups.add(e.quality.toUpperCase(), `timing ${e.quality}`, e.x, e.y + 0.7, e.z);
    if (mine && perfect) {
      audio.play('perfect', 2 ** (Math.min(12,m.momentum.combo[0]!-1)/12));
      if (!tier) view.timeScale.set('perfect', 0.45, 0.17);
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
      view.ball.strike();
      view.ball.trail.style(crater ? '#ff7816' : '#8cdeff', crater ? 0.19 : 0.115, 0.88);
    }
    if (tier === 'ok') {
      particles.burst(e.x,e.y,e.z,{color:'#c1a694',count:11,speed:2,size:0.09,life:0.24,gravity:2});
    } else if (tier) {
      impactStar(effects,e,perfect ? '#ffbd32' : '#a2e6ff',perfect ? 2.5 : 1.15);
      director.shake(perfect ? 0.24 : 0.08);
      if (perfect) {
        view.timeScale.set('spike',0,0.12);
        if (!view.cinematics.busy && m.control.human) view.screen.impactFrame('mono',0.05);
        effects.shockwave(e.x,e.z,'#ffcd59',2.4,0.45,e.y);
        effects.aura(()=>view.batch.rigs[p.id]!.root.position,'#ff9021',0.4,0.85);
        if (tier === 'clutch') {
          view.timeScale.set('clutch',0.14,0.68);
          view.focus(p.id,0.54,true);
          audio.climax();
        }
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
      if(m.isHuman(m.player(e.playerId)) && e.quality==='perfect') audio.play('perfect',2**(Math.min(12,m.momentum.combo[0]!-1)/12));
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
    if (crater && e.inside) {
      view.ball.mark(e.x,e.z);
      const color = m.lastShot?.team === 0 ? '#ffc21a' : '#ff4d5e';
      impactStar(effects, { x: e.x, y: 0.3, z: e.z }, color, 2.2);
      effects.shockwave(e.x, e.z, color, 1.7, 0.4);
      cracks(e.x, e.z, color);
      director.shake(0.2);
    }
  });
  m.events.on('point', (e) => {
    view.timeScale.set('point', 0.3, e.reason === 'ace' || e.ability ? 0.7 : 0.4);
    const home = e.team === 0;
    const id = e.scorer;
    if (id >= 0) {
      view.focus(id,1.05);
      const p = m.player(id);
      if (home) popups.add('Nice!', 'shout', p.x,p.y+2.36,p.z,0.75);
    }
    audio.drums(m.momentum.hot(0));
    if (m.momentum.broken) {
      audio.play('shatter');
      particles.burst(e.x,1,e.z,{color:'#abfaff',count:42,speed:6,size:0.125,life:0.64,gravity:7});
    }
    if (!home) {
      if (!director.calm && e.reason!=='block') view.screen.colorGrade('saturate(0.7)',0.34);
      audio.duck(0.9);
      audio.play('lose');
      return;
    }
    if (m.control.human) view.screen.flash('#fff4ce',0.042);
    view.arena.excite(0.9 + Math.min(1, e.contacts / 14));
    audio.play('whistle');
    audio.play('point');
    if (view.arena.def.crowd) audio.play('cheer');
    // Konfetti über der Hälfte des Punktgewinners
    const z = e.team === 0 ? 5 : -5;
    for (const [i, color] of ['#ffcf3f', '#ff4d6d', '#4dd2ff'].entries()) particles.burst((i - 1) * 3, 3.6, z, { color, count: 22, speed: 2.6, size: 0.09, life: 1.6, gravity: 2.4, up: 1.5, spread: 1.4 });
    if (view.arena.def.id === 'grand') for (const x of [-8, 8]) particles.burst(x, 1.2, -11.5, { color: x < 0 ? '#ffcf3f' : '#ff4d6d', count: 70, speed: 4, size: 0.12, life: 2.2, gravity: 2.5, up: 6 });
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
