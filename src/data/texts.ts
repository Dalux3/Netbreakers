/** Alle längeren Spieltexte (Englisch) */
export const TEXTS = {
  homeTeam: 'Dawnfield High',
  /** {move} {action} {jump} werden durch die Tasten des Geräts ersetzt */
  tutorial: {
    serve: '1/4 SERVE — hold {action} to charge, release in the gold zone',
    receive: '2/4 DEFEND — {move} into the circle, press {action} when the ball arrives',
    attack: '3/4 ATTACK — your setter lifts the ball: {jump} to jump, then {action} to spike',
    block: '4/4 BLOCK — they attack: stand at the net and {jump} as they hit',
    now: 'NOW: {action}!',
    nowSpike: 'NOW: {action} to SPIKE!',
    match: 'Great! Now win the set: at most 3 hits per side.',
  },
  /** [Titel, Tasten, Erklärung] */
  howTo: [
    ['Move', 'PC: WASD · Touch: stick', 'Run to the circle on the floor. If you are too far away, a teammate takes the ball for you.'],
    ['Defend (bump)', 'PC: SPACE / left click · Touch: HIT', 'Press as the ball reaches your arms. Better timing gives a cleaner pass to your setter.'],
    ['Set', 'PC: SPACE · Touch: HIT', 'The second hit. Aim left, middle or right with the mouse or stick.'],
    ['Attack (spike)', 'Jump: SHIFT / right click · then SPACE', 'Jump into the set ball and hit it. The mouse or stick aims. A quick tap makes a soft tip.'],
    ['Block', 'SHIFT / right click · Touch: JUMP', 'Stand at the net and jump when the opponent hits. Only front-row players may block.'],
    ['Serve', 'Hold SPACE, release in the gold zone', 'Too weak goes into the net, too strong flies out.'],
    ['Switch player', 'PC: Q · Touch: ⇄', 'Control follows the ball automatically. You can also switch yourself.'],
    ['Abilities', 'PC: 1–4 · Touch: round buttons', 'Arm an ability before the matching action. The button glows when it fits.'],
    ['Rules', '', 'A point on every rally. Three hits per team, never twice in a row by the same player. A block does not count as a hit.'],
    ['Rotation', '', 'When you win the serve back, your team rotates clockwise. Back-row players only attack from behind the 3 m line.'],
    ['Winning', '', 'Short format: sets to 15. Official format (Settings): sets to 25, best of 5, deciding set to 15. Always 2 points ahead.'],
    ['Your team', '', 'Buy players in the Shop. Bench players train while the others play.'],
  ],
  keys: {
    pc: { action: 'SPACE', jump: 'SHIFT', move: 'WASD' },
    touch: { action: 'HIT', jump: 'JUMP', move: 'Stick' },
  },
  statNames: { power: 'Muscles', serve: 'Serve', jump: 'Jump', speed: 'Speed', reception: 'Defense', setting: 'Setting' },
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
