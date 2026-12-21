import type { Input } from '../core/Input';
import { BALANCE } from '../data/balance';
import { instruction } from './Coach';
import { keyName } from '../core/Bindings';
import { ROLE_NAMES } from '../data/characters';
import type { Match } from '../sim/Match';
import { isFrontRow } from '../sim/Formation';
import { servePower, serveWindow } from '../sim/Serve';
import { button, h } from './dom';
import { touchControls } from './TouchControls';

/** Anzeige während des Matches: Punktestand, Spirit, Fähigkeiten, Aufschlagleiste, Hinweise */
export class Hud {
  readonly root: HTMLElement;
  private points: HTMLElement[];
  private rotated = false;
  private sets: HTMLElement[];
  private serveDots: HTMLElement[];
  private spirit = h('i');
  private spiritBar = h('div', 'spirit', this.spirit);
  private chain = h('div', 'chain');
  private velocity = h('div', 'velocity');
  private bonus = h('div', 'bonus');
  private spiritText = h('span', '', 'SPIRIT');
  private role = h('div', 'role');
  private hintEl = h('div', 'hint');
  private bannerEl = h('div', 'banner');
  private powerFill = h('i');
  private gold = h('b');
  private power = h('div', 'power', this.gold, this.powerFill);
  private abilities: { btn: HTMLButtonElement; label: HTMLElement; cd: HTMLElement }[] = [];
  private bannerTimer = 0;

  constructor(
    m: Match,
    colors: [string, string],
    private input: Input,
    onPause: () => void,
  ) {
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
      const btn = h(
        'button',
        'ability',
        h('small', '', keyName(input.bindings['Digit' + (slot + 1)] ?? String(slot + 1))),
        label,
        cd,
      );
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
    pause.setAttribute('aria-label', 'Pause');
    this.hintEl.setAttribute('role', 'status');
    this.root = h(
      'div',
      'hud',
      h('div', 'scoreboard', side(0), side(1)),
      pause,
      this.spiritBar,
      this.role,
      this.hintEl,
      this.bannerEl,
      this.power,
      bar,
      touchControls(input),
    );
    if (!m.control.human) this.root.classList.add('spectate');
    this.spiritBar.append(this.spiritText);
    this.root.append(this.chain, this.velocity, this.bonus);
  }

  rotation(changed: boolean): void {
    this.rotated = changed;
  }

