/** Kleiner typisierter Event-Verteiler. */
export class EventBus<E extends object> {
  private map = new Map<keyof E, Set<(p: never) => void>>();

  on<K extends keyof E>(key: K, fn: (p: E[K]) => void): () => void {
    let set = this.map.get(key);
    if (!set) this.map.set(key, (set = new Set()));
    set.add(fn as (p: never) => void);
    return () => set.delete(fn as (p: never) => void);
  }

  emit<K extends keyof E>(key: K, payload: E[K]): void {
    this.map.get(key)?.forEach((fn) => (fn as (p: E[K]) => void)(payload));
  }

  clear(): void {
    this.map.clear();
  }
}
