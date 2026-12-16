import { it, expect } from 'vitest';
import { defaultSave, SaveManager } from '../src/save/SaveManager';
import { TEAMS } from '../src/data/teams';
import { finishTutorial } from '../src/game/Career';
import { careerConfig, formatFor, sidesFor } from '../src/game/Setup';
import { Match } from '../src/sim/Match';
import { emptyStats } from '../src/sim/types';
import { Tutorial } from '../src/game/Tutorial';
import { TimeScale } from '../src/core/TimeScale';
import { runPending } from '../src/sim/Contacts';

it('Abbruch lässt eine Auszahlung offen, Wiederholung verändert nichts', () => {
  const s = defaultSave();
  s.tutorialDone = true;
  s.roster.drills.tess = 'serve';
  const o = { won: true, sets: [1,0], points: [7,2], league: 1, stats: emptyStats() } as const;
  const result = () => finishTutorial(s, { ...o, sets: [1,0], points: [7,2] }, 7);
  expect(result().coins).toBeGreaterThan(0);
  const before = structuredClone(s);
  expect(result().coins).toBe(0);
  expect(s).toEqual(before);
});

it('v3 behält Käufe und bereits bezahltes Tutorial', () => {
  const data = new SaveManager({ getItem: () => JSON.stringify({version:3, tutorialDone:true, totals:{matches:2}, abilities:{dragonSpike:4}}), setItem(){}, removeItem(){} }).data;
  expect(data.tutorialPaid).toBe(true);
  expect(data.abilities.dragonSpike).toBe(4);
  expect(data.settings.difficulty).toBe('normal');
});

it('Revanche liest die Einstellung neu und behält die kurze Auswahl', () => {
  const c = { ...careerConfig(TEAMS[0]!), kind:'quick' as const, target: 7 };
  expect(formatFor(c,'official')).toMatchObject({ target:25,bestOf:5 });
  expect(formatFor(c,'short').target).toBe(7);
});

it('erster Power Spike gewinnt den Ballwechsel bei 32 Seeds', () => {
  for (let seed=1; seed<=32; seed++) {
    const sides = sidesFor(defaultSave(), {...careerConfig(TEAMS[0]!), kind:'tutorial'});
    const m = new Match({sides, human:true, seed, pace:0.6});
    new Tutorial(m, new TimeScale());
    m.phase = 'rally';
    m.control.playerId = 1;
    const p = m.player(1);
    const x = seed%7-3;
    Object.assign(p,{x,y:1,z:1,takeoff:1});
    m.touches.reset(0);
    m.abilities.toggle(0,0);
    p.pending = {tick:0,kind:'spike',x,y:3.25,z:1,err:0,pressTick:0,runTick:0,aim:null,released:false};
    let winner = -1;
    m.events.on('point', e => {winner = e.team;});
    runPending(m);
    expect(m.guaranteeSpike).toBe(false);
    for(let i=0; i<300 && winner<0; i++) m.step();
    expect(winner, JSON.stringify({seed,shot:m.lastShot,phase:m.phase,b:m.ball})).toBe(0);
  }
});
