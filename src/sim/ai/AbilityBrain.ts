import type { Slot } from '../../data/abilities';
import type { Command } from '../Commands';
import type { Match } from '../Match';
import type { TeamId } from '../Rules';

/**
 * Fähigkeiten-Einsatz der KI (§6.2). Sie reagiert nur auf Sichtbares:
 * eigene Spielsituation und bereits ausgelöste gegnerische Angriffe.
 */
export function thinkAbilities(m: Match, team: TeamId, memo: { version: number }, out: Command[]): void {
  if (m.control.human && team === 0) return;
  if (m.version === memo.version) return;
  memo.version = m.version;
  const sys = m.abilities;
  const iq = m.teams[team].difficulty.abilityIq;
  const s = sys.state[team];
  const arm = (slot: Slot, p: number): boolean => {
    if (s.armed[slot] || !sys.ready(team, slot) || !m.rng.chance(p)) return false;
    out.push({ type: 'ability', team, slot });
    return true;
  };
  const trigger = (slot: Slot): string => sys.def(team, slot)?.trigger ?? '';
  const eager = [0.3, 0.6, 0.85][iq];
  const bigMoment = m.rules.isSetPoint(0) || m.rules.isSetPoint(1);
  const ultimate = iq === 2 ? (bigMoment ? 1 : 0.45) : iq === 1 ? 0.6 : 0.3;

  if (m.phase === 'serve') {
    if (m.rules.serving !== team) return;
    for (const slot of [3, 0] as Slot[]) {
      const t = trigger(slot);
      if ((t === 'serve' || t === 'attack' || t === 'any') && arm(slot, slot === 3 ? ultimate : eager * 0.8))
        return;
    }
    return;
  }
  if (m.phase !== 'rally' || !m.lastShot) return;
  const own = m.lastShot.team === team;
  const touches = m.touches.side === team ? m.touches.count : 0;

  if (own && touches === 1) arm(1, eager);
  else if (own && touches === 2) {
    const t3 = trigger(3);
    if ((t3 === 'spike' || t3 === 'any') && arm(3, ultimate)) return;
    const t0 = trigger(0);
    if (t0 === 'spike' || t0 === 'attack') arm(0, eager);
  } else if (!own) {
    const kind = m.lastShot.kind;
    const danger = sys.incomingTier(team);
    if (kind === 'serve' || kind === 'spike') {
      // Auch normale harte Spikes bedrohen ein volles Spirit-Konto.
      if (
        sys.def(team, 3)?.id === 'thousandPalms' &&
        (danger >= 2 || kind === 'spike' || bigMoment) &&
        arm(3, bigMoment || danger >= 3 ? 1 : eager)
      )
        return;
      const defense = sys.def(team, 2);
      // Optimale KI spart die Abwehr für Angriffe, die sie wirklich kontern kann
      const worth =
        iq === 0
          ? 0.25
          : iq === 1
            ? danger
              ? 0.8
              : 0.3
            : danger && defense && defense.tier >= danger - 1
              ? 1
              : 0.12;
      if (defense && (defense.trigger === 'receive' || (kind === 'spike' && defense.trigger === 'block')))
        arm(2, worth);
    } else if (kind === 'set' && trigger(2) === 'block') arm(2, eager * 0.7);
  }
}
