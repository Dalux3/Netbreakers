import type { Match } from '../sim/Match';
import type { SaveData } from '../save/SaveManager';
export class Report {
  attacks = [0, 0];
  receives = [0, 0];
  kills = [0, 0];
  gaps = [0, 0, 0, 0, 0, 0];
  credits: Record<string, number> = {};
  constructor(m: Match, ids: () => string[]) {
    m.events.on('contact', (e) => {
      if (e.kind === 'spike') this.attacks[e.team]++;
      if (e.kind === 'bump' && e.quality === 'perfect' && m.lastShot?.incoming) this.receives[e.team]++;
    });
    m.events.on('point', (e) => {
      if (e.reason === 'attack' && m.lastShot?.kind === 'spike' && m.lastShot.team === e.team)
        this.kills[e.team]++;
      if (
        e.team &&
        e.z > 0 &&
        e.z <= (m.beach ? 8 : 9) &&
        Math.abs(e.x) <= (m.beach ? 4 : 4.5) &&
        e.reason !== 'error'
      )
        this.gaps[(e.z > (m.beach ? 4 : 4.5) ? 3 : 0) + (e.x < -1.5 ? 0 : e.x > 1.5 ? 2 : 1)]++;
      const id = ids()[e.scorer];
      if (!e.team && id && !id.startsWith('academy-')) {
        for (const k of [
          'pts',
          ...(e.reason === 'ace' ? ['aces'] : e.reason === 'block' ? ['blocks'] : []),
        ]) {
          const key = k + '/' + id;
          this.credits[key] = (this.credits[key] || 0) + 1;
        }
      }
    });
  }
  save(s: SaveData) {
    for (const [k, v] of Object.entries(this.credits)) s.club.records[k] = (s.club.records[k] || 0) + v;
  }
}
