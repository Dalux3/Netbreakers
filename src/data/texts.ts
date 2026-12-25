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
      'Mouse: automatic · Keys: WASD · Touch: stick',
      'With the mouse your player runs to the ball alone. WASD still lets you take over at any time.',
    ],
    [
      'Defend (bump)',
      'Left click · SPACE · Touch: HIT',
      'Tap as the ball reaches your arms. Better timing gives a cleaner pass to your setter.',
    ],
    [
      'Set',
      'Left click · SPACE · Touch: HIT',
      'The second hit. Aim left, middle or right with the mouse or stick.',
    ],
    [
      'Attack (spike)',
      'Tap = pass · Hold = aim · Hit again = smash',
      'Hold hit: your player runs up and jumps, time slows and the target follows your mouse. Hit again to smash. A single tap keeps the ball safe.',
    ],
    [
      'Block',
      'Right click · SHIFT · Touch: JUMP',
      'Stand at the net and jump when the opponent hits. Only front-row players may block.',
    ],
    [
      'Serve',
      'Hold and let go',
      'The longer you hold, the harder and deeper you serve. Too short drops into the net, too long flies out. A quick tap does nothing.',
    ],
    [
      'Switch player',
      'Wheel click · Q · Touch: ⇄',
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
    [
      'Your team',
      '',
      'Sign players in the Shop or pull them from crates. Train them yourself in the Gym or pay the coach.',
    ],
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
    serve: 'Hold hit, jump halfway and let go in gold.',
  },
  HowTo: {
    movement: 'You have a gold arrow. Cyan marks the next player. Hit when the two rings meet.',
    block:
      'Aim at the gold edge of the block to deflect off it. On defense, move left or right at takeoff to reach that way.',
    serve:
      'Hold longer to serve harder and deeper. Gold is the sweet spot. Too short hits the net, too long goes out.',
    squad:
      'S sets, OP attacks opposite the setter, OH hits outside, MB blocks in the middle. Pause before serving to swap tired players.',
    training:
      'Team → Training. The Gym raises skills, Techniques teaches button combos step by step, Loadout holds special moves.',
    beach:
      'Quick Match → Play beach. Both players can attack and block. Cover more ground by starting early on sand.',
  },
  InMatch: {
    keys: 'Left click hit · Right click jump · Mouse aim · Wheel click switch · 1–4 abilities · Keys: Space, Shift, WASD, Q',
    practice:
      'Arm a skill and use it in practice to learn it within your career tier. Serve skills must land in.',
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
    chemistry: '% · Shared matches save up to 10% energy · ★ Captain saves 6%.',
  },
  Settings: {
    menu: 'Menus · Arrows / D-pad to move · Enter / A to select · Esc / B to go back · Left / right to change values',
    light:
      'Photosensitivity warning · Impact frames and flashes may affect sensitive players. Turn on reduced effects and disable cinematics before playing.',
    mouse: 'The mouse gives you the best aim and one-hand control. The keyboard always works as well.',
    controller:
      'Gamepad · Left stick move · Right stick aim · A hit · B jump · X switch · LB / RB / LT / RT abilities · Start pause',
  },
  Team: {
    badge: 'Each star gives a badge. Earn 10, 20 or 30 coins for each new star.',
    practice: 'Try the move in training. When ready, equip it in Loadout.',
  },
} as const;
