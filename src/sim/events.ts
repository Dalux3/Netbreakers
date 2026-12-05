import type { ContactKind, PointReason, Quality } from './types';
import type { TeamId } from './Rules';

export interface SimEvents {
  serveReady: { team: TeamId; playerId: number };
  contact: { playerId: number; team: TeamId; kind: ContactKind; quality: Quality; x: number; y: number; z: number; speed: number; lob: boolean };
  whiff: { playerId: number };
  jump: { playerId: number };
  block: { playerId: number; team: TeamId; stuff: boolean; x: number; y: number; z: number };
  netHit: { x: number; y: number; z: number };
  land: { x: number; z: number; inside: boolean };
  point: { team: TeamId; reason: PointReason; x: number; z: number; contacts: number; ability: string | null };
  setEnd: { team: TeamId };
  matchEnd: { winner: TeamId };
  /** Fähigkeit wird gerade ausgelöst (vor dem Abschlag des Balls) */
  ability: { id: string; team: TeamId; playerId: number; level: number };
  abilityArmed: { id: string; team: TeamId };
  abilityImpact: { id: string; team: TeamId; x: number; z: number; defended: boolean };
  teleport: { playerId: number; fromX: number; fromZ: number };
  knockback: { playerId: number };
  shout: { playerId: number; text: string };
  switch: { playerId: number };
}
