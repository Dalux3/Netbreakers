interface Entry {
  scale: number;
  left: number;
}

/** Zeitlupe/Stopp für Inszenierungen. Dauer in echten Sekunden, der kleinste Faktor gewinnt. */
export class TimeScale {
  private entries = new Map<string, Entry>();
  /** Dauerhafter Grundfaktor (Debug-Zeitlupe). */
  base = 1;

  set(key: string, scale: number, seconds: number): void {
    this.entries.set(key, { scale, left: seconds });
  }
  remove(key: string): void {
    this.entries.delete(key);
  }
  clear(): void {
    this.entries.clear();
  }
  update(realDt: number): void {
    for (const [k, e] of this.entries) if ((e.left -= realDt) <= 0) this.entries.delete(k);
  }
  get value(): number {
    let v = 1;
    for (const e of this.entries.values()) v = Math.min(v, e.scale);
    return v * this.base;
  }
}
