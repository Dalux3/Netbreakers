import { expect, it } from 'vitest';
import type { InputFrame } from '../src/core/Input';
import { TimeScale } from '../src/core/TimeScale';
import { TECHNIQUES } from '../src/data/techniques';
import { REPS } from '../src/data/techniques';
import { challenge } from '../src/game/Challenges';
import { sidesFor } from '../src/game/Setup';
import { SmashAim } from '../src/game/SmashAim';
import { TechniqueCoach } from '../src/game/TechniqueCoach';
import { defaultSave } from '../src/save/SaveManager';
import type { Command } from '../src/sim/Commands';
import { Match } from '../src/sim/Match';
import { steer } from '../src/sim/Player';
import { serveShot } from '../src/sim/Shots';

const game = (seed = 5) => {
  const m = new Match({
    sides: sidesFor(defaultSave(), challenge('Classic')),
    human: true,
    firstServe: 0,
    seed,
  });
  m.serveChallenge = m.jumpServe = m.floatServe = m.powerSmash = true;
  m.assist = 1.6;
  return m;
};
const idle = (): InputFrame => ({
  moveX: 0,
  moveY: 0,
  actionPressed: false,
  actionReleased: false,
  jumpPressed: false,
  switchPressed: false,
  pausePressed: false,
  ability: -1,
});
/** Wie Controls.ts, aber ohne Darstellung */
function commands(m: Match, smash: SmashAim, f: InputFrame): Command[] {
  const playerId = m.control.playerId;
  const act = smash.update(m, f);
  const p = m.player(playerId);
  const plan = m.brains[0].plan;
  const aim = { x: -2, z: -6 };
  const out: Command[] = [];
  if (plan.primary === playerId) {
    const back = plan.kind === 'attack' && p.y <= 0 && plan.tick - m.tick > 45 ? 2.2 : 0.35;
    out.push({ type: 'move', playerId, ...steer(p, plan.x, plan.z + back) });
  }
  if (act.jump) out.push({ type: 'jump', playerId });
  if (act.press) out.push({ type: 'action', playerId, phase: 'press', aim, power: act.power });
  if (m.phase === 'serve' && f.switchPressed) smash.float = true;
  if (act.release) out.push({ type: 'action', playerId, phase: 'release', aim, float: smash.float });
  return out;
}

it.each(TECHNIQUES.map((t) => [t.id, t] as const))(
  '%s: Vorführung klappt und drei Versuche lehren sie',
  (_, t) => {
    const m = game();
    m.practice = true;
    const smash = new SmashAim();
    let credits = 0;
    const coach = new TechniqueCoach(m, t, smash, new TimeScale(), () => credits++);
    let held = '';
    for (let i = 0; i < 6000 && !coach.done; i++) {
      const f = idle();
      const now = coach.view.keys.find((k) => k.state === 'now')?.key;
      const due = (coach as unknown as { due(): boolean }).due();
      if (!coach.demo && !coach.hold && now && due && held !== now + coach.count) {
        held = now + coach.count;
        if (now === 'hold' || now === 'hit') f.actionPressed = true;
        if (now === 'jump') f.jumpPressed = true;
        if (now === 'switch') f.switchPressed = true;
        if (now === 'release') f.actionReleased = true;
      }
      if (coach.phase === 'result') held = '';
      const g = coach.frame(f);
      if (!coach.hold) m.step(commands(m, smash, g));
    }
    expect(coach.done).toBe(true);
    expect(credits).toBe(REPS);
  },
);

it('Aufschlag: kurz gehalten landet er im Netz, länger fliegt er weiter, zu lang ins Aus', () => {
  const land = (power: number) => {
    const m = game(9);
    let depth = 0;
    let net = false;
    m.events.on('netHit', () => (net = true));
    m.phase = 'rally';
    const p = m.player(m.serverId);
    expect(m.isHuman(p)).toBe(true);
    serveShot(m, p, power, false, { x: 0, z: -5 });
    const speed = Math.hypot(m.ball.vx, m.ball.vy, m.ball.vz);
    depth = -m.pred.landZ;
    for (let i = 0; i < 200 && m.phase === 'rally' && !net && m.ball.z > -0.5; i++) m.step();
    return { depth, net, speed };
  };
  expect(land(0.2).net).toBe(true);
  const short = land(0.52),
    mid = land(0.75),
    long = land(1);
  expect(short.net).toBe(false);
  expect(short.depth).toBeLessThan(mid.depth);
  expect(mid.depth).toBeLessThan(9);
  expect(long.depth).toBeGreaterThan(9);
  expect(mid.speed).toBeGreaterThan(short.speed);
});

it('Antippen beim eigenen Angriff ist ein Pass, Halten zielt und springt selbst', () => {
  const m = game();
  m.practice = true;
  const smash = new SmashAim();
  const t = TECHNIQUES[0];
  new TechniqueCoach(m, t, smash, new TimeScale(), () => {});
  for (let i = 0; i < 60 && m.brains[0].plan.kind !== 'attack'; i++) m.step();
  expect(m.brains[0].plan.kind).toBe('attack');
  m.control.playerId = m.brains[0].plan.primary;
  expect(smash.update(m, { ...idle(), actionPressed: true }).press).toBe(false);
  const tap = smash.update(m, { ...idle(), actionReleased: true });
  expect(tap.press).toBe(true);
  expect(smash.aiming).toBe(false);
  smash.update(m, { ...idle(), actionPressed: true });
  for (let i = 0; i < 14; i++) smash.update(m, idle());
  expect(smash.aiming).toBe(true);
});
