import { identity } from './Identity';
import { isFrontRow } from '../sim/Formation';
import { HERO } from '../data/players';
import type { SaveData } from '../save/SaveManager';
import type { Match } from '../sim/Match';
import { chemistry, unavailable, strain } from './Development';
import { availableSix, beachPair, fits, members, squad } from './Roster';

/** Wechselpaare je Satz. Die Startaufstellung im Spielstand bleibt erhalten. */
export class Bench {
  ids: string[];
  liberoId = '';
  private cover = '';
  get liberoChoices() {
    return squad(this.save).filter(
      (id) =>
        !this.ids.includes(id) &&
        !this.starters.includes(id) &&
        !this.pairsHas(id) &&
        !unavailable(this.save, id) &&
        id !== HERO,
    );
  }
  private pairsHas(id: string) {
    return [...this.pairs.values()].includes(id);
  }
  setLibero(id: string) {
    if (!this.ready || this.liberoId || !this.liberoChoices.includes(id) || this.match.beach) return;
    this.liberoId = id;
    if (this.match.phase === 'serve') this.rotateLibero();
  }
  private rotateLibero() {
    const m = this.match;
    if (!this.liberoId) return;
    const slot =
      [2, 5].find((i) => !isFrontRow(m, m.player(i)) && i !== m.serverId && this.ids[i] !== HERO) ?? -1;
    if (slot === m.libero && this.remaining(this.liberoId) > 0) return;
    if (m.libero >= 0) {
      const old = m.libero;
      m.libero = -1;
      this.ids[old] = this.cover;
      this.cover = '';
      this.refresh();
      m.substitute(old, { ...members(this.save, this.ids).players[old], stats: m.player(old).stats });
      return;
    }
    if (slot < 0 || this.remaining(this.liberoId) <= 0) return;
    this.cover = this.ids[slot];
    this.ids[slot] = this.liberoId;
    m.libero = slot;
    this.played.add(this.liberoId);
    this.refresh();
    m.substitute(slot, { ...members(this.save, this.ids).players[slot], stats: m.player(slot).stats });
  }
  played = new Set<string>();
  breaks = 2;
  changes = 6;
  private low = new Map<string, number>();
  lowest(id: string): number {
    return this.low.get(id) ?? this.remaining(id);
  }
  private energy = new Map<string, number>();
  private chemistry: Record<string, number> = {};
  private effort = [0, 0, 0, 0, 0, 0];
  private starters: string[];
  private pairs = new Map<number, string>();
  private returned = new Set<number>();

  constructor(
    private save: SaveData,
    private match: Match,
    fatigue = false,
  ) {
    this.ids = match.beach ? beachPair(save) : availableSix(save);
    if (fatigue) for (const id of squad(save)) this.energy.set(id, 100 - strain(save, id) * 0.4);
    for (const id of this.ids) if (!id.startsWith('academy-')) this.played.add(id);
    this.starters = [...this.ids];
    if (fatigue && !match.beach) match.events.on('serveReady', () => this.rotateLibero());
    if (fatigue && !match.beach) {
      this.refresh();
      for (const id of squad(save)) this.chemistry[id] = chemistry(save, id, this.ids);
      match.events.on('contact', (e) => {
        if (!e.team) this.effort[e.playerId] += e.kind === 'set' ? 1.25 : 0.9;
      });
      match.events.on('jump', (e) => {
        if (e.playerId < 6) this.effort[e.playerId] += 0.6;
      });
      match.events.on('point', () => {
        for (const id of squad(save)) {
          const slot = this.ids.indexOf(id);
          const cost =
            slot < 0
              ? -6
              : ((2.3 + this.effort[slot] + Math.min(2, match.rallyTicks / 400)) *
                  (1 - (this.chemistry[id] ?? 0) * 0.001) *
                  (fits(id, slot) ? 1 : 1.35) *
                  (match.player(slot).trait === 'Engine' ? 0.78 : 1) *
                  (id === HERO ? 0.72 : 1) *
                  (id === save.club.captain ? 0.94 : 1)) /
                (1 + 0.04 * (save.fitness.stamina - 1));
          this.energy.set(id, Math.max(0, Math.min(100, this.remaining(id) - cost)));
          if (slot >= 0) this.low.set(id, Math.min(this.lowest(id), this.remaining(id)));
        }
        this.effort.fill(0);
        this.refresh();
      });
      match.events.on('setEnd', () => this.recover(45));
    }
    match.events.on('setEnd', () => {
      this.breaks = 2;
      this.changes = 6;
      this.starters = this.ids.map((id, i) => (i === match.libero ? this.cover : id));
      this.pairs.clear();
      this.returned.clear();
    });
  }

