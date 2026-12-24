/** Bass (MIDI), Akkordtöne (MIDI), Dauer in Takten */
export type Chord = [bass: number, notes: number[], bars: number];

export interface Part {
  chords: Chord[];
  /** «Note:Länge in 16teln», «-» ist eine Pause */
  lead: string;
}

export interface Section {
  part: string;
  /** k Drums, h Hi-Hats, b Bass, p Akkorde, a Arpeggio, m Melodie */
  layers: string;
}

export interface Song {
  id: string;
  bpm: number;
  /** Verzögerung der ungeraden 16tel als Anteil eines 16tels */
  swing: number;
  /** Klangfarbe der Akkorde und der Melodie */
  keys: 'rhodes' | 'pad';
  lead: 'mellow' | 'bright';
  /** Muster je 16tel: X betont, x normal, g leise */
  kick: string;
  snare: string;
  hat: string;
  open: string;
  /** Halbtöne über dem Grundton (hexadezimal), «.» ist Pause, «-» hält */
  bass: string;
  arp: string;
  /** So tief zieht die Kick Bass und Flächen herunter (0..1) */
  pump: number;
  parts: Record<string, Part>;
  form: Section[];
}

const LOCKER_ROOM: Song = {
  id: 'Locker Room',
  bpm: 84,
  swing: 0.3,
  keys: 'rhodes',
  lead: 'mellow',
  kick: 'X......x..X.....' + 'X......x..x..g..',
  snare: '....X.......X..g' + '....X..g....X...',
  hat: 'x.g.x.gxx.g.x.g.',
  open: '..............x.' + '................',
  bass: '0-----.0..7---.c',
  arp: '0..2..1..3..2...',
  pump: 0.18,
  parts: {
    A: {
      chords: [
        [41, [57, 60, 64, 67], 1],
        [40, [58, 62, 64, 67], 0.5],
        [33, [55, 61, 65, 70], 0.5],
        [38, [53, 57, 60, 64], 1],
        [36, [51, 55, 58, 62], 0.5],
        [41, [51, 57, 62, 67], 0.5],
        [34, [50, 53, 57, 60], 1],
        [33, [52, 55, 60, 64], 0.5],
        [38, [54, 60, 63, 69], 0.5],
        [31, [53, 58, 62, 65], 1],
        [36, [53, 58, 62, 67], 0.5],
        [36, [52, 58, 61, 67], 0.5],
      ],
      lead: `-:2 C5:2 A4:2 C5:2 E5:4 D5:2 C5:2
        D5:3 C5:1 Bb4:4 A4:2 Bb4:2 C#5:4
        E5:6 F5:2 C5:4 A4:4
        -:4 G4:2 Bb4:2 D5:4 C5:4
        -:2 D5:2 F5:2 A5:6 G5:2 F5:2
        E5:4 C5:4 Eb5:4 D5:2 C5:2
        Bb4:3 A4:1 Bb4:4 D5:4 F5:4
        G5:6 F5:2 E5:8`,
    },
    B: {
      chords: [
        [34, [50, 53, 57, 60], 1],
        [33, [52, 55, 60, 64], 1],
        [31, [53, 58, 62, 65], 1],
        [41, [52, 57, 60, 67], 1],
        [34, [50, 53, 57, 62], 1],
        [33, [55, 61, 64, 70], 1],
        [38, [53, 57, 60, 64], 1],
        [36, [53, 58, 62, 67], 1],
      ],
      lead: `D5:8 -:4 F5:2 D5:2
        C5:12 -:4
        Bb4:4 D5:4 F5:4 A5:4
        G5:12 -:4
        A5:4 F5:4 D5:6 F5:2
        E5:4 C#5:4 Bb4:4 A4:4
        A4:2 C5:2 F5:4 E5:8
        G5:8 -:8`,
    },
  },
  form: [
    { part: 'A', layers: 'pa' },
    { part: 'A', layers: 'khbpm' },
    { part: 'B', layers: 'khbpa' },
    { part: 'A', layers: 'khbpm' },
    { part: 'B', layers: 'khbpm' },
    { part: 'B', layers: 'pba' },
  ],
};

