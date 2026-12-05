import { cosmetic } from '../data/cosmetics';
import { LEAGUES } from '../data/leagues';
import type { TeamDef } from '../data/teams';
import { TEXTS } from '../data/texts';
import { BALANCE } from '../data/balance';
import type { SaveData } from '../save/SaveManager';
import { teammateDifficulty } from '../sim/ai/Difficulty';
import { sideOf } from '../sim/autoMatch';
import type { SideSetup } from '../sim/Match';
import type { Kit } from '../view/Looks';
import { activeLoadout } from './Shop';

export type MatchKind = 'career' | 'quick' | 'training' | 'tutorial';

export interface MatchConfig {
  kind: MatchKind;
  opponent: TeamDef;
  bestOf: number;
  target: number;
  cap: number;
  arena: string;
}

export function careerConfig(t: TeamDef): MatchConfig {
  const league = LEAGUES[t.league - 1]!;
  return { kind: 'career', opponent: t, bestOf: league.bestOf, target: BALANCE.rules.setPoints, cap: BALANCE.rules.setCap, arena: league.arena };
}

export function playerSide(s: SaveData): SideSetup {
  const values = Object.values(s.training);
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  return { name: TEXTS.homeTeam, difficulty: teammateDifficulty(avg), stats: { ...s.training }, loadout: activeLoadout(s) };
}

export function sidesFor(s: SaveData, c: MatchConfig): [SideSetup, SideSetup] {
  const home = playerSide(s);
  // Das Tutorial gibt den Abwehr-Slot schon vorab
  if (c.kind === 'tutorial') home.loadout = { slots: ['powerSpike', null, 'rollingDig', null], levels: [1, 1, 1, 1] };
  const away = sideOf(c.opponent);
  if (c.kind === 'tutorial') away.loadout = { slots: [null, null, null, null], levels: [1, 1, 1, 1] };
  return [home, away];
}

export function kitsFor(s: SaveData, c: MatchConfig): [Kit, Kit] {
  const jersey = cosmetic(s.cosmetics.jersey);
  return [
    { primary: jersey.a, secondary: jersey.b, hair: s.cosmetics.hair.split(':')[1] },
    { primary: c.opponent.primary, secondary: c.opponent.secondary },
  ];
}
