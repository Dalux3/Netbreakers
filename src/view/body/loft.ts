import * as THREE from 'three';

/** Querschnitt einer Körperform: Höhe, Halbachsen, Versatz nach vorne */
export type Ring = [y: number, rx: number, rz: number, z?: number];
/** Muskelwölbung (h > 0) oder Furche (h < 0). a = Winkel, 0 = vorne, π = hinten */
export type Bump = [a: number, y: number, widthA: number, widthY: number, h: number];

export interface Shape {
  rings: Ring[];
  bumps?: Bump[];
}

export interface Patch {
  arc?: [number, number];
  height?: [number, number];
  /** Abstand zur Körperoberfläche (Gesicht, Rückennummer) */
  lift?: number;
  /** Untere Kante je Winkel (Haaransatz) */
  bottom?: (a: number) => number;
}

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** Ringwerte auf Höhe y, weich interpoliert (rings von unten nach oben) */
function at(rings: Ring[], y: number): [number, number, number] {
  let i = 1;
  while (i < rings.length - 1 && rings[i][0] < y) i++;
  const a = rings[i - 1];
  const b = rings[i];
  const k = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0] || 1)));
  const s = k * 0.5 + k * k * (3 - 2 * k) * 0.5;
  return [a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s, (a[3] ?? 0) + ((b[3] ?? 0) - (a[3] ?? 0)) * s];
}

/** Dreht aus Querschnitten und Muskelwölbungen eine glatte Fläche. uv = (Winkel, Höhe) */
export function loft(shape: Shape, segments = 20, rows = 18, patch: Patch = {}): THREE.BufferGeometry {
  const [a0, a1] = patch.arc ?? [-Math.PI, Math.PI];
  const [y0, y1] = patch.height ?? [shape.rings[0][0], shape.rings[shape.rings.length - 1][0]];
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let r = 0; r <= rows; r++) {
    for (let s = 0; s <= segments; s++) {
      const a = a0 + ((a1 - a0) * s) / segments;
      const low = patch.bottom?.(a) ?? y0;
      const y = low + ((y1 - low) * r) / rows;
      const [rx, rz, z] = at(shape.rings, y);
      // an den spitz zulaufenden Enden keine Wölbungen
      const solid = Math.min(1, (rx + rz) / 0.09);
      let h = patch.lift ?? 0;
      for (const [ba, by, wa, wy, bh] of shape.bumps ?? [])
        h += bh * solid * Math.exp(-((wrap(a - ba) / wa) ** 2) - ((y - by) / wy) ** 2);
      pos.push(Math.sin(a) * (rx + h), y, z + Math.cos(a) * (rz + h));
      uv.push(s / segments, r / rows);
    }
  }
  const w = segments + 1;
  for (let r = 0; r < rows; r++) {
    for (let s = 0; s < segments; s++) {
      const i = r * w + s;
      index.push(i, i + 1, i + w + 1, i, i + w + 1, i + w);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  if (!patch.arc) {
    // Naht auf der Rückseite glätten
    const n = geo.getAttribute('normal') as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let r = 0; r <= rows; r++) {
      const a = r * w;
      const b = a + segments;
      v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
      n.setXYZ(a, v.x, v.y, v.z);
      n.setXYZ(b, v.x, v.y, v.z);
    }
  }
  return geo;
}

/** Tuschelinie auf der Körperoberfläche: Punkte als [Winkel, Höhe], an den Enden spitz */
export interface Line {
  p: [number, number][];
  /** grösste Breite in Pixeln bei 256er Textur */
  w: number;
  alpha?: number;
}

/** Muskeldefinition als Textur: weiss mit Tusche, wird mit der Instanzfarbe multipliziert */
export function paint(g: CanvasRenderingContext2D, shape: Shape, lines: Line[], mirror: boolean): void {
  const y0 = shape.rings[0][0];
  const y1 = shape.rings[shape.rings.length - 1][0];
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 256, 256);
  const xy = (a: number, y: number): [number, number] => [
    ((a + Math.PI) / (2 * Math.PI)) * 256,
    (1 - (y - y0) / (y1 - y0)) * 256,
  ];
  for (const line of lines) {
    for (const side of mirror ? [1, -1] : [1]) {
      const pts = line.p.map(([a, y]) => xy(a * side, y));
      // Linien über die Naht (π) auf beiden Rändern zeichnen
      for (const shift of [-256, 0, 256]) {
        const left: [number, number][] = [];
        const right: [number, number][] = [];
        pts.forEach(([x, y], i) => {
          const [px, py] = pts[Math.max(0, i - 1)];
          const [nx, ny] = pts[Math.min(pts.length - 1, i + 1)];
          const len = Math.hypot(nx - px, ny - py) || 1;
          const half = (line.w / 2) * (i === 0 || i === pts.length - 1 ? 0.15 : 1);
          const ox = (-(ny - py) / len) * half;
          const oy = ((nx - px) / len) * half;
          left.push([x + shift + ox, y + oy]);
          right.unshift([x + shift - ox, y - oy]);
        });
        g.beginPath();
        [...left, ...right].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.closePath();
        g.fillStyle = `rgba(48,18,34,${line.alpha ?? 0.78})`;
        g.fill();
      }
    }
  }
}
