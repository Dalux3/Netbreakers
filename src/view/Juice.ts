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
  const shout = (player: number, text: string): void => {
    if (m.tick - lastShout < 150) return;
    lastShout = m.tick;
    const p = m.player(player);
    popups.add(text, 'shout', p.x, p.y + 2.65, p.z, 1);
  };

  m.events.on('contact', (e) => {
    const mine = m.isHuman(m.player(e.playerId));
    audio.play(e.kind, PITCH[e.quality]);
    particles.burst(e.x, e.y, e.z, { color: e.quality === 'perfect' ? '#ffd700' : '#ffffff', count: e.quality === 'perfect' ? 22 : 8, speed: 2.6, size: 0.06, life: 0.35 });
    if (mine || !m.control.human) popups.add(e.quality.toUpperCase(), `timing ${e.quality}`, e.x, e.y + 0.7, e.z);
    if (mine && e.quality === 'perfect') {
      audio.play('perfect');
      view.screen.flash('#ffd700', 0.18);
      view.timeScale.set('perfect', 0.45, 0.22);
    }
    if (e.kind === 'spike' && !e.lob) {
      view.timeScale.set('spike', 0.05, 0.06);
      director.shake(0.14 + Math.max(0, e.speed - 18) * 0.012);
      director.punch(e.quality === 'perfect' ? 0.28 : 0.12);
      view.ball.trail.style(e.quality === 'perfect' ? '#ffd24a' : '#ffffff', 0.1, 0.8);
      impactStar(effects, e, e.quality === 'perfect' ? '#ffb21f' : '#9fd8ff', e.quality === 'perfect' ? 2.2 : 1.3);
      if (e.quality === 'perfect' && !view.cinematics.busy) {
        // Aura-Stoss des Angreifers
        const rig = view.batch.rigs[e.playerId]!;
        effects.aura(() => rig.root.position, mine ? '#ffc21a' : '#ff4d5e', 0.6, 0.9);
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
    popups.add('MISS', 'timing miss', p.x, p.y + 2.4, p.z);
  });
  m.events.on('jump', (e) => {
    const p = m.player(e.playerId);
    if (m.isHuman(p)) audio.play('jump');
    particles.burst(p.x, 0.05, p.z, { color: '#d8c8aa', count: 6, speed: 1.3, size: 0.09, life: 0.35, gravity: 1 });
  });
  m.events.on('block', (e) => {
    audio.play('block', e.stuff ? 1.2 : 1);
    director.shake(e.stuff ? 0.26 : 0.1);
    particles.burst(e.x, e.y, e.z, { color: '#ffffff', count: 20, speed: 4, size: 0.07, life: 0.35 });
    impactStar(effects, e, '#7fd4ff', e.stuff ? 2.4 : 1.2);
    if (e.stuff) {
      director.punch(0.25);
      popups.add('BLOCK!', 'timing perfect', e.x, e.y + 0.8, e.z);
      view.timeScale.set('spike', 0.05, 0.09);
    } else shout(e.playerId, 'Block!');
  });
  m.events.on('netHit', () => audio.play('net'));
  m.events.on('land', (e) => {
    audio.play('land');
    effects.shockwave(e.x, e.z, e.inside ? '#ffffff' : '#8d93a6', 1.3, 0.4);
    particles.burst(e.x, 0.1, e.z, { color: '#d8c8aa', count: 14, speed: 1.8, size: 0.12, life: 0.55, gravity: 1.5, up: 0.6 });
  });
  m.events.on('point', (e) => {
    view.timeScale.set('point', 0.3, e.reason === 'ace' || e.ability ? 0.7 : 0.4);
    view.arena.excite(0.7 + Math.min(1, e.contacts / 14));
    audio.play('whistle');
    audio.play(m.control.human && e.team === 1 ? 'lose' : 'point');
    if (view.arena.def.crowd) audio.play('cheer');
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
