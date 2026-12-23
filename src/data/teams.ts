/** 25 Gegner (§8) und Schwierigkeits-Parameter (§6.3). */
export interface Difficulty {
  reactionMs: number;
  perfect: number;
  good: number;
  spread: number;
  posError: number;
  blockError: number;
  /** 0 = zufällig, 1 = situativ, 2 = optimal + Konter */
  abilityIq: number;
}

export interface Stats {
  power: number;
  serve: number;
  jump: number;
  speed: number;
  reception: number;
  setting: number;
}

export interface Loadout {
  slots: (string | null)[];
  levels: number[];
}

export interface TeamDef {
  id: string;
  name: string;
  league: number;
  boss: boolean;
  primary: string;
  secondary: string;
  logo: { shape: 'circle' | 'shield' | 'diamond' | 'hex'; symbol: string };
  captain: { name: string; lines: [string, string] };
  difficulty: Difficulty;
  stats: Stats;
  loadout: Loadout;
}

const LEAGUE_DIFF: Difficulty[] = [
  { reactionMs: 540, perfect: 0.1, good: 0.4, spread: 2.8, posError: 1.5, blockError: 0.55, abilityIq: 0 },
  {
    reactionMs: 446,
    perfect: 0.175,
    good: 0.43,
    spread: 2.35,
    posError: 1.17,
    blockError: 0.42,
    abilityIq: 0,
  },
  {
    reactionMs: 358,
    perfect: 0.26,
    good: 0.45,
    spread: 1.86,
    posError: 0.84,
    blockError: 0.29,
    abilityIq: 1,
  },
  {
    reactionMs: 302,
    perfect: 0.33,
    good: 0.44,
    spread: 1.56,
    posError: 0.66,
    blockError: 0.225,
    abilityIq: 1,
  },
  { reactionMs: 252, perfect: 0.41, good: 0.42, spread: 1.21, posError: 0.5, blockError: 0.17, abilityIq: 2 },
];
const LEAGUE_STAT = [2.5, 5, 7.5, 9.7, 12.2];

/** t: 0..1 Position innerhalb der Liga; der Boss liegt deutlich darüber. */
export function leagueDifficulty(
  league: number,
  t = 0.5,
  boss = false,
): { difficulty: Difficulty; stats: Stats } {
  // Die Staffelung reduziert vor allem die Sprünge bei der Reaktionszeit.
  const base = LEAGUE_DIFF[league - 1];
  const entry = !boss && league > 1 && league <= 3 && t < 0.5;
  const next = LEAGUE_DIFF[entry ? league - 2 : Math.min(4, league)];
  // Skyreach muss auch die steileren Angriffe nach perfektem Zuspiel lesen.
  const k = boss ? (league === 3 ? 0.82 : 0.55) : entry ? (0.5 - t) * 0.82 : (t - 0.5) * 0.2;
  const mix = (a: number, b: number): number => a + (b - a) * k;
  const difficulty: Difficulty = {
    reactionMs: mix(base.reactionMs, next.reactionMs),
    perfect: mix(base.perfect, next.perfect),
    good: mix(base.good, next.good),
    spread: mix(base.spread, next.spread),
    posError: mix(base.posError, next.posError),
    blockError: mix(base.blockError, next.blockError),
    abilityIq: boss ? Math.min(2, base.abilityIq + 1) : base.abilityIq,
  };
  if (boss && league === 5)
    Object.assign(difficulty, {
      reactionMs: 209,
      perfect: 0.48,
      good: 0.4,
      spread: 0.97,
      posError: 0.38,
      blockError: 0.13,
    });
  const v = Math.min(20, Math.max(1, LEAGUE_STAT[league - 1] + (boss ? 2.2 : (t - 0.5) * (entry ? 3 : 1.2))));
  return { difficulty, stats: { power: v, serve: v, jump: v, speed: v, reception: v, setting: v } };
}

type Row = [
  string,
  string,
  string,
  TeamDef['logo']['shape'],
  string,
  string,
  string,
  string,
  (string | null)[],
  number?,
];

