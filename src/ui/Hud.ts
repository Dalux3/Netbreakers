import type { Input } from '../core/Input';
import { BALANCE } from '../data/balance';
import { ROLE_NAMES } from '../data/characters';
import type { Match } from '../sim/Match';
import { isFrontRow } from '../sim/Formation';
import { servePower } from '../sim/Serve';
import { button, h } from './dom';
import { touchControls } from './TouchControls';

/** Anzeige während des Matches: Punktestand, Spirit, Fähigkeiten, Aufschlagleiste, Hinweise */
export class Hud {
  readonly root: HTMLElement;
  private points: HTMLElement[];
  private sets: HTMLElement[];
  private serveDots: HTMLElement[];
  private spirit = h('i');
  private spiritBar = h('div', 'spirit', this.spirit, h('span', '', 'SPIRIT'));
  private role = h('div', 'role');
  private hintEl = h('div', 'hint');
  private bannerEl = h('div', 'banner');
  private powerFill = h('i');
  private power = h('div', 'power', h('b'), this.powerFill);
  private abilities: { btn: HTMLButtonElement; label: HTMLElement; cd: HTMLElement }[] = [];
  private bannerTimer = 0;

  constructor(m: Match, colors: [string, string], input: Input, onPause: () => void) {
    this.points = [h('strong', '', '0'), h('strong', '', '0')];
    this.sets = [h('em'), h('em')];
    this.serveDots = [h('u', '', '●'), h('u', '', '●')];
    const side = (i: 0 | 1): HTMLElement => {
      const name = h('span', '', m.teams[i].name);
      const el = h('div', 'team', name, this.sets[i], this.serveDots[i], this.points[i]);
      el.style.setProperty('--c', colors[i]);
      return el;
    };
    const bar = h('div', 'abilities');
    for (let slot = 0; slot < 4; slot++) {
      const def = m.abilities.def(0, slot);
      const label = h('span', '', def?.name ?? '—');
      const cd = h('b');
      const btn = h('button', 'ability', h('small', '', String(slot + 1)), label, cd);
      btn.type = 'button';
      btn.disabled = !def;
      if (def) btn.style.setProperty('--c', def.color);
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        input.useAbility(slot);
      });
      bar.append(btn);
      this.abilities.push({ btn, label, cd });
    }
    const pause = button('II', onPause, 'pause');
    this.root = h('div', 'hud', h('div', 'scoreboard', side(0), side(1)), pause, this.spiritBar, this.role, this.hintEl, this.bannerEl, this.power, bar, touchControls(input));
    if (!m.control.human) this.root.classList.add('spectate');
    if (!m.abilities.def(0, 3)) this.spiritBar.style.display = 'none';
  }

  update(m: Match, dt: number): void {
    for (const i of [0, 1] as const) {
      set(this.points[i]!, String(m.rules.points[i]));
      set(this.sets[i]!, m.rules.bestOf > 1 ? '▮'.repeat(m.rules.sets[i]) + '▯'.repeat(m.rules.setsNeeded - m.rules.sets[i]) : '');
      this.serveDots[i]!.style.visibility = m.rules.serving === i ? 'visible' : 'hidden';
    }
    const s = m.abilities.state[0];
    this.spirit.style.width = `${s.spirit}%`;
    this.spiritBar.classList.toggle('full', s.spirit >= 100);
    this.abilities.forEach((a, slot) => {
      const def = m.abilities.def(0, slot);
      if (!def) return;
      const ready = m.abilities.ready(0, slot);
      a.btn.classList.toggle('ready', ready);
      a.btn.classList.toggle('armed', s.armed[slot]!);
      a.btn.classList.toggle('now', ready && usableNow(m, def.trigger));
      set(a.cd, m.abilities.free ? '' : s.cooldown[slot] ? String(s.cooldown[slot]) : def.slot === 3 && s.spirit < 100 ? `${Math.floor(s.spirit)}%` : '');
    });
    if (m.control.human) {
      const p = m.player(m.control.playerId);
      const plan = m.brains[0].plan;
      const next = m.control.preview(m);
      const lane = p.y > 0 ? m.blockLean : p.moveX;
      const cue = next >= 0 && next !== p.id ? 'NEXT · ' + m.player(next).name
        : plan.kind === 'block' ? 'BLOCK ' + (lane < -0.35 ? '◀ LEFT' : lane > 0.35 ? 'RIGHT ▶' : '◆ CENTER')
        : plan.kind === 'attack' ? 'TAP · LOB   HOLD · SPIKE' : '';
      if (m.strictServe && m.phase === 'serve' && m.rules.serving === 0) set(this.role, 'SERVE · ' + Math.ceil((BALANCE.serve.autoTicks - m.phaseT)/60) + 's');
      else if (cue && m.phase === 'rally') set(this.role, '▼ ' + p.name + '   /   ' + cue);
      else set(this.role, `YOU: ${p.name} · ${ROLE_NAMES[p.role]}${isFrontRow(m, p) ? '' : ' · BACK ROW'}`);
    }
    const serving = m.phase === 'serve' && m.control.human && m.serverId === m.control.playerId;
    this.power.classList.toggle('on', serving);
    if (serving) {
      this.powerFill.style.width = `${servePower(m) * 100}%`;
      this.power.classList.toggle('sweet', Math.abs(servePower(m) - BALANCE.serve.sweet) < 0.07);
    }
    if (this.bannerTimer > 0 && (this.bannerTimer -= dt) <= 0) this.bannerEl.classList.remove('on');
  }

  hint(text: string): void {
    set(this.hintEl, text);
    this.hintEl.classList.toggle('on', !!text);
  }

  banner(text: string, cls = '', seconds = 1.7): void {
    this.bannerEl.textContent = text;
    this.bannerEl.className = `banner ${cls}`;
    void this.bannerEl.offsetWidth;
    this.bannerEl.classList.add('on');
    this.bannerTimer = seconds;
  }
}

function set(el: HTMLElement, text: string): void {
  if (el.textContent !== text) el.textContent = text;
}

/** Leuchtet, wenn die Fähigkeit gerade zur Situation passt */
function usableNow(m: Match, trigger: string): boolean {
  if (m.phase === 'serve') return m.rules.serving === 0 && (trigger === 'serve' || trigger === 'attack' || trigger === 'any');
  if (m.phase !== 'rally') return false;
  const own = m.touches.side === 0;
  const ours = m.lastShot?.team === 0;
  if (trigger === 'set') return own && ours && m.touches.count === 1;
  if (trigger === 'spike' || trigger === 'attack') return own && ours && m.touches.count >= 1;
  if (trigger === 'receive' || trigger === 'block') return !ours;
  return true;
}
