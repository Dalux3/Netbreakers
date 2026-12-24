/** Zwölf unterscheidbare Gesichter: Kopfform, Augen, Brauen, Bart und Merkmale */
export interface FaceTraits {
  width: number;
  length: number;
  nose: number;
  eye: string;
  /** Augenhöhe und Augenbreite (1 = normal) */
  lid: number;
  wide: number;
  brow: number;
  beard?: 'stubble' | 'goatee' | 'full';
  mark?: 'scar' | 'freckles' | 'plaster' | 'glasses' | 'paint';
}

const f = (
  width: number,
  length: number,
  nose: number,
  eye: string,
  lid: number,
  wide: number,
  brow: number,
  beard?: FaceTraits['beard'],
  mark?: FaceTraits['mark'],
): FaceTraits => ({ width, length, nose, eye, lid, wide, brow, beard, mark });

export const FACES: readonly FaceTraits[] = [
  f(1, 1, 1, '#7a4a24', 1, 1, 1),
  f(0.92, 1.04, 0.85, '#2f7d4f', 1.18, 0.95, 0.6, undefined, 'freckles'),
  f(1.09, 0.96, 1.3, '#3b2416', 0.8, 1, 1.7, 'stubble'),
  f(0.94, 1.02, 0.9, '#2d6cc0', 1.1, 1.08, 0.8, undefined, 'glasses'),
  f(1.02, 1.07, 1.15, '#20202b', 0.75, 1.12, 1.2, 'goatee'),
  f(1.07, 0.98, 1.1, '#8a5a12', 0.95, 0.9, 1.4, undefined, 'scar'),
  f(0.9, 0.97, 0.8, '#7b3fa8', 1.3, 1, 0.65),
  f(1.11, 1.02, 1.25, '#4b281d', 0.85, 0.92, 1.8, 'full'),
  f(0.96, 1.06, 1, '#167f86', 0.9, 1.15, 0.9, undefined, 'plaster'),
  f(1.04, 0.95, 0.95, '#b02f2f', 1.05, 1.05, 1.25, undefined, 'paint'),
  f(0.93, 1.08, 1.2, '#55606e', 0.7, 0.95, 1, 'stubble', 'scar'),
  f(1.05, 1, 0.9, '#6b4423', 1.2, 1.1, 0.75, undefined, 'freckles'),
];
