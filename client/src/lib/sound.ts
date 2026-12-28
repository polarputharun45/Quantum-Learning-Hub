// Lightweight Web Audio API sound effects (no external audio files needed)

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const soundFx = {
  gate(muted: boolean) {
    if (muted) return;
    playTone(520, 0.09, 'triangle', 0.07);
    playTone(780, 0.09, 'sine', 0.05, 0.04);
  },
  measure(muted: boolean) {
    if (muted) return;
    playTone(300, 0.06, 'square', 0.035);
    playTone(620, 0.14, 'sine', 0.06, 0.05);
  },
  success(muted: boolean) {
    if (muted) return;
    playTone(523.25, 0.14, 'sine', 0.08, 0);
    playTone(659.25, 0.14, 'sine', 0.08, 0.08);
    playTone(783.99, 0.24, 'triangle', 0.09, 0.16);
  },
  fail(muted: boolean) {
    if (muted) return;
    playTone(220, 0.18, 'sawtooth', 0.05, 0);
    playTone(175, 0.22, 'sawtooth', 0.05, 0.12);
  },
  levelUp(muted: boolean) {
    if (muted) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, 0.22, 'triangle', 0.08, i * 0.08));
  },
  click(muted: boolean) {
    if (muted) return;
    playTone(440, 0.04, 'sine', 0.04);
  },
};
