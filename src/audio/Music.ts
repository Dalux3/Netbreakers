import { BARS, MATCH_SONGS, MENU_SONG, parseLead, type Chord, type Song } from '../data/songs';
import { drumKit, roomImpulse, type Drum } from './Kit';
import type { Synth } from './Synth';

export type MusicMode = 'off' | 'menu' | 'match' | 'tension';

const STEPS = BARS * 16;
/** Vorausplanung in Sekunden: überbrückt kurze Ruckler der Darstellung */
const AHEAD = 0.3;
const OPEN = 19000;
const MUFFLED = 620;

const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);
const human = (amount: number): number => 1 - Math.random() * amount;

/** Ein laufendes Stück mit eigener Lautstärke, damit Wechsel überblenden */
interface Deck {
  song: Song;
  out: GainNode;
  drums: GainNode;
  /** Bass und Flächen, werden von der Kick heruntergezogen */
  pump: GainNode;
  echo: DelayNode;
  leads: Record<string, Map<number, { midi: number; len: number }>>;
}

/** Spielt die Stücke aus data/songs.ts. «tension» verdichtet dasselbe Stück, statt es neu zu starten. */
export class Music {
  mode: MusicMode = 'off';
  fire = false;
  private step = 0;
  private next = 0;
  private tense = false;
  private muffled = false;
  private pick = Math.floor(Math.random() * MATCH_SONGS.length);
  private deck: Deck | null = null;
  private ctx: BaseAudioContext;
  private kit: Record<Drum, AudioBuffer>;
  private tone: BiquadFilterNode;
  private room: GainNode;

  constructor(synth: Synth, bus: GainNode) {
    const ctx = (this.ctx = synth.ctx);
    this.kit = drumKit(ctx);
    this.tone = ctx.createBiquadFilter();
    this.tone.frequency.value = OPEN;
    this.tone.connect(bus);
    this.room = ctx.createGain();
    const reverb = ctx.createConvolver();
    reverb.buffer = roomImpulse(ctx);
    this.room.connect(reverb).connect(this.tone);
    setInterval(() => {
      if (ctx.state === 'running') this.fill(ctx.currentTime + AHEAD);
    }, 60);
  }

  play(mode: MusicMode): void {
    if (mode === this.mode) return;
    const same = this.mode !== 'off' && mode !== 'off' && (mode === 'menu') === (this.mode === 'menu');
    this.mode = mode;
    if (same) return;
    this.fadeOut();
    if (mode === 'off') return;
    if (mode !== 'menu') this.pick = (this.pick + 1) % MATCH_SONGS.length;
    this.start(mode === 'menu' ? MENU_SONG : MATCH_SONGS[this.pick]);
  }

  /** Dumpf beim Zielen, bei der Pause und vor dem Satzball-Aufschlag. Danach reisst die Musik auf. */
  focus(on: boolean): void {
    if (on === this.muffled) return;
    this.muffled = on;
    const f = this.tone.frequency;
    f.cancelScheduledValues(this.ctx.currentTime);
    f.setTargetAtTime(on ? MUFFLED : OPEN, this.ctx.currentTime, on ? 0.09 : 0.04);
  }

  /** Plant alle Schritte bis zum Zeitpunkt «until» */
  fill(until: number): void {
    if (this.mode === 'off' || !this.deck) return;
    if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime + 0.05;
    while (this.next < until) {
      const { song } = this.deck;
      const len = 60 / song.bpm / 4;
      this.playStep(this.deck, this.next + (this.step % 2) * song.swing * len, len);
      this.step++;
      this.next += len;
      // Nach zwei Durchläufen folgt im Match das andere Stück
      if (this.mode !== 'menu' && this.step >= song.form.length * STEPS * 2) {
        this.pick = (this.pick + 1) % MATCH_SONGS.length;
        const at = this.next;
        this.fadeOut();
        this.start(MATCH_SONGS[this.pick]);
        this.next = at;
      }
    }
  }

