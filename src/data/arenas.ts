export interface ArenaDef {
  id: string;
  name: string;
  sky: string;
  court: string;
  outer: string;
  line: string;
  light: string;
  ambient: string;
  /** Publikumsreihen */
  crowd: number;
}

export const ARENAS: Record<string, ArenaDef> = {
  finals: {
    id: 'finals',
    name: 'Crown Stadium',
    sky: '#10152c',
    court: '#c98b56',
    outer: '#122c49',
    line: '#ffffff',
    light: '#fff5e5',
    ambient: '#897baf',
    crowd: 7,
  },
  beach: {
    id: 'beach',
    name: 'Sunset Beach',
    sky: '#8dd9ee',
    court: '#f3cb86',
    outer: '#eac37f',
    line: '#155aa6',
    light: '#ffe4bf',
    ambient: '#a7a0a5',
    crowd: 0,
  },
  gym: {
    id: 'gym',
    name: 'School Gym',
    sky: '#cfe6f5',
    court: '#d9a25f',
    outer: '#b98248',
    line: '#ffffff',
    light: '#fff1d6',
    ambient: '#8fa0b8',
    crowd: 3,
  },
  city: {
    id: 'city',
    name: 'City Sports Hall',
    sky: '#1f2937',
    court: '#e08a3c',
    outer: '#2f6f8f',
    line: '#ffffff',
    light: '#ffffff',
    ambient: '#7a8599',
    crowd: 5,
  },
  rooftop: {
    id: 'rooftop',
    name: 'Rooftop Night Court',
    sky: '#0b1030',
    court: '#75554c',
    outer: '#262b3f',
    line: '#fff4d4',
    light: '#b9c4ff',
    ambient: '#5a55a0',
    crowd: 3,
  },
  grand: {
    id: 'grand',
    name: 'Grand Arena',
    sky: '#120d1c',
    court: '#c8402f',
    outer: '#25406e',
    line: '#ffffff',
    light: '#fff4e0',
    ambient: '#6d6488',
    crowd: 7,
  },
  temple: {
    id: 'temple',
    name: 'Celestial Temple',
    sky: '#ff9e6b',
    court: '#efe3c8',
    outer: '#c9b99c',
    line: '#b8860b',
    light: '#ffd7a0',
    ambient: '#9a86b8',
    crowd: 4,
  },
};
