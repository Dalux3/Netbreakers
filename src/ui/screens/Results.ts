import { breakdown } from './Breakdown';
import { seasonScreen } from './Season';
import { MENU_TEXT } from '../../data/texts';
import { required } from '../../core/required';
import { tournamentMatch } from '../../game/Championship';
import { audio } from '../../audio/AudioManager';
import type { Reward } from '../../game/Career';
import type { Outcome } from '../../game/Economy';
import { formatFor, type MatchConfig } from '../../game/Setup';
import type { App } from '../../game/App';
import { TEXTS } from '../../data/texts';
import { LEGEND } from '../../game/Unlocks';
import { portrait, recruitLook } from '../../view/Portrait';
import { PLAYERS } from '../../data/players';
import { looksFor } from '../../view/Looks';
import { kitsFor } from '../../game/Setup';
import { button, h, screen } from '../dom';

import { nextStage } from '../../game/Challenges';
export function resultsScreen(
  app: App,
  config: MatchConfig,
  o: Outcome,
  reward: Reward,
  history: [number, number][],
): HTMLElement {
  const replay = formatFor(config, app.save.data.settings.format);
  const coins = h('strong', 'count', '0');
  const match = app.session?.match;
  const stage = o.won ? nextStage(config) : null;
  const analysis = app.session?.analysis;
  const report = h('details', 'report', h('summary', '', 'Match analysis'));
  if (analysis) {
    const shots = analysis.lanes.reduce((a, b) => a + b, 0);
    const tip =
      shots >= 3 && [0, 1, 2].some((i) => analysis.lanes[i] + analysis.lanes[i + 3] >= shots * 0.65)
        ? MENU_TEXT.Results.attack
        : MENU_TEXT.Results.tip;
    report.append(
      h(
        'p',
        '',
        analysis.speed +
          ' km/h best · ' +
          analysis.rally +
          ' longest rally · ' +
          analysis.perfect +
          '/' +
          analysis.passes +
          ' perfect',
      ),
      button(
        'Compare teams & highlights',
        () => {
          const root = report.closest<HTMLElement>('.screen');
          if (!root) return;
          app.show(
            screen(
              'Match analysis',
              () => app.show(root),
              null,
              h(
                'div',
                'report-layout',
                h(
                  'section',
                  'duel-report',
                  h('b', '', 'ATTACK TARGETS · DEEP TO SHORT'),
                  h(
                    'div',
                    'heat',
                    ...analysis.lanes.map((n) => {
                      const cell = h('b', '', String(n));
                      cell.style.background =
                        'rgba(255,130,38,' + (0.1 + (n / Math.max(1, shots)) * 0.9) + ')';
                      return cell;
                    }),
                  ),
                  h('p', '', tip),
                ),
                breakdown(app),
              ),
            ),
          );
        },
        'primary wide',
      ),
    );
  }
  const best = match?.momentum.mvp();
  const recruit = PLAYERS.find((p) => p.name === best?.name);
  const look =
    match && best && match.player(best.id).name === best.name
      ? looksFor(match, kitsFor(app.save.data, config))[best.id]
      : recruit && recruitLook(recruit);
  const totals = app.save.data.totals;
  const total = totals.matches * 20 + totals.wins * 30 + totals.perfects;
  const level = h('b');
  const bar = h('progress');
  bar.max = 100;
  const chest = button(
    'Open first win chest',
    () => {
      chest.disabled = true;
      chest.textContent = `+ ${reward.chest} coins · banked`;
      chest.classList.add('opened');
      audio.play('coin');
    },
    'chest',
  );
  const start = performance.now();
  let last = 0;
  const count = (now: number): void => {
    if (!coins.isConnected) return;
    const k = Math.min(1, (now - start) / 1300);
    const xp = total - Math.round((reward.xp ?? 0) * (1 - k));
    bar.value = xp % 100;
    level.textContent = `LV ${1 + Math.floor(xp / 100)} · ${bar.value}/100 XP`;
    const v = Math.round((reward.coins - (reward.chest ?? 0)) * k);
    coins.textContent = String(v);
    if (v !== last && Math.floor(k * 14) !== Math.floor(((now - start - 16) / 1300) * 14)) audio.play('coin');
    last = v;
    if (k < 1) requestAnimationFrame(count);
  };
  requestAnimationFrame(count);
  const stat = (label: string, v: number): HTMLElement =>
    h('div', 'card', h('b', '', String(v)), h('small', '', label));
  const leave = (): void =>
    config.fixture
      ? (app.go('career'), app.show(seasonScreen(app, config.fixture.path)))
      : app.go(config.kind === 'career' || config.tournament ? 'career' : 'menu');
  // §10.1: nach dem ersten Sieg über den letzten Boss folgt der Abspann
  const onward = reward.unlocks.includes(LEGEND) ? () => app.show(creditsScreen(app)) : leave;
  const upcoming =
    config.tournament && o.won ? tournamentMatch(app.save.data, config.tournament.league) : null;
  const next = button(config.kind === 'tutorial' ? 'To the main menu' : 'Continue', onward, 'primary');
  return screen(
    o.won ? 'VICTORY!' : 'DEFEAT',
    null,
    app.save.data.coins,
    h(
      'div',
      `results ${o.won ? 'won' : 'lost'}`,
      best && look
        ? h(
            'div',
            'medalist',
            portrait(look, 'joy'),
            h('b', '', `TEAM MVP · ${best.name}` + (best.kills ? ' / ' + best.kills + ' PTS' : '')),
          )
        : null,
      h('h2', '', history.map((s) => `${s[0]}:${s[1]}`).join('   ')),
      config.kind === 'career'
        ? h('div', 'big', ...[0, 1, 2].map((i) => h('span', 'medal', i < reward.stars ? '★' : '☆')))
        : null,
      h(
        'div',
        'grid small',
        stat('Aces', o.stats.aces),
        stat('Blocks', o.stats.blocks),
        stat('PERFECT', o.stats.perfects),
        stat('Abilities', o.stats.abilityUses),
      ),
      report,
      stage ? button('Next stage · ' + stage.opponent.name, () => app.startMatch(stage), 'primary') : null,
      h('p', 'reward', '🪙 +', coins),
      reward.xp ? h('div', 'level', level, bar, `+${reward.xp} XP`) : null,
      reward.chest ? chest : null,
      ...reward.unlocks.map((t) => h('p', 'unlock', `🔓 ${t}`)),
      ...reward.achievements.map((t) => h('p', 'unlock', `🏆 ${t}`)),
      ...reward.training.map((t) => h('p', 'unlock', `💪 ${t}`)),
      h(
        'div',
        'row',
        upcoming
          ? button(
              required(upcoming.tournament, 'upcoming.tournament').season !==
                required(config.tournament, 'config.tournament').season
                ? 'Defend title'
                : 'Next · ' + required(upcoming.tournament, 'upcoming.tournament').name,
              () => app.startMatch(upcoming),
            )
          : config.fixture || config.kind === 'tutorial' || (config.tournament && o.won)
            ? null
            : button(`Rematch · ${replay.target} pts · BO${replay.bestOf}`, () => app.startMatch(config)),
        next,
      ),
    ),
  );
}

function creditsScreen(app: App): HTMLElement {
  return screen(
    'LEGEND',
    null,
    null,
    h(
      'div',
      'results won',
      ...TEXTS.credits.map((t) => h('p', 'unlock', t)),
      button('Main menu', () => app.go('menu'), 'primary'),
    ),
  );
}
