import { audio } from '../audio/AudioManager';
import type { Input } from '../core/Input';
import type { TimeScale } from '../core/TimeScale';
import { BALANCE } from '../data/balance';
import { cosmetic } from '../data/cosmetics';
import { TEXTS } from '../data/texts';
import type { SaveData } from '../save/SaveManager';
import { Match } from '../sim/Match';
import type { TeamId } from '../sim/Rules';
import { Hud } from '../ui/Hud';
import { GameView } from '../view/GameView';
import type { Renderer } from '../view/Renderer';
import type { Outcome } from './Economy';
import { commandsFrom } from './Controls';
import { kitsFor, sidesFor, type MatchConfig } from './Setup';
import { Tutorial } from './Tutorial';

export interface SessionDeps {
  renderer: Renderer;
  input: Input;
  timeScale: TimeScale;
  save: SaveData;
  outline: boolean;
  crowd: number;
}

/** demo = Menü-Hintergrund oder automatisches Testmatch ohne Eingaben */
export interface SessionHooks {
  onPause(): void;
  onFinish(outcome: Outcome, bestRally: number, history: [number, number][]): void;
}

/** Ein laufendes Match: verbindet Simulation, Darstellung, HUD und Eingabe */
export class Session {
  readonly match: Match;
  readonly view: GameView;
  hud: Hud | null;
  private colors: [string, string];
  paused = false;
  replays = true;
  private tutorial: Tutorial | null = null;
  private bestRally = 0;
  private replayIn = -1;
  private finishIn = -1;
  private drillSide: TeamId = 1;

  constructor(
    private deps: SessionDeps,
    readonly config: MatchConfig,
    private hooks: SessionHooks | null,
    opts: { human: boolean; seed?: number },
  ) {
    const s = deps.save;
    const sides = sidesFor(s, config);
    const training = config.kind === 'training';
    this.match = new Match({
      sides, bestOf: config.bestOf, target: config.target, cap: config.cap, human: opts.human,
      switchMode: s.settings.switchMode, seed: opts.seed ?? (Math.random() * 1e9) | 0,
      firstServe: config.kind === 'tutorial' ? 0 : training ? 1 : Math.random() < 0.5 ? 0 : 1,
      // Einsteiger bekommen einen langsameren Ball
      pace: !opts.human ? 1 : config.kind === 'tutorial' ? BALANCE.ease.tutorialPace : BALANCE.ease.pace[config.opponent.league - 1]!,
    });
    const m = this.match;
    m.assist = BALANCE.ease.assist[config.opponent.league - 1]! * (s.settings.aimAssist ? 1.25 : 1);
    if (training) {
      m.practice = true;
      m.abilities.free = true;
    }
    const kits = kitsFor(s, config);
    const ball = cosmetic(s.cosmetics.ball);
    this.view = new GameView(deps.renderer, m, deps.timeScale, { arena: config.arena, kits, ball: { a: ball.a, b: ball.b }, outline: deps.outline, crowd: deps.crowd });
    this.view.cinematics.mode = s.settings.cinematics;
    this.view.cinematics.teamAura = cosmetic(s.cosmetics.aura).a;
    this.view.indicators.showAim = s.settings.aimAssist;
    this.colors = [kits[0].primary, kits[1].primary];
    this.hud = hooks ? new Hud(m, this.colors, deps.input, () => this.pause()) : null;
    this.view.setCamera(hooks ? s.settings.camera : 'menu');
    if (config.kind === 'tutorial') this.tutorial = new Tutorial(m, deps.timeScale, (text) => this.hud?.banner(text, 'good', 1.2));
    if (hooks) {
      audio.setMusic('match');
      audio.setCrowd(this.view.arena.def.crowd ? 0.25 + this.view.arena.def.crowd * 0.07 : 0.08);
    }
    this.listen();
  }

