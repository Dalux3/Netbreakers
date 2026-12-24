import { button, h } from './dom';

export interface TourStep {
  /** Dieses Element leuchtet; ein Klick darauf führt weiter */
  target: string;
  text: string;
}

let active: (() => void) | undefined;

/**
 * Geführter Rundgang durch einen Bildschirm: zeigt auf das echte Bedienelement und wartet, bis es
 * benutzt wurde. Blockiert nichts, die Seite bleibt bedienbar.
 */
export function startTour(steps: TourStep[], done: () => void = () => {}): void {
  active?.();
  let index = 0;
  const ring = h('div', 'tour-ring');
  const text = h('p');
  const count = h('small');
  const bubble = h(
    'div',
    'tour-bubble',
    count,
    text,
    h(
      'div',
      'row',
      button('Next', () => go(index + 1), 'small primary'),
      button('End tour', () => end(), 'small'),
    ),
  );
  bubble.setAttribute('role', 'status');
  document.body.append(ring, bubble);
  let frame = 0;
  let missing = 0;
  const find = () =>
    [...document.querySelectorAll<HTMLElement>(steps[index].target)].find((e) => e.getClientRects().length);
  const onClick = (e: Event): void => {
    const el = find();
    if (el && e.target instanceof Node && el.contains(e.target)) setTimeout(() => go(index + 1), 60);
  };
  const end = (): void => {
    cancelAnimationFrame(frame);
    document.removeEventListener('click', onClick, true);
    ring.remove();
    bubble.remove();
    active = undefined;
    done();
  };
  const go = (n: number): void => {
    if (!active) return;
    index = n;
    missing = 0;
    if (index >= steps.length) return end();
    text.textContent = steps[index].text;
    count.textContent = `Guide ${index + 1}/${steps.length}`;
    find()?.scrollIntoView({ block: 'center' });
  };
  const place = (): void => {
    const el = find();
    // Bildschirm verlassen: Rundgang endet von selbst
    if (!el && ++missing > 90) return end();
    ring.hidden = !el;
    if (el) {
      missing = 0;
      const r = el.getBoundingClientRect();
      Object.assign(ring.style, {
        left: `${r.left - 6}px`,
        top: `${r.top - 6}px`,
        width: `${r.width + 12}px`,
        height: `${r.height + 12}px`,
      });
      const below = r.bottom + bubble.offsetHeight + 20 < innerHeight;
      const top = below ? r.bottom + 14 : r.top - bubble.offsetHeight - 14;
      bubble.style.top = `${Math.max(8, Math.min(innerHeight - bubble.offsetHeight - 8, top))}px`;
      bubble.style.left = `${Math.max(8, Math.min(innerWidth - bubble.offsetWidth - 8, r.left + r.width / 2 - bubble.offsetWidth / 2))}px`;
    }
    frame = requestAnimationFrame(place);
  };
  active = end;
  document.addEventListener('click', onClick, true);
  go(0);
  place();
}
