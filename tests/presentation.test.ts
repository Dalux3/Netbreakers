import { afterEach, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { boardTitle } from '../src/view/Board';
import { CameraDirector } from '../src/view/CameraDirector';
import { QualityGovernor } from '../src/game/QualityGovernor';
import type { App } from '../src/game/App';
import { Match } from '../src/sim/Match';
import { defaultSave } from '../src/save/SaveManager';
import { TEAMS } from '../src/data/teams';
import { careerConfig, sidesFor } from '../src/game/Setup';

afterEach(() => vi.unstubAllGlobals());

it('Tafel priorisiert Spielende und Satzende vor Serie, Schütze und Awakening', () => {
  const m = new Match({ sides: sidesFor(defaultSave(), careerConfig(TEAMS[0])), target: 8, bestOf: 3 });
  expect(boardTitle(m)).toContain('SERVES');
  m.phase = 'rally';
  expect(boardTitle(m)).toBe('IN PLAY');
  m.momentum.charge(0);
  expect(boardTitle(m)).toBe('AWAKENING');
  m.rules.points = [7, 1];
  expect(boardTitle(m)).toBe('SET POINT');
  m.rules.sets[0] = 1;
  expect(boardTitle(m)).toBe('MATCH POINT');
  m.momentum.scorer = 1;
  m.phase = 'setEnd';
  expect(boardTitle(m)).toBe('SET COMPLETE');
  m.rules.sets[0] = 2;
  expect(boardTitle(m)).toBe('FULL TIME');
});

it('Nahes Netz, hohe Bälle und die Rückkehr des Aufschlägers bleiben im Bild', () => {
  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 250);
  const director = new CameraDirector(camera);
  function project(ball: THREE.Vector3) {
    for (let i = 0; i < 120; i++) director.update(1 / 60, ball);
    camera.updateMatrixWorld();
    return ball.clone().project(camera);
  }
  project(new THREE.Vector3(0, 3, 1));
  expect(camera.position.z).toBeLessThan(13);
  for (const b of [new THREE.Vector3(3, 7, 1), new THREE.Vector3(-4, 1.2, 8), new THREE.Vector3(4, 3, -8)]) {
    const projected = project(b);
    expect(Math.abs(projected.x)).toBeLessThan(0.95);
    expect(Math.abs(projected.y)).toBeLessThan(0.8);
  }
  director.controlled = new THREE.Vector3(2.2, 0, 9.7);
  project(new THREE.Vector3(-1, 3, 1));
  expect(Math.abs(new THREE.Vector3(2.2, 1.4, 9.7).project(camera).y)).toBeLessThan(0.9);
});

it('Auto ignoriert kurze Lastspitzen und erholt sich nach längerer Entlastung', () => {
  vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
  vi.stubGlobal('navigator', { hardwareConcurrency: 8 });
  vi.stubGlobal('document', { hidden: false });
  const loop = { fps: 22 };
  const applySettings = vi.fn();
  const governor = new QualityGovernor({
    loop,
    applySettings,
    save: { data: { settings: { quality: 'auto' } } },
  } as unknown as App);
  const run = (seconds: number, fps: number) => {
    loop.fps = fps;
    for (let i = 0; i < seconds * fps; i++) governor.update(1 / fps);
  };
  run(1, 22);
  expect(governor.level).toBe('high');
  run(5, 22);
  expect(governor.level).toBe('low');
  run(35, 60);
  expect(governor.level).toBe('low');
  run(11, 60);
  expect(governor.level).toBe('medium');
  run(16, 60);
  expect(governor.level).toBe('high');
  expect(applySettings).toHaveBeenCalledTimes(4);
});
