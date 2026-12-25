import { DURATION } from '../view/Replay';
import { button, h } from '../ui/dom';
import { Report } from './Report';
import { observeMatch } from './MatchAnalysis';
import { startContest, servingDrill, type ContestMode } from './Contest';
import { Duel } from './Duel';
import { learnedJump } from './Academy';
import { bindPractice } from './PracticeSession';
import { bindFeedback } from './MatchFeedback';
import { captainLook } from '../view/Portrait';
import { audio } from '../audio/AudioManager';
import { controlNames } from '../core/Bindings';
import type { Input } from '../core/Input';
import type { TimeScale } from '../core/TimeScale';
import { BALANCE } from '../data/balance';
import { cosmetic } from '../data/cosmetics';

import type { SaveData } from '../save/SaveManager';
import { Match } from '../sim/Match';
import type { Command } from '../sim/Commands';
import type { TeamId } from '../sim/Rules';
import { Hud } from '../ui/Hud';
import { GameView } from '../view/GameView';
import type { Renderer } from '../view/Renderer';
import type { Outcome } from './Economy';
import { commandsFrom } from './Controls';
import { helpFactor, kitsFor, sidesFor, type MatchConfig } from './Setup';
import { Bench } from './Bench';
import { bench, nameOf, trainees } from './Roster';
import { SmashAim } from './SmashAim';
import { TechniqueCoach } from './TechniqueCoach';
import { knows, practice } from './Academy';
import type { Technique } from '../data/techniques';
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
  /** Technik im Trainer abgeschlossen */
  onLearned?(): void;
  onProgress?(): void;
  onPause(): void;
  onFinish(outcome: Outcome, bestRally: number, history: [number, number][]): void;
}

/** Ein laufendes Match: verbindet Simulation, Darstellung, HUD und Eingabe */
export class Session {
  readonly match: Match;
  readonly bench: Bench;
  readonly report: Report;
  readonly view: GameView;
  hud: Hud | null;
  private colors: [string, string];
  paused = false;
  replays = true;
  lesson = '';
  contestResult = '';
  private duel?: Duel;
  readonly analysis = { speed: 0, lanes: [0, 0, 0, 0, 0, 0], rally: 0, passes: 0, perfect: 0 };
  private tutorial: Tutorial | null = null;
  private bestRally = 0;
  private replayIn = -1;
  private listeners = new AbortController();
  private deadTime = 0;
  private nextPoint() {
    if (this.match.guided || this.coach || this.paused) return;
    if (this.match.phase !== 'point' && this.match.phase !== 'setEnd') return;
    this.replayIn = -1;
    if (this.view.replaying) this.view.endReplay(this.deps.save.settings.camera);
    this.view.cinematics.reset();
    this.deps.timeScale.clear();
    this.view.focusTime = 0;
    this.match.phaseT = 999;
    this.deadTime = 0;
  }
  private finishIn = -1;
  private smash = new SmashAim();
  coach: TechniqueCoach | null = null;
  private learnedIn = -1;
  /** Geführter Technik-Trainer statt freiem Training */
  learn(tech: Technique): void {
    const s = this.deps.save;
    this.coach?.dispose();
    this.learnedIn = -1;
    this.lesson = '';
    this.coach = new TechniqueCoach(this.match, tech, this.smash, this.deps.timeScale, () => {
      practice(s, tech.id);
      this.hooks?.onProgress?.();
    });
  }
  private drillSide: TeamId | null = null;

