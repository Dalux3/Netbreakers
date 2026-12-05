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

  attach(target: HTMLElement): void {
    window.addEventListener('keydown', (e) => {
      if (['Space', 'Tab', 'ShiftLeft', 'ShiftRight'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      this.touch = false;
      if (e.code === 'Space') this.press('action');
      if (e.code.startsWith('Shift')) this.press('jump');
      if (e.code === 'KeyQ' || e.code === 'Tab') this.press('switch');
      if (e.code === 'Escape' || e.code === 'KeyP') this.press('pause');
      const m = /^Digit([1-4])$/.exec(e.code);
      if (m) this.edges.ability = Number(m[1]) - 1;
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'Space') this.release();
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
  poll(): InputFrame {
    const k = (a: string, b: string): number => (this.keys.has(a) || this.keys.has(b) ? 1 : 0);
    let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + this.stickX;
    let y = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') + this.stickY;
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
