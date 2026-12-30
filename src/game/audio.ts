import type { GameSettings, WorldId } from '../types';

const WORLD_CHORDS: Record<WorldId, number[][]> = {
  beginning: [
    [261.63, 329.63, 392.0, 493.88], // Cmaj7 (hopeful sunrise)
    [220.0, 261.63, 329.63, 392.0],  // Am7
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [196.0, 246.94, 293.66, 392.0],  // G6
  ],
  universe: [
    [293.66, 369.99, 440.0, 554.37], // Dmaj7 (tender garden)
    [246.94, 293.66, 369.99, 440.0], // Bm7
    [196.0, 246.94, 293.66, 369.99], // Gmaj7
    [220.0, 277.18, 329.63, 440.0],  // A
  ],
  sunset_point: [
    [207.65, 261.63, 311.13, 392.0], // Abmaj7 (intimate golden sunset)
    [174.61, 207.65, 261.63, 311.13],// Fm7
    [233.08, 277.18, 349.23, 415.3], // Bbm7
    [155.56, 196.0, 233.08, 311.13], // Eb
  ],
  lavasa: [
    [196.0, 246.94, 293.66, 369.99], // Gmaj7 (airy lakeside breeze)
    [164.81, 196.0, 246.94, 293.66], // Em7
    [130.81, 164.81, 196.0, 246.94], // Cmaj7
    [146.83, 185.0, 220.0, 293.66],  // D
  ],
  adventures: [
    [233.08, 293.66, 349.23, 440.0], // Bbmaj7
    [196.0, 233.08, 293.66, 349.23], // Gm7
    [261.63, 311.13, 392.0, 466.16], // Cm7
    [174.61, 220.0, 261.63, 311.13], // F7
  ],
  through: [
    [220.0, 261.63, 329.63, 392.0],  // Am7
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [196.0, 246.94, 293.66, 392.0],  // G
    [164.81, 196.0, 246.94, 329.63], // Em7
  ],
  memories_world: [
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [293.66, 349.23, 440.0, 523.25], // Dm7
    [233.08, 293.66, 349.23, 440.0], // Bbmaj7
    [261.63, 329.63, 392.0, 493.88], // Cmaj7
  ],
  forever: [
    [329.63, 415.3, 493.88, 622.25], // Emaj7
    [277.18, 329.63, 415.3, 493.88], // C#m7
    [220.0, 277.18, 329.63, 415.3],  // Amaj7
    [246.94, 311.13, 369.99, 493.88],// B
  ],
};

