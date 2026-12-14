// sound-synth.js — every sound is synthesised with WebAudio: the cast
// whoosh, the plip, the bite alarm, reel clicks, the splash of a landed
// fish, and the coin chime at the shop. No audio files, no network.

export function createSoundSynth() {
  let audioContext = null;
  let masterGain = null;

  function ensureContext() {
    if (audioContext) {
      if (audioContext.state === 'suspended') audioContext.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    audioContext = new AudioCtor();
    masterGain = audioContext.createGain();
    masterGain.gain.value = 0.5;
    masterGain.connect(audioContext.destination);
    return true;
  }

  function tone(frequency, duration, type, volume, slideTo) {
    if (!ensureContext()) return;
    const start = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), start + duration);
    gain.gain.setValueAtTime(volume || 0.18, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  function noiseBurst(duration, volume, filterFrequency) {
    if (!ensureContext()) return;
    const start = audioContext.currentTime;
    const bufferSize = Math.max(1, Math.floor(audioContext.sampleRate * duration));
    const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      samples[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    const filter = audioContext.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFrequency || 900;
    filter.Q.value = 0.8;
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    source.start(start);
  }

  return {
    unlockAudio() { ensureContext(); },
    setMuted(muted) {
      if (masterGain) masterGain.gain.value = muted ? 0 : 0.5;
    },
    playCastWhoosh(power) {
      noiseBurst(0.32, 0.12 + power * 0.14, 500 + power * 900);
    },
    playPlip() {
      tone(620, 0.16, 'sine', 0.16, 180);
      noiseBurst(0.1, 0.05, 1400);
    },
    playNibble() {
      tone(880, 0.07, 'triangle', 0.07, 660);
    },
    playBiteAlarm() {
      tone(1180, 0.12, 'square', 0.1, 1180);
      setTimeout(() => tone(1560, 0.16, 'square', 0.1, 1560), 90);
    },
    playHookSet() {
      noiseBurst(0.14, 0.16, 700);
      tone(240, 0.18, 'triangle', 0.14, 420);
    },
    playReelClick(tension) {
      tone(1500 + tension * 900, 0.03, 'square', 0.035);
    },
    playLineStrain() {
      tone(190, 0.22, 'sawtooth', 0.05, 260);
    },
    playLineSnap() {
      noiseBurst(0.2, 0.22, 2400);
      tone(900, 0.3, 'sawtooth', 0.1, 120);
    },
    playSplash(big) {
      noiseBurst(big ? 0.55 : 0.3, big ? 0.3 : 0.16, big ? 600 : 900);
      tone(big ? 160 : 220, 0.3, 'sine', 0.12, 70);
    },
    playCoinChime() {
      tone(1320, 0.12, 'triangle', 0.14);
      setTimeout(() => tone(1760, 0.2, 'triangle', 0.14), 80);
      setTimeout(() => tone(2210, 0.26, 'triangle', 0.1), 170);
    },
    playCatchFanfare(rarity) {
      const notes = rarity === 'legendary' ? [523, 659, 784, 1046, 1318]
        : rarity === 'rare' ? [523, 659, 784, 1046]
        : [523, 659, 784];
      notes.forEach((frequency, index) => {
        setTimeout(() => tone(frequency, 0.34, 'triangle', 0.15), index * 110);
      });
    },
    playPanelOpen() {
      tone(440, 0.1, 'triangle', 0.08, 560);
    },
    playEveningBell() {
      tone(392, 1.1, 'sine', 0.16, 390);
      setTimeout(() => tone(587, 0.9, 'sine', 0.1, 585), 240);
    },
  };
}
