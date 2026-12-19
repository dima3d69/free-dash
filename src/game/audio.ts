// Authentic 8-bit chiptune Web Audio synthesizer for Free Dash
// Two completely distinct soundtracks:
//   - Level 1 («Free Dash»): 136 BPM driving A-minor arcade pulse
//   - Level 2 («За небесами»): 144 BPM dreamy soaring F-major / D-minor sky melody

import { LevelId } from './types';

const LEVEL1_BPM = 136;
const LEVEL2_BPM = 144;

// --- LEVEL 1: Free Dash (A minor -> F -> C -> G) ---
const L1_BASS = [
  110.0, 0, 110.0, 110.0, 0, 110.0, 130.81, 0,
  87.31, 0, 87.31, 87.31, 0, 87.31, 110.0, 0,
  130.81, 0, 130.81, 130.81, 0, 130.81, 146.83, 0,
  98.0, 0, 98.0, 98.0, 123.47, 0, 146.83, 0,
];

const L1_LEAD = [
  440.0, 0, 523.25, 0, 659.25, 0, 587.33, 523.25,
  349.23, 0, 440.0, 0, 523.25, 0, 440.0, 0,
  523.25, 0, 659.25, 0, 783.99, 0, 659.25, 587.33,
  392.0, 0, 493.88, 0, 587.33, 523.25, 493.88, 0,
];

const L1_SHIP_ARP = [
  440.0, 523.25, 659.25, 880.0, 659.25, 523.25, 440.0, 659.25,
  349.23, 440.0, 523.25, 698.46, 523.25, 440.0, 349.23, 523.25,
  523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 523.25, 783.99,
  392.0, 493.88, 587.33, 783.99, 587.33, 493.88, 392.0, 587.33,
];

// --- LEVEL 2: За небесами (F major / D minor soaring sky theme) ---
const L2_BASS = [
  174.61, 0, 174.61, 0, 130.81, 0, 174.61, 0,
  146.83, 0, 146.83, 0, 110.0, 0, 146.83, 0,
  116.54, 0, 116.54, 0, 174.61, 0, 116.54, 0,
  130.81, 0, 196.0, 0, 130.81, 146.83, 164.81, 0,
];

const L2_LEAD = [
  698.46, 0, 880.0, 783.99, 698.46, 0, 587.33, 0,
  659.25, 0, 783.99, 880.0, 587.33, 0, 523.25, 0,
  466.16, 0, 587.33, 698.46, 880.0, 0, 783.99, 698.46,
  659.25, 0, 523.25, 587.33, 698.46, 0, 783.99, 0,
];

