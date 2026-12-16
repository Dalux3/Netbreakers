import { HERO } from '../data/players';
import type { SaveData } from '../save/SaveManager';
import type { Match } from '../sim/Match';
import { lineup, members, squad } from './Roster';

/** Wechselpaare je Satz. Die Startaufstellung im Spielstand bleibt erhalten. */
export class Bench {
  ids: string[];
  played = new Set<string>();
  breaks = 2;
  changes = 6;
  private starters: string[];
  private pairs = new Map<number,string>();
  private returned = new Set<number>();

  constructor(private save: SaveData, private match: Match) {
    this.ids = [...lineup(save)];
    this.starters = [...this.ids];
    match.events.on('setEnd', () => {
      this.breaks = 2;
      this.changes = 6;
      this.starters = [...this.ids];
      this.pairs.clear();
      this.returned.clear();
    });
  }

  get ready(): boolean {
    const m = this.match;
    return m.phase === 'point' || (m.phase === 'serve' && m.serveCharge < 0);
  }

  choices(slot: number): string[] {
    if (!this.ready || !this.changes || !this.ids[slot] || this.ids[slot] === HERO || this.returned.has(slot)) return [];
    if (this.pairs.has(slot)) return [this.starters[slot]!];
    return squad(this.save).filter(id => !this.ids.includes(id) && !this.starters.includes(id) && ![...this.pairs.values()].includes(id));
  }

  substitute(slot: number, id: string): boolean {
    if (!this.choices(slot).includes(id)) return false;
    this.ids[slot] = id;
    this.played.add(id);
    if (this.pairs.has(slot)) this.returned.add(slot);
    else this.pairs.set(slot,id);
    this.changes--;
    const team = members({...this.save, roster: {...this.save.roster, lineup:this.ids}});
    this.match.substitute(slot, team.players[slot]!);
    return true;
  }
}
