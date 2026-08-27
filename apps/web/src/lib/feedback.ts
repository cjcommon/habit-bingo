/** Soft stamp / bingo feedback (Web Audio + Vibration API). */

let audioCtx: AudioContext | null = null;

function ctx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!audioCtx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtx = new AC();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function beep(freq: number, durationMs: number, gain = 0.04): void {
  const c = ctx();
  if (!c) return;
  void c.resume();
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  g.gain.value = gain;
  osc.connect(g);
  g.connect(c.destination);
  const now = c.currentTime;
  g.gain.setValueAtTime(gain, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + durationMs / 1000);
  osc.start(now);
  osc.stop(now + durationMs / 1000 + 0.02);
}

/** iOS Safari / WKWebView は未対応。Android WebView は VIBRATE 権限が必要。 */
export function canUseHaptic(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
}

export function vibrate(pattern: number | number[] = 30): boolean {
  if (!canUseHaptic()) return false;
  try {
    return navigator.vibrate(pattern);
  } catch {
    return false;
  }
}

export function feedbackStamp(sound: boolean, haptic: boolean): void {
  if (haptic && canUseHaptic()) vibrate(30);
  if (sound) beep(660, 60);
}

export function feedbackReach(sound: boolean, haptic: boolean): void {
  if (haptic && canUseHaptic()) vibrate([35, 50, 35]);
  if (sound) {
    beep(740, 50);
    setTimeout(() => beep(880, 70), 70);
  }
}

export function feedbackBingo(sound: boolean, haptic: boolean): void {
  if (haptic && canUseHaptic()) vibrate([40, 60, 40, 60, 80]);
  if (sound) {
    beep(523, 80);
    setTimeout(() => beep(659, 80), 90);
    setTimeout(() => beep(784, 120), 180);
  }
}
