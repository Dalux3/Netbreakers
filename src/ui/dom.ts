import { audio } from '../audio/AudioManager';

type Child = Node | string | null | undefined | false;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls = '',
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  el.append(...children.filter((c): c is Node | string => !!c || c === ''));
  return el;
}

export function button(label: Child, onClick: () => void, cls = '', disabled = false): HTMLButtonElement {
  const b = h('button', `btn ${cls}`, label);
  b.type = 'button';
  b.disabled = disabled;
  b.addEventListener('click', (event) => {
    // sonst löst die Leertaste im Spiel den Knopf erneut aus
    if (event.detail || b.closest('.hud')) b.blur();
    audio.play('click');
    onClick();
  });
  return b;
}

/** Bildschirm mit Kopfzeile (Zurück, Titel, Münzen) und scrollbarem Inhalt */
export function screen(
  title: string,
  back: (() => void) | null,
  coins: number | null,
  ...content: Child[]
): HTMLElement {
  return h(
    'main',
    'screen',
    h(
      'header',
      'bar',
      back ? button('‹ Back', back, 'small') : h('span'),
      h('h1', '', title),
      coins === null ? h('span') : h('span', 'coins', `🪙 ${coins}`),
    ),
    h('div', 'content', ...content),
  );
}

/** Kurze Bestätigung unten im Bild */
export function toast(text: string): void {
  document.querySelector('.toast')?.remove();
  const el = h('div', 'toast', text);
  el.setAttribute('role', 'status');
  document.body.append(el);
  setTimeout(() => el.remove(), 1200);
}

export const stars = (n: number, max = 3): HTMLElement =>
  h('span', 'stars', '★'.repeat(n), h('i', '', '★'.repeat(max - n)));
