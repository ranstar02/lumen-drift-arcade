// audio.js — tiny WebAudio synthesizer for LUMEN DRIFT.
// Every sound is built from oscillators at play time: no audio files,
// no network, just a few shaped tones. The context is created lazily
// on the first user gesture, so browsers never block it.

import { AUDIO } from './config.js';

export function createSoundBank() {
  let context = null;
  let master = null;
  let muted = false;

  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return true;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;
    context = new AudioContextClass();
    master = context.createGain();
    master.gain.value = AUDIO.masterGain;
    master.connect(context.destination);
    return true;
  }

  // One short tone: an oscillator swept from `fromHz` to `toHz`
  // through a gain envelope that attacks fast and decays cleanly.
  function tone({ type, fromHz, toHz, duration, volume, delay = 0 }) {
    if (!ensureContext() || muted) return;
    const start = context.currentTime + delay;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fromHz, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  // A burst of filtered noise, used for explosions and dash whooshes.
  function noiseBurst({ duration, volume, lowHz, delay = 0 }) {
    if (!ensureContext() || muted) return;
    const start = context.currentTime + delay;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowHz;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  return {
    // Call from any key/click handler so the context is allowed to start.
    unlock() {
      ensureContext();
    },

    pickup(comboStep) {
      // The pitch climbs with the combo, so a hot streak sounds hot.
      const base = 520 + Math.min(comboStep, 8) * 55;
      tone({ type: 'sine', fromHz: base, toHz: base * 1.6, duration: 0.14, volume: 0.5 });
      tone({ type: 'triangle', fromHz: base * 2, toHz: base * 2.4, duration: 0.1, volume: 0.18, delay: 0.03 });
    },

    surgePickup() {
      tone({ type: 'sine', fromHz: 660, toHz: 1320, duration: 0.22, volume: 0.55 });
      tone({ type: 'sine', fromHz: 990, toHz: 1980, duration: 0.2, volume: 0.3, delay: 0.07 });
    },

    dash() {
      noiseBurst({ duration: 0.18, volume: 0.35, lowHz: 2400 });
      tone({ type: 'sawtooth', fromHz: 220, toHz: 620, duration: 0.14, volume: 0.12 });
    },

    mineDestroyed() {
      noiseBurst({ duration: 0.22, volume: 0.4, lowHz: 1600 });
      tone({ type: 'square', fromHz: 320, toHz: 90, duration: 0.2, volume: 0.22 });
    },

    explosion() {
      noiseBurst({ duration: 0.5, volume: 0.6, lowHz: 900 });
      tone({ type: 'sawtooth', fromHz: 180, toHz: 38, duration: 0.45, volume: 0.4 });
    },

    waveClear() {
      [523, 659, 784, 1047].forEach((hz, i) => {
        tone({ type: 'triangle', fromHz: hz, toHz: hz, duration: 0.18, volume: 0.3, delay: i * 0.09 });
      });
    },

    gameOver() {
      [392, 330, 262, 196].forEach((hz, i) => {
        tone({ type: 'triangle', fromHz: hz, toHz: hz * 0.94, duration: 0.3, volume: 0.32, delay: i * 0.16 });
      });
    },

    toggleMute() {
      muted = !muted;
      return muted;
    },

    isMuted() {
      return muted;
    },
  };
}
