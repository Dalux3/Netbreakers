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
  private touching = false;
  /** Meldet den Wechsel zwischen Touch und Maus/Tastatur (blendet die Handy-Tasten ein und aus) */
  onTouch?: (on: boolean) => void;
  get touch(): boolean {
    return this.touching;
  }
  set touch(on: boolean) {
    if (on === this.touching) return;
    this.touching = on;
    if (!on) this.stickX = this.stickY = 0;
    this.onTouch?.(on);
  }
  /** Bevorzugte Bedienung: bestimmt Beschriftungen und Laufhilfe */
  scheme: 'mouse' | 'keyboard' = 'mouse';
  /** Angriff wird gerade gezielt */
  aiming = false;
  bindings: Record<string, string> = {};
  pad = new Pad();

  attach(target: HTMLElement, playing: () => boolean = () => true): void {
    // Handys zeigen schon vor der ersten Berührung HIT/JUMP statt Tastennamen
    this.touch = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
    // Danach zählt nur, was wirklich benutzt wird: Geräteabfragen melden auf manchen Laptops keine Maus
    // Ein Finger kann nicht schweben: Bewegung ohne Druck verrät eine als «touch» gemeldete Maus
    let hovers = false;
    const pointer = (e: PointerEvent): void => {
      if (e.type === 'pointermove' && !e.buttons && (e.movementX || e.movementY)) {
        hovers = e.pointerType === 'touch';
        this.touch = false;
      } else if (e.pointerType === 'touch' && !hovers) {
        if (e.type === 'pointerdown') this.touch = true;
      } else if (e.pointerType === 'mouse' && e.type === 'pointerdown') this.touch = false;
    };
    window.addEventListener('pointerdown', pointer, true);
    window.addEventListener('pointermove', pointer, true);
    window.addEventListener('keydown', (e) => {
      // Bildschirmtastaturen melden keinen Tastencode
      if (e.code) this.touch = false;
      const code = translate(this.bindings, e.code);
      // In Menüs bleiben Tab, Pfeiltasten und Leertaste beim Browser.
      if (!playing() && code !== 'Escape' && code !== 'KeyP') return;
      if (['Space', 'Tab', 'ShiftLeft', 'ShiftRight'].includes(code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(code);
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
    // Bewusst mousedown statt pointerdown: Letzteres meldet eine zweite Maustaste nicht, solange die erste hält
    let held = false;
    // Finger, Stift und falsch gemeldete Mäuse: Druck irgendwo aufs Spielfeld zählt wie ein Klick
    let finger = -1;
    let direct = false;
    target.addEventListener('pointerdown', (e) => {
      direct = e.pointerType !== 'mouse';
      if (!direct || e.button !== 0 || finger >= 0) return;
      finger = e.pointerId;
      this.press('action');
    });
    const lift = (e: PointerEvent): void => {
      if (e.pointerId !== finger) return;
      finger = -1;
      this.release();
    };
    window.addEventListener('pointerup', lift);
    window.addEventListener('pointercancel', lift);
    target.addEventListener('mousedown', (e) => {
      // Der Browser schickt nach einer Berührung zusätzlich einen Mausklick, der darf nicht doppelt zählen
      if (direct && e.button === 0) return;
      if (e.button === 1) {
        e.preventDefault();
        this.press('switch');
      }
      if (e.button === 0) {
        held = true;
        this.press('action');
      }
      if (e.button === 2) this.press('jump');
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button !== 0 || !held) return;
      held = false;
      this.release();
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
