// A soft WebAudio pad: two slow sine chords breathing against each other.
// It is created only after the player's first gesture (browsers require one),
// and it never plays a melody or a beat — just a warm wash that setQuiet()
// lowers in step with the dimming scene until it is barely there.

const CHORD_A = [130.81, 196.0, 246.94, 329.63];
const CHORD_B = [110.0, 164.81, 220.0, 293.66];
const CROSSFADE_SECONDS = 9;

export function createNightAudio() {
  let context = null;
  let masterGain = null;
  let filter = null;
  let timer = null;
  let quietLevel = 0;

  function buildChord(frequencies, startAt, duration) {
    for (const frequency of frequencies) {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      const voice = context.createGain();
      voice.gain.setValueAtTime(0, startAt);
      voice.gain.linearRampToValueAtTime(0.05, startAt + duration * 0.35);
      voice.gain.linearRampToValueAtTime(0, startAt + duration);
      osc.connect(voice).connect(filter);
      osc.start(startAt);
      osc.stop(startAt + duration + 0.1);
    }
  }

  function scheduleLoop() {
    if (!context) return;
    const now = context.currentTime + 0.05;
    buildChord(CHORD_A, now, CROSSFADE_SECONDS * 2);
    buildChord(CHORD_B, now + CROSSFADE_SECONDS, CROSSFADE_SECONDS * 2);
    timer = window.setTimeout(scheduleLoop, CROSSFADE_SECONDS * 2000);
  }

  return {
    /** Start the pad. Safe to call on every gesture; only the first builds it. */
    begin() {
      if (context) {
        if (context.state === 'suspended') context.resume();
        return;
      }
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      context = new AudioCtor();
      filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 720;
      masterGain = context.createGain();
      masterGain.gain.value = 0.55;
      filter.connect(masterGain).connect(context.destination);
      scheduleLoop();
    },
    /** 0 keeps the opening volume; 1 fades the pad to a whisper and dulls it. */
    setQuiet(level) {
      quietLevel = Math.min(1, Math.max(0, level));
      if (!context || !masterGain || !filter) return;
      const t = context.currentTime;
      masterGain.gain.setTargetAtTime(0.55 * (1 - quietLevel * 0.88), t, 0.8);
      filter.frequency.setTargetAtTime(720 - quietLevel * 430, t, 0.8);
    },
    stop() {
      if (timer !== null) window.clearTimeout(timer);
      if (context) context.close();
      context = null;
    },
  };
}
