import { ability } from '../data/abilities';
import { audio } from '../audio/AudioManager';

import { PLAYERS, SIGNATURES } from '../data/players';
import type { SaveData } from '../save/SaveManager';
import type { TeamId } from '../sim/Rules';
import { ECONOMY } from './Economy';
import type { Session } from './Session';

/** Anzeigen und Ton folgen den Match-Ereignissen, auch nach einem HUD-Wechsel. */
export function bindFeedback(
  session: Pick<Session, 'match' | 'config' | 'bench' | 'view' | 'hud'>,
  save: SaveData,
  live: boolean,
) {
  const m = session.match;
  const impact = (word: string) => {
    const v = session.view;
    if (!live || m.guided || v.director.calm) return;
    v.timeScale.set('impact', 0, 3 / 60);
    v.screen.impactFrame('mono', 0.05);
    v.screen.speedLines('#ffe4a2', 0.18);
    v.director.shake(0.085);
    v.ball.trail.style('#ffd275', 0.09, 0.48);
    session.hud?.impact(word);
  };
  m.events.on('ability', (e) => {
    if (live && !session.view.director.calm && session.view.cinematics.mode !== 'off')
      session.hud?.cutIn(session.view.batch.rigs[e.playerId].look, ability(e.id).name);
  });
  m.events.on('contact', (e) => {
    if (e.kind === 'spike' && !e.lob) impact('BAM!');
  });
  m.events.on('block', () => impact('WHAM!'));
  m.events.on('point', (e) => {
    if (e.reason === 'ace') impact('ACE!');
  });
  let rally = 0;
  let bonus = 0;
  const showBonus = (x: number, z: number) => {
    if (
      m.practice ||
      session.config.kind === 'daily' ||
      session.config.kind === 'training' ||
      (session.config.kind === 'tutorial' && save.tutorialPaid)
    )
      return;
    const rec = m.teams[0].record;
    const value =
      rec.aces * ECONOMY.ace + rec.perfects * ECONOMY.perfect + rec.abilityPoints * ECONOMY.abilityPoint;
    if (value <= bonus || !m.control.human) return;
    const at = session.view.projectFloor(x, z);
    session.hud?.earn(value, at.x, at.y);
    bonus = value;
  };
  let deficit = 0;
  let lost = 0;
  let side = m.rules.courtSide;
  let closeup = false;
  let previousServer = m.rules.serving;
  const signature = (id: number, kind: string) => {
    const p = m.player(id);
    if (p.team || !session.hud) return;
    const recruit = PLAYERS.find((r) => r.name === p.name);
    const move = recruit && SIGNATURES[recruit.id];
    if (move && move[0] === kind) {
      session.hud.banner(p.name + ' · ' + move[1], 'hot');
      session.view.effects.shockwave(p.x, p.z, '#ffec8c', 1.8, 0.4);
    }
  };
  m.events.on('block', (e) => {
    if (e.quality === 'perfect') signature(e.playerId, 'block');
  });
  const drama = (label: string) => {
    session.hud?.banner(label, 'hot', 1);
    session.view.arena.excite(1);
    session.view.director.punch(0.15);
    audio.setMusic('tension');
    audio.swell(0.6);
  };
  m.events.on('contact', (e) => {
    if (!live) return;
    if (e.kind === 'serve' || (e.kind === 'spike' && !e.lob)) session.hud?.speed(e.speed, m.momentum.record);
    if (!e.team && e.quality === 'perfect') {
      showBonus(e.x, e.z);
      if (!e.lob) signature(e.playerId, e.kind);
    }
    audio.swell(Math.min(0.5, ++rally * 0.04));
    if (rally >= 7) {
      audio.drums(true);
      audio.setMusic('tension');
    }
  });
  m.events.on('serveReady', (e) => {
    const tired = session.bench.ids.findIndex(
      (id, slot) => session.bench.remaining(id) < 30 && session.bench.choices(slot).length > 0,
    );
    if (tired >= 0) session.hud?.banner(m.player(tired).name + ' tired · Pause to swap', 'tip', 2);
    rally = 0;
    if (live) audio.swell(0);
    const r = m.rules;
    const tense = [0, 1].some((t) => r.isSetPoint(t as TeamId));
    if (live) audio.setMusic(tense && !m.practice ? 'tension' : 'match');
    session.hud?.rotation(e.team !== previousServer && !!m.rules.points.some(Boolean));
    previousServer = e.team;
    if (m.practice || !live) return;
    if (lost >= 3) {
      lost = 0;
      session.hud?.banner('Tip: wait for the ball to drop into the ring', 'tip', 2.5);
      return;
    }
    if (side !== r.courtSide) {
      side = r.courtSide;
      session.hud?.banner('CHANGE ENDS', 'good', 1);
      return;
    }
    if (r.isMatchPoint(0) || r.isMatchPoint(1)) {
      drama('MATCH POINT!');
      if (!session.view.director.calm) {
        audio.play('heartbeat');
        if (!closeup && session.view.cinematics.mode !== 'off' && !session.view.replaying) {
          closeup = true;
          session.view.faceTime = 0.82;
          session.view.director.cut('face', m.player(m.serverId), m.rules.serving ? -1 : 1);
        }
        audio.setCrowd(0.06);
      }
    } else if (tense) drama('SET POINT!');
    else if (deficit >= 4 && r.points[0] >= r.points[1]) {
      deficit = 0;
      drama('COMEBACK!');
    } else if (m.control.human && e.team === 0 && r.points[0] + r.points[1] === 0)
      session.hud?.banner('YOUR SERVE');
  });
  m.events.on('point', (e) => {
    if (live && m.rules.isMatchPoint(e.team)) session.view.arena.excite(1);
    if (live)
      audio.setCrowd(session.view.arena.def.crowd ? 0.25 + session.view.arena.def.crowd * 0.07 : 0.08);
    if (!e.team) showBonus(e.x, e.z);
    deficit = Math.max(deficit, m.rules.points[1] - m.rules.points[0]);
    if (live && Math.min(Math.abs(Math.abs(e.x) - 4.5), Math.abs(Math.abs(e.z) - 9)) < 0.2) {
      audio.swell(0.7);
      session.view.arena.excite(0.75);
    }
    const label = { ace: 'ACE!', attack: 'POINT!', block: 'BLOCKED!', error: 'FAULT' }[e.reason];
    if (e.reason === 'block')
      session.hud?.banner(
        e.team === 0 ? 'OUR BLOCK +1' : 'RIVAL BLOCK +1',
        e.team === 0 ? 'block won' : 'block lost',
        0.6,
      );
    else if (m.practice) session.hud?.banner(e.detail ?? label, e.team === 0 ? 'good' : 'bad', 1.2);
    else
      session.hud?.banner(
        `${e.detail ?? label}\nPoint ${m.teams[e.team].name} · ${m.rules.points.join('–')} · ${e.team ? 'they serve' : 'we serve'}`,
        `point ${e.team === 0 ? 'good' : 'bad'}`,
        1.1,
      );
    lost = e.team ? lost + 1 : 0;
  });
  m.events.on('setEnd', () => {
    deficit = 0;
  });
  m.events.on('setEnd', (e) =>
    session.hud?.banner(e.team === 0 ? 'SET WON!' : 'SET LOST', e.team === 0 ? 'good' : 'bad', 2.6),
  );
}
