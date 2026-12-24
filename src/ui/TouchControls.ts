import type { Input } from '../core/Input';
import { h } from './dom';

const RANGE = 34;

/** Virtueller Joystick links, Aktion/Sprung/Wechsel rechts (§5.1) */
export function touchControls(input: Input): HTMLElement {
  const knob = h('i');
  const stick = h('div', 'stick', knob);
  let pointer = -1;
  const move = (e: PointerEvent): void => {
    const r = stick.getBoundingClientRect();
    let x = e.clientX - (r.left + r.width / 2);
    let y = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(x, y);
    if (d > RANGE) {
      x *= RANGE / d;
      y *= RANGE / d;
    }
    knob.style.transform = `translate(${x}px, ${y}px)`;
    input.stickX = x / RANGE;
    input.stickY = -y / RANGE;
  };
  const end = (e: PointerEvent): void => {
    if (e.pointerId !== pointer) return;
    pointer = -1;
    knob.style.transform = '';
    stick.style.left = stick.style.top = stick.style.bottom = '';
    input.stickX = input.stickY = 0;
  };
  // Schwebender Joystick: er erscheint dort, wo der Daumen aufsetzt
  const zone = h('div', 'stick-zone');
  const start = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse') return;
    pointer = e.pointerId;
    input.touch = true;
    stick.setPointerCapture(e.pointerId);
    move(e);
  };
  stick.addEventListener('pointerdown', start);
  zone.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    const x = document.body.classList.contains('lefty') ? innerWidth - e.clientX : e.clientX;
    stick.style.left = `${Math.max(0, x - stick.offsetWidth / 2)}px`;
    stick.style.top = `${Math.min(innerHeight - stick.offsetHeight, e.clientY - stick.offsetHeight / 2)}px`;
    stick.style.bottom = 'auto';
    start(e);
  });
  stick.addEventListener('pointermove', (e) => e.pointerId === pointer && move(e));
  stick.addEventListener('pointerup', end);
  stick.addEventListener('pointercancel', end);

  const key = (label: string, cls: string, down: () => void, up?: () => void): HTMLElement => {
    const b = h('button', `touch ${cls}`, label);
    b.type = 'button';
    b.addEventListener('pointerdown', (e) => {
      // Eine Maus blendet die Tasten aus, der Klick selbst zählt auf dem Spielfeld
      if (e.pointerType === 'mouse') return;
      e.preventDefault();
      input.touch = true;
      b.setPointerCapture(e.pointerId);
      down();
    });
    if (up) {
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
    }
    return b;
  };
  return h(
    'div',
    'touch-layer',
    zone,
    stick,
    key(
      'HIT',
      'act',
      () => input.press('action'),
      () => input.release(),
    ),
    key('JUMP', 'jmp', () => input.press('jump')),
    key('⇄', 'swp', () => input.press('switch')),
  );
}
