import type { App } from '../../game/App';
import type { Session } from '../../game/Session';
import { plans } from '../../game/Identity';
import { h } from '../dom';
export function strategy(app: App, session?: Session) {
  const log = app.save.data.club.records;
  const select = h('select'),
    help = h('small');
  select.setAttribute('aria-label', 'Team strategy');
  plans.forEach(([label], i) => select.add(new Option(label, String(i))));
  select.selectedIndex = session?.match.plan ?? (plans[log.strategy] ? log.strategy : 0);
  const update = () => {
    help.textContent = plans[select.selectedIndex][1];
  };
  update();
  select.onchange = () => {
    const index = select.selectedIndex;
    if (session) session.match.plan = index;
    else {
      log.strategy = index;
      app.save.save();
    }
    update();
  };
  return h('label', 'strategy', 'TEAM STRATEGY', select, help);
}
