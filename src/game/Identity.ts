export const badges = ['◆', '★', '▲', '⚡'];
export const soles = ['#ffffff', '#ff8955', '#71eac4', '#e8bc56'];
export const styles = ['Sniper', 'Wall', 'Genius', 'Engine', 'Clutch', 'Acrobat', 'Captain'] as const;
export function identity(name: string) {
  let seed = 23;
  for (const c of name) seed = (31 * seed + c.charCodeAt(0)) >>> 0;
  const height = 177 + (seed % 26);
  return {
    trait: styles[seed % 7],
    height,
    reach: height + 49 + (seed % 9),
    weight: Math.round((height - 107) * 0.96) + (seed % 7),
    left: seed % 5 === 1,
    potential: 15 + (seed % 6),
  };
}
export const plans = [
  ['Balanced', 'Standard pace and coverage.'],
  ['Aggressive', 'Harder hits. Missed timing sends the ball deeper.'],
  ['Defensive', 'More time to receive. Lower attack speed.'],
  ['Quick play', 'Lower sets and a tighter timing window.'],
  ['Triple block', 'All three front players close the net. Watch the space behind them.'],
  ['Serve pressure', 'More serve speed. Off-centre releases drift long.'],
] as const;
