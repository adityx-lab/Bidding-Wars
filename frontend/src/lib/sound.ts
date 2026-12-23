// Lightweight Web Audio API sound synthesizer — zero external audio assets needed.

let ctx: AudioContext | null = null;
let muted = false;

export function setSoundMuted(value: boolean) {
  muted = value;
}

export function isSoundMuted(): boolean {
  return muted;
}

function getCtx(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  return ctx;
}

function tone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0,
  freqEnd?: number,
) {
  const audio = getCtx();
  if (!audio) return;
  const start = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + duration);
  }
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playBidSound(isJump = false) {
  if (isJump) {
    tone(520, 0.09, 'triangle', 0.1, 0, 740);
    tone(780, 0.12, 'triangle', 0.1, 0.07, 980);
  } else {
    tone(660, 0.07, 'triangle', 0.08, 0, 780);
  }
}

export function playTickSound(urgent = false) {
  tone(urgent ? 980 : 620, 0.045, 'square', urgent ? 0.045 : 0.025);
}

export function playGavelSold() {
  // Double wooden gavel knock + bright turf chime
  tone(175, 0.11, 'triangle', 0.2, 0, 68);
  tone(155, 0.13, 'triangle', 0.22, 0.14, 62);
  tone(523.25, 0.28, 'sine', 0.09, 0.22);
  tone(659.25, 0.34, 'sine', 0.09, 0.31);
  tone(783.99, 0.45, 'sine', 0.1, 0.4);
}

export function playUnsoldSound() {
  tone(330, 0.18, 'triangle', 0.09, 0, 260);
  tone(240, 0.28, 'triangle', 0.09, 0.16, 190);
}

export function playRtmAlert() {
  tone(587.33, 0.14, 'sawtooth', 0.05, 0);
  tone(880, 0.22, 'sawtooth', 0.055, 0.14);
}
