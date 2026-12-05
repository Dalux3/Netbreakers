import type * as THREE from 'three';
import { canvasTexture } from './ToonMaterials';

export type Expression = 'neutral' | 'determined' | 'serious' | 'joy' | 'shocked';

const cache = new Map<Expression, THREE.CanvasTexture>();

/** Einfache Anime-Gesichter, prozedural auf Canvas gezeichnet (§12) */
export function faceTexture(kind: Expression): THREE.CanvasTexture {
  let t = cache.get(kind);
  if (t) return t;
  t = canvasTexture(128, 96, (g) => {
    const ink = '#241a16';
    g.lineCap = 'round';
    g.strokeStyle = g.fillStyle = ink;
    for (const s of [-1, 1]) {
      const x = 64 + s * 29;
      if (kind === 'joy') {
        g.lineWidth = 7;
        g.beginPath();
        g.arc(x, 46, 13, Math.PI * 1.12, Math.PI * 1.88);
        g.stroke();
      } else {
        const h = kind === 'serious' ? 7 : kind === 'determined' ? 13 : 17;
        const w = kind === 'shocked' ? 15 : 12;
        g.fillStyle = '#fff';
        g.beginPath();
        g.ellipse(x, 42, w, h, 0, 0, 7);
        g.fill();
        g.fillStyle = kind === 'serious' ? '#a1121f' : ink;
        g.beginPath();
        g.ellipse(x, 43, kind === 'shocked' ? 4 : 8, kind === 'shocked' ? 4 : h - 2, 0, 0, 7);
        g.fill();
        g.fillStyle = '#fff';
        g.fillRect(x - 5, 42 - h * 0.45, 4, 4);
        g.strokeStyle = ink;
        g.lineWidth = kind === 'serious' ? 8 : 5;
        const tilt = kind === 'neutral' ? 0 : kind === 'shocked' ? -6 : 9;
        g.beginPath();
        g.moveTo(x + s * 15, 22 - tilt / 2);
        g.lineTo(x - s * 13, 22 + tilt / 2 + (kind === 'serious' ? 7 : 0));
        g.stroke();
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(x - 13, 42 - h);
        g.lineTo(x + 13, 42 - h);
        g.stroke();
      }
    }
    g.strokeStyle = g.fillStyle = ink;
    g.lineWidth = 5;
    g.beginPath();
    if (kind === 'joy') {
      g.arc(64, 70, 15, 0, Math.PI);
      g.fill();
    } else if (kind === 'shocked') {
      g.ellipse(64, 76, 8, 11, 0, 0, 7);
      g.fill();
    } else if (kind === 'determined') {
      g.moveTo(52, 76);
      g.quadraticCurveTo(66, 70, 78, 73);
      g.stroke();
    } else {
      g.moveTo(55, 75);
      g.lineTo(73, 75);
      g.stroke();
    }
  });
  cache.set(kind, t);
  return t;
}

export function numberTexture(num: number, color: string): THREE.CanvasTexture {
  return canvasTexture(128, 128, (g) => {
    g.font = '900 96px Impact, "Bebas Neue", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 10;
    g.strokeStyle = 'rgba(0,0,0,.65)';
    g.strokeText(String(num), 64, 68);
    g.fillStyle = color;
    g.fillText(String(num), 64, 68);
  });
}
