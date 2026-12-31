/**
 * Synthétiseur Web Audio API 100 % procédural (zéro fichier externe requis).
 * Ambiance nocturne douce + carillons d'interaction + feux d'artifice.
 */

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientTimer: number | null = null;
  private muted = false;
  private started = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.32, this.ctx.currentTime, 0.08);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public initAndStart(startMuted = false): void {
    this.muted = startMuted;
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      this.setMuted(startMuted);
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = startMuted ? 0 : 0.32;
    this.masterGain.connect(this.ctx.destination);
    this.started = true;

    this.startAmbientLoop();
    this.startCrickets();
  }

  private startAmbientLoop(): void {
    if (!this.ctx || !this.masterGain) return;

    // Nappes nocturnes chaleureuses (accords majeurs 7e / 9e très doux)
    const chords = [
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 246.94, 293.66, 392.0], // Em9
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [146.83, 220.0, 293.66, 369.99]  // D6/9
    ];
    let idx = 0;

    const playPad = () => {
      if (!this.ctx || !this.masterGain || this.ctx.state === 'closed') return;
      const now = this.ctx.currentTime;
      const notes = chords[idx % chords.length];
      idx++;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 820;
      filter.connect(this.masterGain);

      notes.forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.12);

        env.gain.setValueAtTime(0.0001, now + i * 0.12);
        env.gain.exponentialRampToValueAtTime(i === 0 ? 0.14 : 0.08, now + i * 0.12 + 0.8);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 4.8);

        osc.connect(env);
        env.connect(filter);
        osc.start(now + i * 0.12);
        osc.stop(now + 5.0);
      });
    };

    playPad();
    this.ambientTimer = window.setInterval(playPad, 4400);
  }

  /** Grillons de la nuit */
  private startCrickets(): void {
    const chirp = (freq: number) => {
      if (!this.ctx || !this.masterGain || this.ctx.state === 'closed') return;
      if (!this.muted) {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.frequency.value = freq;
        env.gain.setValueAtTime(0, now);
        for (let i = 0; i < 4; i++) {
          env.gain.linearRampToValueAtTime(0.014, now + i * 0.055 + 0.012);
          env.gain.linearRampToValueAtTime(0, now + i * 0.055 + 0.04);
        }
        osc.connect(env);
        env.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.25);
      }
      window.setTimeout(() => chirp(freq), 500 + Math.random() * 1100);
    };
    chirp(4300);
    chirp(4850);
  }

  /** Bruit de pas discret sur les pavés */
  public playStep(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const size = Math.floor(this.ctx.sampleRate * 0.09);
    const buffer = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (size * 0.18));
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900 + Math.random() * 500;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.22;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start(now);
  }

  /** Petit carillon doux lors d'une interaction UI */
  public playChime(baseFreq = 587.33): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [baseFreq, baseFreq * 1.25, baseFreq * 1.5];

    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);

      env.gain.setValueAtTime(0.0001, now + i * 0.07);
      env.gain.exponentialRampToValueAtTime(0.18, now + i * 0.07 + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.65);

      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.7);
    });
  }

  /** Arpège magique pour la remise des fleurs ou l'éclosion du jardin */
  public playBloom(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const scale = [523.25, 659.25, 783.99, 987.77, 1046.5];

    scale.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);

      env.gain.setValueAtTime(0.0001, now + i * 0.075);
      env.gain.exponentialRampToValueAtTime(0.16, now + i * 0.075 + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.075 + 0.85);

      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.9);
    });
  }

  /** Éclat doux de feu d'artifice (bruit filtré + scintillement) */
  public playFireworkBurst(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const bufferSize = Math.floor(this.ctx.sampleRate * 0.45);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.24));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(650 + Math.random() * 550, now);
    filter.Q.value = 0.85;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.32, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    noise.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    noise.start(now);

    // Détonation grave
    const boom = this.ctx.createOscillator();
    const boomEnv = this.ctx.createGain();
    boom.frequency.setValueAtTime(110, now);
    boom.frequency.exponentialRampToValueAtTime(38, now + 0.5);
    boomEnv.gain.setValueAtTime(0.4, now);
    boomEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    boom.connect(boomEnv);
    boomEnv.connect(this.masterGain);
    boom.start(now);
    boom.stop(now + 0.62);

    // Petite étincelle aiguë
    const sparkle = this.ctx.createOscillator();
    const sEnv = this.ctx.createGain();
    sparkle.type = 'sine';
    sparkle.frequency.setValueAtTime(980 + Math.random() * 600, now + 0.04);
    sEnv.gain.setValueAtTime(0.0001, now + 0.04);
    sEnv.gain.exponentialRampToValueAtTime(0.07, now + 0.07);
    sEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    sparkle.connect(sEnv);
    sEnv.connect(this.masterGain);
    sparkle.start(now + 0.04);
    sparkle.stop(now + 0.38);
  }

  public dispose(): void {
    if (this.ambientTimer !== null) {
      clearInterval(this.ambientTimer);
    }
    if (this.ctx) {
      void this.ctx.close();
    }
  }
}
