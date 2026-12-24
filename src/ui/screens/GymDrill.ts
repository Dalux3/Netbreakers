import { audio } from '../../audio/AudioManager';
import type { Exercise } from '../../game/Academy';
import { button, h } from '../dom';

/** Welche Übung zu welchem Wert gehört */
const KIND: Record<Exercise, 'lift' | 'react' | 'charge'> = {
  power: 'lift',
  jump: 'lift',
  stamina: 'lift',
  speed: 'react',
  reception: 'react',
  energy: 'react',
  serve: 'charge',
  setting: 'charge',
};
const HOW = {
  lift: 'Tap when the marker is in the gold zone',
  react: 'Tap the ball before it lands',
  charge: 'Hold the button. Let go in the gold zone',
};
const TOLERANCE = 0.115;

interface Round {
  body: HTMLElement;
  /** true = gelungen */
  play(result: (ok: boolean) => void): void;
  stop(): void;
}

function track(): { el: HTMLElement; pin: HTMLElement; zone: HTMLElement; aim(center: number): void } {
  const pin = h('i');
  const zone = h('b');
  return {
    el: h('div', 'rep-track', zone, pin),
    pin,
    zone,
    aim: (center) => (zone.style.left = (center - TOLERANCE) * 100 + '%'),
  };
}

/** Pendelnder Zeiger: im Goldbereich antippen */
function lift(): Round {
  const t = track();
  let frame = 0;
  let round = 0;
  const go = button('Lift', () => {}, 'primary big-hit');
  return {
    body: h('div', '', t.el, go),
    play(result) {
      const center = [0.56, 0.78, 0.43, 0.66][round++ % 4];
      const start = performance.now();
      let shown = 0;
      t.aim(center);
      const tick = (): void => {
        shown = 1 - Math.abs((((performance.now() - start) / 880) % 2) - 1);
        t.pin.style.left = shown * 100 + '%';
        frame = requestAnimationFrame(tick);
      };
      tick();
      go.onclick = () => {
        cancelAnimationFrame(frame);
        result(Math.abs(shown - center) <= TOLERANCE);
      };
    },
    stop: () => cancelAnimationFrame(frame),
  };
}

/** Halten lädt auf, im Goldbereich loslassen */
function charge(): Round {
  const t = track();
  let frame = 0;
  const go = button('Hold', () => {}, 'primary big-hit');
  return {
    body: h('div', 'charge', t.el, go),
    play(result) {
      const center = 0.5 + Math.random() * 0.34;
      t.aim(center);
      t.pin.style.left = '0%';
      let start = 0;
      let shown = 0;
      const tick = (): void => {
        shown = Math.min(1, (performance.now() - start) / 1100);
        t.pin.style.left = shown * 100 + '%';
        if (shown >= 1) return up();
        frame = requestAnimationFrame(tick);
      };
      const up = (): void => {
        if (!start) return;
        start = 0;
        cancelAnimationFrame(frame);
        result(Math.abs(shown - center) <= TOLERANCE);
      };
      const down = (): void => {
        if (start) return;
        start = performance.now();
        tick();
      };
      go.onpointerdown = (e) => {
        go.setPointerCapture(e.pointerId);
        down();
      };
      go.onpointerup = go.onpointercancel = up;
      go.onkeydown = (e) => {
        if (e.code !== 'Space' && e.code !== 'Enter') return;
        e.preventDefault();
        if (!e.repeat) down();
      };
      go.onkeyup = up;
    },
    stop: () => cancelAnimationFrame(frame),
  };
}

/** Bälle fallen: antippen, bevor sie landen */
function react(): Round {
  const field = h('div', 'react-field');
  let timer = 0;
  return {
    body: field,
    play(result) {
      const ball = button('🏐', () => done(true), 'react-ball');
      let open = true;
      const done = (ok: boolean): void => {
        if (!open) return;
        open = false;
        clearTimeout(timer);
        ball.remove();
        result(ok);
      };
      ball.style.left = 8 + Math.random() * 74 + '%';
      ball.style.top = 8 + Math.random() * 60 + '%';
      field.append(ball);
      ball.focus();
      timer = window.setTimeout(() => done(false), 1150);
    },
    stop: () => clearTimeout(timer),
  };
}

/**
 * Aktives Training. Höchstens ein Fehlversuch = perfekt (doppelter Gewinn).
 * finish bekommt das Ergebnis und liefert den Text für die Zusammenfassung.
 */
export function openDrill(key: Exercise, title: string, level: number, finish: (perfect: boolean) => string) {
  const kind = KIND[key];
  const total = kind === 'react' ? 6 : 3 + Math.floor(level / 5);
  const game = { lift, react, charge }[kind]();
  let hits = 0;
  let misses = 0;
  const status = h('p', 'drill-status', HOW[kind]);
  status.setAttribute('role', 'status');
  const pips = h('div', 'pips');
  const draw = (): void => {
    pips.replaceChildren(...Array.from({ length: total }, (_, i) => h('i', i < hits ? 'on' : '')));
  };
  const next = (): void => {
    if (!modal.open) return;
    game.play((ok) => {
      ok ? hits++ : misses++;
      audio.play(ok ? 'good' : 'whiff');
      draw();
      if (hits < total) {
        status.textContent = ok
          ? 'Good!'
          : misses > 1
            ? 'Missed. Keep going'
            : 'Missed. One more miss costs the bonus';
        setTimeout(next, kind === 'react' ? 320 : 380);
        return;
      }
      game.stop();
      const perfect = misses <= 1;
      audio.play(perfect ? 'perfect' : 'good');
      game.body.remove();
      status.textContent = (perfect ? 'Perfect session! ' : 'Done. ') + finish(perfect);
      close.focus();
    });
  };
  const close = button('Close', () => modal.close());
  const modal = h('dialog', 'gym-modal', h('h2', '', title), status, pips, game.body, h('div', 'row', close));
  modal.setAttribute('aria-label', title + ' drill');
  modal.onclose = () => {
    game.stop();
    modal.remove();
  };
  document.body.append(modal);
  modal.showModal();
  draw();
  next();
  game.body.querySelector('button')?.focus();
}
