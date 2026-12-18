/* ==========================================================================
   NOOR — generative raga engine + sound effects (pure Web Audio, no files)
   ========================================================================== */
(function () {
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const rand = (a, b) => a + Math.random() * (b - a);

  class NoorAudio {
    constructor(opts = {}) {
      this.ctx = null;
      this.playing = false;
      this.started = false;
      this.want = opts.wantMusic !== false;
      this.volMusic = typeof opts.musicVol === 'number' ? opts.musicVol : 0.68;
      this.volSfx = typeof opts.sfxVol === 'number' ? opts.sfxVol : 0.78;
      this.trackIndex = opts.track || 0;
      this.cfg = window.NoorData.tracks[this.trackIndex] || window.NoorData.tracks[0];
      this.intensity = 0.18;
      this.inGame = false;
      this.step = 0;
      this.nextStepTime = 0;
      this.timer = null;
      this.drone = null;
      this.transitionTimer = null;
      this.onState = null;
    }

    /* ---------- graph ---------- */
    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = this.ctx = new AC();
      this.master = ctx.createGain();
      this.master.gain.value = 0.9;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 22; comp.ratio.value = 3; comp.attack.value = 0.006; comp.release.value = 0.25;
      this.master.connect(comp); comp.connect(ctx.destination);

      // music dry bus
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = this.volMusic;
      this.musicBus.connect(this.master);

      // sfx bus
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = this.volSfx;
      this.sfxBus.connect(this.master);

      // reverb
      this.reverbIn = ctx.createGain();
      const conv = ctx.createConvolver();
      conv.buffer = this._impulse(3.1, 2.4);
      const revOut = ctx.createGain(); revOut.gain.value = 0.55;
      this.reverbIn.connect(conv); conv.connect(revOut); revOut.connect(this.master);

      // stereo-ish delay
      this.delayIn = ctx.createGain();
      const delay = this.delay = ctx.createDelay(1.5);
      delay.delayTime.value = 60 / this.cfg.bpm * 0.75;
      const fb = ctx.createGain(); fb.gain.value = 0.34;
      const damp = ctx.createBiquadFilter(); damp.type = 'lowpass'; damp.frequency.value = 2400;
      const dOut = ctx.createGain(); dOut.gain.value = 0.34;
      this.delayIn.connect(delay); delay.connect(damp); damp.connect(fb); fb.connect(delay);
      damp.connect(dOut); dOut.connect(this.master); dOut.connect(this.reverbIn);

      // noise buffer
      const nb = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
      const nd = nb.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      this.noiseBuf = nb;
    }

    _impulse(seconds, decay) {
      const rate = this.ctx.sampleRate, len = Math.floor(rate * seconds);
      const buf = this.ctx.createBuffer(2, len, rate);
      for (let c = 0; c < 2; c++) {
        const d = buf.getChannelData(c);
        for (let i = 0; i < len; i++) {
          const t = i / len;
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * (1 - Math.exp(-i / 150));
        }
      }
      return buf;
    }

    /* ---------- unlock / transport ---------- */
    unlock() {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      if (!this.started) {
        this.started = true;
        if (this.want) this.startMusic();
      }
      this._notify();
    }

    _notify() { if (this.onState) this.onState(); }

    toggle() {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      if (this.playing) {
        this.want = false; this.stopMusic();
      } else {
        this.want = true; this.started = true; this.startMusic();
      }
      this._notify();
    }

    startMusic() {
      if (!this.ctx || this.playing) return;
      this.playing = true;
      this.started = true;
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      this._beginCycle();
      if (this.timer) clearInterval(this.timer);
      this.timer = setInterval(() => this._scheduler(), 30);
      this._notify();
    }

    stopMusic() {
      this.playing = false;
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
      if (this.transitionTimer) { clearTimeout(this.transitionTimer); this.transitionTimer = null; }
      this._stopDrone();
      this._notify();
    }

    _beginCycle() {
      this.step = 0;
      this.nextStepTime = this.ctx.currentTime + 0.16;
      this._stopDrone();
      this._startDrone();
    }

    setTrack(i) {
      const n = window.NoorData.tracks.length;
      this.trackIndex = ((i % n) + n) % n;
      this.cfg = window.NoorData.tracks[this.trackIndex];
      if (this.ctx) this.delay.delayTime.setTargetAtTime(60 / this.cfg.bpm * 0.75, this.ctx.currentTime, 0.2);
      if (!this.playing || !this.ctx) { this._notify(); return; }
      if (this.transitionTimer) clearTimeout(this.transitionTimer);
      this._stopDrone();
      // let the old notes breathe for a beat, then begin the new raga
      this.transitionTimer = setTimeout(() => {
        this.transitionTimer = null;
        if (this.playing && this.ctx) this._beginCycle();
      }, 420);
      this.nextStepTime = Infinity; // pause scheduling in the gap
      this._notify();
    }

    nextTrack(dir = 1) {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      if (!this.playing) {
        this.want = true; this.started = true;
        this.trackIndex = ((this.trackIndex + dir) % window.NoorData.tracks.length + window.NoorData.tracks.length) % window.NoorData.tracks.length;
        this.cfg = window.NoorData.tracks[this.trackIndex];
        this.startMusic();
      } else {
        this.setTrack(this.trackIndex + dir);
      }
      this._notify();
    }

    setIntensity(v) { this.intensity = Math.max(0, Math.min(1, v)); }
    setInGame(v) { this.inGame = !!v; }
    setMusicVolume(v) {
      this.volMusic = Math.max(0, Math.min(1, v));
      if (this.musicBus) this.musicBus.gain.setTargetAtTime(this.volMusic, this.ctx.currentTime, 0.05);
    }
    setSfxVolume(v) {
      this.volSfx = Math.max(0, Math.min(1, v));
      if (this.sfxBus) this.sfxBus.gain.setTargetAtTime(this.volSfx, this.ctx.currentTime, 0.05);
    }

    /* ---------- drone ---------- */
    _startDrone() {
      const ctx = this.ctx, cfg = this.cfg, t = ctx.currentTime;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.52, t + 2.6);
      g.connect(this.musicBus);
      g.connect(this.reverbIn);
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass'; filt.frequency.value = 380; filt.Q.value = 0.9;
      filt.connect(g);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.06;
      const lfoG = ctx.createGain(); lfoG.gain.value = 130;
      lfo.connect(lfoG); lfoG.connect(filt.frequency); lfo.start(t);
      const oscs = [lfo];
      cfg.drone.forEach((midi, idx) => {
        const f = mtof(midi);
        const defs = [
          { type: 'sawtooth', det: -6 - idx * 2, gain: 0.032, oct: 1 },
          { type: 'sawtooth', det: 7 + idx * 2, gain: 0.03, oct: 1 },
          { type: 'triangle', det: 0, gain: 0.07, oct: 0.5 }
        ];
        defs.forEach((d) => {
          const o = ctx.createOscillator(); o.type = d.type; o.frequency.value = f * d.oct; o.detune.value = d.det;
          const og = ctx.createGain(); og.gain.value = d.gain;
          o.connect(og); og.connect(filt); o.start(t); oscs.push(o);
        });
      });
      this.drone = { gain: g, oscs };
    }

    _stopDrone() {
      if (!this.drone || !this.ctx) { this.drone = null; return; }
      const d = this.drone, t = this.ctx.currentTime;
      this.drone = null;
      try {
        d.gain.gain.cancelScheduledValues(t);
        d.gain.gain.setValueAtTime(Math.max(0.0001, d.gain.gain.value), t);
        d.gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
        d.oscs.forEach((o) => { try { o.stop(t + 0.55); } catch (e) {} });
      } catch (e) {}
    }

    /* ---------- scheduler ---------- */
    _scheduler() {
      if (!this.playing || !this.ctx) return;
      if (this.ctx.state !== 'running') return;
      const horizon = this.ctx.currentTime + 0.18;
      if (this.nextStepTime === Infinity) return;
      while (this.nextStepTime < horizon) {
        this._scheduleStep(this.step, this.nextStepTime);
        const stepDur = 60 / this.cfg.bpm / 2;
        this.nextStepTime += stepDur;
        this.step++;
      }
    }

    _scheduleStep(step, time) {
      const cfg = this.cfg, inten = this.intensity, inGame = this.inGame;
      const stepDur = 60 / cfg.bpm / 2;
      const step16 = stepDur / 2;
      const bar = Math.floor(step / 8), inBar = step % 8;
      const chordIdx = Math.floor(bar / 2) % cfg.chords.length;

      if (inBar === 0 && bar % 2 === 0) this._pad(cfg.chords[chordIdx], time, stepDur * 16);

      // plucked melody / arp
      let prob = cfg.density * 0.62 + inten * 0.3 + (inBar % 2 === 0 ? 0.07 : 0) + (inGame ? 0.05 : 0);
      if (Math.random() < Math.min(0.95, prob)) {
        let idx;
        if (inBar === 0) idx = [0, 2, 3][Math.floor(Math.random() * 3)];
        else if (inBar === 4) idx = [1, 3, 4][Math.floor(Math.random() * 3)];
        else idx = Math.floor(Math.random() * Math.min(cfg.scale.length, 7 + (inten > 0.6 ? 3 : 0)));
        let note = cfg.scale[idx];
        if (inten > 0.72 && Math.random() < 0.16) note += 12;
        const vel = (inBar % 2 === 0 ? 0.85 : 0.58) * rand(0.75, 1) * (cfg.kind === 'bell' ? 0.85 : 1);
        this._pluck(note, time + (Math.random() < 0.12 ? step16 : 0), vel, cfg.kind);
      }
      // sixteenth ghost note when the game heats up
      if (inten > 0.5 && Math.random() < 0.34 * (inten - 0.35)) {
        const note = cfg.scale[Math.floor(Math.random() * cfg.scale.length)] + (Math.random() < 0.3 ? 12 : 0);
        this._pluck(note, time + step16, 0.3 + inten * 0.12, cfg.kind);
      }
      // bell
      if (inBar === 0 && bar % 2 === 0 && Math.random() < cfg.bell) {
        this._bell(cfg.scale[cfg.scale.length - 1 - Math.floor(Math.random() * 3)], time + stepDur * 0.5, 0.55);
      }
      // bass
      const bassNote = cfg.chords[chordIdx][0] - 12;
      if (inten > 0.26) {
        if (inBar === 0) this._bass(bassNote, time, 0.8 * Math.min(1, inten + 0.3));
        else if (inBar === 4 && cfg.bass + inten * 0.45 > 0.62) this._bass(bassNote, time, 0.55);
        else if (inten > 0.74 && (inBar === 3 || inBar === 7)) this._bass(bassNote, time, 0.32);
      }
      // percussion
      if (cfg.perc === 'tick') {
        if (inten > 0.45 && inBar % 2 === 0) this._tick(time, 0.18 + inten * 0.12);
        if (inten > 0.68 && inBar % 4 === 2) this._tick(time + step16, 0.1);
      } else {
        if (inten > 0.4) {
          if (inBar === 0 || inBar === 4) this._kick(time, 0.55 + inten * 0.35);
          if (inBar === 6 && inten > 0.7) this._kick(time, 0.3);
          if (inten > 0.52 && (inBar === 1 || inBar === 3 || inBar === 5 || inBar === 7)) this._shaker(time, 0.1 + inten * 0.1);
          if (inBar === 2 || inBar === 6) this._shaker(time + step16, 0.06 + inten * 0.07);
        }
      }
    }

    /* ---------- voices ---------- */
    _pad(notes, time, dur) {
      const ctx = this.ctx;
      const g = ctx.createGain();
      const peak = 0.05;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(peak, time + 1.9);
      g.gain.setValueAtTime(peak, time + Math.max(2, dur - 0.9));
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur + 1.7);
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass'; filt.Q.value = 0.6;
      filt.frequency.setValueAtTime(620, time);
      filt.frequency.linearRampToValueAtTime(1450, time + dur * 0.55);
      filt.frequency.linearRampToValueAtTime(560, time + dur + 1.4);
      filt.connect(g); g.connect(this.musicBus);
      const wet = ctx.createGain(); wet.gain.value = 0.8; g.connect(wet); wet.connect(this.reverbIn);
      const per = 0.8 / Math.max(1, notes.length);
      notes.forEach((midi) => {
        [-7, 6].forEach((det) => {
          const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(midi); o.detune.value = det;
          const og = ctx.createGain(); og.gain.value = per;
          o.connect(og); og.connect(filt); o.start(time); o.stop(time + dur + 1.8);
        });
        const s = ctx.createOscillator(); s.type = 'sine'; s.frequency.value = mtof(midi + 12);
        const sg = ctx.createGain(); sg.gain.value = per * 0.22;
        s.connect(sg); sg.connect(filt); s.start(time); s.stop(time + dur + 1.8);
      });
    }

    _pluck(midi, time, vel, kind) {
      const ctx = this.ctx;
      const f = mtof(midi);
      const g = ctx.createGain();
      const peak = Math.max(0.001, 0.14 * vel);
      const decay = kind === 'bell' ? 2.4 : 0.9 + Math.random() * 0.5;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(peak, time + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, time + decay);
      const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = kind === 'bell' ? 3200 : 3000; filt.Q.value = 0.4;
      const defs = kind === 'bell'
        ? [{ type: 'sine', mul: 1, g: 0.8 }, { type: 'sine', mul: 2.76, g: 0.22 }, { type: 'sine', mul: 5.4, g: 0.08 }]
        : [{ type: 'triangle', mul: 1, g: 0.8 }, { type: 'sine', mul: 2, g: 0.22 }, { type: 'sine', mul: 3, g: 0.08 }];
      defs.forEach((d) => {
        const o = ctx.createOscillator(); o.type = d.type; o.frequency.value = f * d.mul;
        const og = ctx.createGain(); og.gain.value = d.g;
        o.connect(og); og.connect(filt); o.start(time); o.stop(time + decay + 0.05);
      });
      filt.connect(g);
      g.connect(this.musicBus);
      const wet = ctx.createGain(); wet.gain.value = 0.55; g.connect(wet); wet.connect(this.reverbIn);
      const dly = ctx.createGain(); dly.gain.value = kind === 'bell' ? 0.5 : 0.32; g.connect(dly); dly.connect(this.delayIn);
    }

    _bell(midi, time, vel) {
      this._pluck(midi + 12, time, vel, 'bell');
    }

    _bass(midi, time, vel) {
      const ctx = this.ctx, f = mtof(midi);
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(0.2 * vel, time + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.65);
      const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = 190;
      o.connect(g); o2.connect(f2); f2.connect(g); g.connect(this.musicBus);
      o.start(time); o.stop(time + 0.7); o2.start(time); o2.stop(time + 0.7);
    }

    _kick(time, vel) {
      const ctx = this.ctx;
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(118, time); o.frequency.exponentialRampToValueAtTime(42, time + 0.13);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time); g.gain.exponentialRampToValueAtTime(0.22 * vel, time + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.32);
      o.connect(g); g.connect(this.musicBus); o.start(time); o.stop(time + 0.36);
    }

    _shaker(time, vel) {
      const ctx = this.ctx;
      const s = ctx.createBufferSource(); s.buffer = this.noiseBuf;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 6200; f.Q.value = 0.8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time); g.gain.exponentialRampToValueAtTime(0.06 * vel + 0.01, time + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.07);
      s.connect(f); f.connect(g); g.connect(this.musicBus);
      s.start(time, Math.random() * 0.3, 0.09);
    }

    _tick(time, vel) {
      this._shaker(time, vel * 0.55);
    }

    /* ---------- one-shot helpers ---------- */
    _tone(freq, time, dur, type, vol, dest, opts = {}) {
      if (!this.ctx) return;
      const ctx = this.ctx;
      const o = ctx.createOscillator(); o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, time);
      if (opts.to) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), time + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), time + (opts.attack || 0.008));
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      let node = o;
      if (opts.lowpass) {
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(opts.lowpass, time);
        if (opts.lowpassTo) f.frequency.exponentialRampToValueAtTime(opts.lowpassTo, time + dur);
        o.connect(f); node = f;
      }
      node.connect(g);
      const out = dest || this.sfxBus;
      g.connect(out);
      if (opts.reverb) { const w = ctx.createGain(); w.gain.value = opts.reverb; g.connect(w); w.connect(this.reverbIn); }
      if (opts.delay) { const d = ctx.createGain(); d.gain.value = opts.delay; g.connect(d); d.connect(this.delayIn); }
      o.start(time); o.stop(time + dur + 0.05);
    }

    _noise(time, dur, vol, filterType, freq, q, dest) {
      const ctx = this.ctx;
      const s = ctx.createBufferSource(); s.buffer = this.noiseBuf;
      const f = ctx.createBiquadFilter(); f.type = filterType || 'highpass'; f.frequency.setValueAtTime(freq || 1200, time); f.Q.value = q || 0.8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), time + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      s.connect(f); f.connect(g); g.connect(dest || this.sfxBus);
      s.start(time, Math.random() * 0.4, dur + 0.05);
    }

    /* ---------- sound effects ---------- */
    sfx(name, opts = {}) {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime + 0.005;
      const S = this.cfg.scale;
      switch (name) {
        case 'click':
          this._tone(660, t, 0.07, 'triangle', 0.06, null, { to: 880, reverb: 0.15 });
          break;
        case 'open':
          this._tone(392, t, 0.12, 'sine', 0.07, null, { to: 587, reverb: 0.25 });
          break;
        case 'close':
          this._tone(587, t, 0.11, 'sine', 0.06, null, { to: 392 });
          break;
        case 'select':
          this._tone(523.25, t, 0.1, 'triangle', 0.08, null, { reverb: 0.2 });
          this._tone(783.99, t + 0.06, 0.16, 'sine', 0.07, null, { reverb: 0.3 });
          break;
        case 'start':
          [0, 1, 2, 4].forEach((k, i) => this._tone(mtof(S[k] + 12), t + i * 0.075, 0.45, 'triangle', 0.1, null, { reverb: 0.5, delay: 0.15 }));
          break;
        case 'collect': {
          const streak = opts.streak || 0;
          const m = S[2 + (streak % Math.max(1, S.length - 2))] + 24;
          this._tone(mtof(m), t, 0.28, 'sine', 0.085, null, { reverb: 0.3 });
          this._tone(mtof(m + 12), t, 0.18, 'triangle', 0.035);
          this._tone(mtof(m), t + 0.035, 0.16, 'sine', 0.04, null, { delay: 0.2 });
          break;
        }
        case 'bloom':
          this._tone(opts.radiant ? 300 : 180, t, 0.36, 'sine', opts.radiant ? 0.12 : 0.085, null, { to: opts.radiant ? 760 : 460, reverb: 0.35, attack: 0.03 });
          this._noise(t, 0.32, 0.09, 'bandpass', opts.radiant ? 1600 : 1100, 1.1);
          this._tone(mtof(S[5] + 12), t + 0.02, 0.25, 'triangle', 0.035, null, { reverb: 0.4 });
          break;
        case 'banish': {
          const c = opts.combo || 0;
          this._tone(340 + c * 12, t, 0.15, 'sine', 0.09, null, { to: 90 });
          this._noise(t, 0.09, 0.07, 'highpass', 2400, 0.7);
          this._tone(mtof(S[3 + (c % Math.max(1, S.length - 3))] + 24), t + 0.02, 0.22, 'sine', 0.05, null, { reverb: 0.35 });
          break;
        }
        case 'resonance':
          [0, 2, 4, 5, 7].forEach((k, i) => this._tone(mtof(S[k % S.length] + 12), t + i * 0.045, 0.5, 'triangle', 0.085, null, { reverb: 0.6, delay: 0.2 }));
          this._tone(70, t, 0.4, 'sine', 0.22, null, { to: 40 });
          break;
        case 'powerup':
          [0, 1, 2, 3, 4, 5].forEach((k, i) => this._tone(mtof(S[k % S.length] + 24), t + i * 0.05, 0.4, 'sine', 0.085, null, { reverb: 0.7, delay: 0.2 }));
          break;
        case 'hurt':
          this._tone(170, t, 0.32, 'sawtooth', 0.11, null, { to: 48, lowpass: 900, lowpassTo: 180 });
          this._noise(t, 0.22, 0.1, 'lowpass', 700, 0.8);
          break;
        case 'unlock':
          [0, 1, 2, 3, 4, 5, 6, 7].forEach((k, i) => this._tone(mtof(S[(k + 2) % S.length] + 12 + (k > 4 ? 12 : 0)), t + i * 0.085, 0.9, 'triangle', 0.085, null, { reverb: 0.8, delay: 0.25 }));
          this._tone(mtof(S[0] + 12), t, 1.6, 'sine', 0.06, null, { reverb: 1 });
          break;
        case 'secret':
          [0, 3, 2, 5, 4, 7].forEach((k, i) => this._tone(mtof(S[(k + 1) % S.length] + 24), t + i * 0.095, 0.7, 'triangle', 0.085, null, { reverb: 0.9, delay: 0.3 }));
          this._tone(mtof(S[0]), t, 1.2, 'sine', 0.09, null, { reverb: 0.6 });
          break;
        case 'gameover':
          [5, 4, 2, 0].forEach((k, i) => this._tone(mtof(S[k % S.length]), t + i * 0.22, 1.2, 'triangle', 0.085, null, { reverb: 0.8, lowpassTo: 500, lowpass: 1800 }));
          this._tone(mtof(S[0] - 12), t, 2.2, 'sine', 0.11, null, { reverb: 0.5 });
          break;
        case 'combo':
          this._tone(mtof(S[4] + 24), t, 0.16, 'sine', 0.05, null, { reverb: 0.4 });
          break;
        case 'whoosh':
          this._noise(t, 0.35, 0.06, 'bandpass', 600, 0.7);
          break;
        default: break;
      }
    }

    /* ---------- Raga Lab single note (index 0..6) ---------- */
    padNote(index, opts = {}) {
      this.unlock();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      const t = this.ctx.currentTime + 0.01;
      const ragaMidi = [62, 64, 66, 69, 71, 74, 76];
      const m = ragaMidi[((index % 7) + 7) % 7] + (opts.octave || 12);
      const f = mtof(m);
      const vol = opts.vol || 0.2;
      // bright pluck through sfx bus + long tails
      const ctx = this.ctx;
      this._tone(f, t, 1.9, 'triangle', vol * 0.7, null, { reverb: 0.9, delay: 0.35, attack: 0.006 });
      this._tone(f * 2, t, 1.1, 'sine', vol * 0.3, null, { reverb: 0.7, delay: 0.2 });
      this._tone(f * 3.01, t, 0.5, 'sine', vol * 0.08, null, { reverb: 0.5 });
      this._tone(f * 0.5, t, 0.6, 'sine', vol * 0.22);
    }
  }

  window.NoorAudio = NoorAudio;
})();
