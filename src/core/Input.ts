import { Pad, translate } from './Bindings';
export interface InputFrame {
  moveX: number;
  moveY: number;
  actionPressed: boolean;
  actionReleased: boolean;
  jumpPressed: boolean;
  switchPressed: boolean;
  pausePressed: boolean;
  ability: number; // -1 = keine
}

/** Sammelt Tastatur-, Maus- und Touch-Eingaben. Flanken werden pro Sim-Schritt abgeholt. */
export class Input {
  private keys = new Set<string>();
  private edges = { action: false, release: false, jump: false, switch: false, pause: false, ability: -1 };
  /** Vom virtuellen Joystick gesetzt (-1..1). */
  stickX = 0;
  stickY = 0;
  /** Mausposition in normalisierten Gerätekoordinaten. */
  mouseX = 0;
  mouseY = 0;
  touch = false;
  bindings: Record<string, string> = {};
  pad = new Pad();

  attach(target: HTMLElement, playing: () => boolean = () => true): void {
    // Handys zeigen schon vor der ersten Berührung HIT/JUMP statt Tastennamen
    this.touch = matchMedia('(pointer: coarse)').matches;
    window.addEventListener('keydown', (e) => {
      const code = translate(this.bindings, e.code);
      // In Menüs bleiben Tab, Pfeiltasten und Leertaste beim Browser.
      if (!playing() && code !== 'Escape' && code !== 'KeyP') return;
      if (['Space', 'Tab', 'ShiftLeft', 'ShiftRight'].includes(code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(code);
      this.touch = false;
      if (code === 'Space') this.press('action');
      if (code.startsWith('Shift')) this.press('jump');
      if (code === 'KeyQ' || code === 'Tab') this.press('switch');
      if (code === 'Escape' || code === 'KeyP') this.press('pause');
      const m = /^Digit([1-4])$/.exec(code);
      if (m) this.edges.ability = Number(m[1]) - 1;
    });
    window.addEventListener('keyup', (e) => {
      const code = translate(this.bindings, e.code);
      if (this.keys.delete(code) && code === 'Space') this.release();
    });
    window.addEventListener('blur', () => this.keys.clear());
    target.addEventListener('contextmenu', (e) => e.preventDefault());
    target.addEventListener('pointermove', (e) => {
      this.mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
    });
    target.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') {
        this.touch = true;
        return;
      }
      if (e.button === 0) this.press('action');
      if (e.button === 2) this.press('jump');
    });
    target.addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'touch' && e.button === 0) this.release();
    });
  }

  press(what: 'action' | 'jump' | 'switch' | 'pause'): void {
    this.edges[what] = true;
  }
  release(): void {
    this.edges.release = true;
  }
  useAbility(slot: number): void {
    this.edges.ability = slot;
  }

  /** Liefert den Zustand und setzt die Flanken zurück. */
  private blocked = false;
  private readPad(): Gamepad | undefined {
    if (this.blocked) return;
    try {
      return navigator.getGamepads?.().find((p) => p?.mapping === 'standard') ?? undefined;
    } catch {
      this.blocked = true;
      return;
    }
  }

  poll(): InputFrame {
    const pad = this.pad.update(this.readPad());
    if (this.pad.active) this.touch = false;
    if (pad.hit) this.press('action');
    if (pad.release) this.release();
    if (pad.jump) this.press('jump');
    if (pad.change) this.press('switch');
    if (pad.pause) this.press('pause');
    if (pad.ability >= 0) this.useAbility(pad.ability);
    const k = (a: string, b: string): number => (this.keys.has(a) || this.keys.has(b) ? 1 : 0);
    let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + this.stickX + pad.x;
    let y = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') + this.stickY + pad.y;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    const f: InputFrame = {
      moveX: x,
      moveY: y,
      actionPressed: this.edges.action,
      actionReleased: this.edges.release,
      jumpPressed: this.edges.jump,
      switchPressed: this.edges.switch,
      pausePressed: this.edges.pause,
      ability: this.edges.ability,
    };
    this.edges = { action: false, release: false, jump: false, switch: false, pause: false, ability: -1 };
    return f;
  }
}