  private start(song: Song): void {
    const { ctx } = this;
    const out = ctx.createGain();
    out.connect(this.tone);
    const drums = ctx.createGain();
    drums.connect(out);
    const pump = ctx.createGain();
    pump.connect(out);
    const echo = ctx.createDelay(1);
    echo.delayTime.value = (60 / song.bpm) * 0.75;
    const back = ctx.createGain();
    back.gain.value = 0.34;
    const dark = ctx.createBiquadFilter();
    dark.frequency.value = 2300;
    echo.connect(dark).connect(back).connect(echo);
    dark.connect(out);
    const leads: Deck['leads'] = {};
    for (const [id, part] of Object.entries(song.parts))
      leads[id] = new Map(parseLead(part.lead).map((n) => [n.step, n]));
    this.deck = { song, out, drums, pump, echo, leads };
    this.step = 0;
    this.tense = false;
    this.next = ctx.currentTime + 0.12;
  }

  private fadeOut(): void {
    const old = this.deck;
    if (!old) return;
    this.deck = null;
    old.out.gain.setTargetAtTime(0, this.ctx.currentTime, 0.22);
    setTimeout(() => old.out.disconnect(), 2500);
  }

  private playStep(deck: Deck, at: number, len: number): void {
    const { song } = deck;
    const i = this.step % STEPS;
    const beat = i % 16;
    const index = Math.floor(this.step / STEPS);
    const section = song.form[index % song.form.length];
    const following = song.form[(index + 1) % song.form.length];
    // Verdichtung nur auf der Eins, damit sie musikalisch einsetzt
    if (beat === 0) {
      const want = this.mode === 'tension';
      if (want && !this.tense) this.hit(deck, 'crash', at, 0.3);
      this.tense = want;
    }
    const has = (layer: string): boolean =>
      section.layers.includes(layer) || (this.tense && 'khba'.includes(layer));
    const { chord, start } = this.chordAt(song, section.part, i);
    const drop = !section.layers.includes('k') && following.layers.includes('k');
    if (i === 0 && this.step && section.layers.includes('k')) this.hit(deck, 'crash', at, 0.26);
    if (drop && i === STEPS - 16) this.riser(deck, at, len * 16);

    const fill = i >= STEPS - 6 && has('k');
    if (has('k')) this.drumStep(deck, at, fill);
    else if (drop && i >= STEPS - 8) this.hit(deck, 'snare', at, 0.1 + (i - STEPS + 8) * 0.045);
    if (has('h') && !fill) this.hatStep(deck, at);
    if (has('b')) this.bassStep(deck, chord, at, len);
    if (start && has('p')) this.chord(deck, chord, at, chord[2] * 16 * len);
    const pluck = has('a') ? song.arp[beat % song.arp.length] : '.';
    if (pluck !== '.')
      this.pluck(deck, chord[1][Number(pluck)] + 12, at, (this.tense ? 0.15 : 0.11) * human(0.3), beat);
    const note = has('m') ? deck.leads[section.part].get(i) : undefined;
    if (note) this.lead(deck, note.midi, at, note.len * len);
  }

  private chordAt(song: Song, part: string, step: number): { chord: Chord; start: boolean } {
    let from = 0;
    for (const chord of song.parts[part].chords) {
      if (step < from + chord[2] * 16) return { chord, start: step === from };
      from += chord[2] * 16;
    }
    throw new Error('Akkorde kürzer als acht Takte');
  }

  private hit(deck: Deck, drum: Drum, at: number, gain: number, rate = 1, pan = 0): void {
    const s = this.ctx.createBufferSource();
    s.buffer = this.kit[drum];
    s.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    const p = this.ctx.createStereoPanner();
    p.pan.value = pan;
    s.connect(g).connect(p).connect(deck.drums);
    if (drum === 'snare' || drum === 'rim' || drum === 'crash') {
      this.free(s, p, this.send(p, this.room, 0.16));
    } else this.free(s, p);
    s.start(at);
  }

  private drumStep(deck: Deck, at: number, fill: boolean): void {
    const { song } = deck;
    const soft = song.keys === 'rhodes' ? 0.72 : 1;
    const level = (c: string): number => (c === 'X' ? 1 : c === 'x' ? 0.8 : c === 'g' ? 0.2 : 0);
    const kick = level(song.kick[this.step % song.kick.length]);
    if (kick) {
      this.hit(deck, 'kick', at, 0.66 * kick * soft);
      const g = deck.pump.gain;
      g.setTargetAtTime(1 - song.pump * kick, at, 0.006);
      g.setTargetAtTime(1, at + 0.05, 0.075);
    }
    const snare = fill
      ? [0.25, 0, 0.4, 0.3, 0.6, 0.75][(this.step % STEPS) - STEPS + 6]
      : level(song.snare[this.step % song.snare.length]);
    if (snare) this.hit(deck, 'snare', at, 0.5 * snare * soft * human(0.1), soft < 1 ? 0.88 : 1.04);
    if (soft < 1 && this.step % 16 === 10) this.hit(deck, 'rim', at, 0.12, 1, -0.3);
    // Rally in Fahrt: Trommeln zwischen den Schlägen
    if (this.fire && this.mode !== 'menu' && [3, 6, 11, 14].includes(this.step % 16))
      this.hit(deck, 'kick', at, 0.34, this.step % 16 > 8 ? 1.9 : 2.4, this.step % 16 > 8 ? 0.35 : -0.35);
  }

