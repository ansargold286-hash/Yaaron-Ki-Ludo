const DHOL_AUDIO_SRC =
  '/assets/aistudio/Best_Punjabi_Bhangra_dhol_beat_MP3_160K__fefe11e4.mp3';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterOut: AudioNode | null = null;
  private muted = false;
  private heartbeatTimer: number | null = null;
  private dholAudio: HTMLAudioElement | null = null;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-12, this.ctx.currentTime);
        compressor.knee.setValueAtTime(18, this.ctx.currentTime);
        compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
        compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
        compressor.release.setValueAtTime(0.15, this.ctx.currentTime);
        compressor.connect(this.ctx.destination);
        this.masterOut = compressor;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopHeartbeat();
      this.stopDholBeat();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  private speakVoice(phrase: string) {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(phrase);
      const voices = synth.getVoices();
      const preferredVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('ur')) ||
        voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
        voices[0];
      if (preferredVoice) {
        utterance.voice = preferredVoice;
        utterance.lang = preferredVoice.lang;
      } else {
        utterance.lang = 'hi-IN';
      }
      utterance.rate = 1.04;
      utterance.pitch = 1.15;
      utterance.volume = 0.92;
      synth.speak(utterance);
    } catch {
      // Fallback safely to chime only
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterOut ?? ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  private playNoiseBurst(
    duration: number,
    filterFreq: number,
    q = 2.4,
    gainPeak = 0.25,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const sampleCount = Math.max(64, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime + delay);
    filter.Q.setValueAtTime(q, ctx.currentTime + delay);

    const gain = ctx.createGain();
    const now = ctx.currentTime + delay;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterOut ?? ctx.destination);
    source.start(now);
    source.stop(now + duration + 0.015);
  }

  private playHeartbeatBeat() {
    if (this.muted) return;
    // Double-thump "lub-dub" suspenseful heartbeat
    this.playTone(84, 0.14, 'sine', 0.22, 0, 38);
    this.playTone(125, 0.08, 'triangle', 0.09, 0, 52);
    this.playTone(72, 0.16, 'sine', 0.17, 0.2, 34);
    this.playTone(105, 0.09, 'triangle', 0.065, 0.2, 46);
  }

  startHeartbeat() {
    if (this.muted || typeof window === 'undefined') return;
    if (this.heartbeatTimer !== null) return;
    this.playHeartbeatBeat();
    this.heartbeatTimer = window.setInterval(() => {
      if (this.muted) {
        this.stopHeartbeat();
        return;
      }
      this.playHeartbeatBeat();
    }, 680);
  }

  stopHeartbeat() {
    if (this.heartbeatTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  playDiceRoll() {
    // Dedicated, loud real-Ludo dice shaker + wooden board clacks + settle pop
    const rattleTimes = [0, 0.048, 0.098, 0.15, 0.204];
    const rattleFreqs = [880, 1080, 790, 1140, 940];
    rattleTimes.forEach((t, i) => {
      this.playNoiseBurst(0.028, 1750 + i * 160, 2.2, 0.44, t);
      this.playTone(rattleFreqs[i], 0.042, 'triangle', 0.34, t, rattleFreqs[i] * 0.56);
      this.playTone(rattleFreqs[i] * 1.45, 0.026, 'sine', 0.2, t + 0.004, 460);
    });
    // Loud punchy settle clack when dice lands
    this.playNoiseBurst(0.036, 1300, 1.8, 0.46, 0.26);
    this.playTone(540, 0.08, 'sine', 0.42, 0.26, 820);
  }

  playHop(step = 0) {
    // Dedicated, loud real-Ludo pawn step sound (completely distinct from dice roll)
    const base = 420 + (step % 6) * 32;
    this.playTone(base, 0.068, 'sine', 0.46, 0, base * 1.55);
    this.playTone(base * 1.9, 0.036, 'triangle', 0.3, 0.004, base * 2.2);
    this.playNoiseBurst(0.014, 2400, 2.8, 0.24, 0);
  }

  playRelease() {
    // Crisp, loud pawn yard-exit chime
    this.playTone(587.33, 0.09, 'sine', 0.28, 0, 760);
    this.playTone(880, 0.14, 'triangle', 0.3, 0.065, 1046.5);
  }

  playYardExitVoice() {
    // Bold sparkle chime + yard-exit voice line
    this.playTone(659.25, 0.08, 'triangle', 0.075, 0, 880);
    this.playTone(987.77, 0.14, 'sine', 0.08, 0.06, 1174.66);
    this.speakVoice('Main ab bahar aa gayi hoon, sab ke chhakke chhurwati hoon');
  }

  playSafeSpot() {
    // Bright protective shield chime
    this.playTone(523.25, 0.1, 'sine', 0.08, 0);
    this.playTone(659.25, 0.11, 'sine', 0.08, 0.06);
    this.playTone(1046.5, 0.2, 'triangle', 0.09, 0.12);
    this.speakVoice('Main safe ho gayi hoon');
  }

  playTripleSixForfeit() {
    // Dramatic descending forfeit buzz when a 3rd consecutive 6 cancels all three 6s
    this.playTone(420, 0.12, 'sawtooth', 0.075, 0, 260);
    this.playTone(300, 0.14, 'sawtooth', 0.075, 0.11, 165);
    this.playTone(210, 0.22, 'triangle', 0.085, 0.22, 95);
  }

  startDholBeat(loop = true) {
    if (this.muted || typeof window === 'undefined') return;
    try {
      if (!this.dholAudio) {
        this.dholAudio = new Audio(DHOL_AUDIO_SRC);
        this.dholAudio.preload = 'auto';
      }
      this.dholAudio.pause();
      this.dholAudio.currentTime = 0;
      this.dholAudio.loop = loop;
      this.dholAudio.volume = 0.85;
      void this.dholAudio.play().catch(() => {
        this.playDholCelebration();
      });
    } catch {
      this.playDholCelebration();
    }
  }

  stopDholBeat() {
    if (this.dholAudio) {
      this.dholAudio.pause();
      this.dholAudio.currentTime = 0;
    }
  }

  playDholCelebration() {
    const ctx = this.getContext();
    if (!ctx) return;

    // Synthesized fallback Punjabi Jhoomar Dhol beat
    const playDagga = (delay: number, accent = 1) => {
      this.playTone(148, 0.19, 'sine', 0.16 * accent, delay, 52);
      this.playTone(195, 0.09, 'triangle', 0.08 * accent, delay, 78);
    };
    const playTilli = (delay: number, accent = 1) => {
      this.playTone(470, 0.065, 'triangle', 0.09 * accent, delay, 230);
      this.playTone(860, 0.032, 'square', 0.035 * accent, delay, 380);
    };

    const barDuration = 0.72;
    for (let bar = 0; bar < 4; bar++) {
      const base = bar * barDuration;
      playDagga(base, 1.05);
      playTilli(base, 0.9);
      playDagga(base + 0.18, 0.65);
      playTilli(base + 0.27, 0.85);
      playTilli(base + 0.36, 1.0);
      playTilli(base + 0.45, 0.7);
      playDagga(base + 0.54, 1.0);
      playTilli(base + 0.63, 0.95);
    }
  }

  playCapture() {
    this.playTone(360, 0.14, 'sawtooth', 0.08, 0, 110);
    this.playTone(180, 0.18, 'triangle', 0.09, 0.04, 75);
  }

  playHome() {
    this.playTone(523.25, 0.1, 'triangle', 0.075, 0);
    this.playTone(659.25, 0.1, 'triangle', 0.075, 0.08);
    this.playTone(783.99, 0.18, 'triangle', 0.085, 0.16);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.24, 'triangle', 0.085, idx * 0.11);
    });
  }

  playTurnPass() {
    this.playTone(260, 0.07, 'sine', 0.04, 0, 200);
  }

  playBattleIntro() {
    this.playTone(170, 0.22, 'sawtooth', 0.06, 0, 440);
    this.playTone(260, 0.2, 'triangle', 0.07, 0.05, 620);
  }

  playBattleStrike(combo = 0) {
    const startFreq = combo === 0 ? 340 : 420;
    this.playTone(startFreq, 0.11, 'sawtooth', 0.085, 0, 88);
    this.playTone(760 + combo * 140, 0.08, 'square', 0.05, 0.02, 220);
  }

  playBattleKnockback() {
    this.playTone(520, 0.14, 'sawtooth', 0.09, 0, 95);
    this.playTone(210, 0.28, 'triangle', 0.1, 0.03, 55);
    this.playTone(680, 0.18, 'sine', 0.055, 0.06, 180);
  }

  playReverseRetreatStep(step = 0) {
    const freq = Math.max(220, 620 - (step % 10) * 32);
    this.playTone(freq, 0.035, 'triangle', 0.035, 0, freq * 0.78);
  }

  playCoinGain() {
    [784, 987.77, 1174.66, 1567.98].forEach((freq, idx) => {
      this.playTone(freq, 0.14, 'triangle', 0.075, idx * 0.065);
    });
  }

  playCoinLoss() {
    this.playTone(330, 0.16, 'triangle', 0.18, 0, 210);
    this.playTone(210, 0.24, 'sine', 0.2, 0.12, 110);
  }

  playHouseDholHit() {
    // Energetic short dhol dagga + tilli burst for a house's animation start
    const hits = [0, 0.18, 0.36, 0.54, 0.72];
    hits.forEach((delay, idx) => {
      const accent = idx % 2 === 0 ? 1 : 0.8;
      this.playTone(148, 0.19, 'sine', 0.38 * accent, delay, 52);
      this.playTone(205, 0.09, 'triangle', 0.2 * accent, delay, 80);
      this.playTone(490, 0.065, 'triangle', 0.2 * accent, delay + 0.06, 240);
      this.playNoiseBurst(0.025, 900, 1.8, 0.16 * accent, delay);
    });
  }

  playEmojiAngry() {
    // Grumpy double-growl / frustrated buzz for angry emoji inside house
    this.playTone(175, 0.15, 'sawtooth', 0.24, 0, 115);
    this.playTone(135, 0.14, 'square', 0.14, 0.02, 88);
    this.playTone(158, 0.22, 'sawtooth', 0.26, 0.17, 92);
    this.playTone(112, 0.2, 'square', 0.15, 0.18, 72);
  }

  playEmojiCry() {
    // Descending mournful sobbing "wah-wah-waaah" for crying emoji inside house
    this.playTone(620, 0.16, 'sine', 0.26, 0, 440);
    this.playTone(540, 0.18, 'sine', 0.26, 0.17, 360);
    this.playTone(460, 0.32, 'sine', 0.28, 0.36, 240);
    this.playTone(460, 0.24, 'triangle', 0.12, 0.37, 250);
  }

  playEmojiCool() {
    // Confident cool sunglasses swagger chime ("bling-yeah!")
    this.playTone(330, 0.1, 'triangle', 0.24, 0, 495);
    this.playTone(659.25, 0.12, 'triangle', 0.26, 0.09, 880);
    this.playTone(1318.5, 0.22, 'sine', 0.24, 0.18, 1567.98);
  }

  playEmojiHappy() {
    // Cheerful bouncy happy major arpeggio for post-knockout house celebration
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      this.playTone(freq, 0.15, 'triangle', 0.26, idx * 0.075, freq * 1.04);
    });
  }
}

export const soundEngine = new SoundEngine();
