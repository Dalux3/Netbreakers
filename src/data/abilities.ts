/** Die 24 Fähigkeiten (§7.2). Wirkung: sim/abilities/effects, Inszenierung: view/cinematics. */
export type Slot = 0 | 1 | 2 | 3;
export type Trigger = 'serve' | 'spike' | 'attack' | 'set' | 'receive' | 'block' | 'any';
export type Tier = 1 | 2 | 3 | 4 | 5;

export interface AbilityDef {
  id: string;
  name: string;
  tier: Tier;
  slot: Slot;
  trigger: Trigger;
  cd: number;
  color: string;
  desc: string;
}

const a = (
  id: string,
  name: string,
  tier: Tier,
  slot: Slot,
  trigger: Trigger,
  cd: number,
  color: string,
  desc: string,
): AbilityDef => ({
  id,
  name,
  tier,
  slot,
  trigger,
  cd,
  color,
  desc,
});

export const ABILITIES: readonly AbilityDef[] = [
  a('powerSpike', 'Power Spike', 1, 0, 'spike', 2, '#ff8a1f', 'Spike flies 30% faster.'),
  a(
    'jumpFloat',
    'Jump Float Serve',
    1,
    0,
    'serve',
    3,
    '#bfefff',
    'Serve flutters sideways. The landing marker wobbles.',
  ),
  a('quickSet', 'Quick Set', 1, 1, 'set', 2, '#3fa9ff', 'Lightning-fast set. The block is late.'),
  a('rollingDig', 'Rolling Dig', 1, 2, 'receive', 2, '#d9b46b', '+50% defense range with a diving roll.'),
  a('wallUp', 'Wall Up', 1, 2, 'block', 3, '#ffffff', 'Your block is 40% wider.'),
  a('thunderServe', 'Thunder Serve', 2, 0, 'serve', 4, '#ffe83b', 'The ball zigzags once in mid-air.'),
  a('spiralShot', 'Spiral Shot', 2, 0, 'attack', 3, '#4dffb0', 'A wicked curve ball.'),
  a('feintStrike', 'Feint Strike', 2, 0, 'spike', 3, '#ff7ac8', 'Fake the spike, drop it behind the block.'),
  a('mirrorStep', 'Mirror Step', 2, 2, 'receive', 4, '#8ff6ff', 'Flash-dash to the landing point.'),
  a('ironPalms', 'Iron Palms', 2, 2, 'block', 4, '#c9d2dc', 'Blocked balls rebound at double speed.'),
  a(
    'meteorServe',
    'Meteor Drop Serve',
    3,
    0,
    'serve',
    5,
    '#ff5a1f',
    'Soars high, then drops almost straight down.',
  ),
  a(
    'phantomSpike',
    'Phantom Spike',
    3,
    0,
    'spike',
    5,
    '#b25cff',
    'The ball splits in three. Only one is real.',
  ),
  a(
    'gravitySet',
    'Gravity Set',
    3,
    1,
    'set',
    4,
    '#7f8cff',
    'The ball hangs in the air. The next spike is PERFECT.',
  ),
  a('guardianAura', 'Guardian Aura', 3, 2, 'receive', 5, '#ffd24a', 'Next receive is at least GOOD.'),
  a('skyFortress', 'Sky Fortress', 3, 2, 'block', 5, '#6fe3ff', 'Three blockers form a giant wall.'),
  a('dragonSpike', 'Dragon Spike', 4, 0, 'spike', 6, '#ff2f4d', 'Double speed. Defenders get blown back.'),
  a('stormServe', 'Storm Serve', 4, 0, 'serve', 6, '#9db4ff', 'Zigzags twice at terrifying speed.'),
  a('timeStopSet', 'Time Stop Set', 4, 1, 'set', 6, '#e8e8e8', 'Freeze time. The enemy block cannot react.'),
  a(
    'absoluteReceive',
    'Absolute Receive',
    4,
    2,
    'receive',
    6,
    '#2f7bff',
    'A slow-motion dome. Every ball nearby is saved.',
  ),
  a('deadSerious', 'Earthsplitter Spike', 5, 3, 'spike', 8, '#ffffff', 'Unblockable. One single strike.'),
  a(
    'heavenlyAscent',
    'Heavenly Ascent',
    5,
    3,
    'spike',
    8,
    '#fff2a8',
    'Jump three times as high and strike from the sky.',
  ),
  a(
    'blackHole',
    'Black Hole Serve',
    5,
    3,
    'serve',
    8,
    '#7a2cff',
    'Drags receivers away from the landing point.',
  ),
  a(
    'awakenedSpirit',
    'Awakened Spirit',
    5,
    3,
    'any',
    10,
    '#35ffd0',
    'One rally: every team action is PERFECT, +50% power.',
  ),
  a(
    'thousandPalms',
    'Thousand Palms',
    5,
    3,
    'receive',
    8,
    '#ffb52e',
    'One rally: your defense holds everything.',
  ),
];

export const ABILITY_BY_ID: Record<string, AbilityDef> = Object.fromEntries(ABILITIES.map((d) => [d.id, d]));

export function ability(id: string): AbilityDef {
  const d = ABILITY_BY_ID[id];
  if (!d) throw new Error(`Unknown ability ${id}`);
  return d;
}