  constructor(
    private deps: SessionDeps,
    readonly config: MatchConfig,
    private hooks: SessionHooks | null,
    opts: { human: boolean; seed?: number },
  ) {
    const s = deps.save;
    const sides = sidesFor(s, config);
    const training = config.kind === 'training';
    const factor = opts.human && (config.kind === 'career' || config.kind === 'quick') ? helpFactor(s) : 1;
    this.match = new Match({
      sides,
      beach: config.kind === 'beach',
      bestOf: config.bestOf,
      target: config.target,
      cap: config.cap,
      human: opts.human && config.challenge !== 'Coach' && config.fixture?.path !== 'Coach',
      switchMode: s.settings.switchMode,
      seed: config.daily?.seed ?? opts.seed ?? (Math.random() * 1e9) | 0,
      firstServe: config.daily
        ? config.daily.seed % 2
          ? 1
          : 0
        : config.kind === 'tutorial'
          ? 0
          : training
            ? 1
            : Math.random() < 0.5
              ? 0
              : 1,
      // Einsteiger bekommen einen langsameren Ball
      pace: config.daily
        ? config.daily.pace
        : !opts.human
          ? 1
          : config.kind === 'tutorial'
            ? BALANCE.ease.tutorialPace
            : Math.min(1.18, BALANCE.ease.pace[config.opponent.league - 1] / Math.sqrt(factor)),
    });
    const m = this.match;
    const mode = config.challenge;
    m.celebrate = s.club.records.celebrate || 0;
    if (
      opts.human &&
      !training &&
      !config.daily &&
      config.kind !== 'tutorial' &&
      mode !== 'Local Duel' &&
      !m.beach
    )
      m.plan = s.club.records.strategy || 0;
    if (mode === 'Legend Matches') {
      m.rules.points = [5 - (config.stage ?? 0), 6];
      m.teams[0].record.maxDeficit = 1 + (config.stage ?? 0);
    }
    if (mode === 'Local Co-op') {
      this.duel = new Duel(true);
      m.secondId = m.hero === 0 ? 3 : 0;
      m.control.fixed = true;
      m.control.playerId = m.hero;
    }
    if (m.beach && opts.human) m.breeze = [-0.5, 0.7, -1][config.stage ?? 0] ?? 0.5;
    if (mode === 'Comeback') {
      m.rules.points = [10, 20];
      m.teams[0].record.maxDeficit = 10;
    }
    if (mode === 'Local Duel') {
      this.duel = new Duel();
      m.secondId = m.rules.serving ? m.serverId : 6;
    }
    if (mode === 'Chaos') m.abilities.free = true;
    if (mode === 'Player Career' || config.fixture?.path === 'My Player') {
      m.control.fixed = true;
      m.control.playerId = m.hero;
    }
    m.serveChallenge = opts.human && config.kind !== 'tutorial';
    m.jumpServe = mode === 'Local Duel' || training || !!config.daily || learnedJump(s);
    if (config.opponent.boss && !m.beach && !config.awayDraft) {
      const { hair, hairColor, skin } = captainLook(config.opponent);
      Object.assign(m.player(7), { hair, hairColor, skin, name: config.opponent.captain.name });
    }
    m.floatServe = training || knows(s, 'floatServe');
    m.powerSmash = training || knows(s, 'powerSmash');
    this.bench = new Bench(
      s,
      m,
      opts.human &&
        !config.draft &&
        mode !== 'Local Duel' &&
        (config.kind === 'career' || config.kind === 'quick'),
    );
    this.report = new Report(m, () => this.bench.ids);
    if (config.draft) this.bench.ids = [...config.draft];
    m.strictServe = config.bestOf === 5;
    m.assist = config.daily
      ? 1.5
      : factor * BALANCE.ease.assist[config.opponent.league - 1] * (s.settings.aimAssist ? 1.25 : 1);
    if (training) bindPractice(this, s, () => this.hooks?.onProgress?.());
    const kits = kitsFor(s, config);
    const ball = cosmetic(s.cosmetics.ball);
    this.view = new GameView(deps.renderer, m, deps.timeScale, {
      arena: config.arena,
      beachStage: config.stage,
      reserves:
        config.daily || m.beach ? [] : [...new Set([...trainees(s), ...bench(s)])].slice(0, 4).map(nameOf),
      boss:
        !m.beach && opts.human && config.opponent.boss && !s.settings.calm && s.settings.cinematics !== 'off',
      kits,
      ball: { a: ball.a, b: ball.b },
      outline: deps.outline,
      crowd: deps.crowd,
    });
    this.view.director.calm = this.view.screen.calm = s.settings.calm;
    this.view.director.still = !s.settings.shake;
    this.view.cinematics.mode = s.settings.calm || config.kind === 'tutorial' ? 'off' : s.settings.cinematics;
    this.view.cinematics.teamAura = cosmetic(s.cosmetics.aura).a;
    this.colors = [kits[0].primary, kits[1].primary];
    this.hud = hooks ? new Hud(m, this.colors, deps.input, () => this.pause()) : null;
    this.view.setCamera(mode === 'Local Duel' ? 'side' : hooks ? s.settings.camera : 'menu');
    if (config.kind === 'tutorial' && hooks) this.tutorial = new Tutorial(m, deps.timeScale);
    if (hooks) {
      audio.setMusic('match');
      if (m.beach && m.breeze)
        this.hud?.banner(
          (['Sunset', 'Island', 'City'][config.stage ?? 0] ?? 'Beach') +
            ' · Wind ' +
            (m.breeze > 0 ? '→' : '←') +
            ' · Aim upwind',
          'tip',
          2,
        );
      if (mode === 'Local Co-op')
        this.hud?.banner(
          'Gold · ' + m.player(m.hero).name + '   /   Mint · ' + m.player(m.secondId).name,
          'tip',
          2,
        );
      if (this.view.entrance) {
        this.hud?.banner(
          m.player(m.hero).name + ' vs ' + config.opponent.captain.name + ' · Tap to skip',
          'hot',
          2,
        );
        this.view.arena.excite(1);
        audio.play('gong');
      }
      if (config.tournament)
        this.hud?.banner(config.tournament.name + ' · First to ' + config.target, 'tip', 2);
      if (config.daily) {
        audio.play('bell');
        this.hud?.banner('DAILY · ' + Math.round(config.daily.pace * 100) + '% SPEED', 'hot');
      }
      audio.setCrowd(this.view.arena.def.crowd ? 0.25 + this.view.arena.def.crowd * 0.07 : 0.08);
    }
    m.events.on('substitution', (e) => {
      this.view.changePlayer(kits, e.playerId);
      this.hud?.banner(m.player(e.playerId).name + ' IN', 'good');
    });
    if (this.tutorial && this.hud && !s.tutorialDone && !s.club.seen.includes('intro')) {
      s.club.seen.push('intro');
      hooks?.onProgress?.();
      this.view.intro = 0.001;
      const skip = () => {
        this.view.intro = 0;
        panel.remove();
        this.hud?.root.classList.remove('opening');
      };
      const panel = h('div', 'intro', h('h1', '', 'SPIKE AWAKENING'), button('Skip intro', skip));
      this.hud.root.classList.add('opening');
      this.hud.root.append(panel);
    }
    this.listen();
  }

