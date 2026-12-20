import { type BallState, copyBall, createBall, isInCourt, stepBall } from './Ball';

const MAX = 480;

export interface Sample {
  i: number;
  x: number;
  y: number;
  z: number;
}

/** Simuliert die Flugbahn mit demselben Code vorwärts (§4). Sample i = Zustand nach i Schritten. */
export class Prediction {
  readonly xs = new Float32Array(MAX + 1);
  readonly ys = new Float32Array(MAX + 1);
  readonly zs = new Float32Array(MAX + 1);
  n = 0;
  startTick = 0;
  landX = 0;
  landZ = 0;
  apexY = 0;
  net = false;
  antenna = false;
  private tmp = createBall();

  /** offX/offZ: Täuschung (Phantom/Feint), die Bahn wird zum Ende hin verschoben dargestellt */
  compute(ball: BallState, startTick: number, tricks = true, offX = 0, offZ = 0): this {
    copyBall(ball, this.tmp);
    this.startTick = startTick;
    this.net = this.antenna = false;
    this.apexY = ball.y;
    let i = 0;
    this.put(0);
    while (i < MAX) {
      const hit = stepBall(this.tmp, tricks);
      this.put(++i);
      this.apexY = Math.max(this.apexY, this.tmp.y);
      if (hit === 'net' || hit === 'netcord') this.net = true;
      if (hit === 'antenna') this.antenna = true;
      if (hit === 'floor') break;
    }
    this.n = i;
    if (offX || offZ) {
      for (let j = 0; j <= i; j++) {
        this.xs[j]! += offX * (j / i);
        this.zs[j]! += offZ * (j / i);
      }
    }
    this.landX = this.xs[i]!;
    this.landZ = this.zs[i]!;
    return this;
  }

  private put(i: number): void {
    this.xs[i] = this.tmp.x;
    this.ys[i] = this.tmp.y;
    this.zs[i] = this.tmp.z;
  }

  at(i: number): Sample {
    const j = Math.max(0, Math.min(this.n, i));
    return { i: j, x: this.xs[j]!, y: this.ys[j]!, z: this.zs[j]! };
  }

  get landsIn(): boolean {
    return !this.antenna && isInCourt(this.landX, this.landZ, this.tmp.beach);
  }

  /** Erstes Sample ab "from", das fallend unter die Höhe h kommt und auf der Seite side liegt (0 = egal) */
  descendTo(h: number, side = 0, from = 0): Sample | null {
    for (let i = Math.max(1, from); i <= this.n; i++) {
      if (this.ys[i]! <= h && this.ys[i]! < this.ys[i - 1]! && (!side || this.zs[i]! * side > 0)) return this.at(i);
    }
    return null;
  }
}
