import type { Match } from '../sim/Match';

/** Entscheidend ist die aktuelle Phase, auch bei Satzgewinn durch einen Fehler. */
export function boardTitle(m: Match): string {
  const r = m.rules;
  if (m.phase === 'over' || r.winner !== null) return 'FULL TIME';
  if (m.phase === 'setEnd') return 'SET COMPLETE';
  if (m.phase === 'point')
    return m.momentum.scorer < 0 ? 'FAULT' : m.player(m.momentum.scorer).name.toUpperCase();
  if (r.isMatchPoint(0) || r.isMatchPoint(1)) return 'MATCH POINT';
  if (r.isSetPoint(0) || r.isSetPoint(1)) return 'SET POINT';
  if (m.momentum.awake.some((value) => value > 0)) return 'AWAKENING';
  if (m.momentum.hot(0) || m.momentum.hot(1)) return 'ON FIRE';
  if (m.phase === 'serve') return m.player(m.serverId).name.toUpperCase() + ' SERVES';
  return 'IN PLAY';
}
