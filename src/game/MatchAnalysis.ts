import type { Match } from '../sim/Match';
export function observeMatch(
  m: Match,
  analysis: { passes: number; perfect: number; lanes: number[]; speed: number },
  disableShifts: boolean,
) {
  const attacks: { x: number; short: boolean }[] = [];
  m.events.on('contact', (e) => {
    if (e.team) return;
    const stats = analysis;
    stats.passes++;
    if (e.quality === 'perfect') stats.perfect++;
    stats.speed = Math.max(stats.speed, Math.round(e.speed * 3.6));
    if (e.kind !== 'spike') return;
    const x = m.pred.landX,
      z = m.pred.landZ;
    const lane = x < -1.5 ? 0 : x > 1.5 ? 2 : 1;
    stats.lanes[lane + (z > -4.5 ? 3 : 0)]++;
    if (attacks.length === 5) attacks.shift();
    attacks.push({ x: lane - 1, short: e.lob });
  });
  m.events.on('serveReady', () => {
    if (!m.control.human || disableShifts || m.practice || m.beach || attacks.length < 3) return;
    const recent = attacks.slice(-5);
    const bias = recent.reduce((n, a) => n + a.x, 0) / recent.length;
    m.defenseShift = Math.abs(bias) >= 0.6 ? bias * 0.82 : 0;
    m.shortCover = recent.filter((a) => a.short).length > recent.length / 2 ? 0.95 : 0;
  });
}
