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

export const MENU_TEXT = {
  Career: {
    qualify: 'Win all 25 league matches and collect the five cups.',
    opener: 'Beat the first team in this league to enter.',
    atlas: 'Follow the gold stage or play an open cup. Replay green stages for stars.',
    stages: '/45 stages · Win all five cups and leagues to reach the world finals',
    rivalLoss: 'I remember that loss. Try the same shot twice and see what happens.',
    rivalAgain: 'Back for another match? Show me what you learned.',
    activation: 'When the matching button lights up, arm the move. Its counter shows rallies until reuse.',
  },
  Club: {
    camp: 'Choose cash or a rest camp for the whole squad. A camp lowers load and keeps existing injury timers.',
    sponsor: 'A new sponsor offer arrives every five tour stars.',
  },
  Gym: {
    recovery: 'Extra recovery during timeouts and set breaks',
    injury: 'Next individual drill risks a 3-minute injury. Change player or rest.',
    load: 'Individual drill · +1 skill / +15 XP / +32 load. Stamina and energy benefit everyone.',
    serve:
      'Charge, jump halfway and release in gold. Land three jump serves. Find float serves, feints and smashes in Loadout.',
  },
  HowTo: {
    movement: 'You have a gold arrow. Cyan marks the next player. Hit when the two rings meet.',
    block:
      'Aim at the gold edge and hold hit to deflect off the block. On defense, move left or right at takeoff to reach that way.',
    serve:
      'Release in gold. Too early hits the net, too late goes long. Your teammates cannot rescue a serve.',
    squad:
      'S sets, OP attacks opposite the setter, OH hits outside, MB blocks in the middle. Pause before serving to swap tired players.',
    training:
      'Team → Training → Gym for strength and jump serves. Open Loadout to practise moves. Arm the skill and trigger it repeatedly. Win league finals to access higher tiers.',
    beach:
      'Quick Match → Play beach. Both players can attack and block. Cover more ground by starting early on sand.',
  },
  InMatch: {
    keys: 'WASD move · Space hit · Shift jump · Mouse aim · 1–4 abilities · Q switch',
    practice:
      'Land 3 jump serves to learn the jump serve. Arm a skill and use it in practice to learn it within your career tier. Serve skills must land in.',
    subs: 'Pause before serving to make substitutions or call a timeout.',
    remaining: ' changes left · Timeout restores energy · ✓ role match',
  },
  QuickMatch: {
    beach: ' · First to 11, win by two. Sand slows your steps and jumps. A block counts as a touch.',
    scoring: 'Win +100 · Ace +25 · Block +15 · Perfect +10 · Point +5',
    drills:
      'Serve into the named third, chase speed, count perfect sets or keep the ball alive. Records save after ten rallies.',
    arcade: 'Arcade · first clear +60 except Coach and Local Duel',
  },
  Results: {
    attack: 'Your attacks favour one lane. Aim for the other side next time.',
    tip: 'Try a short tap when the back row sits deep.',
  },
  Roster: {
    sale: ' coins. This removes this player, their XP, gains and saved lineups using them.',
    role: 'Select a face to compare. ✓ Trained role · On-court ratings include role penalties.',
    chemistry: '% · Shared matches save up to 10% energy · ★ Captain saves 6%.',
    bench: 'One bench drill per match: +1 skill, +15 XP, +32 load.',
  },
  Settings: {
    menu: 'Menus · Arrows / D-pad to move · Enter / A to select · Esc / B to go back · Left / right to change values',
    light:
      'Photosensitivity warning · Impact frames and flashes may affect sensitive players. Turn on reduced effects and disable cinematics before playing.',
    controller:
      'Gamepad · Left stick move · Right stick aim · A hit · B jump · X switch · LB / RB / LT / RT abilities · Start pause',
  },
  Team: {
    badge: 'Each star gives a badge. Earn 10, 20 or 30 coins for each new star.',
    practice: 'Try the move in training. When ready, equip it in Loadout.',
  },
} as const;
