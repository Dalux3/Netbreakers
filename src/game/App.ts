import { settleFixture } from './Season';
import { MenuNavigation } from '../ui/MenuNavigation';
import { required } from '../core/required';
import { audio } from '../audio/AudioManager';
import { Input } from '../core/Input';
import { Loop, SIM_DT } from '../core/Loop';
import { TimeScale } from '../core/TimeScale';

import { LEAGUES } from '../data/leagues';
import { TEAMS } from '../data/teams';
import { PlatformSDK } from '../platform/PlatformSDK';
import { SaveManager } from '../save/SaveManager';
import { careerScreen } from '../ui/screens/Career';
import { tutorialComplete } from '../ui/screens/FirstMatch';
import { pauseScreen } from '../ui/screens/InMatch';
import { mainMenu } from '../ui/screens/MainMenu';
import { advanceTournament } from './Championship';
import { ability } from '../data/abilities';
import { quickScreen } from '../ui/screens/QuickMatch';
import { resultsScreen } from '../ui/screens/Results';
import { settingsScreen } from '../ui/screens/Settings';
import { teamScreen } from '../ui/screens/Team';
import { technique } from '../data/techniques';
import { howToScreen } from '../ui/screens/HowTo';
import { detectQuality, Renderer, type Quality } from '../view/Renderer';
import { finishDaily } from './Daily';
import { matchGrowth } from './Roster';
import { applyResult, finishTutorial } from './Career';
import { QualityGovernor } from './QualityGovernor';
import { Session } from './Session';
import { careerConfig, formatFor, type MatchConfig } from './Setup';
import { nextOpponent } from './Unlocks';

export type ScreenName = 'menu' | 'career' | 'quick' | 'team' | 'shop' | 'help' | 'settings';

