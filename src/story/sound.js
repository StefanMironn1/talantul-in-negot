// A soft sheet of paper and two short metallic partials. No audio is fetched.
export function soundEffects(signal) {
  let audio;
  signal.addEventListener('abort', () => audio?.close(), { once: true });
  function play(source, level, duration) {
    const volume = audio.createGain();
    const t = audio.currentTime;
    volume.gain.setValueAtTime(.0001, t);
    volume.gain.linearRampToValueAtTime(level, t + .018);
    volume.gain.exponentialRampToValueAtTime(.0001, t + duration);
    source.connect(volume).connect(audio.destination);
    source.start(t);
    source.stop(t + duration);
  }
  return {
    enabled: false,
    toggle() {
      if (this.enabled) {
        this.enabled = false;
        audio.suspend();
        return;
      }
      try {
        audio ??= new AudioContext();
        audio.resume();
        this.enabled = true;
        this.coin(1);
      } catch { this.enabled = false; }
    },
    coin(i) {
      if (!this.enabled) return;
      for (const harmonic of [1, 2.64]) {
        const note = audio.createOscillator();
        note.frequency.value = (620 + i * 95) * harmonic;
        play(note, .09 / harmonic, .48 / harmonic);
      }
    },
    flip() {
      if (!this.enabled) return;
      const paper = audio.createBuffer(1, audio.sampleRate * .54, audio.sampleRate);
      const data = paper.getChannelData(0);
      for (let i = 1; i < data.length; i++) data[i] = data[i - 1] * .72 + (Math.random() - .5) * .48;
      const source = audio.createBufferSource();
      source.buffer = paper;
      play(source, .25, .54);
    },
  };
}
