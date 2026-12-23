import { button, h } from './dom';
import type { App } from '../game/App';
import { profile, strain, unavailable, value } from '../game/Development';
import type { SaveData } from '../save/SaveManager';
import { ability } from '../data/abilities';
import { keyName } from '../core/Bindings';

export function guide(app: App, id: string, title: string, steps: string[]) {
  const s = app.save.data;
  const el = h('aside', 'coach');
  el.setAttribute('aria-label', title);
  el.setAttribute('aria-live', 'polite');
  let page = 0;
  const draw = () => {
    if (page === steps.length) {
      el.replaceChildren(
        button(
          'ⓘ  ' + title,
          () => {
            page = 0;
            draw();
          },
          'small explain',
        ),
      );
      el.classList.add('closed');
      return;
    }
    el.classList.remove('closed');
    el.replaceChildren(
      h(
        'div',
        '',
        h('small', '', title + '   /   ' + (page + 1) + ' OF ' + steps.length),
        h('p', '', steps[page]),
      ),
      h(
        'div',
        'row',
        button(
          page === steps.length - 1 ? 'Got it' : 'Next',
          () => {
            page++;
            draw();
          },
          'small primary',
        ),
        page < steps.length - 1
          ? button(
              'Skip',
              () => {
                page = steps.length;
                draw();
              },
              'small',
            )
          : null,
      ),
    );
  };
  // Banner erscheint nur beim ersten Besuch, danach bleibt das ⓘ zum Nachlesen
  if (s.club.seen.includes(id)) page = steps.length;
  else {
    s.club.seen.push(id);
    app.save.save();
  }
  draw();
  return el;
}

export function skillText(s: SaveData, id: string) {
  if (id === 'jumpServe') return 'Charge, jump halfway, then release in gold before you land.';
  const a = ability(id),
    code = 'Digit' + (a.slot + 1);
  const trigger =
    (
      {
        spike: 'your smash',
        receive: 'your dig',
        block: 'your block',
        set: 'your set',
        serve: 'your serve',
        attack: 'your serve or smash',
        any: 'the next play',
      } as Record<string, string>
    )[a.trigger] ?? a.trigger;
  return (
    'Tap ' +
    a.name +
    ' or press ' +
    keyName(s.settings.keys?.[code] ?? code) +
    ' before ' +
    trigger +
    '. ' +
    a.desc
  );
}

export function condition(s: SaveData, id: string, redraw: () => void) {
  const status = h('small', 'condition');
  const p = profile(s, id);
  const update = () => {
    const seconds = unavailable(s, id);
    const load = strain(s, id);
    status.classList.toggle('risk', seconds > 0 || load >= 65);
    status.textContent = seconds
      ? 'Injured · ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
      : 'Load ' + load + '%' + (load >= 68 ? ' · Rest advised' : '');
    if (seconds > 0 || load > 0)
      setTimeout(() => {
        if (status.isConnected) {
          if (seconds && !unavailable(s, id)) redraw();
          else update();
        }
      }, 1000);
  };
  update();
  return h(
    'div',
    'form-info',
    status,
    h('small', '', p.xp + ' XP · Lv ' + (1 + Math.floor(p.xp / 50)) + ' · Value ' + value(s, id)),
  );
}