  update(m: Match, dt: number): void {
    for (const i of [0, 1] as const) {
      set(this.points[i], String(m.rules.points[i]));
      set(
        this.sets[i],
        m.rules.bestOf > 1
          ? '▮'.repeat(m.rules.sets[i]) + '▯'.repeat(m.rules.setsNeeded - m.rules.sets[i])
          : '',
      );
      this.serveDots[i].style.visibility = m.rules.serving === i ? 'visible' : 'hidden';
    }
    const flow = m.momentum;
    const awake = Math.max(...flow.awake);
    this.root.classList.toggle('fire', flow.hot(0));
    this.root.classList.toggle('charged', flow.combo[0] >= 2);
    this.root.classList.toggle('awakened', awake > 0);
    set(
      this.spiritText,
      awake ? (flow.awake[0] ? '' : 'RIVAL ') + 'AWAKENING ' + Math.ceil(awake / 60) + 's' : 'SPIRIT',
    );
    const hot = flow.hot(0) ? 'ON FIRE  ' + flow.streak[0] : flow.hot(1) ? 'RIVAL ON FIRE' : '';
    set(this.chain, [hot, flow.combo[0] >= 2 ? 'PERFECT ×' + flow.combo[0] : ''].filter(Boolean).join(' · '));
    const s = m.abilities.state[0];
    this.spirit.style.width = `${flow.awake[0] ? (100 * flow.awake[0]) / BALANCE.momentum.awakeTicks : s.spirit}%`;
    this.spiritBar.classList.toggle('full', s.spirit >= 100);
    this.abilities.forEach((a, slot) => {
      const def = m.abilities.def(0, slot);
      if (!def) return;
      const ready = m.abilities.ready(0, slot);
      a.btn.classList.toggle('ready', ready);
      a.btn.classList.toggle('armed', s.armed[slot]);
      a.btn.classList.toggle('now', ready && usableNow(m, def.trigger));
      set(
        a.cd,
        m.abilities.free
          ? ''
          : s.cooldown[slot]
            ? String(s.cooldown[slot])
            : def.slot === 3 && s.spirit < 100
              ? `${Math.floor(s.spirit)}%`
              : '',
      );
    });
    if (m.control.human) {
      const p = m.player(m.control.playerId);
      const cue = instruction(m, this.input);
      this.role.classList.toggle('urgent', cue.endsWith('!'));
      if (m.phase === 'serve') {
        const server = m.player(m.serverId);
        const clock = m.strictServe ? ' · ' + Math.ceil((BALANCE.serve.autoTicks - m.phaseT) / 60) + 's' : '';
        const turn = m.beach
          ? server.team
            ? 'BEACH · RIVALS'
            : 'BEACH · OUR SERVE'
          : this.rotated
            ? server.team
              ? 'RIVALS ROTATE'
              : 'WE ROTATE'
            : server.team
              ? 'RIVAL SERVE'
              : 'OUR SERVE';
        set(this.role, (this.rotated ? turn : server.name) + ' · ' + cue + clock);
      } else if (cue && m.phase === 'rally') set(this.role, '▼ ' + p.name + '   /   ' + cue);
      else set(this.role, `YOU: ${p.name} · ${ROLE_NAMES[p.role]}${isFrontRow(m, p) ? '' : ' · BACK ROW'}`);
    }
    const serving =
      m.phase === 'serve' &&
      m.control.human &&
      (m.serverId === m.control.playerId || m.serverId === m.secondId);
    this.power.classList.toggle('on', serving);
    if (serving) {
      this.powerFill.style.width = `${servePower(m) * 100}%`;
      const width = serveWindow(m);
      this.gold.style.left = (BALANCE.serve.sweet - width) * 100 + '%';
      this.gold.style.width = width * 200 + '%';
      this.power.classList.toggle('sweet', Math.abs(servePower(m) - BALANCE.serve.sweet) <= width);
    }
    if (this.bannerTimer > 0 && (this.bannerTimer -= dt) <= 0) this.bannerEl.classList.remove('on');
  }

  speed(speed: number, record: boolean): void {
    set(this.velocity, (record ? 'NEW RECORD · ' : '') + Math.round(speed * 3.6) + ' km/h');
    this.velocity.getAnimations().forEach((a) => a.cancel());
    this.velocity.animate(
      [
        { opacity: 1, transform: 'translateY(12px)' },
        { opacity: 1, offset: 0.7 },
        { opacity: 0, transform: 'translateY(-12px)' },
      ],
      900,
    );
  }

  earn(value: number, x: number, y: number): void {
    if (!value) return;
    set(this.bonus, '+' + value + ' 🪙');
    if (document.body.classList.contains('calm')) return;
    const coin = h('b', 'fly-coin', '🪙');
    this.root.append(coin);
    const end = this.bonus.getBoundingClientRect();
    const flight = coin.animate(
      [
        { transform: 'translate(' + x + 'px,' + y + 'px) scale(1.7)' },
        { transform: 'translate(' + end.x + 'px,' + end.y + 'px) scale(0.7)' },
      ],
      { duration: 550, easing: 'ease-in' },
    );
    flight.onfinish = () => coin.remove();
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
    this.bannerTimer = ['tip', 'replay', 'rival'].includes(cls) ? seconds : Math.min(seconds, 0.6);
  }
}

function set(el: HTMLElement, text: string): void {
  if (el.textContent !== text) el.textContent = text;
}

/** Leuchtet, wenn die Fähigkeit gerade zur Situation passt */
function usableNow(m: Match, trigger: string): boolean {
  if (m.phase === 'serve')
    return m.rules.serving === 0 && (trigger === 'serve' || trigger === 'attack' || trigger === 'any');
  if (m.phase !== 'rally') return false;
  const own = m.touches.side === 0;
  const ours = m.lastShot?.team === 0;
  if (trigger === 'set') return own && ours && m.touches.count === 1;
  if (trigger === 'spike' || trigger === 'attack') return own && ours && m.touches.count >= 1;
  if (trigger === 'receive' || trigger === 'block') return !ours;
  return true;
}
