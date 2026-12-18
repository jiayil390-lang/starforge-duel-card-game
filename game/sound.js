// Starforge Duel — synthesized sound effects (WebAudio, no audio files).
'use strict';

const SoundFX = (() => {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted || !ensureContext()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain || 0.12, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  function arpeggio(notes, step, type) {
    notes.forEach((n, i) => setTimeout(() => tone(n, 0.22, type || 'triangle', 0.12), i * step));
  }

  return {
    unlock() { ensureContext(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    playCard(element) {
      const base = { ember: 220, tide: 330, thorn: 262, star: 523 }[element] || 330;
      tone(base, 0.16, 'triangle', 0.14, base * 1.5);
    },
    hit(big) { tone(big ? 90 : 140, 0.25, 'sawtooth', 0.16, 50); },
    shieldUp() { tone(440, 0.2, 'sine', 0.1, 660); },
    heal() { arpeggio([523, 659, 784], 90); },
    draw() { tone(700, 0.08, 'sine', 0.06, 900); },
    turn() { tone(392, 0.14, 'triangle', 0.1); },
    denied() { tone(160, 0.15, 'square', 0.07, 120); },
    victory() { arpeggio([523, 659, 784, 1047, 1319], 140); },
    defeat() { arpeggio([392, 330, 262, 196], 200, 'sine'); },
  };
})();
