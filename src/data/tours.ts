import type { TourStep } from '../ui/Tour';

/** Rundgänge zeigen auf echte Bedienelemente und warten, bis sie benutzt wurden */
export const TOURS: Record<string, TourStep[]> = {
  roster: [
    { target: '.bench-row .face-tile', text: 'These players wait on the bench. Tap one to pick them.' },
    {
      target: '.court-board .face-tile:not([data-player="you"])',
      text: 'Now tap someone on the court. The two swap places at once.',
    },
    { target: '.squad-head', text: 'This line tells you what to do next. Undo appears here after a swap.' },
    { target: '.player-panel', text: 'Stats of the selected player. Train jumps straight to their gym.' },
  ],
  training: [
    { target: '.face-row .face-tile:nth-child(2)', text: 'Tap the face of the player you want to train.' },
    {
      target: '.stat-card .primary',
      text: 'Train: you play a short drill. Skill +1 right away, +2 for a perfect session.',
    },
    {
      target: '.stat-card .coach-btn',
      text: 'Coach: pay coins and play a match. This player gains +1 while you are away.',
    },
    {
      target: '.gym-head .form-info',
      text: 'Watch the load. Near 100 % the player gets injured, so rest first.',
    },
  ],
  techniques: [
    { target: '.technique .combo-row', text: 'Every technique is a short button combo. This is the order.' },
    {
      target: '.technique .primary',
      text: 'Learn it: the coach shows the move, then guides your hands in slow motion.',
    },
  ],
  market: [
    { target: '.market-grid .look', text: 'Tap a player for a 3D preview with all stats.' },
    { target: '.market-grid .btn.small', text: 'Buy signs exactly this player. They join your bench.' },
    {
      target: '.club-pages .btn:nth-child(2)',
      text: 'Feeling lucky? Crates pull a random player. The odds are printed on each crate.',
    },
  ],
};
