import { describe, expect, it } from 'vitest';
import { BARS, MATCH_SONGS, MENU_SONG, parseLead } from '../src/data/songs';

describe('Stücke', () => {
  for (const song of [MENU_SONG, ...MATCH_SONGS])
    it(`${song.id}: Akkorde, Melodie und Muster füllen genau acht Takte`, () => {
      for (const part of Object.values(song.parts)) {
        expect(part.chords.reduce((sum, c) => sum + c[2], 0)).toBe(BARS);
        const lengths = part.lead.match(/:\d+/g)!.map((l) => Number(l.slice(1)));
        expect(lengths.reduce((a, b) => a + b, 0)).toBe(BARS * 16);
        expect(parseLead(part.lead).every((n) => n.midi >= 60 && n.midi <= 88)).toBe(true);
        // Jeder Arpeggio-Index hat einen Akkordton
        const top = Math.max(...song.arp.replace(/\./g, '').split('').map(Number));
        expect(part.chords.every((c) => c[1].length > top)).toBe(true);
      }
      for (const row of [song.kick, song.snare, song.hat, song.open, song.bass, song.arp])
        expect(row.length % 16).toBe(0);
      expect(song.form.every((s) => song.parts[s.part])).toBe(true);
    });
  it('lehnt ungültige Töne ab', () => expect(() => parseLead('H4:2')).toThrow());
});
