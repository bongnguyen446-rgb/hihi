/**
 * Web Audio API synthesizer + Vietnamese SpeechSynthesis guide
 * Produces bright, bouncy, joyful kids-gameshow music (ukulele, marimba,
 * xylophone, glockenspiel, bouncy bass, kick, claps, shaker) and expressive
 * cartoon sound effects with zero external audio file dependencies.
 */

export type MusicMode = 'off' | 'lobby' | 'play' | 'urgent' | 'victory';

const NOTE_FREQ: Record<string, number> = {
  G2: 98.0, A2: 110.0, B2: 123.47,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51, F6: 1396.91, G6: 1567.98, A6: 1760.0,
};

const DIGIT_SCALE = ['C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6', 'D6', 'E6'];

// Cheerful fairy-tale lobby groove (C - G - Am - F - C - F - G - C)
const LOBBY_CHORDS: string[][] = [
  ['C4', 'E4', 'G4'], ['C4', 'E4', 'G4'],
  ['G3', 'B3', 'D4'], ['G3', 'B3', 'D4'],
  ['A3', 'C4', 'E4'], ['A3', 'C4', 'E4'],
  ['F3', 'A3', 'C4'], ['G3', 'B3', 'D4'],
];

const LOBBY_MELODY: (string | null)[] = [
  'E5', null, 'G5', 'A5', 'C6', null, 'G5', null,
  'D5', 'E5', 'F5', 'D5', 'G5', null, 'E5', null,
  'C5', null, 'E5', 'G5', 'A5', null, 'E5', null,
  'F5', 'E5', 'D5', 'C5', 'G5', null, 'D5', null,
];

const LOBBY_BASS: (string | null)[] = [
  'C3', null, 'G3', null, 'G2', null, 'D3', null,
  'A2', null, 'E3', null, 'F3', null, 'G3', null,
];

// Upbeat playful gameshow groove for active round
const PLAY_CHORDS: string[][] = [
  ['C4', 'E4', 'G4'],
  ['F3', 'A3', 'C4'],
  ['G3', 'B3', 'D4'],
  ['C4', 'E4', 'G4'],
  ['A3', 'C4', 'E4'],
  ['F3', 'A3', 'C4'],
  ['G3', 'B3', 'D4'],
  ['C4', 'E4', 'G4'],
];

const PLAY_MELODY: (string | null)[] = [
  'C5', 'E5', 'G5', 'E5', 'A5', 'G5', 'E5', 'G5',
  'D5', 'F5', 'A5', 'F5', 'G5', 'F5', 'E5', 'D5',
  'E5', 'G5', 'C6', 'G5', 'A5', 'B5', 'C6', 'G5',
  'F5', 'A5', 'G5', 'E5', 'D5', 'G5', 'C5', null,
];

const PLAY_BASS: (string | null)[] = [
  'C3', null, 'G3', null, 'F3', null, 'C3', null,
  'G3', null, 'D3', null, 'C3', null, 'G3', null,
  'A2', null, 'E3', null, 'F3', null, 'C3', null,
  'G3', null, 'B2', null, 'C3', null, 'G3', null,
];

// Joyful carnival/parade victory loop for podium celebration
const VICTORY_CHORDS: string[][] = [
  ['C4', 'E4', 'G4', 'C5'],
  ['F3', 'A3', 'C4', 'F4'],
  ['G3', 'B3', 'D4', 'G4'],
  ['C4', 'E4', 'G4', 'C5'],
];

const VICTORY_MELODY: (string | null)[] = [
  'G5', null, 'E5', 'G5', 'C6', null, 'E6', null,
  'D6', 'C6', 'A5', 'C6', 'F5', null, 'A5', null,
  'B5', null, 'G5', 'B5', 'D6', null, 'G5', null,
  'E6', 'D6', 'C6', 'G5', 'C6', null, null, null,
];

type StateListener = (active: boolean) => void;

class KidsAudioEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private sparkleDelay: DelayNode | null = null;
  private sparkleWet: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private loopTimer: number | null = null;
  private step = 0;
  private mode: MusicMode = 'off';
  private desiredMode: MusicMode = 'lobby';
  private muted = false;
  private volume = 0.85;
  private isContextRunning = false;
  private lastPraiseTime = 0;
  private lastRankUpTime = 0;
  private listeners = new Set<StateListener>();

  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.isRunning());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitState() {
    const active = this.isRunning();
    this.listeners.forEach((fn) => fn(active));
  }

  public isRunning(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running' && !this.muted && this.volume > 0);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();

      // Master compressor makes music punchy, warm, and clearly audible on laptop/classroom speakers
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.14;
      this.compressor.connect(this.ctx.destination);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.compressor);

      // Gentle fairytale sparkle delay send for chimes & xylophone
      this.sparkleDelay = this.ctx.createDelay(0.5);
      this.sparkleDelay.delayTime.value = 0.16;
      const delayFb = this.ctx.createGain();
      delayFb.gain.value = 0.22;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 2800;
      this.sparkleWet = this.ctx.createGain();
      this.sparkleWet.gain.value = 0.18;

      this.sparkleDelay.connect(delayFilter);
      delayFilter.connect(delayFb);
      delayFb.connect(this.sparkleDelay);
      delayFilter.connect(this.sparkleWet);
      this.sparkleWet.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.62;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.98;
      this.sfxGain.connect(this.masterGain);
      this.sfxGain.connect(this.sparkleDelay);

      // Reusable noise buffer for shakers, claps, applause, and tambourine
      const sampleRate = this.ctx.sampleRate;
      const len = Math.floor(sampleRate * 0.5);
      const buf = this.ctx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;

      this.ctx.onstatechange = () => {
        const running = this.ctx?.state === 'running';
        this.isContextRunning = Boolean(running);
        this.emitState();
        if (running && this.desiredMode !== 'off' && this.loopTimer === null) {
          this.startLoop(this.desiredMode);
        }
      };
    }
    return this.ctx;
  }

  public unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const onReady = () => {
      this.isContextRunning = ctx.state === 'running';
      this.emitState();
      if (ctx.state === 'running' && this.desiredMode !== 'off') {
        if (this.mode !== this.desiredMode || this.loopTimer === null) {
          this.startLoop(this.desiredMode);
        }
      }
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(onReady).catch(() => {});
    } else {
      onReady();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.035);
    }
    if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (!muted) {
      this.unlock();
    }
    this.emitState();
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.035);
    }
    if (this.volume > 0 && !this.muted) {
      this.unlock();
    }
    this.emitState();
  }

  public setMusicMode(nextMode: MusicMode) {
    this.desiredMode = nextMode;
    if (!this.ctx || this.ctx.state !== 'running') {
      this.isContextRunning = false;
      return;
    }
    if (this.mode === nextMode && this.loopTimer !== null) return;
    this.startLoop(nextMode);
  }

  private stopLoop() {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    this.mode = 'off';
  }

  private startLoop(mode: MusicMode) {
    this.stopLoop();
    if (mode === 'off') {
      this.mode = 'off';
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.mode = mode;
    this.step = 0;

    // Bouncy 8th-note tempos
    const intervalMs =
      mode === 'lobby' ? 225 :
      mode === 'play' ? 185 :
      mode === 'urgent' ? 152 :
      210; // victory carnival groove

    this.tickMusic();
    this.loopTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      this.tickMusic();
    }, intervalMs);
  }

  private tickMusic() {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    if (this.mode === 'lobby') {
      const mNote = LOBBY_MELODY[this.step % LOBBY_MELODY.length];
      if (mNote) {
        this.playXylophone(NOTE_FREQ[mNote], now, 0.24, 0.34, this.musicGain);
        if (this.sparkleDelay) {
          this.playBell(NOTE_FREQ[mNote] * 2, now, 0.06, 0.22, this.musicGain);
        }
      }
      if (this.step % 2 === 0) {
        const bNote = LOBBY_BASS[(this.step / 2) % LOBBY_BASS.length];
        if (bNote) this.playBouncyBass(NOTE_FREQ[bNote], now, 0.2, 0.34, this.musicGain);
      }
      if (this.step % 4 === 0) {
        const chordIdx = Math.floor(this.step / 4) % LOBBY_CHORDS.length;
        this.playUkuleleStrum(LOBBY_CHORDS[chordIdx], now, 0.22, this.musicGain);
        this.playKick(now, 0.32, this.musicGain);
      } else if (this.step % 4 === 2) {
        const chordIdx = Math.floor(this.step / 4) % LOBBY_CHORDS.length;
        this.playUkuleleStrum(LOBBY_CHORDS[chordIdx], now, 0.14, this.musicGain, 1.0, 0.15);
        this.playClap(now, 0.12, this.musicGain);
      }
      if (this.step % 2 === 1) {
        this.playShaker(now, 0.09, this.musicGain);
      }
    } else if (this.mode === 'play' || this.mode === 'urgent') {
      const isUrgent = this.mode === 'urgent';
      const pitchShift = isUrgent ? 1.06 : 1.0;

      const mNote = PLAY_MELODY[this.step % PLAY_MELODY.length];
      if (mNote) {
        this.playXylophone(NOTE_FREQ[mNote] * pitchShift, now, 0.19, 0.38, this.musicGain);
      }
      if (this.step % 2 === 0) {
        const bNote = PLAY_BASS[(this.step / 2) % PLAY_BASS.length];
        if (bNote) {
          this.playBouncyBass(NOTE_FREQ[bNote] * pitchShift, now, 0.18, 0.38, this.musicGain);
        }
      }
      if (this.step % 4 === 0) {
        const chord = PLAY_CHORDS[Math.floor(this.step / 4) % PLAY_CHORDS.length];
        this.playUkuleleStrum(chord, now, 0.22, this.musicGain, pitchShift);
        this.playKick(now, 0.42, this.musicGain);
      }
      if (this.step % 4 === 2) {
        const chord = PLAY_CHORDS[Math.floor(this.step / 4) % PLAY_CHORDS.length];
        this.playUkuleleStrum(chord, now, 0.15, this.musicGain, pitchShift, 0.14);
        this.playClap(now, 0.2, this.musicGain);
      }
      this.playShaker(now, isUrgent ? 0.14 : 0.085, this.musicGain);
      if (isUrgent && this.step % 2 === 0) {
        this.playBell(1318.51 * (this.step % 4 === 0 ? 1 : 1.25), now, 0.11, 0.11, this.musicGain);
      }
    } else if (this.mode === 'victory') {
      const mNote = VICTORY_MELODY[this.step % VICTORY_MELODY.length];
      if (mNote) {
        this.playXylophone(NOTE_FREQ[mNote], now, 0.26, 0.36, this.musicGain);
        this.playBell(NOTE_FREQ[mNote], now, 0.16, 0.32, this.musicGain);
      }
      if (this.step % 4 === 0) {
        const chord = VICTORY_CHORDS[Math.floor(this.step / 4) % VICTORY_CHORDS.length];
        this.playUkuleleStrum(chord, now, 0.24, this.musicGain);
        this.playKick(now, 0.35, this.musicGain);
      }
      if (this.step % 4 === 2) {
        this.playClap(now, 0.19, this.musicGain);
      }
      if (this.step % 2 === 1) {
        this.playShaker(now, 0.11, this.musicGain);
      }
      if (this.step % 8 === 6) {
        this.playBell(NOTE_FREQ.E6, now, 0.12, 0.26, this.musicGain);
      }
    }

    this.step = (this.step + 1) % 64;
  }

  // ---- Instruments ----
  private playMarimba(freq: number, time: number, dur: number, gainVal: number, dest: AudioNode) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(gainVal, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playXylophone(freq: number, time: number, dur: number, gainVal: number, dest: AudioNode) {
    const ctx = this.ctx!;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g = ctx.createGain();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 2, time);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(gainVal, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    const g2 = ctx.createGain();
    g2.gain.value = 0.28;
    osc1.connect(g);
    osc2.connect(g2);
    g2.connect(g);
    g.connect(dest);
    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.02);
    osc2.stop(time + dur + 0.02);
  }

  private playBouncyBass(freq: number, time: number, dur: number, gainVal: number, dest: AudioNode) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.04, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.03);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, time);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(gainVal, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filter);
    filter.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playKick(time: number, gainVal: number, dest: AudioNode) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(52, time + 0.11);
    g.gain.setValueAtTime(gainVal, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.16);
  }

  private playUkuleleStrum(
    notes: string[],
    time: number,
    gainVal: number,
    dest: AudioNode,
    pitchShift = 1.0,
    dur = 0.28
  ) {
    const ctx = this.ctx!;
    notes.forEach((n, idx) => {
      const freq = NOTE_FREQ[n] * pitchShift;
      const t = time + idx * 0.016;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(gainVal, t + 0.007);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(filter);
      filter.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    });
  }

  private playBell(freq: number, time: number, gainVal: number, dur: number, dest: AudioNode) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(gainVal, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playShaker(time: number, gainVal: number, dest: AudioNode) {
    if (!this.noiseBuffer) return;
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(5800, time);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainVal, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(time);
    src.stop(time + 0.06);
  }

  private playClap(time: number, gainVal: number, dest: AudioNode) {
    if (!this.noiseBuffer) return;
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1450, time);
    filter.Q.value = 1.3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainVal, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(time);
    src.stop(time + 0.13);
  }

  // ---- Cartoon / Gameshow Sound Effects ----
  public playButtonClick() {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Cute bouncy bubble pop + marimba tick
    const pop = this.ctx.createOscillator();
    const pg = this.ctx.createGain();
    pop.type = 'sine';
    pop.frequency.setValueAtTime(420, now);
    pop.frequency.exponentialRampToValueAtTime(760, now + 0.055);
    pg.gain.setValueAtTime(0.001, now);
    pg.gain.linearRampToValueAtTime(0.28, now + 0.008);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    pop.connect(pg);
    pg.connect(this.sfxGain);
    pop.start(now);
    pop.stop(now + 0.09);

    this.playMarimba(NOTE_FREQ.C6, now + 0.03, 0.1, 0.22, this.sfxGain);
  }

  public playDigitPop(digit: number) {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const note = DIGIT_SCALE[Math.abs(digit) % DIGIT_SCALE.length];
    const now = this.ctx.currentTime;
    this.playXylophone(NOTE_FREQ[note], now, 0.18, 0.34, this.sfxGain);
    this.playBell(NOTE_FREQ[note], now, 0.12, 0.22, this.sfxGain);
  }

  public playSoundPreview() {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    ['C5', 'E5', 'G5', 'C6'].forEach((n, i) => {
      this.playXylophone(NOTE_FREQ[n], now + i * 0.055, 0.22, 0.34, this.sfxGain!);
      this.playBell(NOTE_FREQ[n], now + i * 0.055, 0.18, 0.32, this.sfxGain!);
    });
  }

  public playRoomCreated() {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    ['C5', 'G5', 'C6', 'E6'].forEach((n, i) => {
      this.playBell(NOTE_FREQ[n], now + i * 0.06, 0.28, 0.36, this.sfxGain!);
    });
    this.playUkuleleStrum(['C4', 'E4', 'G4', 'C5'], now + 0.06, 0.24, this.sfxGain);
  }

  public playPlayerJoin() {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playMarimba(NOTE_FREQ.E5, now, 0.14, 0.3, this.sfxGain);
    this.playBell(NOTE_FREQ.G5, now + 0.05, 0.24, 0.25, this.sfxGain);
    this.playBell(NOTE_FREQ.C6, now + 0.11, 0.28, 0.34, this.sfxGain);
  }

  public playRankUp() {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const nowMs = Date.now();
    if (nowMs - this.lastRankUpTime < 550) return;
    this.lastRankUpTime = nowMs;

    const now = this.ctx.currentTime;
    this.playXylophone(NOTE_FREQ.G5, now, 0.12, 0.28, this.sfxGain);
    this.playXylophone(NOTE_FREQ.B5, now + 0.055, 0.14, 0.3, this.sfxGain);
    this.playBell(NOTE_FREQ.D6, now + 0.11, 0.28, 0.32, this.sfxGain);
    this.playBell(NOTE_FREQ.G6, now + 0.16, 0.2, 0.35, this.sfxGain);
  }

  public playCorrect(combo = 1) {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Pitch gently rises with streak combo for extra kid excitement!
    const semitones = Math.min(combo - 1, 6);
    const shift = Math.pow(2, semitones / 12);

    this.playBell(NOTE_FREQ.E5 * shift, now, 0.38, 0.26, this.sfxGain);
    this.playBell(NOTE_FREQ.A5 * shift, now + 0.065, 0.44, 0.34, this.sfxGain);
    this.playXylophone(NOTE_FREQ.C6 * shift, now + 0.125, 0.26, 0.36, this.sfxGain);
    this.playBell(NOTE_FREQ.E6 * shift, now + 0.175, 0.26, 0.42, this.sfxGain);

    // Extra joyful twinkle burst on streak >= 3
    if (combo >= 3) {
      this.playBell(NOTE_FREQ.G6, now + 0.23, 0.22, 0.36, this.sfxGain);
      this.playClap(now + 0.18, 0.14, this.sfxGain);
    }
  }

  public playWrong() {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Funny gentle cartoon "boing-boop!" — playful, never scary for preschoolers
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(250, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.13);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.21);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playFinalTick() {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playXylophone(NOTE_FREQ.A5, now, 0.09, 0.28, this.sfxGain);
    this.playBell(NOTE_FREQ.A6, now, 0.1, 0.1, this.sfxGain);
  }

  public playCountdownTick(stepNum: number) {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const freq = stepNum === 1 ? NOTE_FREQ.G5 : stepNum === 2 ? NOTE_FREQ.E5 : NOTE_FREQ.C5;
    this.playXylophone(freq, now, 0.3, 0.5, this.sfxGain);
    this.playBell(freq * 2, now, 0.24, 0.28, this.sfxGain);
    this.playKick(now, 0.36, this.sfxGain);
  }

  public playGoFanfare() {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = ['C5', 'E5', 'G5', 'C6', 'E6'];
    notes.forEach((n, i) => {
      this.playXylophone(NOTE_FREQ[n], now + i * 0.055, 0.38, 0.42, this.sfxGain!);
      this.playBell(NOTE_FREQ[n], now + i * 0.055, 0.26, 0.48, this.sfxGain!);
    });
    this.playUkuleleStrum(['C4', 'E4', 'G4', 'C5'], now + 0.22, 0.28, this.sfxGain);
    for (let i = 0; i < 5; i++) {
      this.playClap(now + 0.22 + i * 0.1, 0.22, this.sfxGain);
    }
  }

  public playVictoryFanfare() {
    this.unlock();
    if (!this.muted && this.ctx && this.sfxGain) {
      const now = this.ctx.currentTime;
      const seq: [string, number, number][] = [
        ['C5', 0.0, 0.18],
        ['E5', 0.11, 0.18],
        ['G5', 0.22, 0.18],
        ['C6', 0.33, 0.4],
        ['G5', 0.52, 0.18],
        ['C6', 0.68, 0.85],
        ['E6', 0.72, 0.8],
      ];
      for (const [note, offset, dur] of seq) {
        this.playXylophone(NOTE_FREQ[note], now + offset, dur, 0.42, this.sfxGain);
        this.playBell(NOTE_FREQ[note], now + offset, 0.28, dur + 0.28, this.sfxGain);
      }
      this.playUkuleleStrum(['C4', 'E4', 'G4', 'C5'], now + 0.68, 0.3, this.sfxGain, 1.0, 0.65);
      // Warm cheerful applause bursts
      for (let i = 0; i < 16; i++) {
        this.playClap(
          now + 0.6 + i * 0.1 + Math.random() * 0.045,
          0.18 + Math.random() * 0.1,
          this.sfxGain
        );
      }
    }
    this.setMusicMode('victory');
  }

  public speakVi(text: string, options?: { rate?: number; pitch?: number; force?: boolean }) {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const now = Date.now();
    if (!options?.force && now - this.lastPraiseTime < 1400) {
      return;
    }
    this.lastPraiseTime = now;
    try {
      const synth = window.speechSynthesis;
      if (options?.force) {
        synth.cancel();
      }
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'vi-VN';
      utter.rate = options?.rate ?? 1.04;
      utter.pitch = options?.pitch ?? 1.2;
      utter.volume = Math.max(0.35, Math.min(1, this.volume));

      const voices = synth.getVoices();
      const viVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('vi-vn')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('vi'));
      if (viVoice) {
        utter.voice = viVoice;
      }
      synth.speak(utter);
    } catch {
      // Ignore synthesis errors in restricted environments
    }
  }
}

export const audioEngine = new KidsAudioEngine();
