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
  /** Wer den laufenden Satz mit Aufschlag begonnen hat */
  private first: TeamId;

  constructor(
    readonly bestOf: number = 1,
    readonly target: number = BALANCE.rules.setPoints,
    readonly cap: number = BALANCE.rules.setCap,
    serving: TeamId = 0,
    readonly size = 6,
  ) {
    this.serving = serving;
    this.first = serving;
  }

  /** Entscheidungssatz (FIVB 6.3.2): beide Teams brauchen noch genau einen Satz */
  get deciding(): boolean {
    return this.bestOf > 1 && this.sets[0] === this.setsNeeded - 1 && this.sets[1] === this.setsNeeded - 1;
  }

  private wins(a: number, b: number): boolean {
    const target = this.deciding ? Math.min(15, this.target) : this.target;
    return a >= this.cap || (a >= target && a - b >= 2);
  }

  // Spielfeldkoordinaten bleiben relativ zum eigenen Team.
  get courtSide(): number {
    const ended = this.points.some((v, i) => this.wins(v, this.points[1 - i]));
    const finished = this.history.length - Number(ended && this.history.length > 0);
    const deciding = this.bestOf > 1 && finished === this.bestOf - 1;
    return (finished + Number(deciding && Math.max(...this.points) >= 8)) % 2;
  }

  get setsNeeded(): number {
    return Math.floor(this.bestOf / 2) + 1;
  }

  get winner(): TeamId | null {
    if (this.sets[0] >= this.setsNeeded) return 0;
    if (this.sets[1] >= this.setsNeeded) return 1;
    return null;
  }

  /** FIVB 7.6 und 12.2. Nur bei Aufschlagwechsel rotiert die annehmende Mannschaft. */
  awardServe(team: TeamId): void {
    if (this.serving !== team) {
      this.serving = team;
      this.serverIndex[team] = (this.serverIndex[team] + 1) % this.size;
    }
  }

  awardPoint(team: TeamId): { setOver: boolean; matchOver: boolean } {
    this.points[team]++;
    this.awardServe(team);
    const setOver = this.wins(this.points[team], this.points[other(team)]);
    if (setOver) {
      this.sets[team]++;
      this.history.push([this.points[0], this.points[1]]);
    }
    return { setOver, matchOver: this.winner !== null };
  }

  /** FIVB 12.1: der erste Aufschlag wechselt je Satz, vor dem Entscheidungssatz wird neu gelost */
  nextSet(toss?: TeamId): void {
    this.points = [0, 0];
    this.first = this.deciding && toss !== undefined ? toss : other(this.first);
    this.serverIndex = [0, 0];
    this.serving = this.first;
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
