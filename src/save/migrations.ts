export const SAVE_VERSION = 5;

type Raw = Record<string, unknown>;

/** MIGRATIONS[n] hebt einen Stand von Version n auf n+1 */
export const MIGRATIONS: Record<number, (d: Raw) => Raw> = {
  4: (d) => {
    const { cards, pulls, ...club } = (d.club ?? {}) as Raw;
    const refund =
      typeof cards === 'number' && Number.isSafeInteger(cards) && cards > 0 && cards <= 100 ? cards * 320 : 0;
    return { ...d, club, coins: (typeof d.coins === 'number' ? d.coins : 0) + refund };
  },
  // Alte Stände unterschieden Abbruch und Abschluss nicht. Ohne Match gab es keine Auszahlung.
  3: (d) => ({ ...d, tutorialPaid: !!d.tutorialDone && Number((d.totals as Raw)?.matches ?? 0) > 0 }),
  // v1 speicherte Fähigkeiten als Liste, v2 als Stufen je Fähigkeit
  1: (d) => ({
    ...d,
    abilities: Array.isArray(d.abilities)
      ? Object.fromEntries((d.abilities as string[]).map((id) => [id, 1]))
      : d.abilities,
  }),
  // v3: Aufschlag ist ein eigener Wert (vorher Teil von Power)
  2: (d) =>
    d.training && typeof d.training === 'object'
      ? { ...d, training: { serve: (d.training as Raw).power, ...(d.training as Raw) } }
      : d,
};

export function migrate(raw: Raw): Raw {
  if (
    raw.version !== undefined &&
    (typeof raw.version !== 'number' ||
      !Number.isInteger(raw.version) ||
      raw.version < 1 ||
      raw.version > SAVE_VERSION)
  )
    throw new Error('Unsupported save version');
  let data = raw;
  for (let v = typeof raw.version === 'number' ? raw.version : 1; v < SAVE_VERSION; v++)
    data = MIGRATIONS[v]?.(data) ?? data;
  return { ...data, version: SAVE_VERSION };
}

/** Füllt fehlende oder kaputte Felder aus den Standardwerten */
export function withDefaults<T>(defaults: T, value: unknown): T {
  if (Array.isArray(defaults)) {
    if (!Array.isArray(value)) return defaults;
    if (defaults.includes(null))
      return defaults.map((_, i) => (typeof value[i] === 'string' ? value[i] : null)) as T;
    return value.filter(
      (x) => typeof x === 'string' || (Array.isArray(x) && x.every((v) => typeof v === 'string')),
    ) as T;
  }
  if (defaults !== null && typeof defaults === 'object') {
    const src = value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Raw) : {};
    const keys = Object.keys(defaults as Raw);
    // leeres Objekt als Standard = freies Wörterbuch
    if (!keys.length) return { ...src } as T;
    return Object.fromEntries(keys.map((k) => [k, withDefaults((defaults as Raw)[k], src[k])])) as T;
  }
  if (defaults === null) return (typeof value === 'string' ? value : null) as T;
  if (typeof value === 'number' && !Number.isFinite(value)) return defaults;
  return (typeof value === typeof defaults ? value : defaults) as T;
}