  private listen(): void {
    const m = this.match;
    const { signal } = this.listeners;
    // Tab gewechselt: Match anhalten
    const away = () => {
      if (m.control.human) this.pause();
    };
    window.addEventListener('blur', away, { signal });
    document.addEventListener('visibilitychange', () => document.hidden && away(), { signal });
    m.events.on('contact', (e) => {
      if (!this.deps.save.settings.haptics || !m.isHuman(m.player(e.playerId))) return;
      try {
        navigator.vibrate?.(e.kind === 'spike' ? 35 : 15);
      } catch {
        /* Gerät ohne Vibration */
      }
    });
    m.events.on('contact', (e) => {
      if (!this.tutorial && !e.team && !e.lob && m.combo[0] === 3)
        this.hud?.banner('PERFECT COMBO · +10%', 'good', 1);
    });
    observeMatch(m, this.analysis, !!this.duel || !!this.tutorial);
    m.events.on('serveReady', () => {
      this.replayIn = -1;
      if (!this.config.draft) this.bench.replaceExhausted();
    });
    // Im Tutorial gibt es weder Punkte noch «ACE!», «FAULT» oder Rivalen-Einblendungen
    if (!this.tutorial) bindFeedback(this, this.deps.save, !!this.hooks);
    m.events.on('point', (e) => {
      this.deadTime = 0;
      this.bestRally = Math.max(this.bestRally, e.contacts);
      this.analysis.rally = this.bestRally;
      // Highlight-Wiederholung nach spektakulären Punkten
      const spectacular =
        this.view.perfectFinish ||
        m.rules.winner !== null ||
        e.ability ||
        e.contacts > 10 ||
        e.reason === 'block';
      if (this.hooks && this.replays && spectacular && !m.practice && !this.tutorial && m.phase === 'point')
        this.replayIn = 1;
      if (this.config.kind === 'training' && this.drillSide !== null) {
        m.rules.serving = this.drillSide;
        if (this.drillSide === 0) m.rules.serverIndex[0] = m.hero;
      }
    });
    this.deps.renderer.canvas.addEventListener('pointerdown', () => this.nextPoint(), {
      signal: this.listeners.signal,
    });
    this.hud?.root.addEventListener('pointerdown', (e) => {
      if (!(e.target instanceof Element && e.target.closest('.pause'))) this.nextPoint();
      if (this.view.replaying) this.view.endReplay(this.deps.save.settings.camera);
    });
    m.events.on('matchEnd', (e) => {
      const rival =
        !m.beach && this.config.opponent.boss && e.winner === 0 && this.view.cinematics.mode !== 'off';
      this.finishIn = this.hooks ? (rival ? 2.1 : 0.8) : 0.05;
      if (rival) {
        this.view.entrance = 0;
        this.view.focus(7, 2);
        this.hud?.banner(m.player(7).name + ' · I was too slow…', 'rival', 1.8);
      }
    });
  }

