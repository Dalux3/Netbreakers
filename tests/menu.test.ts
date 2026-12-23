import { expect, it } from 'vitest';
import { menuAction } from '../src/ui/MenuNavigation';
import { defaultSave } from '../src/save/SaveManager';
import { TEAMS } from '../src/data/teams';
import { kitsFor, careerConfig } from '../src/game/Setup';

it('ignores stick drift and prioritizes confirm and back over direction', () => {
  const pad = (x: number, index = -1) => ({
    axes: [x, 0],
    buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: index === i })),
  });
  expect(menuAction(pad(0.24))).toBeNull();
  expect(menuAction(pad(-0.9))).toBe('Left');
  expect(menuAction(pad(0, 13))).toBe('Down');
  expect(menuAction(pad(1, 0))).toBe('accept');
  expect(menuAction(pad(-1, 1))).toBe('back');
});
it('keeps default campaign kits distinct even for a matching opponent', () => {
  const save = defaultSave();
  for (const team of TEAMS) {
    const config = careerConfig(team);
    const [home, away] = kitsFor(save, config);
    expect(home.primary).not.toEqual(away.primary);
    config.opponent = { ...team, primary: home.primary, secondary: home.primary };
    expect(kitsFor(save, config)[1].primary).not.toEqual(home.primary);
  }
});
