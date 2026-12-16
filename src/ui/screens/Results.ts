import { audio } from '../../audio/AudioManager';
import type { Reward } from '../../game/Career';
import type { Outcome } from '../../game/Economy';
import { formatFor, type MatchConfig } from '../../game/Setup';
import type { App } from '../../game/App';
import { TEXTS } from '../../data/texts';
import { LEGEND } from '../../game/Unlocks';
import { button, h, screen, stars } from '../dom';

export function resultsScreen(app: App, config: MatchConfig, o: Outcome, reward: Reward, history: [number, number][]): HTMLElement {
  const replay = formatFor(config, app.save.data.settings.format);
  const coins = h('strong', 'count', '0');
  const start = performance.now();
  let last = 0;
  const count = (now: number): void => {
    const k = Math.min(1, (now - start) / 1300);
    const v = Math.round(reward.coins * k);
    coins.textContent = String(v);
    if (v !== last && Math.floor(k * 14) !== Math.floor(((now - start - 16) / 1300) * 14)) audio.play('coin');
    last = v;
    if (k < 1) requestAnimationFrame(count);
  };
  requestAnimationFrame(count);
  const stat = (label: string, v: number): HTMLElement => h('div', 'card', h('b', '', String(v)), h('small', '', label));
  const leave = (): void => app.go(config.kind === 'career' ? 'career' : 'menu');
  // §10.1: nach dem ersten Sieg über den letzten Boss folgt der Abspann
  const onward = reward.unlocks.includes(LEGEND) ? () => app.show(creditsScreen(app)) : leave;
  const next = button(config.kind === 'tutorial' ? 'To the main menu' : 'Continue', onward, 'primary');
  return screen(
    o.won ? 'VICTORY!' : 'DEFEAT',
    null,
    app.save.data.coins,
    h(
      'div',
      `results ${o.won ? 'won' : 'lost'}`,
      h('h2', '', history.map((s) => `${s[0]}:${s[1]}`).join('   ')),
      config.kind === 'career' ? h('div', 'big', stars(reward.stars)) : null,
      h('div', 'grid small', stat('Aces', o.stats.aces), stat('Blocks', o.stats.blocks), stat('PERFECT', o.stats.perfects), stat('Abilities', o.stats.abilityUses)),
      h('p', 'reward', '🪙 +', coins),
      ...reward.unlocks.map((t) => h('p', 'unlock', `🔓 ${t}`)),
      ...reward.achievements.map((t) => h('p', 'unlock', `🏆 ${t}`)),
      ...reward.training.map((t) => h('p', 'unlock', `💪 ${t}`)),
      h('div', 'row', config.kind === 'tutorial' ? null : button(`Rematch · ${replay.target} pts · BO${replay.bestOf}`, () => app.startMatch(config)), next),
    ),
  );
}

function creditsScreen(app: App): HTMLElement {
  return screen('LEGEND', null, null, h('div', 'results won', ...TEXTS.credits.map((t) => h('p', 'unlock', t)), button('Main menu', () => app.go('menu'), 'primary')));
}
