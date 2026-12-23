import type { App } from '../../game/App';
import { button, h } from '../dom';
export function breakdown(app: App) {
  const session = app.session;
  if (!session) return h('div');
  const { match, report, view } = session;
  const [ours, theirs] = match.teams.map((t) => t.record);
  const compare = (title: string, a: number | string, b: number | string) =>
    h('div', 'standing', h('b', '', String(a)), h('span', '', title), h('b', '', String(b)));
  const rate = (i: number) =>
    report.attacks[i] ? Math.round((report.kills[i] * 100) / report.attacks[i]) + '%' : '—';
  const worst = report.gaps.indexOf(Math.max(...report.gaps));
  const heat = h(
    'div',
    'heat',
    ...report.gaps.map((n) => {
      const cell = h('b', '', String(n));
      cell.style.background = 'rgba(246,78,78,' + (0.1 + (0.8 * n) / Math.max(1, ...report.gaps)) + ')';
      return cell;
    }),
  );
  const enabled = !view.director.calm && view.cinematics.mode !== 'off';
  return h(
    'section',
    'duel-report',
    compare('MATCH REPORT', 'YOU', 'RIVAL'),
    compare('Direct spike kills', rate(0), rate(1)),
    compare('Perfect digs', report.receives[0], report.receives[1]),
    compare('Aces', ours.aces, theirs.aces),
    compare('Stuff blocks', ours.blocks, theirs.blocks),
    compare('Errors', ours.errors, theirs.errors),
    h('small', '', 'POINTS CONCEDED · NET TO BASELINE'),
    heat,
    h(
      'p',
      '',
      report.gaps[worst] >= 2
        ? 'Cover the ' +
            ['short left', 'short middle', 'short right', 'deep left', 'deep middle', 'deep right'][worst] +
            ' zone. You conceded ' +
            report.gaps[worst] +
            ' points there.'
        : 'Keep switching between deep attacks and short tips.',
    ),
    enabled && view.highlights.length ? h('b', '', 'WATCH HIGHLIGHTS') : null,
    ...(enabled
      ? view.highlights.map(({ label, clip }, i) => {
          const play = button('▶ ' + (i + 1) + ' · ' + label, () => {
            const root = play.closest<HTMLElement>('.screen');
            if (!root || view.replaying) return;
            root.style.display = 'none';
            const skip = button(
              'Skip replay',
              () => view.endReplay(app.save.data.settings.camera),
              'clip-skip',
            );
            root.after(skip);
            view.startReplay(() => {
              skip.remove();
              root.style.display = '';
              play.focus();
            }, clip);
          });
          return play;
        })
      : []),
  );
}
