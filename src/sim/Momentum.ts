import { BALANCE } from '../data/balance';
import type { Match } from './Match';
import type { TeamId } from './Rules';
import type { SimEvents } from './events';

export function hitTier(e: Pick<SimEvents['contact'], 'quality' | 'kind' | 'lob'>, matchPoint: boolean) {
  if (e.kind !== 'spike' || e.lob) return null;
  return e.quality === 'perfect' && matchPoint ? 'clutch' : e.quality;
}

/** Serien, individuelle Leistungen und echte letzte Berührung pro Seite. */
export class Momentum {
  last = [-1, -1];
  streak = [0, 0];
  combo = [0, 0];
  awake = [0, 0];
  bestSpeed = 0;
  record = false;
  scorer = -1;
  broken = false;
  private scores = new Map<string, { id: number; name: string; rating: number; kills: number }>();

  constructor(private m: Match) {
    m.events.on('serveReady', () => {
      this.last.fill(-1);
      this.scorer = -1;
      if (!m.rules.points.some(Boolean) && !m.practice) this.streak.fill(0);
    });
    m.events.on('contact', (e) => {
      this.touch(e.team, e.playerId, e.quality === 'perfect');
      this.record =
        e.team === 0 && e.kind === 'spike' && !e.lob && Math.round(e.speed * 3.6) > this.bestSpeed;
      if (this.record) this.bestSpeed = Math.round(e.speed * 3.6);
    });
    m.events.on('block', (e) => {
      this.touch(e.team, e.playerId, e.quality === 'perfect');
      if (e.stuff) this.rate(e.playerId, 2);
    });
    m.events.on('whiff', (e) => {
      if (m.isHuman(m.player(e.playerId))) this.combo[0] = 0;
    });
    m.events.on('point', (e) => {
      const other = 1 - e.team;
      this.scorer = e.scorer;
      this.broken = this.hot(other);
      this.streak[other] = 0;
      this.streak[e.team]++;
      this.combo[other] = 0;
      if (e.scorer >= 0) this.rate(e.scorer, 5, true);
    });
  }

  private touch(team: TeamId, id: number, perfect: boolean): void {
    this.last[team] = id;
    if (team || !this.m.control.human || this.m.isHuman(this.m.player(id)))
      this.combo[team] = perfect ? this.combo[team] + 1 : 0;
    this.rate(id, perfect ? 2 : 0.25);
  }

  private rate(id: number, points: number, kill = false): void {
    const p = this.m.player(id);
    if (p.team !== 0 || this.m.practice) return;
    const entry = this.scores.get(p.name) ?? { id, name: p.name, rating: 0, kills: 0 };
    entry.rating += points;
    if (kill) entry.kills++;
    this.scores.set(p.name, entry);
  }

  mvp() {
    return [...this.scores.values()].sort((a, b) => b.rating - a.rating || b.kills - a.kills)[0];
  }

  hot(team: number): boolean {
    return this.streak[team] >= BALANCE.momentum.fire;
  }

  tick(): void {
    if (this.m.phase !== 'rally') return;
    for (const t of [0, 1]) if (this.awake[t] > 0) this.awake[t]--;
  }

  charge(team: TeamId): void {
    this.awake[team] = BALANCE.momentum.awakeTicks;
    this.m.events.emit('awakening', { team });
  }
}