const L2_SKY_ARP = [
  698.46, 880.0, 1046.5, 1396.91, 1046.5, 880.0, 698.46, 1046.5,
  587.33, 698.46, 880.0, 1174.66, 880.0, 698.46, 587.33, 880.0,
  466.16, 698.46, 932.33, 1174.66, 932.33, 698.46, 466.16, 932.33,
  523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 523.25, 783.99,
];

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private stepIndex = 0;
  private musicTimer: number | null = null;
  private isMusicPlaying = false;
  private currentPhase = 0;
  private track: LevelId = 'level1';

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  public isMuted() {
    return this.muted;
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.24, this.ctx.currentTime, 0.015);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public setTrack(track: LevelId) {
    if (this.track === track) return;
    this.track = track;
    if (this.isMusicPlaying) {
      this.stopMusic();
      this.startMusic();
    }
  }

  public unlock() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.24;
      this.masterGain.connect(this.ctx.destination);
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.4);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.round((Math.random() * 2 - 1) * 4) / 4;
    }
    this.noiseBuffer = buffer;
  }

  public setPhase(phaseIndex: number) {
    this.currentPhase = phaseIndex;
  }

  public startMusic() {
    this.unlock();
    if (this.isMusicPlaying) return;
    this.isMusicPlaying = true;
    this.stepIndex = 0;
    const bpm = this.track === 'level2' ? LEVEL2_BPM : LEVEL1_BPM;
    const stepMs = (60 / bpm / 4) * 1000;
    this.scheduleStep();
    this.musicTimer = window.setInterval(() => {
      if (this.isMusicPlaying) {
        this.scheduleStep();
      }
    }, stepMs);
  }

  public stopMusic() {
    this.isMusicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playNoise(duration: number, gainPeak: number, filterFreq: number, filterType: BiquadFilterType = 'highpass') {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  private scheduleStep() {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') {
      this.stepIndex = (this.stepIndex + 1) % 32;
      return;
    }

    const now = this.ctx.currentTime;
    const step = this.stepIndex;

    if (this.track === 'level2') {
      // LEVEL 2: «За небесами» — bright uplifting sky-chiptune beat
      if (step % 4 === 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(195, now);
        osc.frequency.exponentialRampToValueAtTime(52, now + 0.09);
        gain.gain.setValueAtTime(0.45, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.11);
      }

      // Shimmering double hi-hat for airy sky pace
      if (step % 2 === 1) {
        this.playNoise(0.024, 0.05, 8200, 'highpass');
      }
      if (step % 8 === 4) {
        this.playNoise(0.06, 0.13, 2600, 'bandpass');
      }

      // Bouncy triangle/saw bass in F major
      const bassFreq = L2_BASS[step];
      if (bassFreq) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const flip = this.currentPhase === 8 ? 1.059 : 1;
        osc.frequency.setValueAtTime((bassFreq / 2) * flip, now);
        gain.gain.setValueAtTime(0.32, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.19);
      }

      // Sparkling sky lead + fast crystalline harp during ship finale
      const isSkyShip = this.currentPhase >= 7;
      const isMidShift = this.currentPhase === 6;
      const seq = isSkyShip ? L2_SKY_ARP : L2_LEAD;
      const freq = seq[step];
      if (freq) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = isSkyShip ? 'triangle' : 'square';
        const shift = isMidShift ? 1.122 : 1; // noticeably lifts melody when sky changes!
        osc.frequency.setValueAtTime(freq * shift, now);
        gain.gain.setValueAtTime(isSkyShip ? 0.16 : 0.085, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + (isSkyShip ? 0.12 : 0.17));
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + (isSkyShip ? 0.13 : 0.18));
      }

      this.stepIndex = (this.stepIndex + 1) % 32;
      return;
    }

    // LEVEL 1: «Free Dash» — classic driving arcade chiptune
    if (step % 4 === 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.085);
      gain.gain.setValueAtTime(0.55, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    if (step % 8 === 4) {
      this.playNoise(0.075, 0.16, 1800, 'bandpass');
    }

    if (step % 2 === 0 && step % 4 !== 0) {
      this.playNoise(0.028, 0.055, 6500, 'highpass');
    }

    const bassFreq = L1_BASS[step];
    if (bassFreq) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const pitchMul = this.currentPhase === 2 ? 1.122 : 1;
      osc.frequency.setValueAtTime(bassFreq * pitchMul, now);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.17);
    }

    const isShip = this.currentPhase >= 1 && this.currentPhase <= 3;
    const seq = isShip ? L1_SHIP_ARP : L1_LEAD;
    const freq = seq[step];
    if (freq) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      const finaleShift = this.currentPhase === 4 ? 1.059 : 1;
      osc.frequency.setValueAtTime(freq * finaleShift, now);
      gain.gain.setValueAtTime(isShip ? 0.085 : 0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isShip ? 0.095 : 0.15));
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + (isShip ? 0.1 : 0.16));
    }

    this.stepIndex = (this.stepIndex + 1) % 32;
  }

  public playJump() {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(590, now + 0.085);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playPad() {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(990, now + 0.14);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playShipPortal() {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [330, 494, 659, 988];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.15, t + 0.07);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  public playPortal(inverted = false) {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(inverted ? 720 : 280, now);
    osc.frequency.exponentialRampToValueAtTime(inverted ? 240 : 820, now + 0.18);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playDeath() {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.playNoise(0.28, 0.42, 950, 'lowpass');

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.26);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.29);
  }

  public playVictory() {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = this.track === 'level2'
      ? [698.46, 880.0, 1046.5, 880.0, 1396.91, 1760.0]
      : [523.25, 659.25, 783.99, 659.25, 1046.5, 1318.51];
    const times = [0, 0.08, 0.16, 0.24, 0.34, 0.48];
    const durs = [0.09, 0.09, 0.09, 0.1, 0.18, 0.65];

    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      const t = now + times[i];
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + durs[i]);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + durs[i] + 0.02);
    });
  }

  public playCheckpoint() {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [659.25, 987.77];
    notes.forEach((f, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playCheckpointRemove() {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.09);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public destroy() {
    this.stopMusic();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
