import { HERO } from '../data/players';
import type { SaveData } from '../save/SaveManager';
import type { Match } from '../sim/Match';
import { fits, lineup, members, squad } from './Roster';

/** Wechselpaare je Satz. Die Startaufstellung im Spielstand bleibt erhalten. */
export class Bench {
  ids: string[];
  played = new Set<string>();
  breaks = 2;
  changes = 6;
  private energy = new Map<string,number>();
  private effort = [0,0,0,0,0,0];
  private starters: string[];
  private pairs = new Map<number,string>();
  private returned = new Set<number>();

  constructor(private save: SaveData, private match: Match, fatigue = false) {
    this.ids = [...lineup(save)];
    this.starters = [...this.ids];
    if (fatigue && !match.beach) {
      match.events.on('contact', e => { if (!e.team) this.effort[e.playerId] += e.kind === 'set' ? 1.25 : .9; });
      match.events.on('jump', e => { if (e.playerId < 6) this.effort[e.playerId] += .6; });
      match.events.on('point', () => {
        for (const id of squad(save)) {
          const slot = this.ids.indexOf(id);
          const cost = slot < 0 ? -6 : (2.3 + this.effort[slot] + Math.min(2,match.rallyTicks/400))
            * (fits(id,slot) ? 1 : 1.35) * (id === HERO ? .72 : 1) / (1 + .04*(save.fitness.stamina-1));
          this.energy.set(id, Math.max(0,Math.min(100,this.remaining(id)-cost)));
        }
        this.effort.fill(0);
        this.refresh();
      });
      match.events.on('setEnd', () => this.recover(45));
    }
    match.events.on('setEnd', () => {
      this.breaks = 2;
      this.changes = 6;
      this.starters = [...this.ids];
      this.pairs.clear();
      this.returned.clear();
    });
  }

  remaining(id:string):number {
    return this.energy.get(id) ?? 100;
  }

  recover(amount = 10):void {
    for (const id of this.ids) this.energy.set(id, Math.min(100,this.remaining(id)+amount+this.save.fitness.energy-1));
    this.refresh();
  }

  private refresh():void {
    const team = members({...this.save, roster: {...this.save.roster, lineup:this.ids}});
    team.players.forEach((p,slot) => {
      const factor = 1 - Math.max(0,50-this.remaining(this.ids[slot]!)) * .009;
      for (const key of Object.keys(p.stats) as (keyof typeof p.stats)[]) p.stats[key] *= factor;
      this.match.player(slot).stats = p.stats;
    });
  }

  /** Pro Aufschlag höchstens ein erzwungener Wechsel, nur mit erholter Reserve. */
  replaceExhausted(): boolean {
    for (const [slot,id] of this.ids.entries()) {
      if (this.remaining(id) > 0) continue;
      const sub = this.choices(slot).find(candidate => this.remaining(candidate) > 25);
      if (sub) return this.substitute(slot,sub);
    }
    return false;
  }

  get ready(): boolean {
    const m = this.match;
    return m.phase === 'point' || (m.phase === 'serve' && m.serveCharge < 0);
  }

  choices(slot: number): string[] {
    if (!this.ready || !this.changes || !this.ids[slot] || this.ids[slot] === HERO || this.returned.has(slot)) return [];
    if (this.pairs.has(slot)) return [this.starters[slot]!];
    return squad(this.save).filter(id => !this.ids.includes(id) && !this.starters.includes(id) && ![...this.pairs.values()].includes(id))
      .sort((a,b) => Number(fits(b,slot))-Number(fits(a,slot)) || this.remaining(b)-this.remaining(a));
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
    this.refresh();
    return true;
  }
}
