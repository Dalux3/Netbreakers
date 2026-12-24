import { expect, it } from 'vitest';
import { CRATES, RARITIES, rarityOf } from '../src/data/crates';
import { PLAYERS } from '../src/data/players';
import { draw, openCrate } from '../src/game/Crates';
import { squad } from '../src/game/Roster';
import { defaultSave } from '../src/save/SaveManager';
import { Rng } from '../src/core/Rng';

it('angezeigte Chancen ergeben 100 % und werden eingehalten', () => {
  const rng = new Rng(7);
  for (const c of CRATES) {
    expect(c.odds.reduce((a, b) => a + b, 0)).toBeCloseTo(100);
    const n = 20000;
    const seen = [0, 0, 0, 0];
    for (let i = 0; i < n; i++) seen[RARITIES.indexOf(rarityOf(draw(c, () => rng.next()).price))]++;
    c.odds.forEach((odds, i) => expect(Math.abs((seen[i] / n) * 100 - odds)).toBeLessThan(1.5));
  }
});

it('Kiste kostet Münzen, neuer Spieler kommt auf die Bank, Doppelte geben Münzen zurück', () => {
  const s = defaultSave();
  const crate = CRATES[0];
  s.coins = crate.price - 1;
  expect(openCrate(s, crate)).toBeNull();
  s.coins = crate.price * 2;
  const first = openCrate(s, crate, () => 0);
  expect(first?.refund).toBe(0);
  expect(squad(s)).toContain(first?.player.id);
  expect(s.coins).toBe(crate.price);
  const again = openCrate(s, crate, () => 0);
  expect(again?.player).toBe(first?.player);
  expect(s.coins).toBe(again?.refund);
});

it('eine Kiste lohnt sich im Schnitt nie als Münzquelle', () => {
  const average = (r: string) => {
    const pool = PLAYERS.filter((p) => p.price > 0 && rarityOf(p.price) === r);
    return pool.reduce((a, p) => a + p.price, 0) / pool.length;
  };
  for (const c of CRATES) {
    const back = c.odds.reduce((sum, odds, i) => sum + (odds / 100) * average(RARITIES[i]) * 0.35, 0);
    expect(back).toBeLessThan(c.price);
  }
});