const OUTDOOR_WORLDS = new Set<WorldId>(['beginning', 'universe', 'sunset_point', 'lavasa']);
const WATER_WORLDS = new Set<WorldId>(['beginning', 'adventures', 'lavasa', 'sunset_point']);

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private breezeGain: GainNode | null = null;
  private waterGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private breezeSource: AudioBufferSourceNode | null = null;
  private waterSource: AudioBufferSourceNode | null = null;
  private bgAudio: HTMLAudioElement | null = null;
  private musicPaused = false;
  private wasPlayingBeforeHide = false;
  private muted = false;
  private currentWorld: WorldId = 'beginning';
  private chordIndex = 0;
  private musicTimer: number | null = null;
  private birdTimer: number | null = null;
  private settings: GameSettings;
  private unlocked = false;

  constructor(settings: GameSettings) {
    this.settings = settings;
  }

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.rainGain = this.ctx.createGain();
      this.breezeGain = this.ctx.createGain();
      this.waterGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.rainGain.connect(this.sfxGain);
      this.breezeGain.connect(this.sfxGain);
      this.waterGain.connect(this.sfxGain);
      this.masterGain.connect(this.ctx.destination);

      this.rainGain.gain.value = 0;
      this.breezeGain.gain.value = 0;
      this.waterGain.gain.value = 0;
      this.initBgTrack();
      this.applySettings(this.settings);
      this.startNoiseBeds();
      this.startMusicLoop();
      this.startBirdLoop();
      this.unlocked = true;
      this.setWorld(this.currentWorld);
      this.syncBgTrack();
    } catch {
      // Web Audio unsupported
    }
  }

  private initBgTrack(): void {
    if (this.bgAudio) return;
    const a = new Audio('./audio/our-little-odyssey-theme.wav');
    a.loop = true;
    a.preload = 'auto';
    a.setAttribute('playsinline', '');
    a.volume = this.computeBgVolume();
    this.bgAudio = a;

    // Gracefully pause/resume when switching apps or tabs on mobile/desktop
    document.addEventListener('visibilitychange', () => {
      if (!this.bgAudio) return;
      if (document.hidden) {
        this.wasPlayingBeforeHide = !this.bgAudio.paused;
        this.bgAudio.pause();
      } else if (this.wasPlayingBeforeHide && !this.musicPaused && !this.muted && this.settings.musicEnabled) {
        void this.bgAudio.play().catch(() => {});
      }
    });
  }

  private computeBgVolume(): number {
    if (this.muted || !this.settings.musicEnabled) return 0;
    return Math.max(0, Math.min(1, this.settings.masterVolume * this.settings.musicVolume * 0.92));
  }

  private syncBgTrack(): void {
    if (!this.bgAudio) return;
    this.bgAudio.volume = this.computeBgVolume();
    if (this.musicPaused || this.muted || !this.settings.musicEnabled) {
      this.bgAudio.pause();
    } else if (this.unlocked && this.bgAudio.paused) {
      void this.bgAudio.play().catch(() => {});
    }
  }

  public toggleMusicPlay(): boolean {
    this.unlock();
    this.musicPaused = !this.musicPaused;
    if (!this.musicPaused) {
      this.muted = false;
      this.settings.musicEnabled = true;
    }
    this.syncBgTrack();
    return !this.musicPaused;
  }

  public isMusicPlaying(): boolean {
    return !this.musicPaused && !this.muted && this.settings.musicEnabled;
  }

  public setMusicVolume(v: number): void {
    this.settings.musicVolume = Math.max(0, Math.min(1, v));
    this.applySettings(this.settings);
  }

  public applySettings(settings: GameSettings): void {
    this.settings = settings;
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : settings.masterVolume, now, 0.08);
    this.musicGain.gain.setTargetAtTime(settings.musicEnabled && !this.bgAudio ? settings.musicVolume * 0.48 : 0, now, 0.12);
    this.sfxGain.gain.setTargetAtTime(settings.sfxEnabled ? settings.sfxVolume * 0.85 : 0, now, 0.08);
    this.syncBgTrack();
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.applySettings(this.settings);
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setWorld(world: WorldId, rainIntensity?: number): void {
    this.currentWorld = world;
    this.chordIndex = 0;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.rainGain) {
      const targetRain = rainIntensity !== undefined ? rainIntensity : world === 'through' ? 0.14 : 0;
      this.rainGain.gain.setTargetAtTime(targetRain, now, 0.8);
    }
    if (this.breezeGain) {
      const targetBreeze = OUTDOOR_WORLDS.has(world) ? (world === 'lavasa' ? 0.08 : 0.05) : 0;
      this.breezeGain.gain.setTargetAtTime(targetBreeze, now, 0.9);
    }
    if (this.waterGain) {
      const targetWater = WATER_WORLDS.has(world) ? (world === 'lavasa' ? 0.075 : 0.055) : 0;
      this.waterGain.gain.setTargetAtTime(targetWater, now, 0.9);
    }
  }

  public setRainLevel(level: number): void {
    if (this.ctx && this.rainGain) {
      this.rainGain.gain.setTargetAtTime(Math.max(0, Math.min(0.22, level)), this.ctx.currentTime, 0.6);
    }
  }

  private startNoiseBeds(): void {
    if (!this.ctx || !this.rainGain || !this.breezeGain) return;
    const len = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (last + 0.04 * white) / 1.04;
      last = data[i];
      data[i] *= 2.4;
    }

    // Rain bed
    const rSrc = this.ctx.createBufferSource();
    rSrc.buffer = buffer;
    rSrc.loop = true;
    const rFilter = this.ctx.createBiquadFilter();
    rFilter.type = 'bandpass';
    rFilter.frequency.value = 1100;
    rFilter.Q.value = 0.5;
    rSrc.connect(rFilter);
    rFilter.connect(this.rainGain);
    rSrc.start();
    this.rainSource = rSrc;

    // Gentle breeze bed
    const bSrc = this.ctx.createBufferSource();
    bSrc.buffer = buffer;
    bSrc.loop = true;
    const bFilter = this.ctx.createBiquadFilter();
    bFilter.type = 'lowpass';
    bFilter.frequency.value = 380;
    bSrc.connect(bFilter);
    bFilter.connect(this.breezeGain);
    bSrc.start();
    this.breezeSource = bSrc;

    // Soft flowing river / stream bed
    if (this.waterGain) {
      const wSrc = this.ctx.createBufferSource();
      wSrc.buffer = buffer;
      wSrc.loop = true;
      const wFilter = this.ctx.createBiquadFilter();
      wFilter.type = 'bandpass';
      wFilter.frequency.value = 620;
      wFilter.Q.value = 0.65;
      wSrc.connect(wFilter);
      wFilter.connect(this.waterGain);
      wSrc.start();
      this.waterSource = wSrc;
    }
  }

  // Delicate outdoor birdsong in outdoor romantic worlds
  private startBirdLoop(): void {
    const chirp = () => {
      if (
        this.ctx &&
        this.sfxGain &&
        this.ctx.state === 'running' &&
        !this.muted &&
        OUTDOOR_WORLDS.has(this.currentWorld) &&
        Math.random() > 0.35
      ) {
        const now = this.ctx.currentTime;
        const base = 1850 + Math.random() * 750;
        [0, 0.14].forEach((offset, i) => {
          if (!this.ctx || !this.sfxGain) return;
          const osc = this.ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(base + i * 240, now + offset);
          osc.frequency.exponentialRampToValueAtTime(base + 480 + i * 160, now + offset + 0.08);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.0001, now + offset);
          g.gain.linearRampToValueAtTime(0.024, now + offset + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.14);
          osc.connect(g);
          g.connect(this.sfxGain);
          osc.start(now + offset);
          osc.stop(now + offset + 0.16);
        });
      }
      this.birdTimer = window.setTimeout(chirp, 3800 + Math.random() * 4800);
    };
    chirp();
  }

  private startMusicLoop(): void {
    const tick = () => {
      // Only run procedural synth fallback if external romantic theme audio isn't loaded
      if (
        !this.bgAudio &&
        this.ctx &&
        this.musicGain &&
        this.ctx.state === 'running' &&
        !this.muted &&
        this.settings.musicEnabled
      ) {
        const chords = WORLD_CHORDS[this.currentWorld];
        const chord = chords[this.chordIndex % chords.length];
        this.playPadChord(chord, 4.6);
        chord.forEach((freq, i) => {
          window.setTimeout(() => {
            this.playPianoNote(freq * (i === 3 ? 2 : 1), 0.14, 2.9);
          }, 300 + i * 620);
        });
        if (Math.random() > 0.35) {
          window.setTimeout(() => {
            this.playPianoNote(chord[Math.floor(Math.random() * chord.length)] * 2, 0.06, 3.2);
          }, 2600);
        }
        this.chordIndex++;
      }
      this.musicTimer = window.setTimeout(tick, 4500);
    };
    tick();
  }

  private playPadChord(freqs: number[], dur: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.musicGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.value = f * 0.5;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.072 / freqs.length, now + 1.15);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 640;

      osc.connect(filter);
      filter.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + dur + 0.1);
    });
  }

  private playPianoNote(freq: number, vol: number, dur: number): void {
    if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;

    const overtone = this.ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.value = freq * 2;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const og = this.ctx.createGain();
    og.gain.value = 0.16;

    osc.connect(g);
    overtone.connect(og);
    og.connect(g);
    g.connect(this.musicGain);
    osc.start(now);
    overtone.start(now);
    osc.stop(now + dur + 0.05);
    overtone.stop(now + dur + 0.05);
  }

  public playChime(pitch = 523.25): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [1, 1.5, 2].forEach((mult, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = pitch * mult;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + i * 0.05);
      g.gain.linearRampToValueAtTime(0.14 / (i + 1), now + i * 0.05 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.3 + i * 0.15);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + i * 0.05);
      osc.stop(now + 1.6);
    });
  }

  public playCrystalFanfare(): void {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
      window.setTimeout(() => this.playChime(n), i * 140);
    });
  }

  public playMemoryOpen(): void {
    this.playChime(440);
    window.setTimeout(() => this.playChime(659.25), 110);
  }

  public playStep(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.07);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.032, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playJump(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playFirework(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.45);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.08));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  public dispose(): void {
    if (this.musicTimer) clearTimeout(this.musicTimer);
    if (this.birdTimer) clearTimeout(this.birdTimer);
    try {
      this.bgAudio?.pause();
      this.rainSource?.stop();
      this.breezeSource?.stop();
      this.waterSource?.stop();
    } catch {
      // ignore
    }
    void this.ctx?.close();
  }
}
