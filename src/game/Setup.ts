import { badges, soles } from './Identity';
import { ARENAS } from '../data/arenas';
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
import { availableSix, beachPair, members } from './Roster';
import { activeLoadout } from './Shop';

export type MatchKind = 'career' | 'quick' | 'training' | 'tutorial' | 'daily' | 'beach';

export interface MatchConfig {
  kind: MatchKind;
  fixture?: { n: number; round: number; path: import('./Season').Path };
  challenge?:
    | 'Local Co-op'
    | 'Legend Matches'
    | 'Beach Tour'
    | 'King of the Court'
    | 'Golden Point'
    | 'Comeback'
    | 'Classic'
    | 'Survival'
    | 'Boss Rush'
    | 'Coach'
    | 'Local Duel'
    | 'Draft'
    | 'Rookies'
    | 'Chaos'
    | 'Cup'
    | 'Player Career';
  stage?: number;
  draw?: number[];
  draft?: string[];
  awayDraft?: string[];
  tournament?: { league: number; round: number; season: number; name: string };
  daily?: { day: string; seed: number; pace: number };
  opponent: TeamDef;
  bestOf: number;
  target: number;
  cap: number;
  arena: string;
}

export function careerConfig(t: TeamDef): MatchConfig {
  const league = LEAGUES[t.league - 1];
  return {
    kind: 'career',
    opponent: t,
    bestOf: league.bestOf,
    target: t.league === 1 ? BALANCE.rules.beginnerPoints : BALANCE.rules.setPoints,
    cap: BALANCE.rules.setCap,
    arena: league.arena,
  };
}

export function playerSide(s: SaveData, ids = availableSix(s)): SideSetup {
  const { players, hero } = members(s, ids);
  const values = players.flatMap((p) => Object.values(p.stats));
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  return {
    name: TEXTS.homeTeam,
    difficulty: teammateDifficulty(avg),
    stats: { ...s.training },
    loadout: activeLoadout(s),
    players,
    hero,
  };
}

export function sidesFor(s: SaveData, c: MatchConfig): [SideSetup, SideSetup] {
  const home = playerSide(s, c.draft ?? (c.kind === 'beach' ? beachPair(s) : availableSix(s)));
  if (c.kind === 'beach') home.hero = 1;
  if (c.daily) {
    const preset = sideOf(c.opponent);
    return [
      {
        ...preset,
        name: TEXTS.homeTeam,
        loadout: { slots: ['powerSpike', 'quickSet', 'rollingDig', 'thousandPalms'], levels: [3, 3, 3, 3] },
      },
      sideOf(c.opponent),
    ];
  }
  // Das Tutorial gibt den Abwehr-Slot schon vorab
  if (c.kind === 'tutorial')
    home.loadout = { slots: ['powerSpike', null, 'rollingDig', null], levels: [1, 1, 1, 1] };
  const away = sideOf(c.opponent);
  if (c.awayDraft) away.players = members(s, c.awayDraft).players;
  if (c.kind === 'tutorial') away.loadout = { slots: [null, null, null, null], levels: [1, 1, 1, 1] };
  if (c.challenge === 'Classic' || c.challenge === 'Local Duel') {
    for (const side of [home, away]) side.loadout = { slots: [null, null, null, null], levels: [1, 1, 1, 1] };
  }
  if (c.challenge === 'Rookies' || c.challenge === 'Draft') {
    home.hero = c.draft?.indexOf('you') ?? home.hero;
  }
  return [home, away];
}

export function kitsFor(s: SaveData, c: MatchConfig): [Kit, Kit] {
  const custom = { shoe: soles[s.club.records.shoe || 0], badge: badges[s.club.records.badge || 0] };
  if (s.settings.contrast)
    return [
      { ...custom, primary: '#0664cf', secondary: '#ffffff' },
      { primary: '#ffb000', secondary: '#171325' },
    ];
  const jersey = cosmetic(s.cosmetics.jersey);
  const home = c.arena === 'rooftop' && s.cosmetics.jersey === 'jersey:dawn' ? '#39c5ff' : jersey.a;
  const color = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const distance = (a: string, b: string) => Math.hypot(...color(a).map((n, i) => n - color(b)[i]));
  const floor = ARENAS[c.arena]?.court ?? '#d9a25f';
  const blue = (tone: string) => {
    const [r, g, b] = color(tone);
    return b > r + 35 && b >= g + 15;
  };
  const different = (tone: string) =>
    !(blue(home) && blue(tone)) && distance(tone, home) > 130 && distance(tone, floor) > 110;
  const away =
    [c.opponent.primary, c.opponent.secondary, '#fff6ce', '#351442', '#e43b56'].find(different) ?? '#fdfcff';
  return [
    { ...custom, primary: home, secondary: jersey.b, hair: s.cosmetics.hair.split(':')[1] },
    {
      primary: away,
      secondary: c.opponent.boss
        ? '#ffcf54'
        : away === c.opponent.primary
          ? c.opponent.secondary
          : c.opponent.primary,
    },
  ];
}

export function formatFor(c: MatchConfig, format: SaveData['settings']['format']): MatchConfig {
  return !c.fixture &&
    !c.challenge &&
    !c.tournament &&
    format === 'official' &&
    (c.kind === 'career' || c.kind === 'quick')
    ? { ...c, ...BALANCE.official, cap: Infinity }
    : c;
}

export function helpFactor(s: SaveData): number {
  const form = Math.trunc(s.form / 2);
  return BALANCE.difficulty[s.settings.difficulty] * (1 - form * 0.08);
}