  step(): void {
    const m = this.match;
    if (this.paused || this.view.replaying || m.phase === 'over' || !this.hooks) return;
    if (this.view.intro) {
      const f = this.deps.input.poll();
      if (f.actionPressed || f.pausePressed)
        this.hud?.root.querySelector<HTMLButtonElement>('.intro button')?.click();
      return;
    }
    let commands: Command[] = [];
    if (this.hooks) {
      const raw = this.deps.input.poll();
      const f = this.coach ? this.coach.frame(raw) : raw;
      if (f.actionPressed) this.nextPoint();
      if (f.pausePressed) return this.pause();
      if (
        f.jumpPressed &&
        !m.jumpServe &&
        !m.practice &&
        !this.tutorial &&
        m.phase === 'serve' &&
        m.rules.serving === 0
      )
        this.hud?.banner('Learn Jump Serve in Team → Training → Gym', 'tip', 2);
      if (this.view.faceTime > 0) {
        if (f.actionPressed || f.jumpPressed) {
          this.view.faceTime = 0;
          this.view.director.release();
        }
        return;
      }
      if (this.view.entrance) {
        if (f.actionPressed) this.view.entrance = 0;
        return;
      }
      commands = commands.concat(
        commandsFrom(m, this.view, this.deps.input, f, this.deps.save.settings, this.smash),
      );
    }
    if (this.coach?.hold) return;
    if (this.duel) commands.push(...this.duel.commands(m));
    if (this.tutorial) {
      const { input, save } = this.deps;
      this.tutorial.autoRun = save.settings.controls === 'mouse' && !input.touch && !input.pad.active;
      commands = this.tutorial.update(commands, this.smash.aiming);
      if (this.tutorial.done && this.finishIn < 0) this.finishIn = 0.01;
      if (this.tutorial.hold) return this.view.capture();
    }
    // Im Sprung kurz Zeitlupe, damit Zielen und der zweite Schlag machbar sind
    if (this.smash.aiming && m.player(m.control.playerId).y > 0 && m.secondId < 0)
      this.deps.timeScale.set(
        'aim',
        { easy: 0.4, normal: 0.5, hard: 0.75 }[this.deps.save.settings.difficulty],
        0.1,
      );
    m.step(commands);
    this.view.capture();
  }

  render(dt: number, alpha: number): void {
    if (this.view.intro && !this.paused && (this.view.intro += dt) >= 8)
      this.hud?.root.querySelector<HTMLButtonElement>('.intro button')?.click();
    if (this.paused && this.deps.input.poll().pausePressed) this.resume();
    if (
      !this.paused &&
      (this.match.phase === 'point' || this.match.phase === 'setEnd') &&
      (this.deadTime += dt) >= 1.2 &&
      this.replayIn <= 0 &&
      !this.view.replaying
    )
      this.nextPoint();
    if (this.view.replaying) {
      const f = this.deps.input.poll();
      if (f.actionPressed || f.jumpPressed) this.view.endReplay(this.deps.save.settings.camera);
    }
    if (this.replayIn > 0 && !this.view.cinematics.busy && !this.paused && (this.replayIn -= dt) <= 0) {
      this.hud?.root.classList.add('replaying');
      this.hud?.banner('REPLAY   /   TAP TO SKIP', 'replay', DURATION);
      this.view.startReplay(() => {
        this.hud?.root.classList.remove('replaying');
        this.hud?.banner('', '', 0.01);
      });
    }
    if (this.finishIn > 0 && !this.view.replaying && (this.finishIn -= dt) <= 0) {
      this.finish();
      if (this.tutorial) return;
    }
    const r = this.match.rules;
    audio.focus(
      this.paused ||
        this.smash.aiming ||
        (this.match.phase === 'serve' && !this.match.practice && (r.isSetPoint(0) || r.isSetPoint(1))),
    );
    this.hud?.update(this.match, dt);
    this.hud?.tutorial(this.tutorialView());
    this.hud?.combo(this.coach?.view ?? null);
    if (this.coach?.done && !this.paused) {
      if (this.learnedIn < 0) {
        this.learnedIn = 2.6;
        audio.play('gong');
      } else if ((this.learnedIn -= dt) <= 0) return this.hooks?.onLearned?.();
    }
    this.hud?.hint(
      this.lesson && this.match.phase !== 'rally'
        ? this.lesson
        : this.match.practice && this.drillSide === 0 && this.match.phase === 'serve'
          ? 'Charge · jump halfway · release in gold'
          : '',
    );
    this.view.render(this.paused ? 0 : dt, this.paused ? 1 : alpha);
    const p = this.match.player(this.match.control.playerId);
    // Im Tutorial steht das Schild unter den Füssen, über dem Kopf würde es den Ball verdecken
    const height = this.match.guided ? -0.55 : p.y + 2.75;
    this.hud?.marker(this.match, this.view.projectFloor(p.x, p.z, height), dt);
  }

