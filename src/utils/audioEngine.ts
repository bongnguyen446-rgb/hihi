/**
 * Web Audio API synthesizer + Vietnamese SpeechSynthesis guide
 * Produces warm, joyful ukulele, marimba, xylophone, bell, shaker, and clap sounds
 * with zero external audio file dependencies (works 100% offline/LAN!).
 */

export type MusicMode = 'off' | 'lobby' | 'play' | 'urgent' | 'victory';

const NOTE_FREQ: Record<string, number> = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98,
};

// Cheerful C-major children's gameshow chord progression (C - G - Am - F)
const LOBBY_CHORDS: string[][] = [
  ['C4', 'E4', 'G4'], ['C4', 'E4', 'G4'],
  ['G3', 'B3', 'D4'], ['G3', 'B3', 'D4'],
  ['A3', 'C4', 'E4'], ['A3', 'C4', 'E4'],
  ['F3', 'A3', 'C4'], ['G3', 'B3', 'D4'],
];

const LOBBY_MELODY: (string | null)[] = [
  'E5', null, 'G5', null, 'C6', null, 'G5', null,
  'D5', null, 'B4', 'D5', 'G5', null, null, null,
  'C5', null, 'E5', null, 'A5', null, 'E5', null,
  'F5', null, 'E5', 'D5', 'G5', null, null, null,
];

const PLAY_CHORDS: string[][] = [
  ['C4', 'E4', 'G4'],
  ['F3', 'A3', 'C4'],
  ['G3', 'B3', 'D4'],
  ['C4', 'E4', 'G4'],
];

const PLAY_MELODY: (string | null)[] = [
  'C5', 'E5', 'G5', 'E5', 'A5', 'G5', 'E5', 'C5',
  'D5', 'F5', 'A5', 'F5', 'G5', 'F5', 'E5', 'D5',
  'E5', 'G5', 'C6', 'G5', 'A5', 'B5', 'C6', null,
  'G5', 'E5', 'D5', 'C5', 'E5', 'G5', 'C5', null,
];

const BASS_LINE: (string | null)[] = [
  'C3', null, 'G3', null, 'F3', null, 'C3', null,
  'G3', null, 'D3', null, 'C3', null, 'G3', null,
];

class KidsAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private loopTimer: number | null = null;
  private step = 0;
  private mode: MusicMode = 'off';
  private desiredMode: MusicMode = 'lobby';
  private muted = false;
  private volume = 0.72;
  private unlocked = false;
  private lastPraiseTime = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.34;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.85;
      this.sfxGain.connect(this.masterGain);

      // Build reusable soft white noise buffer for shakers & gentle applause
      const sampleRate = this.ctx.sampleRate;
      const len = Math.floor(sampleRate * 0.45);
      const buf = this.ctx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  public unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!this.unlocked) {
      this.unlocked = true;
      if (this.desiredMode !== 'off') {
        this.startLoop(this.desiredMode);
      }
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
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
    if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setMusicMode(nextMode: MusicMode) {
    this.desiredMode = nextMode;
    if (!this.unlocked) return;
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
    if (mode === 'off' || mode === 'victory') {
      this.mode = mode;
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.mode = mode;
    this.step = 0;

    // 8th-note interval per mode
    const intervalMs = mode === 'lobby' ? 255 : mode === 'play' ? 195 : 162;

    this.tickMusic();
    this.loopTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      this.tickMusic();
    }, intervalMs);
  }

  private tickMusic() {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;
    const now = ctx.currentTime;

    if (this.mode === 'lobby') {
      const mNote = LOBBY_MELODY[this.step % LOBBY_MELODY.length];
      if (mNote) {
        this.playMarimba(NOTE_FREQ[mNote], now, 0.24, 0.28, this.musicGain);
      }
      if (this.step % 4 === 0) {
        const chordIdx = Math.floor(this.step / 4) % LOBBY_CHORDS.length;
        this.playUkuleleStrum(LOBBY_CHORDS[chordIdx], now, 0.16, this.musicGain);
      }
      if (this.step % 4 === 2) {
        this.playShaker(now, 0.045, this.musicGain);
      }
    } else if (this.mode === 'play' || this.mode === 'urgent') {
      const isUrgent = this.mode === 'urgent';
      const pitchShift = isUrgent ? 1.06 : 1.0;

      const mNote = PLAY_MELODY[this.step % PLAY_MELODY.length];
      if (mNote) {
        this.playXylophone(NOTE_FREQ[mNote] * pitchShift, now, 0.18, 0.26, this.musicGain);
      }
      if (this.step % 2 === 0) {
        const bNote = BASS_LINE[(this.step / 2) % BASS_LINE.length];
        if (bNote) {
          this.playMarimba(NOTE_FREQ[bNote] * pitchShift, now, 0.22, 0.26, this.musicGain);
        }
      }
      if (this.step % 4 === 0) {
        const chord = PLAY_CHORDS[Math.floor(this.step / 4) % PLAY_CHORDS.length];
        this.playUkuleleStrum(chord, now, 0.14, this.musicGain, pitchShift);
      }
      if (this.step % 4 === 2) {
        this.playClap(now, 0.11, this.musicGain);
      }
      this.playShaker(now, isUrgent ? 0.075 : 0.04, this.musicGain);
      if (isUrgent && this.step % 2 === 0) {
        this.playBell(1318.51, now, 0.06, 0.08, this.musicGain);
      }
    }

    this.step = (this.step + 1) % 64;
  }

  private playMarimba(freq: number, time: number, dur: number, gainVal: number, dest: AudioNode) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(gainVal, time + 0.012);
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
    g.gain.linearRampToValueAtTime(gainVal, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    const g2 = ctx.createGain();
    g2.gain.value = 0.25;
    osc1.connect(g);
    osc2.connect(g2);
    g2.connect(g);
    g.connect(dest);
    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.02);
    osc2.stop(time + dur + 0.02);
  }

  private playUkuleleStrum(
    notes: string[],
    time: number,
    gainVal: number,
    dest: AudioNode,
    pitchShift = 1.0
  ) {
    const ctx = this.ctx!;
    notes.forEach((n, idx) => {
      const freq = NOTE_FREQ[n] * pitchShift;
      const t = time + idx * 0.018;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(gainVal, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(filter);
      filter.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.32);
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
    filter.frequency.setValueAtTime(6200, time);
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
    filter.frequency.setValueAtTime(1400, time);
    filter.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainVal, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(time);
    src.stop(time + 0.13);
  }

  // ---- Sound Effects ----
  public playButtonClick() {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playMarimba(NOTE_FREQ.G5, now, 0.09, 0.22, this.sfxGain);
    this.playMarimba(NOTE_FREQ.C6, now + 0.04, 0.09, 0.18, this.sfxGain);
  }

  public playCorrect() {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Sparkling double "ting-ting!" + chime chord
    this.playBell(NOTE_FREQ.E5, now, 0.36, 0.25, this.sfxGain);
    this.playBell(NOTE_FREQ.A5, now + 0.07, 0.42, 0.35, this.sfxGain);
    this.playBell(NOTE_FREQ.C6, now + 0.14, 0.32, 0.42, this.sfxGain);
    this.playXylophone(NOTE_FREQ.E6, now + 0.18, 0.22, 0.18, this.sfxGain);
  }

  public playWrong() {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Soft playful gentle wooden boop — never scary for 4-6 year olds
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.12);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playCountdownTick(stepNum: number) {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const freq = stepNum === 1 ? NOTE_FREQ.G5 : stepNum === 2 ? NOTE_FREQ.E5 : NOTE_FREQ.C5;
    this.playXylophone(freq, now, 0.28, 0.45, this.sfxGain);
    this.playBell(freq * 2, now, 0.16, 0.22, this.sfxGain);
  }

  public playGoFanfare() {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = ['C5', 'E5', 'G5', 'C6', 'E6'];
    notes.forEach((n, i) => {
      this.playXylophone(NOTE_FREQ[n], now + i * 0.06, 0.35, 0.36, this.sfxGain!);
      this.playBell(NOTE_FREQ[n], now + i * 0.06, 0.2, 0.45, this.sfxGain!);
    });
    for (let i = 0; i < 4; i++) {
      this.playClap(now + 0.25 + i * 0.11, 0.16, this.sfxGain);
    }
  }

  public playVictoryFanfare() {
    this.unlock();
    this.setMusicMode('victory');
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const seq: [string, number, number][] = [
      ['C5', 0.0, 0.2],
      ['E5', 0.12, 0.2],
      ['G5', 0.24, 0.2],
      ['C6', 0.36, 0.45],
      ['G5', 0.56, 0.2],
      ['C6', 0.72, 0.85],
    ];
    for (const [note, offset, dur] of seq) {
      this.playXylophone(NOTE_FREQ[note], now + offset, dur, 0.36, this.sfxGain);
      this.playBell(NOTE_FREQ[note], now + offset, 0.22, dur + 0.25, this.sfxGain);
    }
    this.playUkuleleStrum(['C4', 'E4', 'G4', 'C5'], now + 0.72, 0.25, this.sfxGain);
    // Warm cheerful applause bursts
    for (let i = 0; i < 12; i++) {
      this.playClap(now + 0.7 + i * 0.12 + (Math.random() * 0.05), 0.14 + Math.random() * 0.08, this.sfxGain);
    }
  }

  public speakVi(text: string, options?: { rate?: number; pitch?: number; force?: boolean }) {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const now = Date.now();
    if (!options?.force && now - this.lastPraiseTime < 1500) {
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
      utter.pitch = options?.pitch ?? 1.18;
      utter.volume = Math.max(0.2, Math.min(1, this.volume));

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
