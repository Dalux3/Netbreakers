import { required } from '../core/required';
import { TEAMS } from '../data/teams';
import { DEFAULT_LINEUP, HERO, PLAYERS } from '../data/players';
import { careerConfig, type MatchConfig } from './Setup';

export type Challenge = NonNullable<MatchConfig['challenge']>;
export const modes: Record<Challenge, string> = {
  'Local Co-op':
    'Play together. Gold controls Ace. Mint controls the setter or opposite with IJKL, U to hit and O to jump. Teammates handle their own serves.',
  'Legend Matches': 'Three escapes. Save match point against three captains, then win by two.',
  'King of the Court': 'Hold the court through five increasingly difficult divisions.',
  'Beach Tour': 'Win three sand matches in changing crosswinds.',
  'Golden Point': 'One rally. Winner takes all.',
  Comeback: 'Start 10–20 down. Reach 25 and win by two.',
  Classic: 'Play without special moves on either team.',
  Survival: 'Five points per stage. Beat all 25 teams in order.',
  'Boss Rush': 'Five captains. One defeat ends the run.',
  Draft: 'Pick one of each pair. Your rival takes the other. Play to seven.',
  Rookies: 'Use your original six against the selected opponent.',
  Coach: 'Watch your team play. Pause before a serve to change the lineup.',
  'Player Career': 'Control your own slot. Teammates take care of their own serves.',
  Chaos: 'Arm abilities without waiting for the next rally.',
  Cup: 'Choose three opponents. Win all three matches in a row.',
  'Local Duel':
    'Two players on one keyboard. Gold uses WASD, Space and Shift. Mint uses IJKL, U to hit and O to jump.',
};

export function challenge(
  mode: Challenge,
  team = 0,
  stage = 0,
  draw?: number[],
  draft?: string[],
): MatchConfig {
  const index =
    mode === 'Beach Tour'
      ? stage * 5
      : mode === 'Legend Matches'
        ? stage * 5 + 4
        : mode === 'King of the Court'
          ? stage * 5 + 2
          : mode === 'Boss Rush'
            ? stage * 5 + 4
            : mode === 'Survival'
              ? stage
              : mode === 'Cup'
                ? required(draw, 'draw')[stage]
                : team;
  const target =
    mode === 'Golden Point'
      ? 1
      : mode === 'Comeback'
        ? 25
        : mode === 'Survival'
          ? 5
          : mode === 'Classic'
            ? 15
            : 7;
  return {
    ...careerConfig(TEAMS[index]),
    kind: mode === 'Beach Tour' ? 'beach' : 'quick',
    arena: mode === 'Beach Tour' ? 'beach' : careerConfig(TEAMS[index]).arena,
    target,
    cap: target === 1 ? 1 : Infinity,
    bestOf: 1,
    challenge: mode,
    stage,
    draw,
    draft: mode === 'Rookies' ? [...DEFAULT_LINEUP] : draft,
  };
}

export function nextStage(c: MatchConfig) {
  const next = (c.stage ?? 0) + 1;
  const end =
    c.challenge === 'Legend Matches' || c.challenge === 'Beach Tour'
      ? 3
      : c.challenge === 'King of the Court'
        ? 5
        : c.challenge === 'Boss Rush'
          ? 5
          : c.challenge === 'Survival'
            ? TEAMS.length
            : c.challenge === 'Cup'
              ? required(c.draw, 'c.draw').length
              : 0;
  return next < end ? challenge(required(c.challenge, 'c.challenge'), 0, next, c.draw) : null;
}

export function draftChoices() {
  const pool = PLAYERS.filter((p) => p.price > 0);
  const choices: string[][] = [];
  for (let i = 0; i < 5; i++)
    choices.push([0, 1].map(() => pool.splice(Math.floor(Math.random() * pool.length), 1)[0].id));
  choices.splice(1, 0, [HERO]);
  return choices;
}