  private tutorialView() {
    const view = this.tutorial?.view;
    if (!view || this.tutorial?.done) return null;
    const { input, save } = this.deps;
    const keys = controlNames(input);
    const mouse = save.settings.controls === 'mouse' && !input.touch && !input.pad.active;
    const call = view.text.replace(/^TAP /, input.touch ? 'TAP ' : mouse ? '' : 'PRESS ');
    const aim = input.touch
      ? 'the stick'
      : input.pad.active
        ? 'the right stick'
        : mouse
          ? 'the mouse'
          : keys.move;
    const names = { ...keys, aim };
    return { ...view, text: call.replace(/\{(\w+)\}/g, (_, k: keyof typeof names) => names[k]) };
  }

  pause(): void {
    if (this.paused || !this.hooks || this.match.phase === 'over') return;
    this.paused = true;
    this.hooks.onPause();
  }

  resume(): void {
    this.paused = false;
    this.deps.input.poll();
    const settings = this.deps.save.settings;
    if (settings.calm) this.view.cinematics.reset();
    this.view.director.calm = this.view.screen.calm = settings.calm;
    this.view.director.still = !settings.shake;
    this.view.cinematics.mode = settings.calm || this.tutorial ? 'off' : settings.cinematics;
    this.view.setCamera(this.config.challenge === 'Local Duel' ? 'side' : this.deps.save.settings.camera);
    this.match.control.mode = this.deps.save.settings.switchMode;
    if (this.hud) document.getElementById('ui')?.replaceChildren(this.hud.root);
  }

  setAbility(slot: number, id: string): void {
    const t = this.match.teams[0];
    t.loadout = { slots: t.loadout.slots.map((x, i) => (i === slot ? id : x)), levels: [3, 3, 3, 3] };
    this.hud = new Hud(this.match, this.colors, this.deps.input, () => this.pause());
  }

  private stopContest?: () => void;
  contest(mode: ContestMode) {
    if (this.config.kind !== 'training') return;
    this.drill(servingDrill(mode) ? 0 : 1);
    this.stopContest = startContest(
      this.match,
      mode,
      this.deps.save.club.records,
      (text) => (this.lesson = text),
      (result) => {
        this.hooks?.onProgress?.();
        this.contestResult = result;
        this.pause();
      },
    );
  }

  drill(side: TeamId): void {
    this.coach?.dispose();
    this.coach = null;
    this.stopContest?.();
    this.stopContest = undefined;
    this.lesson = this.contestResult = '';
    this.drillSide = side;
    this.match.rules.serving = side;
    if (side === 0) this.match.rules.serverIndex[0] = this.match.hero;
    this.match.phase = 'point';
    this.match.phaseT = 999;
    this.resume();
  }

  private finish(): void {
    const m = this.match;
    const history = m.rules.history;
    const sum = (i: 0 | 1): number => history.reduce((a, s) => a + s[i], 0);
    const outcome: Outcome = {
      won: m.rules.winner === 0 || !!this.tutorial?.done,
      sets: [...m.rules.sets],
      points: [sum(0), sum(1)],
      stats: m.teams[0].record,
      league: this.config.opponent.league,
    };
    this.hooks?.onFinish(outcome, this.bestRally, history);
    if (!this.hooks) this.finishIn = -1;
  }

  dispose(): void {
    this.stopContest?.();
    this.coach?.dispose();
    this.listeners.abort();
    this.duel?.dispose();
    this.view.dispose();
    this.deps.timeScale.clear();
    audio.setCrowd(0);
    audio.focus(false);
  }
}
