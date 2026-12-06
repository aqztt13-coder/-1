let audioCtx: AudioContext | null = null;
let musicIntervalId: number | null = null;
let musicNoteIndex = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextCtor) {
      audioCtx = new AudioContextCtor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0
) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const startTime = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, startTime);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  } catch {
    // Ignore audio context errors on restricted devices
  }
}

// Gentle Hijaz-inspired ambient scale notes (Hz)
const AMBIENT_NOTES = [293.66, 349.23, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63];

export function triggerHaptic(enabled: boolean, pattern: number | number[] = 12) {
  if (!enabled) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore on unsupported browsers
    }
  }
}

export const soundFx = {
  tileSelect(enabled: boolean, index = 0, vibrationEnabled = false) {
    if (vibrationEnabled) triggerHaptic(true, 10);
    if (!enabled) return;
    const baseFreq = 420 + Math.min(index, 7) * 45;
    playTone(baseFreq, 0.08, 'triangle', 0.06);
  },
  wordSolved(enabled: boolean, vibrationEnabled = false) {
    if (vibrationEnabled) triggerHaptic(true, [18, 25, 22]);
    if (!enabled) return;
    playTone(523.25, 0.14, 'sine', 0.09, 0);
    playTone(659.25, 0.16, 'sine', 0.09, 0.07);
    playTone(783.99, 0.24, 'sine', 0.1, 0.14);
  },
  bonusWord(enabled: boolean, vibrationEnabled = false) {
    if (vibrationEnabled) triggerHaptic(true, [15, 20, 15]);
    if (!enabled) return;
    playTone(587.33, 0.12, 'triangle', 0.08, 0);
    playTone(880, 0.2, 'triangle', 0.08, 0.08);
  },
  errorShake(enabled: boolean, vibrationEnabled = false) {
    if (vibrationEnabled) triggerHaptic(true, [35, 30, 35]);
    if (!enabled) return;
    playTone(210, 0.12, 'sawtooth', 0.04, 0);
    playTone(175, 0.16, 'sawtooth', 0.04, 0.08);
  },
  hintReveal(enabled: boolean, vibrationEnabled = false) {
    if (vibrationEnabled) triggerHaptic(true, 14);
    if (!enabled) return;
    playTone(698.46, 0.14, 'sine', 0.08, 0);
    playTone(932.33, 0.18, 'sine', 0.07, 0.06);
  },
  victory(enabled: boolean, vibrationEnabled = false) {
    if (vibrationEnabled) triggerHaptic(true, [25, 30, 25, 30, 45]);
    if (!enabled) return;
    playTone(523.25, 0.16, 'triangle', 0.1, 0);
    playTone(659.25, 0.16, 'triangle', 0.1, 0.1);
    playTone(783.99, 0.18, 'triangle', 0.1, 0.2);
    playTone(1046.5, 0.35, 'triangle', 0.11, 0.32);
  },
  startMusic() {
    if (typeof window === 'undefined' || musicIntervalId !== null) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    musicIntervalId = window.setInterval(() => {
      if (!audioCtx || audioCtx.state !== 'running') return;
      const note = AMBIENT_NOTES[musicNoteIndex % AMBIENT_NOTES.length];
      musicNoteIndex += 1;
      playTone(note, 0.85, 'sine', 0.022, 0);
    }, 950);
  },
  stopMusic() {
    if (musicIntervalId !== null && typeof window !== 'undefined') {
      window.clearInterval(musicIntervalId);
      musicIntervalId = null;
    }
  },
  syncMusic(enabled: boolean) {
    if (enabled) {
      soundFx.startMusic();
    } else {
      soundFx.stopMusic();
    }
  },
};
