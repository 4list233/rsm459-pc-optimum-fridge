/**
 * F1 / build brief item 1: a WebAudio "beep" on each successful scan — no asset files, per
 * the build brief. A fresh AudioContext per call (rather than one kept alive for the app's
 * lifetime) is the simplest thing that stays correct across browsers: Safari aggressively
 * suspends a context between user gestures, and the scan flow is driven by discrete taps/
 * scans rather than a continuous audio session anyway (see ASSUMPTIONS.md).
 */

type AudioContextCtor = typeof AudioContext;

function getAudioContextCtor(): AudioContextCtor | undefined {
  return window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
}

let loggedUnavailableOnce = false;

/** Plays a short confirmation beep. No-ops (with a one-time log) if Web Audio isn't available. */
export function playScanBeep(frequencyHz = 880, durationMs = 120): void {
  const AudioCtor = getAudioContextCtor();
  if (!AudioCtor) {
    // Some browsers/test environments (e.g. jsdom) have no Web Audio API at all. The scan
    // flow must not throw just because the beep can't play — log once instead of an empty
    // catch, so a missing beep is visible in the console rather than silently swallowed.
    if (!loggedUnavailableOnce) {
      console.info('[audio] Web Audio API unavailable; skipping checkout beep.');
      loggedUnavailableOnce = true;
    }
    return;
  }

  const ctx = new AudioCtor();
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = frequencyHz;
  gain.gain.setValueAtTime(0.15, ctx.currentTime);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + durationMs / 1000);
  oscillator.onended = () => {
    void ctx.close();
  };
}