  private listen(): void {
    const m = this.match;
    let rally = 0;
    m.events.on('contact', () => this.hooks && audio.swell(Math.min(0.5, ++rally * 0.04)));
    m.events.on('serveReady', (e) => {
      rally = 0;
      if (this.hooks) audio.swell(0);
      const r = m.rules;
      const tense = [0, 1].some((t) => r.isSetPoint(t as TeamId));
      if (this.hooks) audio.setMusic(tense && !m.practice ? 'tension' : 'match');
      if (m.practice) return;
      if (r.isMatchPoint(0) || r.isMatchPoint(1)) this.hud?.banner('MATCH POINT!', 'hot');
      else if (tense) this.hud?.banner('SET POINT!', 'hot');
      else if (m.control.human && e.team === 0 && r.points[0] + r.points[1] === 0) this.hud?.banner('YOUR SERVE');
    });
    m.events.on('point', (e) => {
      this.bestRally = Math.max(this.bestRally, e.contacts);
      const label = { ace: 'ACE!', attack: 'POINT!', block: 'BLOCKED!', error: 'FAULT' }[e.reason];
      this.hud?.banner(e.detail ?? label, e.team === 0 ? 'good' : 'bad', 1.2);
      // Highlight-Wiederholung nach spektakulären Punkten
      const spectacular = e.ability || e.contacts > 10 || e.reason === 'block';
      if (this.hooks && this.replays && spectacular && !m.practice && !this.tutorial && m.phase === 'point') this.replayIn = 1;
      if (this.config.kind === 'training') m.rules.serving = this.drillSide;
    });
    m.events.on('setEnd', (e) => this.hud?.banner(e.team === 0 ? 'SET WON!' : 'SET LOST', e.team === 0 ? 'good' : 'bad', 2.6));
    m.events.on('matchEnd', () => (this.finishIn = this.hooks ? 0.8 : 0.05));
  }

  step(): void {
    const m = this.match;
    if (this.paused || this.view.replaying || m.phase === 'over') return;
    let commands = this.tutorial?.update() ?? [];
    if (this.hooks) {
      const f = this.deps.input.poll();
      if (f.pausePressed) return this.pause();
      commands = commands.concat(commandsFrom(m, this.view, this.deps.input, f, this.deps.save.settings));
    }
    m.step(commands);
    this.view.capture();
  }

  render(dt: number, alpha: number): void {
    if (this.paused && this.deps.input.poll().pausePressed) this.resume();
    if (this.view.replaying) {
      const f = this.deps.input.poll();
      if (f.actionPressed || f.jumpPressed) this.view.endReplay(this.deps.save.settings.camera);
    }
    if (this.replayIn > 0 && !this.view.cinematics.busy && !this.paused && (this.replayIn -= dt) <= 0) {
      this.hud?.banner('REPLAY — tap to skip', 'replay', 3);
      this.view.startReplay(() => this.hud?.banner('', '', 0.01));
    }
    if (this.finishIn > 0 && !this.view.replaying && (this.finishIn -= dt) <= 0) this.finish();
    this.hud?.update(this.match, dt);
    this.hud?.hint(this.tutorial ? this.tutorialHint() : '');
    this.view.render(this.paused ? 0 : dt, this.paused ? 1 : alpha);
  }

  private tutorialHint(): string {
    const keys = TEXTS.keys[this.deps.input.touch ? 'touch' : 'pc'];
    return this.tutorial!.hint.replace(/\{(\w+)\}/g, (_, k: keyof typeof keys) => keys[k]);
  }

  pause(): void {
    if (this.paused || !this.hooks || this.match.phase === 'over') return;
    this.paused = true;
    this.hooks.onPause();
  }

  resume(): void {
    this.paused = false;
    this.deps.input.poll();
    this.view.cinematics.mode = this.deps.save.settings.cinematics;
    this.view.indicators.showAim = this.deps.save.settings.aimAssist;
    this.view.setCamera(this.deps.save.settings.camera);
    this.match.control.mode = this.deps.save.settings.switchMode;
    document.getElementById('ui')!.replaceChildren(this.hud!.root);
  }

  setAbility(slot: number, id: string): void {
    const t = this.match.teams[0];
    t.loadout = { slots: t.loadout.slots.map((x, i) => (i === slot ? id : x)), levels: [3, 3, 3, 3] };
    this.hud = new Hud(this.match, this.colors, this.deps.input, () => this.pause());
  }

  drill(side: TeamId): void {
    this.drillSide = side;
    this.match.rules.serving = side;
    this.match.phase = 'point';
    this.match.phaseT = 999;
    this.resume();
  }

  private finish(): void {
    const m = this.match;
    const history = m.rules.history;
    const sum = (i: 0 | 1): number => history.reduce((a, s) => a + s[i], 0);
    const outcome: Outcome = { won: m.rules.winner === 0, sets: [...m.rules.sets], points: [sum(0), sum(1)], stats: m.teams[0].record, league: this.config.opponent.league };
    this.hooks?.onFinish(outcome, this.bestRally, history);
    if (!this.hooks) this.finishIn = -1;
  }

  dispose(): void {
    this.view.dispose();
    this.deps.timeScale.clear();
    audio.setCrowd(0);
  }
}
