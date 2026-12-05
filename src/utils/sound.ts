function getAudioContext(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    return AudioCtx ? new AudioCtx() : null;
  } catch {
    return null;
  }
}

function playToneSequence(
  notes: {freq: number; delay: number; duration: number; type?: OscillatorType; volume?: number}[]
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    notes.forEach(({freq, delay, duration, type = 'sine', volume = 0.1}) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + delay;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    });
  } catch {
    // Audio playback blocked or unavailable
  }
}

export function playAlarmChime(): void {
  playToneSequence([
    {freq: 523.25, delay: 0, duration: 0.28, volume: 0.12},
    {freq: 659.25, delay: 0.14, duration: 0.28, volume: 0.12},
    {freq: 783.99, delay: 0.28, duration: 0.36, volume: 0.14},
  ]);
}

export function playSuccessSound(enabled: boolean): void {
  if (!enabled) return;
  playToneSequence([
    {freq: 587.33, delay: 0, duration: 0.14, type: 'triangle', volume: 0.08},
    {freq: 880, delay: 0.09, duration: 0.22, type: 'triangle', volume: 0.1},
  ]);
}

export function playLevelUpSound(enabled: boolean): void {
  if (!enabled) return;
  playToneSequence([
    {freq: 523.25, delay: 0, duration: 0.16, type: 'triangle', volume: 0.1},
    {freq: 659.25, delay: 0.1, duration: 0.16, type: 'triangle', volume: 0.1},
    {freq: 783.99, delay: 0.2, duration: 0.18, type: 'triangle', volume: 0.11},
    {freq: 1046.5, delay: 0.32, duration: 0.38, type: 'triangle', volume: 0.13},
  ]);
}

export function playFocusCompleteSound(enabled: boolean): void {
  if (!enabled) return;
  playToneSequence([
    {freq: 659.25, delay: 0, duration: 0.25, type: 'sine', volume: 0.12},
    {freq: 783.99, delay: 0.18, duration: 0.25, type: 'sine', volume: 0.12},
    {freq: 1046.5, delay: 0.36, duration: 0.45, type: 'sine', volume: 0.14},
  ]);
}
