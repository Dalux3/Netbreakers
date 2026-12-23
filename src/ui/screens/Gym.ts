import { MENU_TEXT } from '../../data/texts';
import { HERO } from '../../data/players';
import { nameOf, squad, statsOf, trainMember } from '../../game/Roster';
import { strain, unavailable } from '../../game/Development';
import { condition } from '../Guide';
import { TEXTS } from '../../data/texts';
import type { StatKey } from '../../data/players';
import type { App } from '../../game/App';
import { gymLevel, workout, reps, buyJump, learnedJump, jumpPrice, type Exercise } from '../../game/Academy';
import { ECONOMY, trainingCost } from '../../game/Economy';
import { train } from '../../game/Shop';
import { button, h } from '../dom';

type Act = (ok: boolean) => void;
const labels = { ...TEXTS.statNames, stamina: 'Stamina', energy: 'Energy' };
const help = {
  ...TEXTS.statHelp,
  stamina: 'Whole squad tires more slowly',
  energy: MENU_TEXT.Gym.recovery,
};

let athlete = HERO;
function levelOf(app: App, key: Exercise) {
  return key === 'energy' || key === 'stamina'
    ? gymLevel(app.save.data, key)
    : statsOf(app.save.data, athlete)[key];
}
function drill(app: App, key: Exercise, act: Act) {
  const s = app.save.data;
  const total = 3 + Math.floor(levelOf(app, key) / 4);
  let n = 0;
  let start = performance.now();
  let center = 0.56;
  const pin = h('i');
  const zone = h('b');
  const track = h('div', 'rep-track', zone, pin);
  const status = h('p', '', 'Hit the gold zone · 0 / ' + total);
  const value = () => 1 - Math.abs((((performance.now() - start) / 880) % 2) - 1);
  let shown = 0;
  const update = () => {
    if (!track.isConnected || track.hidden) return;
    shown = value();
    pin.style.left = shown * 100 + '%';
    zone.style.left = (center - 0.115) * 100 + '%';
    requestAnimationFrame(update);
  };
  const hit = button(
    'Hit',
    () => {
      if (Math.abs(shown - center) > 0.115) {
        status.textContent = 'Try again · ' + n + ' / ' + total;
        return;
      }
      n++;
      if (n === total) {
        hit.disabled = true;
        act(key === 'stamina' || key === 'energy' ? workout(s, key) : trainMember(s, athlete, key));
        status.textContent = labels[key] + ' +1 · Level ' + levelOf(app, key);
        if (unavailable(s, athlete)) status.textContent += ' · Injured · Rest for 3 min';
        track.hidden = true;
        return;
      }
      status.textContent = 'Good! ' + n + ' / ' + total;
      center = n % 2 ? 0.78 : 0.43;
      shown = 0;
      pin.style.left = '0%';
      start = performance.now();
    },
    'primary',
  );
  const modal = h(
    'dialog',
    'gym-modal',
    h('h2', '', labels[key]),
    status,
    track,
    h(
      'div',
      'row',
      hit,
      button('Close', () => modal.close()),
    ),
  );
  modal.setAttribute('aria-label', labels[key] + ' drill');
  modal.onclose = () => modal.remove();
  document.body.append(modal);
  modal.showModal();
  hit.focus();
  update();
}

export function gym(app: App, act: Act, redraw: () => void) {
  const s = app.save.data;
  const keys: Exercise[] = [...(Object.keys(TEXTS.statNames) as StatKey[]), 'stamina', 'energy'];
  const known = learnedJump(s);
  if (!squad(s).includes(athlete)) athlete = HERO;
  const choice = h(
    'select',
    'drill',
    ...squad(s).map((id) => Object.assign(h('option', '', nameOf(id)), { value: id })),
  );
  choice.value = athlete;
  choice.onchange = () => {
    athlete = choice.value;
    redraw();
  };
  return h(
    'div',
    'list',
    h(
      'section',
      'gym-head',
      h(
        'div',
        'row',
        h('h2', '', 'Free drills'),
        h('label', '', 'Train ', choice),
        condition(s, athlete, redraw),
      ),
      h(
        'p',
        strain(s, athlete) >= 68 ? 'warning' : 'help',
        strain(s, athlete) >= 68 ? MENU_TEXT.Gym.injury : MENU_TEXT.Gym.load,
      ),
    ),
    h(
      'div',
      'exercise-grid',
      ...keys.map((k) => {
        const level = levelOf(app, k);
        const max = level >= ECONOMY.maxStat;
        const bar = h('i');
        bar.style.width = (level / ECONOMY.maxStat) * 100 + '%';
        return h(
          'div',
          'stat',
          h('div', '', h('b', '', labels[k] + ' ' + level), h('small', '', help[k]), h('div', 'meter', bar)),
          h(
            'div',
            'row',
            button(
              max ? 'Max' : 'Train',
              () => drill(app, k, act),
              'primary small',
              max || (!!unavailable(s, athlete) && k !== 'stamina' && k !== 'energy'),
            ),
            athlete !== HERO || k === 'stamina' || k === 'energy' || max || unavailable(s, athlete)
              ? null
              : button(
                  '🪙 ' + trainingCost(level),
                  () => act(train(s, k)),
                  'small',
                  s.coins < trainingCost(level),
                ),
          ),
        );
      }),
    ),
    h(
      'div',
      'card sand-card',
      h(
        'b',
        '',
        'Jump Serve · ' + (known ? 'Learned' : (s.practice.jumpServe ?? 0) + ' / ' + reps('jumpServe')),
      ),
      h('p', '', MENU_TEXT.Gym.serve),
      h(
        'div',
        'row',
        button('Practice serve', () => app.startTraining('jumpServe'), 'primary'),
        known ? null : button('Buy 🪙 ' + jumpPrice, () => act(buyJump(s)), '', s.coins < jumpPrice),
      ),
    ),
  );
}
