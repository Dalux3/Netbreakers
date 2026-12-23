import type { Match } from '../sim/Match';
export const contestModes = ['target', 'speed', 'sets', 'rally', 'block', 'rescue'] as const;
export type ContestMode = (typeof contestModes)[number];
export const contestLabels = {
  block: 'Stuff blocks',
  rescue: 'Dive saves',
  target: 'Targets',
  speed: 'Serve speed',
  sets: 'Perfect sets',
  rally: 'Rally record',
};
const legacyKeys = {
  block: 'Stuff blocks',
  rescue: 'Dive saves',
  target: 'Targets',
  speed: 'Serve speed',
  sets: 'Perfect sets',
  rally: 'Rally record',
};
export const CONTEST_LENGTH = 10;
export const servingDrill = (mode: ContestMode) => mode === 'speed' || mode === 'target';
export function startContest(
  m: Match,
  mode: ContestMode,
  records: Record<string, number>,
  hint: (text: string) => void,
  finish: (result: string) => void,
) {
  let n = 0,
    score = 0,
    started = false;
  const label = contestLabels[mode];
  const update = () => {
    const lane = ['left', 'middle', 'right'][n % 3];
    const goal =
      mode === 'target'
        ? 'Serve ' + lane
        : mode === 'speed'
          ? 'Fastest legal serve'
          : mode === 'sets' || mode === 'block' || mode === 'rescue'
            ? label
            : 'Keep rally alive';
    hint(goal + ' · ' + n + '/' + CONTEST_LENGTH + ' · ' + score + (mode === 'speed' ? ' km/h' : ''));
  };
  const stop = () => listeners.forEach((off) => off());
  const listeners = [
    m.events.on('serveReady', () => {
      started = true;
      update();
    }),
    m.events.on('block', (e) => {
      if (started && mode === 'block' && !e.team && e.stuff && m.isHuman(m.player(e.playerId))) score++;
    }),
    m.events.on('contact', (e) => {
      if (!started || e.team || !m.isHuman(m.player(e.playerId))) return;
      if (mode === 'rescue' && e.kind === 'bump' && m.player(e.playerId).anim === 'dive') score++;
      if (mode === 'sets' && e.kind === 'set' && e.quality === 'perfect') score++;
      if (!servingDrill(mode) || e.kind !== 'serve' || !m.pred.landsIn || m.pred.landZ >= 0) return;
      if (mode === 'speed') score = Math.max(score, Math.round(e.speed * 3.6));
      else if ((m.pred.landX < -1.5 ? 0 : m.pred.landX > 1.5 ? 2 : 1) === n % 3) score++;
    }),
    m.events.on('point', (e) => {
      if (!started) return;
      started = false;
      if (mode === 'rally') score = Math.max(score, e.contacts);
      n++;
      hint(label + ' · ' + score + ' · ' + n + '/' + CONTEST_LENGTH);
      if (n !== CONTEST_LENGTH) return;
      stop();
      const key = 'contest.' + mode;
      const best = (records[key] = Math.max(score, records[key] ?? 0, records[legacyKeys[mode]] ?? 0));
      const result = label + ' · ' + score + ' · Best ' + best;
      hint(result);
      finish(result);
    }),
  ];
  update();
  return stop;
}
