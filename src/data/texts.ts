/** Alle längeren Spieltexte (Englisch) */
export const TEXTS = {
  homeTeam: 'Dawnfield High',
  /** {move} {action} {jump} werden durch die Tasten des Geräts ersetzt */
  tutorial: {
    serve: '1/4 Serve · Hold {action}, release on gold',
    receive: '2/4 Receive · {move} to the ring, tap {action}',
    attack: '3/4 Spike · Jump {jump}, hold {action}',
    block: '4/4 Block · At the net, jump {jump} as they hit',
    now: 'NOW: {action}!',
    nowSpike: 'NOW: {action} to SPIKE!',
    match: 'Win the set · Up to 3 hits per side',
  },
  /** [Titel, Tasten, Erklärung] */
  howTo: [
    [
      'Move',
      'PC: WASD · Touch: stick',
      'Run to the circle on the floor. If you are too far away, a teammate takes the ball for you.',
    ],
    [
      'Defend (bump)',
      'PC: SPACE / left click · Touch: HIT',
      'Press as the ball reaches your arms. Better timing gives a cleaner pass to your setter.',
    ],
    ['Set', 'PC: SPACE · Touch: HIT', 'The second hit. Aim left, middle or right with the mouse or stick.'],
    [
      'Attack (spike)',
      'Jump: SHIFT / right click · then SPACE',
      'Jump into the set ball and hit it. The mouse or stick aims. A quick tap makes a soft tip.',
    ],
    [
      'Block',
      'SHIFT / right click · Touch: JUMP',
      'Stand at the net and jump when the opponent hits. Only front-row players may block.',
    ],
    [
      'Serve',
      'Hold SPACE or HIT, release on gold',
      'Better timing gives you a faster serve. Releasing too late can send the ball out.',
    ],
    [
      'Switch player',
      'PC: Q · Touch: ⇄',
      'Control follows the ball automatically. You can also switch yourself.',
    ],
    [
      'Abilities',
      'PC: 1–4 · Touch: round buttons',
      'Arm an ability before the matching action. The button glows when it fits.',
    ],
    [
      'Rules',
      '',
      'Up to three hits per team. A player cannot hit twice in a row. A block is extra and the blocker may play the next ball.',
    ],
    [
      'Rotation',
      '',
      'Win on serve and the same player serves again. Win on receive and rotate clockwise. Front right moves to back right to serve.',
    ],
    ['Back row', '', 'To attack above net height, back-row players must take off behind the 3 m line.'],
    [
      'Winning',
      '',
      'Short format: sets to 15. Official format (Settings): sets to 25, best of 5, deciding set to 15. Always 2 points ahead.',
    ],
    ['Your team', '', 'Buy players in the Shop. Bench players train while the others play.'],
  ],
  keys: {
    pc: { action: 'SPACE', jump: 'SHIFT', move: 'WASD' },
    touch: { action: 'HIT', jump: 'JUMP', move: 'Stick' },
  },
  statNames: {
    power: 'Muscles',
    serve: 'Serve',
    jump: 'Jump',
    speed: 'Speed',
    reception: 'Defense',
    setting: 'Setting',
  },
  statHelp: {
    power: 'Harder spikes',
    serve: 'Faster, more accurate serves',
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