const LOCKED_IN: Song = {
  id: 'Locked In',
  bpm: 172,
  swing: 0.08,
  keys: 'pad',
  lead: 'bright',
  kick: 'X.........x.....' + 'X.........X..g..',
  snare: '....X..g.g..X...' + '....X..g....X.gg',
  hat: 'x.g.x.g.x.g.x.gg',
  open: '..x...x...x...x.',
  bass: '0--.0-.0--7-.c-.' + '0--.0-.c--.7-0-.',
  arp: '0.2.1.3.2.1.3.2.',
  pump: 0.45,
  parts: {
    A: {
      chords: [
        [28, [55, 59, 62, 66], 2],
        [36, [52, 59, 62, 67], 2],
        [33, [55, 59, 60, 64], 2],
        [35, [54, 57, 62, 66], 2],
      ],
      lead: `B4:6 D5:2 E5:8
        F#5:6 E5:2 D5:4 B4:4
        G5:12 F#5:4
        E5:8 D5:4 B4:4
        A4:6 D5:2 E5:8
        G5:6 E5:2 D5:4 E5:4
        F#5:12 D5:4
        B4:8 A4:4 -:4`,
    },
    B: {
      chords: [
        [36, [52, 59, 62, 67], 2],
        [38, [54, 57, 59, 64], 2],
        [28, [55, 59, 62, 64], 2],
        [35, [54, 57, 62, 66], 2],
      ],
      lead: `B5:4 -:2 A5:2 G5:4 E5:4
        D5:4 E5:4 G5:8
        A5:4 -:2 G5:2 F#5:4 D5:4
        E5:4 F#5:4 A5:8
        B5:6 D6:2 B5:4 G5:4
        F#5:4 G5:4 B5:8
        D6:8 B5:4 A5:4
        E5:4 F#5:4 D5:8`,
    },
  },
  form: [
    { part: 'A', layers: 'hpa' },
    { part: 'A', layers: 'khbp' },
    { part: 'A', layers: 'khbpm' },
    { part: 'B', layers: 'khbpam' },
    { part: 'B', layers: 'khbpa' },
    { part: 'A', layers: 'pa' },
    { part: 'A', layers: 'hbpm' },
    { part: 'B', layers: 'khbpam' },
    { part: 'A', layers: 'khbpa' },
    { part: 'B', layers: 'khbpm' },
  ],
};

const LAST_LIGHT: Song = {
  id: 'Last Light',
  bpm: 126,
  swing: 0.12,
  keys: 'pad',
  lead: 'bright',
  kick: 'X...X...X...X...',
  snare: '....X.......X...' + '....X.......X..g',
  hat: 'g.xgg.xgg.xgg.xg',
  open: '..x...x...x...x.',
  bass: '..0-.0-.0-..0-c.' + '..0-.0-.0-..7-c.',
  arp: '0.21.3.20.13.2.1',
  pump: 0.6,
  parts: {
    A: {
      chords: [
        [32, [55, 58, 60, 63], 1],
        [34, [55, 58, 62, 65], 1],
        [31, [53, 58, 62, 65], 1],
        [36, [51, 58, 60, 67], 1],
        [32, [55, 58, 60, 63], 1],
        [34, [55, 58, 62, 65], 1],
        [31, [53, 58, 62, 65], 1],
        [36, [51, 58, 60, 67], 1],
      ],
      lead: `C5:3 Eb5:3 G5:4 F5:2 Eb5:4
        D5:3 F5:3 Bb5:6 -:4
        Bb5:3 G5:3 F5:4 D5:6
        Eb5:6 D5:2 C5:8
        C5:3 Eb5:3 G5:4 Bb5:6
        F5:3 G5:3 F5:2 D5:8
        D5:3 F5:3 G5:4 Bb5:6
        G5:12 -:4`,
    },
    B: {
      chords: [
        [29, [56, 60, 63, 65], 1],
        [31, [53, 58, 62, 65], 1],
        [32, [55, 58, 60, 63], 1],
        [34, [53, 58, 60, 63], 1],
        [29, [56, 60, 63, 65], 1],
        [31, [53, 58, 62, 65], 1],
        [32, [55, 60, 63, 67], 1],
        [34, [53, 58, 62, 65], 1],
      ],
      lead: `Ab5:4 G5:4 F5:4 C5:4
        D5:6 F5:2 Bb5:8
        C6:4 Bb5:4 G5:4 Eb5:4
        F5:12 -:4
        Ab5:4 G5:2 F5:2 Eb5:4 C5:4
        D5:4 F5:4 G5:8
        G5:4 Eb5:4 Bb5:4 C6:4
        Bb5:12 -:4`,
    },
  },
  form: [
    { part: 'A', layers: 'kpa' },
    { part: 'A', layers: 'khbpa' },
    { part: 'A', layers: 'khbpm' },
    { part: 'B', layers: 'khbpam' },
    { part: 'B', layers: 'pm' },
    { part: 'A', layers: 'khbpam' },
    { part: 'B', layers: 'khbpa' },
    { part: 'A', layers: 'pa' },
  ],
};

export const MENU_SONG = LOCKER_ROOM;
export const MATCH_SONGS = [LOCKED_IN, LAST_LIGHT];

const PITCH: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Wandelt eine Melodie in Töne mit Startschritt und Länge um */
export function parseLead(text: string): { step: number; midi: number; len: number }[] {
  let step = 0;
  const out: { step: number; midi: number; len: number }[] = [];
  for (const token of text.trim().split(/\s+/)) {
    const hit = /^(?:-|([A-G])([#b]?)(\d)):(\d+)$/.exec(token);
    if (!hit) throw new Error(`Ungültiger Ton: ${token}`);
    const len = Number(hit[4]);
    if (hit[1]) {
      const accidental = hit[2] === '#' ? 1 : hit[2] === 'b' ? -1 : 0;
      out.push({ step, midi: 12 * (Number(hit[3]) + 1) + PITCH[hit[1]] + accidental, len });
    }
    step += len;
  }
  return out;
}

export const BARS = 8;