const ROWS: Row[] = [
  // Name, Primär, Sekundär, Logoform, Symbol, Kapitän, Spruch 1, Spruch 2, Loadout, Fähigkeits-Stufe
  [
    'Pinecrest Pandas',
    '#2f9e6a',
    '#f4f4f4',
    'circle',
    '🐼',
    'Milo',
    'Oh! A new team? We are new too!',
    'Let us just have fun, okay?',
    [null, null, null, null],
  ],
  [
    'Maple Hornets',
    '#c0392b',
    '#ffd9a0',
    'hex',
    '🐝',
    'Rena',
    'Buzz buzz. Hear that?',
    'That is the sound of us winning.',
    ['powerSpike', null, null, null],
  ],
  [
    'Brookside Badgers',
    '#6d5a8e',
    '#e8e0ff',
    'shield',
    '🦡',
    'Tobi',
    'We dig in and we never leave.',
    'Try getting a ball past us.',
    [null, null, 'rollingDig', null],
  ],
  [
    'Lakeview Otters',
    '#1f8ac0',
    '#d8f6ff',
    'circle',
    '🦦',
    'Nami',
    'Smooth like water, that is us.',
    'Our serve will make you seasick.',
    ['jumpFloat', null, 'rollingDig', null],
  ],
  [
    'Ironwood Rhinos',
    '#5b6470',
    '#ffb347',
    'shield',
    '🦏',
    'Gordo',
    'Nothing gets over this wall.',
    'Go ahead. Hit it. I dare you.',
    ['powerSpike', null, 'wallUp', null],
    5,
  ],
  [
    'Harbor Sharks',
    '#0e4f7a',
    '#8fe3ff',
    'diamond',
    '🦈',
    'Kai',
    'I smell fresh water fish.',
    'One drop of fear and we bite.',
    ['powerSpike', 'quickSet', 'rollingDig', null],
  ],
  [
    'Sunvale Comets',
    '#e86a17',
    '#fff1c2',
    'circle',
    '☄',
    'Lio',
    'Blink and you miss our spike.',
    'So... do not blink.',
    ['spiralShot', 'quickSet', 'rollingDig', null],
  ],
  [
    'Granite Golems',
    '#7a6f62',
    '#d9d1c5',
    'hex',
    '🗿',
    'Brann',
    '...We. Do. Not. Move.',
    'Break yourself on us.',
    ['powerSpike', null, 'ironPalms', null],
    2,
  ],
  [
    'Velvet Vipers',
    '#7d1f5c',
    '#c8ff5c',
    'diamond',
    '🐍',
    'Sable',
    'You look so easy to fool.',
    'Which way will I hit? Guess.',
    ['feintStrike', 'quickSet', 'mirrorStep', null],
    2,
  ],
  [
    'Northgate Wolves',
    '#26344f',
    '#e9f0ff',
    'shield',
    '🐺',
    'Asger',
    "You're cute. Let's see if you can receive THIS.",
    'Hear the thunder? That is your warning.',
    ['thunderServe', 'quickSet', 'mirrorStep', null],
    3,
  ],
  [
    'Neon Phantoms',
    '#2b1b47',
    '#35ffd0',
    'hex',
    '👻',
    'Vey',
    'Under these lights nothing is real.',
    'Especially not the ball you see.',
    ['phantomSpike', 'quickSet', 'mirrorStep', null],
    2,
  ],
  [
    'Crimson Tides',
    '#a30f2d',
    '#ffd0d6',
    'circle',
    '🌊',
    'Mara',
    'We come in waves.',
    'You will drown in the third one.',
    ['spiralShot', 'gravitySet', 'guardianAura', null],
    2,
  ],
  [
    'Jade Tigers',
    '#0f7a55',
    '#ffe27a',
    'diamond',
    '🐯',
    'Shen',
    'Patience. Then the pounce.',
    'You will not hear it coming.',
    ['meteorServe', 'gravitySet', 'ironPalms', null],
    2,
  ],
  [
    'Frost Giants',
    '#4a7fb5',
    '#f2fbff',
    'hex',
    '❄',
    'Ymra',
    'It is going to get cold in here.',
    'Your arms will freeze mid-swing.',
    ['thunderServe', 'quickSet', 'guardianAura', null],
    3,
  ],
  [
    'Skyreach Titans',
    '#1b2a6b',
    '#ffcf3f',
    'shield',
    '🏰',
    'Atlas',
    'The sky itself blocks for us.',
    'Climb as high as you like.',
    ['meteorServe', 'gravitySet', 'skyFortress', null],
    3,
  ],
  [
    'Eclipse Order',
    '#141018',
    '#ff9d2e',
    'circle',
    '🌘',
    'Noct',
    'Every light goes out eventually.',
    'Yours goes out tonight.',
    ['phantomSpike', 'gravitySet', 'guardianAura', 'blackHole'],
  ],
  [
    'Storm Riders',
    '#3b4a8c',
    '#d7e2ff',
    'diamond',
    '⚡',
    'Juno',
    'We do not play in storms.',
    'We ARE the storm.',
    ['stormServe', 'quickSet', 'mirrorStep', 'heavenlyAscent'],
  ],
  [
    'Golden Lions',
    '#b8860b',
    '#fff6d5',
    'shield',
    '🦁',
    'Leona',
    'Bow before the champions.',
    'Or fall trying not to.',
    ['dragonSpike', 'gravitySet', 'guardianAura', 'heavenlyAscent'],
    2,
  ],
  [
    'Shadow Monks',
    '#33303a',
    '#9affc7',
    'hex',
    '☯',
    'Ishu',
    'Empty your mind.',
    'We have already read it.',
    ['feintStrike', 'timeStopSet', 'absoluteReceive', 'thousandPalms'],
    2,
  ],
  [
    'Dragon Gate Academy',
    '#8e1010',
    '#ffd23f',
    'diamond',
    '🐉',
    'Ryouka',
    'Few pass through the gate.',
    'Fewer walk back out.',
    ['dragonSpike', 'timeStopSet', 'absoluteReceive', 'heavenlyAscent'],
    3,
  ],
  [
    'Void Walkers',
    '#0b0b1e',
    '#9b5cff',
    'circle',
    '🌀',
    'Nyx',
    'Between the stars there is silence.',
    'Let me show you.',
    ['stormServe', 'timeStopSet', 'absoluteReceive', 'blackHole'],
    3,
  ],
  [
    'Solar Kings',
    '#d2540a',
    '#fff0a0',
    'shield',
    '☀',
    'Helion',
    'Look directly at greatness.',
    'It will cost you your eyes.',
    ['dragonSpike', 'gravitySet', 'skyFortress', 'heavenlyAscent'],
    4,
  ],
  [
    'Mythic Stags',
    '#1f6b4f',
    '#e9ffd9',
    'hex',
    '🦌',
    'Cerne',
    'Old legends never lose.',
    'They simply wait.',
    ['phantomSpike', 'timeStopSet', 'absoluteReceive', 'thousandPalms'],
    3,
  ],
  [
    'Astral Knights',
    '#243b8f',
    '#b9d6ff',
    'diamond',
    '✦',
    'Vala',
    'By starlight, we stand.',
    'No blade, no ball gets through.',
    ['dragonSpike', 'timeStopSet', 'absoluteReceive', 'deadSerious'],
    4,
  ],
  [
    'The Immortals',
    '#e9e4d4',
    '#7a1030',
    'shield',
    '♾',
    'Aeon',
    'I have seen every move you will make.',
    'Surprise me. Please.',
    ['dragonSpike', 'timeStopSet', 'thousandPalms', 'awakenedSpirit'],
    5,
  ],
];

export const TEAMS: readonly TeamDef[] = ROWS.map((r, i) => {
  const [name, primary, secondary, shape, symbol, cap, l1, l2, slots, level] = r;
  const league = Math.floor(i / 5) + 1;
  const pos = i % 5;
  const boss = pos === 4;
  const lv = level ?? 1;
  return {
    id: name.toLowerCase().replace(/[^a-z]+/g, '-'),
    name,
    league,
    boss,
    primary,
    secondary,
    logo: { shape, symbol },
    captain: { name: cap, lines: [l1, l2] },
    ...leagueDifficulty(league, pos / 3, boss),
    loadout: { slots, levels: [lv, lv, lv, Math.min(lv, 3)] },
  };
});

export function team(id: string): TeamDef {
  const t = TEAMS.find((x) => x.id === id);
  if (!t) throw new Error(`Unknown team ${id}`);
  return t;
}
