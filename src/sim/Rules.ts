import { BALANCE } from '../data/balance';

export type TeamId = 0 | 1;
export const other = (t: TeamId): TeamId => (t === 0 ? 1 : 0);
/** Seitenvorzeichen: Team 0 spielt bei z > 0, Team 1 bei z < 0 */
export const sign = (t: TeamId): 1 | -1 => (t === 0 ? 1 : -1);

/** Punkte, Sätze, Aufschlagrecht und Aufschlag-Rotation (§3). */
export class Rules {
  points: [number, number] = [0, 0];
  sets: [number, number] = [0, 0];
  history: [number, number][] = [];
  serving: TeamId;
  serverIndex: [number, number] = [0, 0];

  constructor(
    readonly bestOf: number = 1,
    readonly target: number = BALANCE.rules.setPoints,
    readonly cap: number = BALANCE.rules.setCap,
    serving: TeamId = 0,
  ) {
    this.serving = serving;
  }

  private wins(a: number, b: number): boolean {
    return a >= this.cap || (a >= this.target && a - b >= 2);
  }

  get setsNeeded(): number {
    return Math.floor(this.bestOf / 2) + 1;
  }

  get winner(): TeamId | null {
    if (this.sets[0] >= this.setsNeeded) return 0;
    if (this.sets[1] >= this.setsNeeded) return 1;
    return null;
  }

  awardPoint(team: TeamId): { setOver: boolean; matchOver: boolean } {
    this.points[team]++;
    if (this.serving !== team) {
      this.serving = team;
      this.serverIndex[team] = (this.serverIndex[team] + 1) % 6;
    }
    const setOver = this.wins(this.points[team], this.points[other(team)]);
    if (setOver) {
      this.sets[team]++;
      this.history.push([this.points[0], this.points[1]]);
    }
    return { setOver, matchOver: this.winner !== null };
  }

  nextSet(): void {
    this.points = [0, 0];
    this.serving = (this.history.length % 2) as TeamId;
  }

  isSetPoint(team: TeamId): boolean {
    return this.wins(this.points[team] + 1, this.points[other(team)]);
  }
  isMatchPoint(team: TeamId): boolean {
    return this.isSetPoint(team) && this.sets[team] === this.setsNeeded - 1;
  }
}

export type TouchFault = 'double' | 'four' | null;

/** Max. 3 Berührungen pro Seite, nicht zweimal derselbe Spieler. Block zählt nicht (§3). */
export class TouchCounter {
  side: TeamId = 0;
  count = 0;
  lastPlayer = -1;

  reset(side: TeamId): void {
    this.side = side;
    this.count = 0;
    this.lastPlayer = -1;
  }

  canTouch(team: TeamId, player: number): boolean {
    return team !== this.side || (this.count < 3 && this.lastPlayer !== player);
  }

  register(team: TeamId, player: number, block = false): TouchFault {
    if (team !== this.side) this.reset(team);
    if (block) {
      this.count = 0;
      this.lastPlayer = -1;
      return null;
    }
    if (this.lastPlayer === player) return 'double';
    if (this.count >= 3) return 'four';
    this.count++;
    this.lastPlayer = player;
    return null;
  }
}
