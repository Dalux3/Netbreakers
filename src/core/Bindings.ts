export const keys = {
  KeyW: 'Forward',
  KeyS: 'Back',
  KeyA: 'Left',
  KeyD: 'Right',
  Space: 'Hit',
  ShiftLeft: 'Jump',
  KeyQ: 'Switch',
  Escape: 'Pause',
  Digit1: 'Attack',
  Digit2: 'Set',
  Digit3: 'Defense',
  Digit4: 'Ultimate',
};
type MapKeys = Record<string, string>;

export function bind(map: MapKeys, action: string, code: string): void {
  const previous = map[action] ?? action;
  const conflict = Object.keys(keys).find((k) => (map[k] ?? k) === code);
  if (conflict) map[conflict] = previous;
  map[action] = code;
}

export function translate(map: MapKeys, code: string): string {
  const bound = Object.keys(keys).find((k) => map[k] === code);
  return bound ?? (map[code] ? '' : code);
}

export function keyName(code: string): string {
  return code.replace(/^(Key|Digit)/, '').replace(/^ShiftLeft$/, 'Shift');
}

/** Beschriftung der Aktionen für das gerade benutzte Gerät */
export function controlNames(input: {
  touch: boolean;
  scheme?: string;
  bindings: MapKeys;
  pad: { active: boolean };
}) {
  const key = (code: string) => keyName(input.bindings[code] ?? code);
  if (input.touch) return { action: 'HIT', jump: 'JUMP', switch: '⇄', move: 'Stick' };
  if (input.pad.active) return { action: 'A', jump: 'B', switch: 'X', move: 'Stick' };
  const move = ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(key).join(' ');
  if (input.scheme === 'mouse')
    return { action: 'Left click', jump: 'Right click', switch: 'Wheel click', move };
  return { action: key('Space'), jump: key('ShiftLeft'), switch: key('KeyQ'), move };
}

/** Standard-Gamepad: Flanken auch bei länger gehaltenen Tasten nur einmal liefern. */
export class Pad {
  private held: boolean[] = [];
  active = false;
  aimX = 0;
  aimY = 0;
  update(pad: Gamepad | undefined) {
    const down = pad?.buttons.map((b) => b.pressed) ?? [];
    const edge = (n: number) => !!down[n] && !this.held[n];
    const axis = (n: number) => {
      const v = pad?.axes[n] ?? 0;
      return Math.abs(v) > 0.2 ? v : 0;
    };
    const x = axis(0) || Number(!!down[15]) - Number(!!down[14]);
    const y = -axis(1) || Number(!!down[12]) - Number(!!down[13]);
    this.aimX = axis(2);
    this.aimY = -axis(3);
    this.active = !!(x || y || this.aimX || this.aimY || down.some(Boolean));
    const result = {
      x,
      y,
      hit: edge(0),
      release: !!this.held[0] && !down[0],
      jump: edge(1),
      change: edge(2),
      pause: edge(9),
      ability: [4, 5, 6, 7].findIndex(edge),
    };
    this.held = down;
    return result;
  }
}
