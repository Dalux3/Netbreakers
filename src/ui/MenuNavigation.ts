type Direction = 'Left' | 'Right' | 'Up' | 'Down';
type Action = Direction | 'accept' | 'back' | null;
export function menuAction(pad: {
  axes: readonly number[];
  buttons: readonly { pressed: boolean }[];
}): Action {
  const down = (i: number) => pad.buttons[i]?.pressed;
  if (down(1)) return 'back';
  if (down(0)) return 'accept';
  const x = pad.axes[0] ?? 0,
    y = pad.axes[1] ?? 0;
  if (down(12) || y < -0.55) return 'Up';
  if (down(13) || y > 0.55) return 'Down';
  if (down(14) || x < -0.55) return 'Left';
  if (down(15) || x > 0.55) return 'Right';
  return null;
}
const focusable = 'button:enabled,select:enabled,input:enabled,summary,[tabindex="0"]';
function move(action: Action, gamepad = false) {
  const scope =
    document.querySelector('dialog[open]') ?? document.querySelector('#ui .screen, #ui .pause-menu');
  if (!scope || !action) return;
  const items = Array.from(scope.querySelectorAll<HTMLElement>(focusable)).filter(
    (el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden',
  );
  const active = items.find((el) => el === document.activeElement);
  if (action === 'back') {
    if (scope instanceof HTMLDialogElement) scope.close();
    else scope.querySelector<HTMLElement>('header .btn, .resume')?.click();
    return;
  }
  const first = items.find((el) => !el.closest('header')) ?? items[0];
  if (!active) {
    first?.focus();
    return;
  }
  if (action === 'accept') {
    if (!(active instanceof HTMLSelectElement)) active.click();
    return;
  }
  if (gamepad && (action === 'Left' || action === 'Right')) {
    const delta = action === 'Left' ? -1 : 1;
    if (active instanceof HTMLSelectElement) {
      active.selectedIndex = Math.min(active.options.length - 1, Math.max(0, active.selectedIndex + delta));
      active.dispatchEvent(new Event('change', { bubbles: true }));
      if (!active.isConnected) document.querySelector<HTMLElement>('.gym-head select')?.focus();
      return;
    }
    if (active instanceof HTMLInputElement && active.type === 'range') {
      active.stepUp(delta);
      active.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
  }
  const horizontal = action === 'Left' || action === 'Right';
  const sign = action === 'Left' || action === 'Up' ? -1 : 1;
  const r = active.getBoundingClientRect();
  let best: HTMLElement | undefined,
    score = Infinity;
  for (const el of items) {
    const a = el.getBoundingClientRect();
    const x = (a.left + a.right - r.left - r.right) / 2;
    const y = (a.top + a.bottom - r.top - r.bottom) / 2;
    const forward = (horizontal ? x : y) * sign;
    if (forward < 3) continue;
    const offset = horizontal ? Math.abs(y) : Math.abs(x);
    const gap = horizontal
      ? Math.max(0, a.top - r.bottom, r.top - a.bottom)
      : Math.max(0, a.left - r.right, r.left - a.right);
    const distance = forward + gap * 3 + offset * 0.3;
    if (distance < score) {
      best = el;
      score = distance;
    }
  }
  best?.focus();
}
export class MenuNavigation {
  private held: Action = null;
  private blocked = false;
  constructor() {
    window.addEventListener('pointerdown', () => document.body.classList.remove('using-pad'));
    window.addEventListener('keydown', (e) => {
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        !document.querySelector('#ui .screen,dialog[open],#ui .pause-menu')
      )
        return;
      if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        move(e.key.slice(5) as Direction);
      } else if (
        e.key === 'Escape' &&
        document.querySelector('#ui header .btn') &&
        !document.querySelector('dialog[open]')
      ) {
        e.preventDefault();
        move('back');
      }
    });
  }
  poll(enabled: boolean) {
    if (this.blocked || document.hidden) return;
    if (!enabled) {
      this.held = null;
      return;
    }
    let pad: Gamepad | undefined;
    try {
      pad = navigator.getGamepads?.().find((p) => p?.mapping === 'standard') ?? undefined;
    } catch {
      this.blocked = true;
      return;
    }
    const action = pad ? menuAction(pad) : null;
    if (action && action !== this.held) {
      document.body.classList.add('using-pad');
      move(action, true);
    }
    this.held = action;
  }
}
