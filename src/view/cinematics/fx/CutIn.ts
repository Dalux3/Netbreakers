import { required } from '../../../core/required';
/** Anime-Einblendung: schräger Balken mit glühendem Augenpaar in der Farbe der Fähigkeit */
export function drawCutIn(c: HTMLCanvasElement, color: string): void {
  const w = (c.width = 1200);
  const h = (c.height = 220);
  const g = required(c.getContext('2d'), "c.getContext('2d')");
  const poly = (fill: string, pts: number[][]): void => {
    g.fillStyle = fill;
    g.beginPath();
    for (const [x, y] of pts) g.lineTo(required(x, 'x'), required(y, 'y'));
    g.closePath();
    g.fill();
  };
  g.fillStyle = '#0a0510';
  g.fillRect(0, 0, w, h);
  // waagrechte Tempostriche
  g.globalAlpha = 0.55;
  for (let i = 0; i < 46; i++) {
    const y = Math.random() * h;
    const x = Math.random() * w;
    const len = 150 + Math.random() * 500;
    poly(i % 4 ? color : '#ffffff', [
      [x, y],
      [x + len, y - 1 - Math.random() * 2],
      [x + len, y + 1 + Math.random() * 2],
    ]);
  }
  g.globalAlpha = 1;
  for (const s of [-1, 1]) {
    const x = (dx: number): number => w / 2 + s * (135 + dx);
    const eye = [
      [x(120), 62],
      [x(-80), 130],
      [x(-45), 158],
      [x(62), 140],
    ];
    g.shadowColor = color;
    g.shadowBlur = 40;
    poly('#ffffff', eye);
    poly('#ffffff', eye);
    g.shadowBlur = 0;
    // schmale Schlitzpupille
    poly(color, [
      [x(8), 94],
      [x(30), 122],
      [x(4), 154],
      [x(-16), 128],
    ]);
    poly('#0a0510', [
      [x(7), 102],
      [x(13), 123],
      [x(5), 146],
      [x(-1), 125],
    ]);
    // Braue
    poly('#000000', [
      [x(190), 6],
      [x(-95), 108],
      [x(-105), 135],
      [x(70), 78],
    ]);
    // Lichtschweif am äusseren Augenwinkel
    poly(color, [
      [x(105), 70],
      [x(470), 22],
      [x(120), 86],
    ]);
    poly('#ffffff', [
      [x(105), 72],
      [x(330), 43],
      [x(115), 80],
    ]);
  }
}
