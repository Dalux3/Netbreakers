/** Ringpuffer-Pool: das älteste Objekt wird wiederverwendet. */
export class Pool<T> {
  readonly items: T[];
  private i = 0;
  constructor(size: number, make: (i: number) => T) {
    this.items = Array.from({ length: size }, (_, n) => make(n));
  }
  next(): T {
    const item = this.items[this.i]!;
    this.i = (this.i + 1) % this.items.length;
    return item;
  }
}
