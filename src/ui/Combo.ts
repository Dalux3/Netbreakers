import { controlNames } from '../core/Bindings';
import type { Input } from '../core/Input';
import type { ComboKey } from '../data/techniques';
import type { ComboView } from '../game/TechniqueCoach';
import { h } from './dom';

/** Taste einer Kombination als Bild: Maus mit markierter Taste, sonst Tastenkappe */
export function comboKey(key: ComboKey, input: Input, state = ''): HTMLElement {
  const names = controlNames(input);
  const mouse = input.scheme === 'mouse' && !input.touch && !input.pad.active;
  const part = key === 'jump' ? 'right' : key === 'switch' ? 'wheel' : 'left';
  const label = key === 'jump' ? names.jump : key === 'switch' ? names.switch : names.action;
  const icon = mouse
    ? h('i', `mouse ${key === 'release' ? 'up' : part}`, h('u', 'l'), h('u', 'r'), h('u', 'w'))
    : h('kbd', '', label);
  const verb = { hold: 'Hold', release: 'Let go', jump: '', switch: '', hit: '' }[key];
  return h(
    'span',
    `combo-key ${state}`,
    icon,
    h('small', '', [verb, mouse && key !== 'release' ? label.toLowerCase() : ''].filter(Boolean).join(' ')),
  );
}

export function comboRow(keys: ComboView['keys'], input: Input): HTMLElement {
  return h(
    'div',
    'combo-row',
    ...keys.flatMap((k, i) => [i ? h('b', 'plus', '›') : null, comboKey(k.key, input, k.state)]),
  );
}
