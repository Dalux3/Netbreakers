/** Schwierigere Techniken mit Tastenkombination. {action} {jump} {switch} werden durch die Gerätetasten ersetzt. */
export type TechniqueId = 'aimSmash' | 'tip' | 'powerSmash' | 'jumpServe' | 'floatServe';

export type ComboKey = 'hold' | 'jump' | 'switch' | 'release' | 'hit';

export interface Technique {
  id: TechniqueId;
  name: string;
  kind: 'attack' | 'serve';
  /** Reihenfolge der Eingaben */
  combo: ComboKey[];
  /** Ansage je Schritt */
  steps: string[];
  effect: string;
  /** Münzpreis, um sie ohne Übung zu lernen. 0 = von Anfang an nutzbar */
  price: number;
}

export const REPS = 3;

export const TECHNIQUES: readonly Technique[] = [
  {
    id: 'aimSmash',
    name: 'Aimed Smash',
    kind: 'attack',
    combo: ['hold', 'hit'],
    steps: ['Hold {action} to aim', 'Hit again: {action}!'],
    effect: 'You choose the exact landing spot. A short tap passes instead.',
    price: 0,
  },
  {
    id: 'tip',
    name: 'Soft Tip',
    kind: 'attack',
    combo: ['hold', 'jump'],
    steps: ['Hold {action} to aim', 'In the air: {jump}!'],
    effect: 'Drops the ball softly behind the block.',
    price: 0,
  },
  {
    id: 'powerSmash',
    name: 'Power Smash',
    kind: 'attack',
    combo: ['hold', 'jump', 'hit'],
    steps: ['Hold {action} to aim', 'Jump yourself: {jump}!', 'Smash: {action}!'],
    effect: '+15 % speed when you time the jump yourself.',
    price: 1200,
  },
  {
    id: 'jumpServe',
    name: 'Jump Serve',
    kind: 'serve',
    combo: ['hold', 'jump', 'release'],
    steps: ['Hold {action}', 'Halfway: {jump}!', 'Let go in gold!'],
    effect: 'Much faster serve, less accurate.',
    price: 1600,
  },
  {
    id: 'floatServe',
    name: 'Float Serve',
    kind: 'serve',
    combo: ['hold', 'switch', 'release'],
    steps: ['Hold {action}', 'While charging: {switch}!', 'Let go in gold!'],
    effect: 'The ball wobbles in the air and is hard to receive.',
    price: 1400,
  },
];

export const technique = (id: string): Technique | undefined => TECHNIQUES.find((t) => t.id === id);
