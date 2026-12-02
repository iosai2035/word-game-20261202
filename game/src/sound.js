// Synthesised sound for Rung & Riddle, made with WebAudio and nothing else:
// no audio files, no network, just short oscillator notes. Sound starts
// only after the player's first key or click, as browsers require.
let context = null;
let muted = false;

/** True while the player has sound switched off. */
export function isMuted() {
  return muted;
}

/** Flip the mute switch and report the new state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

function audio() {
  if (context === null) {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

/** One short note: a sine or triangle tone that fades out. */
function note(frequency, seconds, type, when, loudness) {
  const ctx = audio();
  if (ctx === null || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  const start = ctx.currentTime + when;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(loudness, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

/** A soft tick for typing a letter. */
export function playType() {
  note(660, 0.07, 'sine', 0, 0.08);
}

/** A warm click for pressing a button. */
export function playClick() {
  note(440, 0.08, 'triangle', 0, 0.1);
}

/** A bright two-note chime for a good step up the ladder. */
export function playGood() {
  note(523.25, 0.12, 'triangle', 0, 0.16);
  note(783.99, 0.18, 'triangle', 0.09, 0.16);
}

/** A low buzz for a rejected word. */
export function playBad() {
  note(160, 0.22, 'sawtooth', 0, 0.07);
  note(110, 0.25, 'sawtooth', 0.05, 0.07);
}

/** A rising arpeggio for finishing a ladder. */
export function playLadderWin() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => note(freq, 0.22, 'triangle', i * 0.11, 0.16));
}

/** A longer fanfare for finishing the whole game. */
export function playGameWin() {
  [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((freq, i) => note(freq, 0.25, 'triangle', i * 0.13, 0.16));
}

/** A gentle single note for spending a hint. */
export function playHint() {
  note(880, 0.15, 'sine', 0, 0.1);
}
