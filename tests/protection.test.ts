import { it, expect } from 'vitest';
import { SaveManager, defaultSave } from '../src/save/SaveManager';
import { SAVE_VERSION, migrate } from '../src/save/migrations';
const key = 'spike-awakening-save';
function memory(text: string) {
  const map = new Map([[key, text]]);
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, d: string) => map.set(k, d),
    removeItem: () => {},
  };
}
it('sichert den Originaltext vor Reparatur und bewahrt frühere Sicherungen', () => {
  const store = memory('{broken');
  store.map.set(key + '-backup', 'older');
  const a = new SaveManager(store);
  a.save();
  expect(store.map.get(key + '-backup')).toBe('older');
  expect(store.map.get(key + '-backup-1')).toBe('{broken');
  expect(new SaveManager(store).recovered).toBe(false);
});
it('sperrt bei unbekannter Version, Lesefehler oder vollem Backup-Speicher', () => {
  expect(() => migrate({ version: SAVE_VERSION + 1 })).toThrow();
  for (const text of ['{', '{"version":9999}', '{"version":"7"}']) {
    const store = memory(text);
    const a = new SaveManager({
      ...store,
      setItem: (k, v) => {
        if (k !== key) throw Error('full');
        store.setItem(k, v);
      },
    });
    expect(a.readOnly).toBe(true);
    a.save();
    a.reset();
    expect(store.map.get(key)).toBe(text);
  }
  const store = memory('saved');
  new SaveManager({
    ...store,
    getItem() {
      throw Error('read');
    },
  }).save();
  expect(store.map.get(key)).toBe('saved');
});
it('überschreibt keine Änderung aus einem anderen Tab', () => {
  const store = memory(JSON.stringify(defaultSave()));
  const a = new SaveManager(store);
  store.map.set(key, 'newer');
  a.save();
  expect(store.map.get(key)).toBe('newer');
});
it('prüft Einträge und behält Slotpositionen', () => {
  const s = defaultSave();
  const a = new SaveManager(
    memory(
      JSON.stringify({
        ...s,
        equipped: [{}, false, 'rollingDig', 'unknown'],
        roster: { owned: ['mira', 'mira', null, 'dax', 'fake'], lineup: Array(6).fill('you') },
        club: { seen: ['ok', null, []], presets: [null, ['x'], s.roster.lineup] },
      }),
    ),
  ).data;
  expect(a.equipped).toEqual([null, null, 'rollingDig', null]);
  expect(a.roster.owned).toEqual(['mira']);
  expect(a.roster.lineup).toEqual(s.roster.lineup);
  expect(a.club.seen).toEqual(['ok']);
  expect(a.club.presets).toEqual([s.roster.lineup]);
});
