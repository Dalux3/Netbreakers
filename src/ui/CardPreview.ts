import { required } from '../core/required';
import type { AbilityDef } from '../data/abilities';
import { PRESETS } from '../view/cinematics/presets';

const W = 220;
const H = 110;

/** Mini-Inszenierung im Kartenfenster (§15): kleine 2D-Animation aus dem Preset */
export function cardPreview(def: AbilityDef): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  c.className = 'preview';
  const g = required(c.getContext('2d'), "c.getContext('2d')");
  const preset = PRESETS[def.id];
  const has = (s: string): boolean => preset.start.includes(s as never);
  const start = performance.now() - Math.random() * 2000;
  let wasShown = false;
  const draw = (now: number): void => {
    // Schleife endet, sobald die Karte wieder aus dem DOM verschwunden ist
    if (c.isConnected) wasShown = true;
    else if (wasShown || now - start > 5000) return;
    requestAnimationFrame(draw);
    const t = ((now - start) / 1900) % 1;
    const charge = Math.min(1, t / 0.35);
    const fly = Math.max(0, (t - 0.35) / 0.45);
    const hit = Math.max(0, (t - 0.8) / 0.2);
    g.fillStyle = has('flat') && t < 0.45 ? '#e9e4da' : '#141022';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#3a2f55';
    g.fillRect(0, 92, W, 18);
    g.fillStyle = '#ddd';
    g.fillRect(112, 48, 2, 44);
    const color = preset.color;
    const attack = def.slot === 0 || def.slot === 1 || def.trigger === 'spike' || def.trigger === 'any';
    const px = attack ? 46 : 62;
    const jump =
      attack && def.trigger !== 'set'
        ? Math.sin(Math.min(1, t * 1.6) * Math.PI) * (def.id === 'heavenlyAscent' ? 46 : 20)
        : 0;
    g.globalAlpha = 0.55 * (1 - fly);
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(px, 70 - jump, 8 + charge * 18, 14 + charge * 26, 0, 0, 7);
    g.fill();
    g.globalAlpha = has('spirit') ? 0.35 * charge : 0;
    figure(g, px - 14, 92, 2.6, color);
    g.globalAlpha = 1;
    if (has('afterimage'))
      for (let i = 1; i < 4; i++) {
        g.globalAlpha = 0.3 / i;
        figure(g, px - i * 14, 92, 1, color);
      }
    g.globalAlpha = 1;
    figure(g, px, 92 - jump, 1, has('flat') && t < 0.45 ? '#111' : '#f4f0ff');
    g.strokeStyle = color;
    g.lineWidth = 2;
    if (has('dome')) arc(g, px, 92, 26 + charge * 22);
    if (has('rings')) for (let i = 1; i < 3; i++) ellipse(g, 100, 30, 10 * i + 4, 4 * i, t * 8 + i);
    if (has('wall') || has('hands')) {
      g.globalAlpha = 0.5;
      g.fillStyle = color;
      g.fillRect(104, 52 - charge * 22, has('wall') ? 18 : 7, charge * 40);
      g.globalAlpha = 1;
    }
    if (has('palms'))
      for (let i = 0; i < 24; i++) {
        const a = Math.PI * (i / 23);
        g.fillStyle = color;
        g.fillRect(
          px + Math.cos(a) * (28 + (i % 3) * 8) * charge,
          74 - Math.sin(a) * (30 + (i % 3) * 8) * charge,
          4,
          6,
        );
      }
    if (has('blackhole'))
      for (let i = 1; i < 4; i++) ellipse(g, 160, 60, i * 9 * charge, i * 4 * charge, -t * 9 + i);
    if (has('storm') || has('clouds') || def.id === 'deadSerious') {
      const open = def.id === 'deadSerious' ? hit * 40 + fly * 20 : 0;
      g.fillStyle = has('storm') ? '#59627f' : '#e8ecf5';
      for (let i = 0; i < 9; i++) g.fillRect(i * 26 - 6 + (i < 4 ? -open : open), 3 + (i % 2) * 5, 24, 9);
    }
    if (fly <= 0 && hit <= 0) return ball(g, px + 12, 40 - jump * 0.8, color);
    const balls = def.id === 'phantomSpike' ? [-22, 0, 20] : [0];
    for (const off of balls) {
      g.beginPath();
      let x = 0;
      let y = 0;
      for (let i = 0; i <= 20; i++) {
        const u = (i / 20) * Math.min(1, fly);
        x = px + 12 + u * 128 + off * u;
        y = 40 - jump * 0.8 + u * u * 48;
        if (def.id === 'thunderServe' || def.id === 'stormServe')
          y += (Math.abs(((u * (def.id === 'stormServe' ? 4 : 2)) % 1) - 0.5) - 0.25) * 36;
        if (def.id === 'meteorServe') y = u < 0.55 ? 40 - Math.sin(u * 2.8) * 36 : 6 + (u - 0.55) * 190;
        if (def.id === 'jumpFloat') y += Math.sin(u * 22) * 5;
        if (def.id === 'spiralShot') y -= Math.sin(u * Math.PI) * 24;
        if (def.id === 'feintStrike' || def.trigger === 'set') y = 40 - Math.sin(u * 2.5) * 30 + u * 14;
        if (!attack) {
          x = 175 - u * 105;
          y = 25 + u * 45 - (def.trigger === 'block' && u > 0.6 ? (u - 0.6) * 90 : 0);
          if (def.trigger === 'block' && u > 0.6) x = 112 + (u - 0.6) * 100;
        }
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.lineWidth = preset.trail.width * 18;
      g.strokeStyle = color;
      g.globalAlpha = off ? 0.45 : 0.85;
      g.stroke();
      g.globalAlpha = 1;
      ball(g, x, y, color);
      if (hit > 0 && !off) {
        g.lineWidth = 3 * (1 - hit);
        ellipse(g, x, Math.min(92, y), hit * 36, hit * 12, 0);
      }
    }
  };
  requestAnimationFrame(draw);
  return c;
}

function figure(g: CanvasRenderingContext2D, x: number, floor: number, s: number, color: string): void {
  g.fillStyle = color;
  g.fillRect(x - 6 * s, floor - 34 * s, 12 * s, 11 * s);
  g.fillRect(x - 7 * s, floor - 22 * s, 14 * s, 13 * s);
  g.fillRect(x - 6 * s, floor - 9 * s, 4 * s, 9 * s);
  g.fillRect(x + 2 * s, floor - 9 * s, 4 * s, 9 * s);
  g.fillRect(x + 7 * s, floor - 38 * s, 4 * s, 20 * s);
}

function ball(g: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, 6, 0, 7);
  g.fill();
  g.fillStyle = '#ffd21f';
  g.beginPath();
  g.arc(x, y, 3.5, 0, 7);
  g.fill();
}

function arc(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  g.beginPath();
  g.arc(x, y, r, Math.PI, 0);
  g.stroke();
}

function ellipse(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot: number,
): void {
  g.beginPath();
  g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), Math.sin(rot) * 0.5, 0, 7);
  g.stroke();
}
