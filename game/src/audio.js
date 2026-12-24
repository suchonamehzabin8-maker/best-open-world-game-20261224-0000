// audio.js — the vale's soundscape, synthesized live with WebAudio:
// a slow pad in D major, birdsong by day, crickets by night, wind and
// water that follow where you stand, and small chimes for the story.
// No audio files, no network. M mutes; everything is gentle.

export class ValeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
    this.padTimer = 0;
    this.chordIndex = 0;
    this.birdTimer = 2;
    this.stepAlt = false;
  }

  // Browsers insist on a gesture first; main.js calls this on the
  // first key or click.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    this.master.connect(this.ctx.destination);
    this.startWind();
    this.startWater();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  }

  tone(freq, { type = 'sine', dur = 0.4, gain = 0.12, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noiseBuffer() {
    if (this._noise) return this._noise;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;   // pinkish, soft
      data[i] = last * 3.2;
    }
    this._noise = buf;
    return buf;
  }

  loopedNoise(filterType, freq, gainValue) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer();
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.value = gainValue;
    src.connect(filter).connect(g).connect(this.master);
    src.start();
    return { filter, gain: g };
  }

  startWind() { this.wind = this.loopedNoise('bandpass', 480, 0.028); }
  startWater() { this.water = this.loopedNoise('lowpass', 620, 0.0); }

  // The pad: slow chords (D, Bm, G, A) under everything, crossfaded.
  padChord() {
    const chords = [
      [146.83, 220.0, 293.66, 369.99],
      [123.47, 185.0, 246.94, 293.66],
      [98.0, 196.0, 246.94, 293.66],
      [110.0, 220.0, 277.18, 329.63],
    ];
    const chord = chords[this.chordIndex % chords.length];
    this.chordIndex++;
    for (const f of chord) {
      this.tone(f, { type: 'triangle', dur: 9, gain: 0.028 });
      this.tone(f * 2.001, { type: 'sine', dur: 9, gain: 0.010 });
    }
    // A sparse plucked melody note above the pad.
    const scale = [587.33, 659.25, 739.99, 880.0, 987.77];
    if (Math.random() < 0.75) {
      const note = scale[Math.floor(Math.random() * scale.length)];
      this.tone(note, { type: 'sine', dur: 2.6, gain: 0.045, delay: 1.2 + Math.random() * 2.4 });
    }
  }

  birdChirp() {
    const base = 2400 + Math.random() * 1400;
    const notes = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < notes; i++) {
      this.tone(base * (1 + Math.random() * 0.24), {
        type: 'sine', dur: 0.14, gain: 0.035,
        slideTo: base * 0.82, delay: i * 0.17,
      });
    }
  }

  cricket() {
    for (let i = 0; i < 4; i++) {
      this.tone(4200 + Math.random() * 300, { type: 'sine', dur: 0.05, gain: 0.012, delay: i * 0.09 });
    }
  }

  // Called every frame with the world's mood; schedules the ambience.
  update(dt, { night, nearWater, windiness, raining }) {
    if (!this.ctx) return;
    this.padTimer -= dt;
    if (this.padTimer <= 0) { this.padChord(); this.padTimer = 8; }
    this.birdTimer -= dt;
    if (this.birdTimer <= 0) {
      if (night < 0.4 && !raining) this.birdChirp();
      else if (night > 0.6) this.cricket();
      this.birdTimer = 2.5 + Math.random() * 5;
    }
    if (this.wind) {
      this.wind.gain.gain.value = 0.016 + windiness * 0.05 + (raining ? 0.03 : 0);
      this.wind.filter.frequency.value = 380 + windiness * 520;
    }
    if (this.water) {
      this.water.gain.gain.value += ((nearWater ? 0.075 : 0.008) - this.water.gain.gain.value) * dt * 1.5;
    }
  }

  // ---- Story and body sounds -------------------------------------------
  footstep(onRoad, inWater) {
    if (!this.ctx) return;
    this.stepAlt = !this.stepAlt;
    if (inWater) {
      this.tone(300 + Math.random() * 120, { type: 'sine', dur: 0.16, gain: 0.05, slideTo: 140 });
    } else {
      this.tone(onRoad ? 150 : 110, { type: 'triangle', dur: 0.09, gain: 0.045 });
    }
  }

  chime() {  // shard, relic, discovery
    this.tone(1174.66, { dur: 0.9, gain: 0.07 });
    this.tone(1567.98, { dur: 1.2, gain: 0.06, delay: 0.09 });
    this.tone(2093.0, { dur: 1.5, gain: 0.04, delay: 0.18 });
  }

  fanfare() {  // a lantern catches
    [293.66, 369.99, 440.0, 587.33, 739.99].forEach((f, i) =>
      this.tone(f, { type: 'triangle', dur: 1.8, gain: 0.09, delay: i * 0.13 }));
    this.tone(1174.66, { dur: 2.6, gain: 0.05, delay: 0.68 });
  }

  talkBlip() { this.tone(660 + Math.random() * 160, { type: 'sine', dur: 0.08, gain: 0.03 }); }
  splash() { this.tone(420, { type: 'sine', dur: 0.35, gain: 0.07, slideTo: 120 }); }
  thud() { this.tone(84, { type: 'triangle', dur: 0.18, gain: 0.09 }); }
  eatApple() {
    this.tone(520, { type: 'square', dur: 0.07, gain: 0.028 });
    this.tone(390, { type: 'square', dur: 0.09, gain: 0.028, delay: 0.11 });
  }
  uiClick() { this.tone(880, { type: 'sine', dur: 0.07, gain: 0.035 }); }
}
