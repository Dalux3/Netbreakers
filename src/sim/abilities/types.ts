import type { Match } from '../Match';
import type { TeamId } from '../Rules';
import type { Shot } from '../Shots';
import type { Player } from '../types';

export interface AbilityContext {
  match: Match;
  player: Player;
  level: number;
  /** Wirkungsfaktor aus der Stufe (1.0 bei Stufe 1) */
  k: number;
  shot: Shot;
}

/** Spielwirkung einer Fähigkeit. Alle Felder optional: eine Datei je Fähigkeit. */
export interface AbilityEffect {
  reachMul?: number;
  blockMul?: number;
  jumpMul?: number;
  /** Bälle in Reichweite werden ohne Tastendruck angenommen */
  autoReceive?: boolean;
  /** Annahme wird mindestens GOOD */
  goodReceive?: boolean;
  /** Block wirft den Ball sicher zurück, Wert = Tempo-Faktor */
  rebound?: number;
  /** Team-Zustand für den ganzen Ballwechsel */
  rally?: 'awakened' | 'palms';
  /** Verändert den Abschlag */
  apply?(ctx: AbilityContext): void;
  /** Gegnerischer Angriff ist unterwegs; true = Fähigkeit verbraucht */
  onIncoming?(match: Match, team: TeamId, level: number): boolean;
}