  remaining(id: string): number {
    return this.energy.get(id) ?? 100;
  }

  recover(amount = 10): void {
    for (const id of this.ids)
      this.energy.set(id, Math.min(100, this.remaining(id) + amount + this.save.fitness.energy - 1));
    this.refresh();
  }

  private refresh(): void {
    const team = members(this.save, this.ids);
    const captain = team.players.some((x) => identity(x.name).trait === 'Captain');
    team.players.forEach((p, slot) => {
      const factor = 1 - Math.max(0, 50 - this.remaining(this.ids[slot])) * 0.009;
      for (const key of Object.keys(p.stats) as (keyof typeof p.stats)[]) p.stats[key] *= factor;
      const actor = this.match.player(slot);
      const profile = identity(p.name);
      actor.scale = profile.height / 189;
      actor.exhausted = this.remaining(this.ids[slot]) < 28;
      actor.trait = profile.trait;
      actor.leftHand = profile.left;
      if (profile.trait === 'Wall') p.stats.jump += 1;
      if (profile.trait === 'Genius') p.stats.setting += 2;
      if (profile.trait === 'Acrobat') p.stats.reception += 2;
      if (captain) p.stats.speed += 0.4;
      if (slot === this.match.libero) {
        p.stats.reception += 4;
        p.stats.speed += 2;
      }
      actor.stats = p.stats;
    });
  }

  /** Pro Aufschlag höchstens ein erzwungener Wechsel, nur mit erholter Reserve. */
  replaceExhausted(): boolean {
    for (const [slot, id] of this.ids.entries()) {
      if (this.remaining(id) > 0) continue;
      const sub = this.choices(slot).find((candidate) => this.remaining(candidate) > 25);
      if (sub) return this.substitute(slot, sub);
    }
    return false;
  }

  get ready(): boolean {
    const m = this.match;
    return m.phase === 'point' || (m.phase === 'serve' && m.serveCharge < 0);
  }

  choices(slot: number): string[] {
    if (
      slot === this.match.libero ||
      !this.ready ||
      !this.changes ||
      !this.ids[slot] ||
      (this.ids[slot] === HERO && this.remaining(HERO) > 25) ||
      this.returned.has(slot)
    )
      return [];
    if (this.pairs.has(slot)) return [this.starters[slot]].filter((id) => !unavailable(this.save, id));
    return squad(this.save)
      .filter(
        (id) =>
          id !== this.liberoId &&
          id !== this.cover &&
          !unavailable(this.save, id) &&
          this.remaining(id) > 0 &&
          !this.ids.includes(id) &&
          !this.starters.includes(id) &&
          ![...this.pairs.values()].includes(id),
      )
      .sort((a, b) => Number(fits(b, slot)) - Number(fits(a, slot)) || this.remaining(b) - this.remaining(a));
  }

  substitute(slot: number, id: string): boolean {
    if (!this.choices(slot).includes(id) || this.remaining(id) <= 0) return false;
    this.ids[slot] = id;
    for (const mate of squad(this.save)) this.chemistry[mate] = chemistry(this.save, mate, this.ids);
    if (!id.startsWith('academy-')) this.played.add(id);
    if (this.pairs.has(slot)) this.returned.add(slot);
    else this.pairs.set(slot, id);
    this.changes--;
    const team = members(this.save, this.ids);
    this.refresh();
    this.match.substitute(slot, { ...team.players[slot], stats: this.match.player(slot).stats });
    return true;
  }
}
