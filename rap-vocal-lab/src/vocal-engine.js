// Rap Vocal Lab — experimental source-filter vocal synthesizer.
// A deliberately simple starting point: sawtooth excitation + vocal-tract formants.
// This is a sound-design prototype, not a natural-speech synthesizer.

const VOWELS = {
  a: { label: "あ", formants: [ { f: 800, q: 8, gain: 1.0 }, { f: 1200, q: 9, gain: 0.65 }, { f: 2600, q: 12, gain: 0.22 } ] },
  i: { label: "い", formants: [ { f: 300, q: 8, gain: 0.7 }, { f: 2300, q: 10, gain: 1.0 }, { f: 3000, q: 12, gain: 0.25 } ] },
  u: { label: "う", formants: [ { f: 350, q: 8, gain: 0.75 }, { f: 900, q: 9, gain: 0.8 }, { f: 2200, q: 12, gain: 0.2 } ] },
  e: { label: "え", formants: [ { f: 500, q: 8, gain: 0.9 }, { f: 1900, q: 9, gain: 0.85 }, { f: 2600, q: 12, gain: 0.2 } ] },
  o: { label: "お", formants: [ { f: 500, q: 8, gain: 1.0 }, { f: 900, q: 9, gain: 0.75 }, { f: 2400, q: 12, gain: 0.18 } ] }
};

export class VocalEngine {
  constructor() {
    this.context = null;
    this.master = null;
  }

  async init() {
    if (!this.context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error("このブラウザはWeb Audio APIに対応していません。");
      this.context = new AudioContextClass();
      this.master = this.context.createGain();
      this.master.gain.value = 0.7;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === "suspended") await this.context.resume();
  }

  async speakVowel(key, options = {}) {
    await this.init();
    const vowel = VOWELS[key];
    if (!vowel) throw new Error("未知の母音です。");

    const now = this.context.currentTime + 0.025;
    const duration = Math.max(0.18, options.duration ?? 0.65);
    const f0 = Math.max(70, Math.min(260, options.pitch ?? 125));
    const amplitude = Math.max(0.01, Math.min(0.8, options.volume ?? 0.22));

    const oscillator = this.context.createOscillator();
    oscillator.type = "sawtooth";
    oscillator.frequency.setValueAtTime(f0, now);

    const sourceGain = this.context.createGain();
    sourceGain.gain.setValueAtTime(0.0001, now);
    sourceGain.gain.exponentialRampToValueAtTime(amplitude, now + 0.035);
    sourceGain.gain.setValueAtTime(amplitude, now + duration * 0.72);
    sourceGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    oscillator.connect(sourceGain);

    const output = this.context.createGain();
    output.gain.value = 0.65;
    output.connect(this.master);

    for (const formant of vowel.formants) {
      const filter = this.context.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(formant.f, now);
      filter.Q.setValueAtTime(formant.q, now);
      const bandGain = this.context.createGain();
      bandGain.gain.value = formant.gain;
      sourceGain.connect(filter);
      filter.connect(bandGain);
      bandGain.connect(output);
    }

    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
    oscillator.onended = () => {
      oscillator.disconnect();
      sourceGain.disconnect();
      output.disconnect();
    };
  }

  async speakSequence(sequence, options = {}) {
    await this.init();
    const beatMs = 60000 / (options.bpm ?? 96);
    let offset = 0;
    for (const item of sequence) {
      const startDelay = offset * beatMs / 1000;
      const duration = (item.beats ?? 0.5) * beatMs / 1000;
      this.scheduleVowel(item.vowel, this.context.currentTime + startDelay, duration, item.pitch ?? options.pitch ?? 125);
      offset += item.beats ?? 0.5;
    }
  }

  scheduleVowel(key, startAt, duration, pitch) {
    const vowel = VOWELS[key];
    if (!vowel) return;
    const f0 = Math.max(70, Math.min(260, pitch));
    const oscillator = this.context.createOscillator();
    oscillator.type = "sawtooth";
    oscillator.frequency.setValueAtTime(f0, startAt);

    const sourceGain = this.context.createGain();
    sourceGain.gain.setValueAtTime(0.0001, startAt);
    sourceGain.gain.exponentialRampToValueAtTime(0.18, startAt + 0.025);
    sourceGain.gain.setValueAtTime(0.18, startAt + duration * 0.7);
    sourceGain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

    const output = this.context.createGain();
    output.connect(this.master);
    oscillator.connect(sourceGain);

    for (const formant of vowel.formants) {
      const filter = this.context.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(formant.f, startAt);
      filter.Q.setValueAtTime(formant.q, startAt);
      const bandGain = this.context.createGain();
      bandGain.gain.value = formant.gain;
      sourceGain.connect(filter);
      filter.connect(bandGain);
      bandGain.connect(output);
    }

    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.02);
    oscillator.onended = () => {
      oscillator.disconnect();
      sourceGain.disconnect();
      output.disconnect();
    };
  }
}

export const JAPANESE_VOWELS = Object.freeze(
  Object.fromEntries(Object.entries(VOWELS).map(([key, value]) => [key, value.label]))
);
