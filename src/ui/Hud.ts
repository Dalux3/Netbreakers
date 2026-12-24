import { portrait } from '../view/Portrait';
import type { TutorialView } from '../game/Tutorial';
import type { Look } from '../view/CharacterRig';
import type { Input } from '../core/Input';
import { BALANCE } from '../data/balance';
import { instruction } from './Coach';
import { controlNames, keyName } from '../core/Bindings';
import { ROLE_NAMES } from '../data/characters';
import type { Match } from '../sim/Match';
import { isFrontRow } from '../sim/Formation';
import { servePower, serveWindow } from '../sim/Serve';
import { button, h } from './dom';
import { touchControls } from './TouchControls';
import { comboRow } from './Combo';
import type { ComboView } from '../game/TechniqueCoach';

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
  private net = h('s', 'net', 'NET');
  private out = h('s', 'out', 'OUT');
  private gold = h('b');
  private power = h('div', 'power', this.net, this.out, this.gold, this.powerFill);
  private abilities: { btn: HTMLButtonElement; label: HTMLElement; cd: HTMLElement }[] = [];
  private bannerTimer = 0;
  private tag = h('div', 'control-tag');
  private lastId = -1;
  private nameTime = 0;
  private serves = 0;
  private cueTime = 0;
  private coachTitle = h('b');
  private coachText = h('p');
  private coach = h('div', 'coach-panel', this.coachTitle, this.coachText);
  private serveLabel = h('em', 'serve-label', 'SERVE');
  private serving = -1;
  private serveTime = 0;
  tutorial(view: TutorialView | null): void {
    this.root.classList.toggle('tutorial', !!view);
    this.coach.hidden = !view;
    if (!view) return;
    set(this.coachTitle, view.title);
    set(this.coachText, view.text);
    this.coach.classList.toggle('card', view.card);
    this.coach.classList.toggle('now', !!view.prompt);
    this.root.dataset.prompt = view.prompt ?? '';
  }
  private comboEl = h('div', 'combo-panel');
  private comboState = '';
  /** Tastenkombination des Technik-Trainers; der aktuelle Schritt leuchtet */
  combo(view: ComboView | null): void {
    const state = view ? JSON.stringify([view, this.input.touch, this.input.scheme]) : '';
    if (state === this.comboState) return;
    this.comboState = state;
    this.root.classList.toggle('technique', !!view);
    this.comboEl.classList.toggle('card', !!view?.card);
    const names = controlNames(this.input);
    const text = view?.text.replace(/\{(\w+)\}/g, (_, k: keyof typeof names) => names[k]) ?? '';
    this.comboEl.replaceChildren(
      ...(view ? [h('b', '', view.title), comboRow(view.keys, this.input), h('p', '', text)] : []),
    );
  }
  marker(m: Match, pos: { x: number; y: number }, dt: number) {
    const p = m.player(m.control.playerId);
    if (p.id !== this.lastId) {
      this.nameTime = 1;
      this.lastId = p.id;
    }
    this.nameTime -= dt;
    const icon =
      m.brains[0].plan.kind === 'block' && !m.guided
        ? '▦'
        : m.touches.side === 0 && m.touches.count === 2
          ? '✊'
          : m.touches.side === 0 && m.touches.count === 1
            ? '✋'
            : '🏐';
    const names = controlNames(this.input);
    if (m.guided) {
      // Tutorial: nur im richtigen Moment und mit der richtigen Taste
      const prompt = this.root.dataset.prompt;
      this.tag.hidden = !prompt;
      set(this.tag, prompt === 'jump' ? names.jump : names.action);
      this.place(pos);
      return;
    }
    this.tag.hidden = !m.control.human || m.phase !== 'rally';
    const key =
      this.input.touch || this.input.pad.active ? '' : ' ' + (icon === '▦' ? names.jump : names.action);
    set(this.tag, (this.nameTime > 0 ? p.name + ' ▼ ' : '') + icon + key);
    this.place(pos);
  }
  private place(pos: { x: number; y: number }) {
    this.tag.style.left = Math.max(60, Math.min(innerWidth - 60, pos.x)) + 'px';
    this.tag.style.top = Math.max(115, Math.min(innerHeight - 50, pos.y)) + 'px';
  }

  constructor(
    m: Match,
    colors: [string, string],
    private input: Input,
    onPause: () => void,
  ) {
    m.events.on('contact', (e) => {
      if (!e.team && e.kind === 'serve') this.serves++;
    });
    this.points = [h('strong', '', '0'), h('strong', '', '0')];
    this.sets = [h('em'), h('em')];
    this.serveDots = [h('u', '', '🏐'), h('u', '', '🏐')];
    const side = (i: 0 | 1): HTMLElement => {
      const name = h('span', '', m.teams[i].name);
      const el = h('div', 'team', name, this.sets[i], this.serveDots[i], this.points[i]);
      el.style.setProperty('--c', colors[i]);
      return el;
    };
    const bar = h('div', 'abilities');
    for (let slot = 0; slot < 4; slot++) {
      const def = m.abilities.def(0, slot);
      const short: Record<string, string> = {
        rollingDig: 'Dig',
        deadSerious: 'Split',
        thousandPalms: 'Palms',
        heavenlyAscent: 'Ascent',
        awakenedSpirit: 'Spirit',
        guardianAura: 'Aura',
        absoluteReceive: 'Save',
        phantomSpike: 'Ghost',
        thunderServe: 'Bolt',
      };
      const label = h('span', '', def ? (short[def.id] ?? def.name.split(' ')[0]) : '—');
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
      if (def) {
        btn.setAttribute('aria-label', def.name);
        btn.title = def.name;
        btn.dataset.icon = ['⚡', '✋', '◆', '★'][slot];
        btn.classList.toggle('ultimate', slot === 3);
      }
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
      this.coach,
      this.comboEl,
    );
    this.coach.hidden = true;
    this.coach.setAttribute('role', 'status');
    if (!m.control.human) this.root.classList.add('spectate');
    this.spiritBar.append(this.spiritText);
    this.root.append(this.tag, this.chain, this.velocity, this.bonus);
  }

  cutIn(look: Look, name: string) {
    const panel = h('div', 'tech-cut', portrait(look, 'grin', 'face'), h('b', '', name));
    this.root.querySelector('.tech-cut')?.remove();
    this.root.append(panel);
    setTimeout(() => panel.remove(), 1000);
  }
  impact(word: string) {
    const fx = h('div', 'hit-word', word);
    this.root.querySelector('.hit-word')?.remove();
    this.root.append(fx);
    setTimeout(() => fx.remove(), 360);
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
    if (this.serving !== m.rules.serving) {
      this.serving = m.rules.serving;
      this.serveTime = 1;
      this.serveDots[this.serving].after(this.serveLabel);
    }
    this.serveLabel.hidden = (this.serveTime -= dt) <= 0;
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
    set(
      this.chain,
      [
        m.rallyContacts >= 7 ? 'RALLY ×' + m.rallyContacts : hot,
        flow.combo[0] >= 2 ? 'PERFECT ×' + flow.combo[0] : '',
      ]
        .filter(Boolean)
        .join(' · '),
    );
    const s = m.abilities.state[0];
    this.spirit.style.width = `${flow.awake[0] ? (100 * flow.awake[0]) / BALANCE.momentum.awakeTicks : s.spirit}%`;
    this.spiritBar.classList.toggle('full', s.spirit >= 100);
    this.abilities.forEach((a, slot) => {
      const def = m.abilities.def(0, slot);
      if (!def) return;
      const ready = m.abilities.ready(0, slot);
      a.btn.style.setProperty(
        '--charge',
        (ready ? 1 : s.cooldown[slot] ? Math.max(0, 1 - s.cooldown[slot] / (def.cd + 1)) : s.spirit / 100) *
          360 +
          'deg',
      );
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
      this.cueTime -= dt;
      this.role.hidden = m.guided;
      this.root.classList.toggle('guided', m.guided);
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
      } else if (m.phase === 'rally') {
        if (this.cueTime <= 0 && cue && cue !== this.role.textContent) {
          set(this.role, cue);
          this.cueTime = 1.5;
        }
      } else set(this.role, `YOU: ${p.name} · ${ROLE_NAMES[p.role]}${isFrontRow(m, p) ? '' : ' · BACK ROW'}`);
    }
    const serving =
      m.phase === 'serve' &&
      m.control.human &&
      (m.serverId === m.control.playerId || m.serverId === m.secondId);
    this.power.classList.toggle('on', serving);
    this.power.classList.toggle('learning', this.serves < 3);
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
    // Erste Zeile gross, der Rest klein. Der Spielstand bleibt auf einer Zeile
    const [head, ...rest] = text.replace(/(\d+)–(\d+)/g, '$1\u2060–\u2060$2').split('\n');
    this.bannerEl.replaceChildren(head, ...rest.map((line) => h('small', '', line)));
    this.bannerEl.className = `banner ${cls}`;
    void this.bannerEl.offsetWidth;
    this.bannerEl.classList.add('on');
    this.bannerTimer = ['tip', 'replay', 'rival', 'point'].includes(cls) ? seconds : Math.min(seconds, 0.6);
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
