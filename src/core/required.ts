/** Für feste Spieldaten und Ressourcen, die zwingend vorhanden sein müssen. */
export function required<T>(value: T | null | undefined, name: string): T {
  if (value == null) throw new Error('Missing ' + name);
  return value;
}
