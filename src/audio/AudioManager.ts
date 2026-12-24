import { Music, type MusicMode } from './Music';
import { SOUNDS, Synth } from './Synth';

/** Zentrale Audioausgabe. Dateien aus public/audio/manifest.json ersetzen die Synth-Platzhalter. */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private synth: Synth | null = null;
  private sfx: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private master: GainNode | null = null;
  private music: Music | null = null;
  private crowd: GainNode | null = null;
  private files = new Map<string, AudioBuffer>();
  private volumes = { music: 0.6, sfx: 0.8, crowd: 1 };
  private wanted: MusicMode = 'off';

  constructor() {
    const unlock = (): void => this.unlock();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    document.addEventListener(
      'visibilitychange',
      () => void (document.hidden ? this.ctx?.suspend() : this.ctx?.resume()),
    );
  }

  /** Browser erlauben Ton erst nach einer Eingabe */
  private unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      this.ctx = new AudioContext();
    } catch {
      return;
    }
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 12;
    comp.ratio.value = 5;
    comp.release.value = 0.24;
    this.master = this.ctx.createGain();
    comp.connect(this.master).connect(this.ctx.destination);
    this.sfx = this.ctx.createGain();
    this.musicBus = this.ctx.createGain();
    this.sfx.connect(comp);
    this.musicBus.connect(comp);
    this.synth = new Synth(this.ctx, this.sfx);
    this.crowd = this.synth.bed(750);
    this.music = new Music(this.synth, this.musicBus);
    this.setVolumes(this.volumes.music, this.volumes.sfx, this.volumes.crowd);
    this.swell(0);
    this.music.play(this.wanted);
    void this.loadFiles();
  }

  private async loadFiles(): Promise<void> {
    if (!this.ctx) return;
    try {
      const ids = (await (await fetch('audio/manifest.json')).json()) as string[];
      for (const id of ids) {
        const data = await (await fetch(`audio/${id}.mp3`)).arrayBuffer();
        this.files.set(id, await this.ctx.decodeAudioData(data));
      }
    } catch {
      // ohne Dateien bleiben die Platzhalter
    }
  }

  setVolumes(music: number, sfx: number, crowd = this.volumes.crowd): void {
    this.volumes = { music, sfx, crowd };
    this.swell(0);
    if (!this.ctx) return;
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(music * 0.42, this.ctx.currentTime, 0.02);
    if (this.sfx) this.sfx.gain.setTargetAtTime(sfx * 0.85, this.ctx.currentTime, 0.02);
  }

  play(id: string, pitch = 1): void {
    if (!this.synth || !this.sfx || this.ctx?.state !== 'running') return;
    const file = this.files.get(id);
    if (file) {
      const s = this.ctx.createBufferSource();
      s.buffer = file;
      s.playbackRate.value = pitch;
      s.connect(this.sfx);
      s.start();
    } else SOUNDS[id]?.(this.synth, pitch);
  }

  drums(on: boolean): void {
    if (this.music) this.music.fire = on;
  }

  /** Musik dumpf und nah, solange der Spieler sich konzentriert */
  focus(on: boolean): void {
    this.music?.focus(on);
  }

  climax(): void {
    if (!this.ctx || !this.master || !this.synth) return;
    const t = this.ctx.currentTime;
    const gain = this.master.gain;
    gain.cancelScheduledValues(t);
    gain.setValueAtTime(1, t);
    gain.linearRampToValueAtTime(0, t + 0.015);
    gain.setValueAtTime(0, t + 0.26);
    gain.linearRampToValueAtTime(1, t + 0.29);
    this.synth.tone(165, 0.72, 'sine', 0.95, 31, 0.29);
    this.synth.noise(0.85, 4500, 0.85, 'lowpass', 180, 0.29);
  }

  private crowdBase = 0;

  setMusic(mode: MusicMode): void {
    this.wanted = mode;
    this.music?.play(mode);
  }

  /** Publikumsrauschen 0..1 */
  setCrowd(level: number): void {
    if (!level) this.drums(false);
    this.crowdBase = level;
    this.swell(0);
  }

  /** Publikum schwillt in langen Ballwechseln an (§11) */
  swell(extra: number): void {
    const level = this.crowdBase && this.crowdBase + extra;
    if (this.ctx)
      this.crowd?.gain.setTargetAtTime(level * 0.12 * this.volumes.crowd, this.ctx.currentTime, 0.4);
  }

  /** Ultimate: Musik und Publikum kurz ganz still */
  duck(seconds: number): void {
    if (!this.ctx || !this.musicBus) return;
    const t = this.ctx.currentTime;
    const g = this.musicBus.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0, t, 0.05);
    g.setTargetAtTime(this.volumes.music * 0.42, t + seconds, 0.4);
    if (this.ctx) this.crowd?.gain.setTargetAtTime(0, t, 0.05);
    if (this.ctx) this.crowd?.gain.setTargetAtTime(this.crowdBase * 0.12, t + seconds, 0.4);
  }
}

export const audio = new AudioManager();
