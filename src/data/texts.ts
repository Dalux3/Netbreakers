/** Alle längeren Spieltexte (Englisch) */
export const TEXTS = {
  homeTeam: 'Dawnfield High',
  tutorial: {
    move: 'Move to the circle',
    press: 'Press at the right time',
    setter: 'Your setter feeds you automatically',
    jump: 'Jump + hit!',
    power: 'POWER SPIKE ready. Jump + hit!',
    serve: 'Hold to charge, release at the gold zone',
    done: "Nice! Now win the set.",
  },
  keys: {
    pc: { action: 'SPACE', jump: 'SHIFT', move: 'WASD' },
    touch: { action: 'HIT', jump: 'JUMP', move: 'Stick' },
  },
  statNames: { power: 'Power', jump: 'Jump', speed: 'Speed', reception: 'Reception', setting: 'Setting' },
  statHelp: {
    power: 'Faster spikes and serves',
    jump: 'Higher jumps',
    speed: 'Run faster',
    reception: 'Cleaner digs, wider timing window',
    setting: 'More accurate sets',
  },
  credits: [
    'From the school gym to the Celestial Temple.',
    '25 teams. 5 leagues. One legend.',
    'SPIKE AWAKENING',
    'Golden cosmetics are waiting in the Team menu.',
    'Thanks for playing!',
  ],
  slots: ['Attack', 'Setup', 'Defense', 'Ultimate'],
} as const;
