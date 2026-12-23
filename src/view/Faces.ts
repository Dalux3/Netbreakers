import type * as THREE from 'three';
import { canvasTexture } from './ToonMaterials';

export type Expression =
  | 'neutral'
  | 'determined'
  | 'serious'
  | 'aura'
  | 'joy'
  | 'shocked'
  | 'roar'
  | 'teeth'
  | 'blank'
  | 'sweat'
  | 'grin';

const cache = new Map<string, THREE.CanvasTexture>();
const INK = '#150c10';

type Points = readonly (readonly [number, number])[];

function poly(g: CanvasRenderingContext2D, color: string, pts: Points): void {
  g.fillStyle = color;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
}

function line(g: CanvasRenderingContext2D, width: number, pts: Points): void {
  g.strokeStyle = INK;
  g.lineWidth = width;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
}

/** Höhe des Auges und wie stark die innere Ecke nach unten gezogen ist */
const EYE = {
  roar: [17, 12],
  teeth: [11, 9],
  blank: [19, 0],
  sweat: [18, -2],
  grin: [10, 6],
  neutral: [14, 3],
  determined: [13, 8],
  serious: [10, 10],
  aura: [10, 11],
  shocked: [20, -2],
  joy: [0, 0],
} as const;

/** Kantige Anime-Gesichter, prozedural auf Canvas gezeichnet (§12) */
export function faceTexture(kind: Expression, variant = 0): THREE.CanvasTexture {
  const key = kind + variant;
  let t = cache.get(key);
  if (t) return t;
  t = canvasTexture(256, 192, (g) => {
    g.scale(2, 2);
    // Gesicht leicht vergrössert, damit der Blick auch aus der Distanz sitzt
    g.translate(64, 48);
    g.scale(1, 1.02);
    g.translate(-64, -48);
    g.lineCap = 'butt';
    g.lineJoin = 'miter';
    // Aura-Blick: harter Schatten über der oberen Gesichtshälfte
    if (kind === 'aura')
      poly(g, 'rgba(12,4,24,.7)', [
        [0, 0],
        [128, 0],
        [128, 52],
        [108, 44],
        [92, 56],
        [76, 42],
        [64, 58],
        [50, 43],
        [36, 55],
        [20, 45],
        [0, 53],
      ]);
    const [height, tilt] = EYE[kind];
    const h = height * 0.84,
      drop = tilt * 0.52;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    for (const s of [-1, 1]) {
      const x = 64 + s * (24 + (variant % 3));
      /** Spiegelt x: positive Werte zeigen nach aussen */
      const o = (dx: number): number => x + s * dx;
      if (kind === 'joy') {
        line(g, 7, [
          [o(-14), 48],
          [o(0), 35],
          [o(15), 48],
        ]);
        continue;
      }
      const top = 42 - h / 2;
      const eye: Points = [
        [o(19), top - 4],
        [o(-13), top + drop],
        [o(-8), top + h],
        [o(11), top + h - 1],
      ];
      if (kind === 'aura') {
        g.shadowColor = '#ff3b2f';
        g.shadowBlur = 18;
        poly(g, '#ffffff', eye);
        poly(g, '#ffffff', eye);
        g.shadowBlur = 0;
      } else {
        poly(g, '#ffffff', eye);
        poly(g, 'rgba(48,28,77,.23)', [
          [o(19), top - 4],
          [o(-13), top + drop],
          [o(-9), top + drop + 3],
          [o(14), top + 3],
        ]);
        if (kind === 'blank') continue;
        const small = kind === 'shocked';
        const iw = small ? 3 : 5;
        const mid = top + h / 2 + drop / 4;
        g.fillStyle = ['#563620', '#334237', '#4b281d', '#20202b', '#70482d', '#403639'][variant];
        g.beginPath();
        g.arc(x, mid, iw, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = INK;
        g.beginPath();
        g.arc(x, mid, iw * 0.57, 0, Math.PI * 2);
        g.fill();
        poly(g, '#ffffff', [
          [o(-5), mid - 4],
          [o(-1), mid - 4],
          [o(-5), mid],
        ]);
      }
      // dickes, spitz auslaufendes Oberlid
      poly(g, INK, [
        [o(25), top - 10],
        [o(19), top - 2],
        [o(-14), top + drop + 2],
        [o(-14), top + drop - 4],
        [o(18), top - 8],
      ]);
      line(g, 1.5, [
        [o(11), top + h],
        [o(-8), top + h + 1],
      ]);
      // keilförmige Braue
      const lift = kind === 'neutral' ? 0 : kind === 'shocked' ? -7 : 8;
      const by = kind === 'shocked' ? 15 : 22;
      poly(g, INK, [
        [o(21), by - lift * 0.6 + 1],
        [o(9), by - lift * 0.6 - 3],
        [o(-14), by + lift * 0.5 - 1],
        [o(-15), by + lift * 0.5 + 3 + (variant % 3)],
        [o(8), by - lift * 0.55 + 2],
      ]);
    }
    if (variant === 2 || variant === 4) {
      g.fillStyle = 'rgba(97,48,27,.46)';
      for (const side of [-1, 1])
        for (let i = 0; i < 6; i++) {
          g.beginPath();
          g.arc(64 + side * (16 + 3.3 * i), 55 + Math.sin(i * 4) * 3, 1, 0, Math.PI * 2);
          g.fill();
        }
    }
    poly(g, 'rgba(74,24,19,.42)', [
      [64, 49],
      [60, 60],
      [67, 61],
      [63, 58],
    ]);
    if (kind === 'roar') {
      poly(g, INK, [
        [40, 76],
        [48, 64],
        [79, 64],
        [87, 75],
        [75, 94],
        [52, 94],
      ]);
      poly(g, 'white', [
        [47, 73],
        [51, 67],
        [77, 67],
        [81, 73],
      ]);
      poly(g, '#ee4561', [
        [52, 87],
        [68, 81],
        [78, 86],
        [73, 91],
        [55, 91],
      ]);
    } else if (kind === 'sweat') {
      poly(g, '#b5ffff', [
        [106, 49],
        [112, 69],
        [106, 75],
        [101, 68],
      ]);
      line(g, 4, [
        [50, 80],
        [64, 74],
        [78, 80],
      ]);
    } else if (kind === 'blank')
      line(g, 3, [
        [55, 80],
        [73, 80],
      ]);
    else if (kind === 'teeth' || kind === 'grin') {
      const y = kind === 'grin' ? 61 : 73;
      poly(g, INK, [
        [40, 72],
        [70, 71],
        [89, y],
        [78, 83],
        [50, 84],
      ]);
      poly(g, 'white', [
        [46, 75],
        [70, 74],
        [83, y + 5],
        [76, 80],
        [52, 81],
      ]);
    } else if (kind === 'joy')
      poly(g, INK, [
        [44, 66],
        [84, 66],
        [72, 84],
        [56, 84],
      ]);
    else if (kind === 'shocked')
      poly(g, INK, [
        [58, 68],
        [70, 68],
        [74, 80],
        [64, 88],
        [54, 80],
      ]);
    else if (kind === 'aura') {
      poly(g, INK, [
        [47, 74],
        [66, 76],
        [84, 68],
        [76, 83],
        [57, 83],
      ]);
      poly(g, '#ffffff', [
        [52, 75],
        [66, 77],
        [80, 71],
        [77, 75],
        [66, 79],
        [55, 78],
      ]);
    } else if (kind === 'determined')
      line(g, 5, [
        [51, 78],
        [66, 73],
        [80, 71],
      ]);
    else if (kind === 'serious')
      line(g, 5, [
        [52, 78],
        [59, 74],
        [73, 74],
        [78, 77],
      ]);
    else
      line(g, 4.5, [
        [55, 76],
        [74, 75],
      ]);
  });
  cache.set(key, t);
  return t;
}

export function numberTexture(num: number, color: string, badge?: string): THREE.CanvasTexture {
  return canvasTexture(128, 128, (g) => {
    for (const x of [6, 116]) {
      g.fillStyle = color;
      g.fillRect(x, 7, 6, 14);
      g.fillRect(x, 107, 6, 14);
    }
    g.font = 'italic 900 94px Impact, "Bebas Neue", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 12;
    g.lineJoin = 'miter';
    g.miterLimit = 2;
    g.strokeStyle = 'rgba(0,0,0,.85)';
    g.strokeText(String(num), 62, 68);
    g.fillStyle = color;
    g.fillText(String(num), 62, 68);
    if (badge) {
      g.font = 'bold 20px sans-serif';
      g.fillText(badge, 99, 15);
    }
  });
}