/** Navigation, Spielschleife und Lebenszyklus der Matches */
export class App {
  readonly save = new SaveManager();
  readonly input = new Input();
  readonly timeScale = new TimeScale();
  readonly renderer: Renderer;
  readonly loop: Loop;
  session: Session | null = null;
  private ui = required(document.getElementById('ui'), "document.getElementById('ui')");
  private inMatch = false;
  private readonly menus = new MenuNavigation();
  private governor: QualityGovernor;
  errors = 0;
  /** Sim-Schritte je Takt (nur Smoke-Test) */
  turbo = 1;
  private accTime = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new Renderer(canvas);
    this.input.attach(canvas, () => this.inMatch && !this.session?.paused && !this.loading);
    // Handy-Tasten nur, solange wirklich mit Touch gespielt wird
    this.input.onTouch = (on) => document.body.classList.toggle('touch', on);
    document.body.classList.toggle('touch', this.input.touch);
    this.governor = new QualityGovernor(this);
    this.loop = new Loop(
      () => {
        if (this.loading || !this.inMatch) return;
        this.accTime = 0;
        for (let i = 0; i < this.turbo; i++) this.session?.step();
      },
      (dt) => this.frame(dt),
      this.timeScale,
      (e) => this.recover(e),
    );
    document.addEventListener(
      'visibilitychange',
      () => document.hidden && this.inMatch && this.session?.pause(),
    );
  }

  private loading: HTMLElement | null = null;
  private warm(session: Session) {
    const panel = document.createElement('div');
    panel.className = 'warmup';
    panel.setAttribute('role', 'status');
    panel.textContent = this.save.data.settings.calm
      ? 'Preparing court…'
      : 'Preparing court · Flashing effects on · Pause → Settings to reduce motion';
    document.body.append(panel);
    this.loading = panel;
    const { gl, scene, camera } = this.renderer;
    requestAnimationFrame(() => {
      if (this.session !== session) return;
      void gl
        .compileAsync(scene, camera)
        .catch((e) => console.warn('Warm-up skipped', e))
        .then(() => {
          if (this.session !== session) return;
          try {
            session.view.render(0, 1);
          } finally {
            requestAnimationFrame(() => {
              panel.remove();
              if (this.loading === panel) this.loading = null;
            });
          }
        });
    });
  }

  start(): void {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) this.save.data.settings.calm = true;
    this.save.onReadOnly = () => {
      const alert = document.createElement('div');
      alert.className = 'save-warning';
      alert.setAttribute('role', 'alert');
      alert.textContent = 'Save protected · Progress will not be stored';
      document.body.append(alert);
    };
    if (this.save.readOnly) this.save.onReadOnly();
    this.applySettings();
    if (!this.save.data.tutorialDone) this.startTutorial();
    else this.go('menu');
    this.loop.start();
    PlatformSDK.loadingFinished();
  }

  private frame(dt: number): void {
    this.menus.poll(
      !this.loading && (!this.inMatch || !!this.session?.paused || this.session?.match.phase === 'over'),
    );
    if (this.loading) return;
    // Anteil seit dem letzten Sim-Schritt für flüssige Interpolation
    this.accTime += dt * this.timeScale.value;
    this.session?.render(dt, Math.min(1, this.accTime / SIM_DT));
    if (!this.session) return;
    this.governor.update(dt);
    // Menü-Hintergrund läuft endlos
    if (!this.inMatch && this.session.match.phase === 'over') this.backdrop(true);
  }

  quality(): Quality {
    const q = this.save.data.settings.quality;
    return q === 'auto' ? this.governor.level : q;
  }

  applySettings(): void {
    const s = this.save.data.settings;
    document.body.classList.toggle('calm', s.calm);
    document.body.classList.toggle('contrast', s.contrast);
    document.body.classList.toggle('lefty', s.lefty);
    document.body.classList.toggle('bigtext', s.bigText);
    this.input.bindings = s.keys;
    this.input.scheme = s.controls;
    audio.setVolumes(s.music, s.sfx, s.crowd);
    if (s.quality === 'auto' && !this.governor.touched) this.governor.level = detectQuality();
    if (this.renderer.quality !== this.quality() || !this.session) this.renderer.setQuality(this.quality());
    if (this.session) this.session.view.batch.outline.visible = this.quality() !== 'low';
  }

  show(el: HTMLElement): void {
    this.ui.replaceChildren(el);
  }

  go(name: ScreenName): void {
    if (this.inMatch) this.endSession();
    if (!this.session) this.backdrop();
    audio.setMusic('menu');
    const screens: Record<ScreenName, () => HTMLElement> = {
      menu: () => mainMenu(this),
      career: () => careerScreen(this),
      quick: () => quickScreen(this),
      team: () => teamScreen(this, 'roster'),
      shop: () => teamScreen(this, 'market'),
      help: () => howToScreen(this),
      settings: () => settingsScreen(this),
    };
    this.show(screens[name]());
  }

  private deps() {
    const q = this.quality();
    return {
      renderer: this.renderer,
      input: this.input,
      timeScale: this.timeScale,
      save: this.save.data,
      outline: q !== 'low',
      crowd: q === 'high' ? 1 : q === 'medium' ? 0.7 : 0.45,
    };
  }

  /** Eigenes Team spielt sich im Hintergrund des Menüs warm */
  private backdrop(restart = false): void {
    if (restart) this.endSession();
    const t = TEAMS[Math.max(0, nextOpponent(this.save.data) - 1)];
    this.session = new Session(
      this.deps(),
      { ...careerConfig(t), kind: 'quick', cap: 99, target: 25, bestOf: 1 },
      null,
      { human: false },
    );
    this.session.view.cinematics.mode = 'off';
  }

  private endSession(): void {
    this.loading?.remove();
    this.loading = null;
    this.turbo = 1;
    this.session?.dispose();
    this.session = null;
    this.inMatch = false;
    PlatformSDK.gameplayStop();
  }

  startMatch(config: MatchConfig, auto = false, seed?: number): Session {
    this.endSession();
    this.inMatch = true;
    const original = config;
    if (!auto) config = formatFor(original, this.save.data.settings.format);
    const session: Session = new Session(
      this.deps(),
      config,
      {
        onProgress: () => this.save.save(),
        onLearned: () => {
          this.go('team');
          this.show(teamScreen(this, 'techniques'));
        },
        onPause: () => this.show(pauseScreen(this, session)),
        onFinish: (outcome, bestRally, history) => {
          // automatische Testmatches verändern keinen Spielstand
          if (auto) return;
          if (config.challenge) {
            const s = this.save.data,
              key = config.challenge;
            const achieved = (config.stage ?? 0) + Number(outcome.won);
            const old = s.club.records[key] ?? 0;
            const prize = achieved > old && !['Local Duel', 'Coach'].includes(key) ? 60 : 0;
            s.club.records[key] = Math.max(old, achieved);
            s.coins += prize;
            this.save.save();
            audio.setMusic('menu');
            this.show(
              resultsScreen(
                this,
                original,
                outcome,
                {
                  coins: prize,
                  stars: 0,
                  training: [],
                  achievements: [],
                  unlocks: prize ? ['New best · ' + key] : [],
                },
                history,
              ),
            );
            return;
          }
          if (!config.daily && config.kind !== 'tutorial') session.report.save(this.save.data);
          const settled =
            config.fixture && settleFixture(this.save.data, config, history, session.report.credits);
          const reward = config.daily
            ? finishDaily(this.save.data, config.daily.day, outcome)
            : config.kind === 'tutorial'
              ? finishTutorial(this.save.data, outcome, bestRally)
              : applyResult(
                  this.save.data,
                  config.kind === 'career' ? config.opponent.id : null,
                  outcome,
                  bestRally,
                );
          if (settled && config.fixture && config.fixture.round === 4) {
            const bonus = this.save.data.club.records['bonus/' + config.fixture.n] || 0;
            reward.coins += bonus;
            reward.unlocks.push(
              'League finish · #' +
                this.save.data.club.records['rank/' + config.fixture.n] +
                (bonus ? ' · +' + bonus + ' coins' : ''),
            );
          }
          if (['career', 'quick', 'beach'].includes(config.kind)) {
            const s = this.save.data;
            reward.training.unshift(
              ...matchGrowth(s, session.bench.played, outcome.won, (id) => session.bench.lowest(id)),
            );
            const rival = (s.club.rivals[config.opponent.id] ??= [0, 0]);
            rival[outcome.won ? 0 : 1]++;
            s.club.history.unshift(
              (outcome.won ? 'W' : 'L') +
                ' · ' +
                config.opponent.name +
                ' · ' +
                history.map((line) => line.join('–')).join(' / '),
            );
            s.club.history.length = Math.min(20, s.club.history.length);
            const week = String(Math.floor((Date.now() + 3 * 86400000) / 604800000));
            if (week !== s.club.weekly) {
              s.club.weekly = week;
              s.club.weekWins = 0;
              s.club.claimed = false;
            }
            if (outcome.won) s.club.weekWins++;
            const bonus = (s.club.facilities.stadium ?? 0) * 10;
            s.coins += bonus;
            reward.coins += bonus;
            s.totals.coinsEarned += bonus;
          }
          if (outcome.won && config.tournament) advanceTournament(this.save.data, config, reward);
          this.save.save();
          audio.setMusic('menu');
          if (outcome.won) PlatformSDK.happytime();
          if (config.kind === 'tutorial') {
            this.go('menu');
            this.show(tutorialComplete(this));
          } else this.show(resultsScreen(this, original, outcome, reward, history));
        },
      },
      { human: !auto, seed },
    );
    this.session = session;
    this.warm(session);
    if (session.hud) this.ui.replaceChildren(session.hud.root);
    PlatformSDK.gameplayStart();
    return session;
  }

  /** §15.1: erster Start ohne Menü direkt ins Match */
  startTutorial(): void {
    this.startMatch({
      kind: 'tutorial',
      opponent: TEAMS[0],
      bestOf: 1,
      target: 1,
      cap: 1,
      arena: LEAGUES[0].arena,
    });
  }

  startTraining(skill?: string): void {
    const session = this.startMatch({
      kind: 'training',
      opponent: TEAMS[0],
      bestOf: 1,
      target: 99,
      cap: 99,
      arena: 'gym',
    });
    const slots = ['powerSpike', 'quickSet', 'rollingDig', 'deadSerious'];
    slots.forEach((id, i) => session.setAbility(i, session.match.teams[0].loadout.slots[i] ?? id));
    if (session.hud) this.ui.replaceChildren(session.hud.root);
    const tech = technique(skill ?? '');
    if (tech) session.learn(tech);
    else if (skill) {
      const d = ability(skill);
      session.setAbility(d.slot, skill);
      session.drill(d.trigger === 'serve' ? 0 : 1);
      session.lesson = 'Tap ' + d.name + ' before ' + d.trigger + ' · ' + d.desc;
      session.hud?.banner('Arm ' + d.name + ' · ' + d.trigger, 'tip', 4);
    } else session.hud?.banner('Pause for drills and abilities', 'tip', 3.5);
  }

  quitMatch(): void {
    if (this.session?.config.kind === 'tutorial') {
      this.save.data.tutorialDone = true;
      this.save.save();
    }
    this.go('menu');
  }

  /** Fehler dürfen das Spiel nie einfrieren */
  recover(e: unknown): void {
    console.warn('[Spike] error recovered', e);
    if (++this.errors === 5 && this.session) {
      try {
        this.endSession();
        this.go('menu');
      } catch (again) {
        console.warn('[Spike] menu recovery failed', again);
      }
      this.errors = 0;
    }
  }
}
