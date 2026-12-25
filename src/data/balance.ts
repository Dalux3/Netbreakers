/** Alle Balancing-Zahlen (§-Verweise: GAME_DESIGN.md). */
export const BALANCE = {
  court: { halfW: 4.5, halfL: 9, netH: 2.43, antennaH: 0.8, netDrop: 1 },
  ball: { radius: 0.105, gravity: 9.81, drag: 0.08, magnus: 0.012 },
  rules: {
    beginnerPoints: 8,
    setPoints: 15,
    setCap: 99,
    tutorialPoints: 7,
    pauseTicks: 120,
    setPauseTicks: 200,
  },
  timing: { perfect: 50, good: 120, ok: 200, earlyWhiff: 650, whiffLock: 20 },
  move: { base: 4.3, perSpeed: 0.13, accel: 0.22, jumpBase: 0.55, jumpPerPoint: 0.024, standReach: 2.32 },
  reach: { bump: 1.15, dive: 1.9, set: 0.95, spikeH: 1.25, spikeV: 0.7, blockW: 0.48 },
  /** Fehlerradius in Metern nach Timing-Qualität */
  error: {
    bump: { perfect: 0.25, good: 0.7, ok: 1.7 },
    set: { perfect: 0.1, good: 0.45, ok: 1.2 },
    spike: { perfect: 0.25, good: 0.65, ok: 1.5 },
  },
  spike: {
    powerJump: 1.15,
    base: 13.5,
    perPower: 0.52,
    qual: { perfect: 1.15, good: 1, ok: 0.82 },
    netFaultOk: 0.3,
  },
  serve: {
    chargeTicks: 66,
    /** Mensch: Ladezeit, Netzgrenze, Tempo je Ladung, Flattern des Float Serve */
    humanTicks: 64,
    /** Mensch: kürzer gehalten zählt als Fehlklick, kein Aufschlag */
    tapTicks: 12,
    short: 0.42,
    out: 0.9,
    perPower: 14,
    float: 3.6,
    sweet: 0.75,
    base: 11.5,
    bonus: { ok: 1.5, good: 4, perfect: 8 },
    jumpBonus: 3,
    autoTicks: 480,
  },
  /** Ab dieser Ballgeschwindigkeit wird die Annahme eines Angriffs wackelig */
  receive: { threshold: 11.6, perReception: 0.32, qual: { perfect: 6.5, good: 2.6, ok: -1 }, shank: 0.55 },
  /** Ermüdung: ab dieser Kontaktzahl wird die Annahme je Kontakt schwerer (m/s) */
  fatigue: { after: 6, perContact: 0.6, lapse: 0.012 },
  /** Chance, einen Fähigkeiten-Angriff ohne Abwehr-Fähigkeit mit PERFECT zu halten (Index = Tier) */
  tierFourRescue: [0, 0.16, 0.29, 0.58],
  abilityDefense: [1, 0.95, 0.8, 0.65, 0.45, 0],
  spirit: { perfect: 9, point: 7, defense: 10 },
  switch: { minTicks: 24, manualTicks: 90 },
  /** Einsteigerhilfe je Liga (Mensch-Matches): Balltempo und Breite der Zeitfenster */
  momentum: { fire: 3, awakeTicks: 900, spike: 1.22, receive: 1.3, burnSpeed: 17 },
  daily: { target: 7, paces: [0.75, 0.9, 1.05], prize: 100 },
  difficulty: { easy: 1.23, normal: 1, hard: 0.82 },
  tactics: { lean: 0.45, edge: 3.8, toolChance: 0.76, rally: 10 },
  ease: { pace: [0.68, 0.76, 0.84, 0.91, 0.96], assist: [1.6, 1.4, 1.2, 1.05, 1], tutorialPace: 0.6 },
  /** Offizielles Format (FIVB 6.2/6.3): 25 Punkte, 3 Gewinnsätze */
  official: { bestOf: 5, target: 25 },
} as const;
