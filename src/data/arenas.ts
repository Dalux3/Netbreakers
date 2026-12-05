export interface ArenaDef {
  id: string;
  name: string;
  sky: string;
  court: string;
  outer: string;
  line: string;
  light: string;
  ambient: string;
  /** Publikumsreihen (0 = leer) */
  crowd: number;
}

export const ARENAS: Record<string, ArenaDef> = {
  gym: { id: 'gym', name: 'School Gym', sky: '#cfe6f5', court: '#d9a25f', outer: '#b98248', line: '#ffffff', light: '#fff1d6', ambient: '#8fa0b8', crowd: 0 },
  city: { id: 'city', name: 'City Sports Hall', sky: '#1f2937', court: '#e08a3c', outer: '#2f6f8f', line: '#ffffff', light: '#ffffff', ambient: '#7a8599', crowd: 4 },
  rooftop: { id: 'rooftop', name: 'Rooftop Night Court', sky: '#0b1030', court: '#343b5c', outer: '#262b3f', line: '#4dfff0', light: '#b9c4ff', ambient: '#5a55a0', crowd: 2 },
  grand: { id: 'grand', name: 'Grand Arena', sky: '#120d1c', court: '#c8402f', outer: '#25406e', line: '#ffffff', light: '#fff4e0', ambient: '#6d6488', crowd: 7 },
  temple: { id: 'temple', name: 'Celestial Temple', sky: '#ff9e6b', court: '#efe3c8', outer: '#c9b99c', line: '#b8860b', light: '#ffd7a0', ambient: '#9a86b8', crowd: 3 },
};
