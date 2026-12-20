import { Duel } from './Duel';
import { learnedJump, practice, reps } from './Academy';
import { ability } from '../data/abilities';
import { PLAYERS, SIGNATURES } from '../data/players';
import { captainLook } from '../view/Portrait';
import { audio } from '../audio/AudioManager';
import { keyName } from '../core/Bindings';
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
import { ECONOMY, type Outcome } from './Economy';
import { commandsFrom } from './Controls';
import { helpFactor, kitsFor, sidesFor, type MatchConfig } from './Setup';
import { Bench } from './Bench';
import { bench, nameOf, trainees } from './Roster';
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
  onProgress?(): void;
  onPause(): void;
  onFinish(outcome: Outcome, bestRally: number, history: [number, number][]): void;
}

/** Ein laufendes Match: verbindet Simulation, Darstellung, HUD und Eingabe */
export class Session {
  readonly match: Match;
  readonly bench: Bench;
  readonly view: GameView;
  hud: Hud | null;
  private colors: [string, string];
  paused = false;
  replays = true;
  lesson = '';
  contestResult='';
  private duel?:Duel;
  readonly analysis={speed:0,lanes:[0,0,0,0,0,0],rally:0,passes:0,perfect:0};
  private tutorial: Tutorial | null = null;
  private bestRally = 0;
  private replayIn = -1;
  private finishIn = -1;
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
      sides, beach: config.kind === 'beach', bestOf: config.bestOf, target: config.target, cap: config.cap, human: opts.human && config.challenge!=="Coach",
      switchMode: s.settings.switchMode, seed: config.daily?.seed ?? opts.seed ?? (Math.random() * 1e9) | 0,
      firstServe: config.daily ? (config.daily.seed % 2 ? 1 : 0) : config.kind === 'tutorial' ? 0 : training ? 1 : Math.random() < 0.5 ? 0 : 1,
      // Einsteiger bekommen einen langsameren Ball
      pace: config.daily ? config.daily.pace : !opts.human ? 1 : config.kind === 'tutorial' ? BALANCE.ease.tutorialPace : Math.min(1.18, BALANCE.ease.pace[config.opponent.league - 1]! / Math.sqrt(factor)),
    });
    const m = this.match;
    const mode=config.challenge;
    if(mode==='Comeback') {m.rules.points=[10,20];m.teams[0].record.maxDeficit=10;}
    if(mode==='Local Duel') { this.duel=new Duel(); m.secondId=m.rules.serving?m.serverId:6; }
    if(mode==='Chaos') m.abilities.free=true;
    if(mode==='Player Career'){m.control.fixed=true;m.control.playerId=m.hero;}
    m.serveChallenge = opts.human && config.kind !== 'tutorial';
    m.jumpServe = mode==="Local Duel" || training || !!config.daily || learnedJump(s);
    if(config.opponent.boss && !m.beach){
      const {hair,hairColor,skin}=captainLook(config.opponent);
      Object.assign(m.player(7),{hair,hairColor,skin,name:config.opponent.captain.name});
    }
    this.bench = new Bench(s, m, opts.human && !config.draft && (config.kind === 'career' || config.kind === 'quick'));
    if(config.draft) this.bench.ids=[...config.draft];
    m.strictServe = config.bestOf === 5;
    m.assist = config.daily ? 1.5 : factor * BALANCE.ease.assist[config.opponent.league - 1]! * (s.settings.aimAssist ? 1.25 : 1);
    if (training) {
      m.practice = true;
      m.abilities.free = true;
      const credit = (id:string) => {
        if (!practice(s,id)) return;
        this.hooks?.onProgress?.();
        const name = id === 'jumpServe' ? 'Jump Serve' : ability(id).name;
        const unlocked=s.practice[id]===reps(id);
        this.hud?.banner(name + (unlocked ? ' UNLOCKED' : ' · ' + s.practice[id] + '/' + reps(id)), 'tip', 2);
        if(unlocked) this.lesson=name+' learned · '+(id==='jumpServe'?'Jump at half charge':'Loadout → Equip · Use before '+ability(id).trigger);
      };
      let serveSkill = '';
      m.events.on('serveReady', () => { serveSkill = ''; });
      m.events.on('ability', e => {
        if (e.team) return;
        if (ability(e.id).trigger === 'serve') serveSkill = e.id;
        else credit(e.id);
      });
      m.events.on('contact', e => {
        if (e.team || e.kind !== 'serve' || !m.isHuman(m.player(e.playerId))) return;
        if (!m.pred.landsIn || m.pred.landZ >= 0) return;
        if (m.player(e.playerId).y > .15) credit('jumpServe');
        if (serveSkill) credit(serveSkill);
      });
    }
    const kits = kitsFor(s, config);
    const ball = cosmetic(s.cosmetics.ball);
    this.view = new GameView(deps.renderer, m, deps.timeScale, { arena: config.arena,
      reserves: config.daily || m.beach ? [] : [...new Set([...trainees(s), ...bench(s)])].slice(0,4).map(nameOf),
      boss: !m.beach && opts.human && config.opponent.boss && !s.settings.calm && s.settings.cinematics !== 'off', kits, ball: { a: ball.a, b: ball.b }, outline: deps.outline, crowd: deps.crowd });
    this.view.director.calm = this.view.screen.calm = s.settings.calm;
    this.view.cinematics.mode = s.settings.calm || config.kind==='tutorial' ? 'off' : s.settings.cinematics;
    this.view.cinematics.teamAura = cosmetic(s.cosmetics.aura).a;
    this.colors = [kits[0].primary, kits[1].primary];
    this.hud = hooks ? new Hud(m, this.colors, deps.input, () => this.pause()) : null;
    this.view.setCamera(mode==='Local Duel'?'side':hooks ? s.settings.camera : 'menu');
    if (config.kind === 'tutorial') this.tutorial = new Tutorial(m, deps.timeScale, (text) => this.hud?.banner(text, 'good', 1.2));
    if (hooks) {
      audio.setMusic('match');
      if (this.view.entrance) { this.hud?.banner('BOSS · ' + config.opponent.name, 'hot', 2); this.view.arena.excite(1); audio.play('gong'); }
      if (config.tournament) this.hud?.banner(config.tournament.name+' · First to '+config.target,'tip',2);
      if (config.daily) {
        audio.play('bell');
        this.hud?.banner('DAILY · ' + Math.round(config.daily.pace * 100) + '% SPEED', 'hot');
      }
      audio.setCrowd(this.view.arena.def.crowd ? 0.25 + this.view.arena.def.crowd * 0.07 : 0.08);
    }
    m.events.on('substitution', e => {
      this.view.changePlayer(kits, e.playerId);
      this.hud?.banner(m.player(e.playerId).name + ' IN', 'good');
    });
    this.listen();
  }

  private listen(): void {
    const m = this.match;
    const attacks:{x:number;short:boolean}[]=[];
    m.events.on('contact',e=>{
      if(e.team) return;
      const stats=this.analysis;
      stats.passes++;
      if(e.quality==='perfect')stats.perfect++;
      stats.speed=Math.max(stats.speed,Math.round(e.speed*3.6));
      if(e.kind!=='spike')return;
      const x=m.pred.landX,z=m.pred.landZ;
      const lane=x<-1.5?0:x>1.5?2:1;
      stats.lanes[lane+(z>-4.5?3:0)]!++;
      attacks.push({x:lane-1,short:e.lob});
    });
    m.events.on('serveReady',()=>{
      if(!m.control.human || this.duel || m.practice || m.beach || this.tutorial || attacks.length<3)return;
      const recent=attacks.slice(-5);
      const bias=recent.reduce((n,a)=>n+a.x,0)/recent.length;
      m.defenseShift=Math.abs(bias)>=.6?bias*.82:0;
      m.shortCover=recent.filter(a=>a.short).length>recent.length/2 ? .95 : 0;
    });
    let rally = 0;
    let bonus = 0;
    const showBonus = (x:number,z:number) => {
      if (m.practice || this.config.kind === 'daily' || this.config.kind === 'training' || this.tutorial && this.deps.save.tutorialPaid) return;
      const rec = m.teams[0].record;
      const value = rec.aces*ECONOMY.ace + rec.perfects*ECONOMY.perfect + rec.abilityPoints*ECONOMY.abilityPoint;
      if (value <= bonus || !m.control.human) return;
      const at = this.view.projectFloor(x,z);
      this.hud?.earn(value,at.x,at.y);
      bonus = value;
    };
    let deficit = 0;
    let side = m.rules.courtSide;
    let previousServer=m.rules.serving;
    const signature=(id:number,kind:string)=>{
      const p=m.player(id);
      if(p.team || !this.hud) return;
      const recruit=PLAYERS.find(r=>r.name===p.name);
      const move=recruit && SIGNATURES[recruit.id];
      if(move && move[0]===kind){
        this.hud.banner(p.name+' · '+move[1],'hot');
        this.view.effects.shockwave(p.x,p.z,'#ffec8c',1.8,.4);
      }
    };
    m.events.on('block',e=>{
      if(e.quality==='perfect') signature(e.playerId,'block');
    });
    const drama = (label: string) => {
      this.hud?.banner(label, 'hot', 1);
      this.view.arena.excite(1);
      this.view.director.punch(0.15);
      audio.setMusic('tension');
      audio.swell(0.6);
    };
    m.events.on('contact', e => {
      if (!this.hooks) return;
      if (e.kind === 'serve' || (e.kind === 'spike' && !e.lob)) this.hud?.speed(e.speed,m.momentum.record);
      if (!e.team && e.quality === 'perfect') {
        showBonus(e.x,e.z);
        if(!e.lob) signature(e.playerId,e.kind);
      }
      audio.swell(Math.min(0.5, ++rally * 0.04));
      if (!m.practice && rally === BALANCE.tactics.rally) drama('LONG RALLY!');
    });
    m.events.on('serveReady', (e) => {
      this.replayIn = -1;
      this.bench.replaceExhausted();
      const tired = this.bench.ids.findIndex((id,slot) => this.bench.remaining(id) < 30 && this.bench.choices(slot).length > 0);
      if (tired >= 0) this.hud?.banner(m.player(tired).name + ' tired · Pause to swap', 'tip', 2);
      rally = 0;
      if (this.hooks) audio.swell(0);
      const r = m.rules;
      const tense = [0, 1].some((t) => r.isSetPoint(t as TeamId));
      if (this.hooks) audio.setMusic(tense && !m.practice ? 'tension' : 'match');
      this.hud?.rotation(e.team!==previousServer && !!m.rules.points.some(Boolean));
      previousServer=e.team;
      if (m.practice || !this.hooks) return;
      if (side !== r.courtSide) { side = r.courtSide; this.hud?.banner('CHANGE ENDS', 'good', 1); return; }
      if (r.isMatchPoint(0) || r.isMatchPoint(1)) drama('MATCH POINT!');
      else if (tense) drama('SET POINT!');
      else if (deficit >= 4 && r.points[0] >= r.points[1]) {
        deficit = 0;
        drama('COMEBACK!');
      }
      else if (m.control.human && e.team === 0 && r.points[0] + r.points[1] === 0) this.hud?.banner('YOUR SERVE');
    });
    m.events.on('point', (e) => {
      if (!e.team) showBonus(e.x,e.z);
      deficit = Math.max(deficit, m.rules.points[1] - m.rules.points[0]);
      if (this.hooks && Math.min(Math.abs(Math.abs(e.x)-4.5), Math.abs(Math.abs(e.z)-9)) < 0.2) {
        audio.swell(0.7);
        this.view.arena.excite(0.75);
      }
      this.bestRally = Math.max(this.bestRally, e.contacts);
      this.analysis.rally=this.bestRally;
      const label = { ace: 'ACE!', attack: 'POINT!', block: 'BLOCKED!', error: 'FAULT' }[e.reason];
      if(e.reason==='block') this.hud?.banner(e.team===0?'OUR BLOCK +1':'RIVAL BLOCK +1',e.team===0?'block won':'block lost',.6);
      else this.hud?.banner(e.detail ?? label, e.team === 0 ? 'good' : 'bad', 1.2);
      // Highlight-Wiederholung nach spektakulären Punkten
      const spectacular = this.view.perfectFinish || m.rules.winner !== null || e.ability || e.contacts > 10 || e.reason === 'block';
      if (this.hooks && this.replays && spectacular && !m.practice && !this.tutorial && m.phase === 'point') this.replayIn = 1;
      if (this.config.kind === 'training' && this.drillSide!==null) {
        m.rules.serving = this.drillSide;
        if (this.drillSide === 0) m.rules.serverIndex[0] = m.hero;
      }
    });
    this.hud?.root.addEventListener('pointerdown', () => {
      if (this.view.replaying) this.view.endReplay(this.deps.save.settings.camera);
    });
    m.events.on('setEnd', () => { deficit = 0; });
    m.events.on('setEnd', (e) => this.hud?.banner(e.team === 0 ? 'SET WON!' : 'SET LOST', e.team === 0 ? 'good' : 'bad', 2.6));
    m.events.on('matchEnd', e => {
      const rival = !m.beach && this.config.opponent.boss && e.winner===0 && this.view.cinematics.mode!=='off';
      this.finishIn=this.hooks ? rival ? 2.1 : .8 : .05;
      if (rival) {
        this.view.entrance=0;
        this.view.focus(7,2);
        this.hud?.banner(m.player(7).name+' · I was too slow…','rival',1.8);
      }
    });
  }

  step(): void {
    const m = this.match;
    if (this.paused || this.view.replaying || m.phase === 'over') return;
    let commands = this.tutorial?.update() ?? [];
    if (this.hooks) {
      const f = this.deps.input.poll();
      if (f.pausePressed) return this.pause();
      if (f.jumpPressed && !m.jumpServe && !m.practice && !this.tutorial && m.phase === 'serve' && m.rules.serving === 0)
        this.hud?.banner('Learn Jump Serve in Team → Gym', 'tip', 2);
      if (this.view.entrance) { if (f.actionPressed) this.view.entrance = 0; return; }
      commands = commands.concat(commandsFrom(m, this.view, this.deps.input, f, this.deps.save.settings));
    }
    if(this.duel) commands.push(...this.duel.commands(m));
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
      this.hud?.root.classList.add('replaying');
      this.hud?.banner('REPLAY   /   TAP TO SKIP', 'replay', 3);
      this.view.startReplay(() => {
        this.hud?.root.classList.remove('replaying');
        this.hud?.banner('', '', 0.01);
      });
    }
    if (this.finishIn > 0 && !this.view.replaying && (this.finishIn -= dt) <= 0) this.finish();
    this.hud?.update(this.match, dt);
    this.hud?.hint(this.tutorial ? this.tutorialHint() : this.lesson && this.match.phase!=='rally' ? this.lesson : this.match.practice && this.drillSide === 0 && this.match.phase === 'serve'
      ? 'Charge · jump halfway · release in gold' : '');
    this.view.render(this.paused ? 0 : dt, this.paused ? 1 : alpha);
  }

  private tutorialHint(): string {
    const input = this.deps.input;
    const label = (code: string) => keyName(input.bindings[code] ?? code);
    const keys = input.touch ? TEXTS.keys.touch : input.pad.active ? {action:'A', jump:'B', move:'Stick'} :
      { action: label('Space'), jump: label('ShiftLeft'), move: ['KeyW','KeyA','KeyS','KeyD'].map(label).join(' ') };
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
    const settings = this.deps.save.settings;
    if (settings.calm) this.view.cinematics.reset();
    this.view.director.calm = this.view.screen.calm = settings.calm;
    this.view.cinematics.mode = settings.calm || this.tutorial ? 'off' : settings.cinematics;
    this.view.setCamera(this.duel?"side":this.deps.save.settings.camera);
    this.match.control.mode = this.deps.save.settings.switchMode;
    document.getElementById('ui')!.replaceChildren(this.hud!.root);
  }

  setAbility(slot: number, id: string): void {
    const t = this.match.teams[0];
    t.loadout = { slots: t.loadout.slots.map((x, i) => (i === slot ? id : x)), levels: [3, 3, 3, 3] };
    this.hud = new Hud(this.match, this.colors, this.deps.input, () => this.pause());
  }

  contest(mode:'Targets'|'Serve speed'|'Rally record'|'Perfect sets'):void {
    if(this.config.kind!=='training') return;
    const s=this.deps.save,m=this.match;
    const serve=mode==='Targets'||mode==='Serve speed';
    let n=0,score=0,started=false;
    const update=()=>{
      const lane=['left','middle','right'][n%3];
      const goal=mode==='Targets'?'Serve '+lane:mode==='Serve speed'?'Fastest legal serve':mode==='Perfect sets'?'Perfect sets':'Keep rally alive';
      this.lesson=goal+' · '+n+'/10 · '+score+(mode==='Serve speed'?' km/h':'');
    };
    m.events.on('serveReady',()=>{if(n<10){started=true;update();}});
    m.events.on('contact',e=>{
      if(!started || e.team || !m.isHuman(m.player(e.playerId)))return;
      if(mode==='Perfect sets' && e.kind==='set' && e.quality==='perfect') score++;
      if(!serve || e.kind!=='serve' || !m.pred.landsIn || m.pred.landZ>=0)return;
      if(mode==='Serve speed')score=Math.max(score,Math.round(e.speed*3.6));
      else if((m.pred.landX< -1.5?0:m.pred.landX>1.5?2:1)===n%3)score++;
    });
    m.events.on('point',e=>{
      if(!started)return;
      if(mode==='Rally record')score=Math.max(score,e.contacts);
      n++;
      this.lesson=mode+' · '+score+' · '+n+'/10';
      if(n!==10)return;
      started=false;
      s.club.records[mode]=Math.max(score,s.club.records[mode]??0);
      this.hooks?.onProgress?.();
      this.contestResult=mode+' · '+score+' · Best '+s.club.records[mode];
      this.lesson=this.contestResult;
      this.pause();
    });
    this.drill(serve?0:1);
    update();
  }

  drill(side: TeamId): void {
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
    const outcome: Outcome = { won: m.rules.winner === 0, sets: [...m.rules.sets], points: [sum(0), sum(1)], stats: m.teams[0].record, league: this.config.opponent.league };
    this.hooks?.onFinish(outcome, this.bestRally, history);
    if (!this.hooks) this.finishIn = -1;
  }

  dispose(): void {
    this.duel?.dispose();
    this.view.dispose();
    this.deps.timeScale.clear();
    audio.setCrowd(0);
  }
}
