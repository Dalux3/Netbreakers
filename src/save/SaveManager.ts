import { validateSave } from './validate';
import { DEFAULT_LINEUP } from '../data/players';
import type { Stats } from '../data/teams';
import type { SwitchMode } from '../sim/Control';
import type { CinematicMode } from '../view/cinematics/CinematicPlayer';
import { migrate, SAVE_VERSION, withDefaults } from './migrations';

export interface Settings {
  difficulty: 'easy' | 'normal' | 'hard';
  calm: boolean;
  contrast: boolean;
  controls: 'mouse' | 'keyboard';
  keys: Record<string, string>;
  music: number;
  sfx: number;
  crowd: number;
  shake: boolean;
  bigText: boolean;
  lefty: boolean;
  haptics: boolean;
  quality: 'auto' | 'high' | 'medium' | 'low';
  camera: 'broadcast' | 'side';
  switchMode: SwitchMode;
  cinematics: CinematicMode;
  aimAssist: boolean;
  format: 'short' | 'official';
  language: 'en';
}

export interface SaveData {
  tour: { cups: Record<string, number>; finals: number; titles: number };
  jumpServe: boolean;
  fitness: { stamina: number; energy: number };
  practice: Record<string, number>;
  version: number;
  club: {
    players: Record<string, { xp: number; load: number; at: number; out: number; games: number }>;
    links: Record<string, number>;
    seen: string[];
    partner: string;
    captain: string;
    presets: string[][];
    facilities: Record<string, number>;
    records: Record<string, number>;
    rivals: Record<string, number[]>;
    weekly: string;
    weekWins: number;
    claimed: boolean;
    history: string[];
    streak: number;
  };
  form: number;
  daily: { day: string; best: number; wins: number };
  coins: number;
  tutorialDone: boolean;
  tutorialPaid: boolean;
  /** Werte des eigenen Charakters */
  training: Stats;
  roster: {
    /** Gekaufte Spieler */
    owned: string[];
    lineup: string[];
    /** Im Training dazugewonnene Punkte je Spieler */
    gains: Record<string, Partial<Stats>>;
    /** Bankspieler -> trainierter Wert */
    drills: Record<string, string>;
  };
  /** Besessene Fähigkeiten mit Stufe */
  abilities: Record<string, number>;
  equipped: (string | null)[];
  /** Besiegte Teams mit bester Sternezahl */
  stars: Record<string, number>;
  cosmetics: { jersey: string; hair: string; aura: string; ball: string; owned: string[] };
  achievements: string[];
  totals: {
    matches: number;
    wins: number;
    aces: number;
    blocks: number;
    perfects: number;
    abilityUses: number;
    abilityPoints: number;
    coinsEarned: number;
    comebacks: number;
    cleanWins: number;
    bestRally: number;
  };
  settings: Settings;
}

export const defaultSave = (): SaveData => ({
  tour: { cups: {}, finals: 0, titles: 0 },
  jumpServe: false,
  fitness: { stamina: 1, energy: 1 },
  practice: {},
  version: SAVE_VERSION,
  club: {
    players: {},
    links: {},
    seen: [],
    partner: '',
    captain: 'you',
    presets: [],
    facilities: {},
    records: {},
    rivals: {},
    weekly: '',
    weekWins: 0,
    claimed: false,
    history: [],
    streak: 0,
  },
  form: 0,
  daily: { day: '', best: 0, wins: 0 },
  coins: 0,
  tutorialDone: false,
  tutorialPaid: false,
  training: { power: 2, serve: 2, jump: 2, speed: 2, reception: 2, setting: 2 },
  roster: { owned: [], lineup: [...DEFAULT_LINEUP], gains: {}, drills: {} },
  abilities: {},
  equipped: ['powerSpike', null, 'rollingDig', null],
  stars: {},
  cosmetics: {
    jersey: 'jersey:dawn',
    hair: 'hair:spikes',
    aura: 'aura:orange',
    ball: 'ball:classic',
    owned: [],
  },
  achievements: [],
  totals: {
    matches: 0,
    wins: 0,
    aces: 0,
    blocks: 0,
    perfects: 0,
    abilityUses: 0,
    abilityPoints: 0,
    coinsEarned: 0,
    comebacks: 0,
    cleanWins: 0,
    bestRally: 0,
  },
  settings: {
    difficulty: 'normal',
    calm: false,
    contrast: false,
    controls: 'mouse',
    keys: {},
    music: 0.6,
    sfx: 0.8,
    crowd: 1,
    shake: true,
    bigText: false,
    lefty: false,
    haptics: true,
    quality: 'auto',
    camera: 'broadcast',
    switchMode: 'both',
    cinematics: 'full',
    aimAssist: true,
    format: 'short',
    language: 'en',
  },
});

const KEY = 'spike-awakening-save';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** Einziger Zugriff auf den Speicher: versioniert und mit try/catch (§17) */
export class SaveManager {
  data: SaveData = defaultSave();

  constructor(private store: Store | null = safeStorage()) {
    this.load();
  }

  private original: string | null = null;
  readOnly = false;
  recovered = false;
  onReadOnly?: () => void;
  load(): void {
    this.data = defaultSave();
    this.readOnly = !this.store;
    this.recovered = false;
    try {
      if (!this.store) return;
      this.original = this.store.getItem(KEY);
      if (this.original === null) return;
      let raw: unknown;
      try {
        raw = JSON.parse(this.original);
      } catch {
        raw = null;
      }
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        const record = raw as Record<string, unknown>;
        this.data = validateSave(withDefaults(defaultSave(), migrate(record)));
      }
      if (JSON.stringify(this.data) !== JSON.stringify(raw)) {
        // Sicherung muss vor jedem schreibenden Zugriff erfolgreich sein.
        let key = KEY + '-backup';
        for (let i = 1; ; i++) {
          if (i > 100) throw new Error('No free backup slot');
          const prior = this.store.getItem(key);
          if (prior === this.original) break;
          if (prior === null) {
            this.store.setItem(key, this.original);
            break;
          }
          key = KEY + '-backup-' + i;
        }
        this.recovered = true;
      }
    } catch (e) {
      this.readOnly = true;
      console.warn('[Spike] save protected', e);
    } finally {
      this.ensureStarters();
    }
  }

  private ensureStarters(): void {
    this.data.abilities.powerSpike ??= 1;
    this.data.abilities.rollingDig ??= 1;
  }

  save(): void {
    try {
      if (!this.store || this.readOnly) return;
      if (this.store.getItem(KEY) !== this.original) {
        this.readOnly = true;
        this.onReadOnly?.();
        return;
      }
      const text = JSON.stringify(this.data);
      this.store.setItem(KEY, text);
      this.original = text;
    } catch (e) {
      this.readOnly = true;
      this.onReadOnly?.();
      console.warn('[Spike] save failed', e);
    }
  }

  reset(): void {
    if (this.readOnly) return;
    const settings = this.data.settings;
    this.data = { ...defaultSave(), settings };
    this.ensureStarters();
    this.save();
  }
}

function safeStorage(): Store | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}