  private hatStep(deck: Deck, at: number): void {
    const { song } = deck;
    const c = song.hat[this.step % song.hat.length];
    const soft = song.keys === 'rhodes' ? 0.6 : 1;
    if (c !== '.') this.hit(deck, 'hat', at, (c === 'x' ? 0.17 : 0.07) * soft * human(0.35), 1, 0.22);
    else if (this.tense) this.hit(deck, 'hat', at, 0.06, 1.1, -0.25);
    if (song.open[this.step % song.open.length] === 'x' && (this.tense || song.keys === 'pad'))
      this.hit(deck, 'open', at, this.tense ? 0.1 : 0.055, 1, -0.18);
  }

  /** Lautstärkeverlauf ohne Knacken: Anstieg, Halten, Ausklang */
  private shape(gain: number, at: number, attack: number, hold: number, release: number): GainNode {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + attack);
    g.gain.setTargetAtTime(gain * 0.72, at + attack, 0.25);
    g.gain.setTargetAtTime(0, at + Math.max(attack, hold), release / 4);
    return g;
  }

  /** Verklungene Töne sofort abhängen, sonst rechnen sie bis zur Speicherbereinigung weiter */
  private free(source: AudioScheduledSourceNode, ...nodes: AudioNode[]): void {
    source.onended = () => nodes.forEach((n) => n.disconnect());
  }

  private osc(type: OscillatorType, freq: number, at: number, end: number, detune = 0): OscillatorNode {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = detune;
    o.start(at);
    o.stop(end);
    return o;
  }

  private lowpass(freq: number, q = 0.7): BiquadFilterNode {
    const f = this.ctx.createBiquadFilter();
    // Blockweise statt pro Sample rechnen: spart viel Rechenzeit, Unterschied nicht hörbar
    f.frequency.automationRate = 'k-rate';
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  }

  private send(from: AudioNode, to: AudioNode, amount: number): GainNode {
    const g = this.ctx.createGain();
    g.gain.value = amount;
    from.connect(g).connect(to);
    return g;
  }

  private bassStep(deck: Deck, chord: Chord, at: number, len: number): void {
    const { bass, keys } = deck.song;
    const n = this.step % bass.length;
    const c = bass[n];
    if (c === '.' || c === '-') return;
    let hold = 1;
    while (bass[n + hold] === '-') hold++;
    // Akkord wechselt mitten im Takt: Ton auf den Grundton zurückholen
    const freq = hz(chord[0] + (chord[2] < 1 && c === '7' ? 0 : parseInt(c, 16)));
    const dur = hold * len * 0.94;
    const end = at + dur + 0.12;
    const out = this.shape(1, at, 0.006, dur, 0.09);
    out.connect(deck.pump);
    const sub = this.ctx.createGain();
    sub.gain.value = keys === 'rhodes' ? 0.27 : 0.23;
    const low = this.osc('sine', freq, at, end);
    low.connect(sub).connect(out);
    this.free(low, out);
    const grit = this.ctx.createGain();
    grit.gain.value = keys === 'rhodes' ? 0.2 : this.tense ? 0.24 : 0.17;
    const f = this.lowpass(this.tense ? 1500 : 760, 2.2);
    f.frequency.setTargetAtTime(this.tense ? 520 : 260, at + 0.01, 0.09);
    // Oktave darüber macht den Bass auch auf Handy-Lautsprechern hörbar
    if (keys === 'rhodes') this.osc('triangle', freq * 2, at, end).connect(f);
    else for (const cents of [-9, 9]) this.osc('sawtooth', freq * 2, at, end, cents).connect(f);
    f.connect(grit).connect(out);
  }

  private chord(deck: Deck, chord: Chord, at: number, dur: number): void {
    const { ctx } = this;
    if (deck.song.keys === 'rhodes') {
      chord[1].forEach((midi, i) => {
        // Leicht gebrochen gespielt, wie mit einer Hand
        const t = at + i * 0.014;
        const end = t + dur + 0.5;
        const out = this.shape(0.17 * human(0.2), t, 0.006, dur * 0.92, 0.4);
        const pan = ctx.createStereoPanner();
        pan.pan.value = (i - 1.5) * 0.22;
        const f = hz(midi);
        const carrier = this.osc('sine', f, t, end);
        const bite = ctx.createGain();
        bite.gain.setValueAtTime(f * 1.5, t);
        bite.gain.setTargetAtTime(f * 0.22, t, 0.22);
        this.osc('sine', f, t, end, 4).connect(bite).connect(carrier.frequency);
        carrier.connect(out).connect(pan).connect(deck.pump);
        this.free(carrier, pan, this.send(pan, this.room, 0.22));
      });
      return;
    }
    const end = at + dur + 0.6;
    const out = this.shape(this.tense ? 0.1 : 0.12, at, 0.09, dur * 0.96, 0.5);
    const f = this.lowpass(this.tense ? 2600 : 1250, 0.8);
    f.frequency.linearRampToValueAtTime(this.tense ? 3600 : 2100, at + dur);
    f.connect(out).connect(deck.pump);
    const wet = this.send(out, this.room, 0.5);
    for (const side of [-1, 1]) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = side * 0.55;
      pan.connect(f);
      for (const midi of chord[1]) {
        const o = this.osc('sawtooth', hz(midi), at, end, side * 8);
        o.connect(pan);
        this.free(o, pan, out, wet);
      }
    }
  }

  private pluck(deck: Deck, midi: number, at: number, gain: number, beat: number): void {
    const out = this.shape(gain, at, 0.004, 0.05, 0.3);
    const f = this.lowpass(3200, 1.5);
    f.frequency.setTargetAtTime(700, at, 0.06);
    const pan = this.ctx.createStereoPanner();
    pan.pan.value = beat % 4 < 2 ? -0.4 : 0.4;
    const o = this.osc(deck.song.keys === 'rhodes' ? 'triangle' : 'sawtooth', hz(midi), at, at + 0.5);
    o.connect(f);
    f.connect(out).connect(pan).connect(deck.pump);
    this.free(o, pan, this.send(pan, deck.echo, 0.35), this.send(pan, this.room, 0.2));
  }

  private lead(deck: Deck, midi: number, at: number, dur: number): void {
    const mellow = deck.song.lead === 'mellow';
    const end = at + dur + 0.4;
    const out = this.shape(mellow ? 0.26 : 0.2, at, mellow ? 0.02 : 0.012, dur * 0.9, 0.3);
    const f = this.lowpass(mellow ? 1700 : 2900, 0.9);
    const freq = hz(midi);
    const voices = mellow
      ? [this.osc('triangle', freq, at, end), this.osc('sine', freq * 2, at, end, 3)]
      : [this.osc('sawtooth', freq, at, end, -6), this.osc('triangle', freq, at, end, 5)];
    // Vibrato erst auf gehaltenen Tönen, wie bei einem gespielten Instrument
    if (dur > 0.3) {
      const depth = this.ctx.createGain();
      depth.gain.setValueAtTime(0, at + 0.18);
      depth.gain.linearRampToValueAtTime(mellow ? 9 : 13, at + 0.5);
      this.osc('sine', 5.2, at, end).connect(depth);
      for (const v of voices) depth.connect(v.detune);
    }
    voices.forEach((v, i) => {
      const g = this.ctx.createGain();
      g.gain.value = mellow && i ? 0.16 : 0.7;
      v.connect(g).connect(f);
    });
    f.connect(out).connect(deck.out);
    this.free(voices[0], out, this.send(out, deck.echo, 0.3), this.send(out, this.room, 0.3));
  }

  /** Anlauf vor dem Einsatz der Drums */
  private riser(deck: Deck, at: number, dur: number): void {
    const s = this.ctx.createBufferSource();
    s.buffer = this.kit.crash;
    s.loop = true;
    s.loopEnd = 0.2;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(500, at);
    f.frequency.exponentialRampToValueAtTime(7000, at + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.16, at + dur * 0.96);
    g.gain.linearRampToValueAtTime(0, at + dur);
    s.connect(f).connect(g).connect(deck.out);
    s.start(at);
    s.stop(at + dur + 0.05);
  }
}
