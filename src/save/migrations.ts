export const SAVE_VERSION = 4;

type Raw = Record<string, unknown>;

/** MIGRATIONS[n] hebt einen Stand von Version n auf n+1 */
export const MIGRATIONS: Record<number, (d: Raw) => Raw> = {
  // Alte Stände unterschieden Abbruch und Abschluss nicht. Ohne Match gab es keine Auszahlung.
  3: (d) => ({ ...d, tutorialPaid: !!d.tutorialDone && Number((d.totals as Raw)?.matches ?? 0) > 0 }),
  // v1 speicherte Fähigkeiten als Liste, v2 als Stufen je Fähigkeit
  1: (d) => ({ ...d, abilities: Array.isArray(d.abilities) ? Object.fromEntries((d.abilities as string[]).map((id) => [id, 1])) : d.abilities }),
  // v3: Aufschlag ist ein eigener Wert (vorher Teil von Power)
  2: (d) => (d.training && typeof d.training === 'object' ? { ...d, training: { serve: (d.training as Raw).power, ...(d.training as Raw) } } : d),
};

export function migrate(raw: Raw): Raw {
  let data = raw;
  for (let v = typeof raw.version === 'number' ? raw.version : 1; v < SAVE_VERSION; v++) data = MIGRATIONS[v]?.(data) ?? data;
  return { ...data, version: SAVE_VERSION };
}

/** Füllt fehlende oder kaputte Felder aus den Standardwerten */
export function withDefaults<T>(defaults: T, value: unknown): T {
  if (Array.isArray(defaults)) return (Array.isArray(value) ? value : defaults) as T;
  if (defaults !== null && typeof defaults === 'object') {
    const src = value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Raw) : {};
    const keys = Object.keys(defaults as Raw);
    // leeres Objekt als Standard = freies Wörterbuch
    if (!keys.length) return { ...src } as T;
    return Object.fromEntries(keys.map((k) => [k, withDefaults((defaults as Raw)[k], src[k])])) as T;
  }
  if (defaults === null) return (typeof value === 'string' ? value : null) as T;
  return (typeof value === typeof defaults ? value : defaults) as T;
}
