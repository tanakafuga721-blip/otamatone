/* =========================================================
   Otamatone Studio - Realistic Formant & Cavity Audio Engine
   (10 Expressive Timbres, Ring Mod, Envelopes & Backing)
   ========================================================= */
window.OtamatoneApp = window.OtamatoneApp || {};

(function (App) {
  'use strict';

  const TIMBRE_PRESETS = {
    classic: {
      mainType: 'sawtooth',
      subType: 'square',
      subOctave: 0,
      subMix: 0.25,
      drive: 1.55,
      attack: 0.012,
      release: 0.026,
      f1Closed: 310, f1Open: 860, f1Gain: 8.5, f1Q: 3.1,
      f2Closed: 740, f2Open: 1680, f2Gain: 6.5, f2Q: 3.6,
      lpClosed: 480, lpOpen: 4300, lpQ: 2.3,
      nasalFreq: 2350, nasalGain: 3.8,
      baseVibRate: 5.5, baseVibAdd: 0,
      ringMix: 0, ringFreq: 60,
      scoopSemi: 0, brassEnv: 0
    },
    deluxe: {
      mainType: 'sawtooth',
      subType: 'triangle',
      subOctave: -12,
      subMix: 0.36,
      drive: 1.2,
      attack: 0.014,
      release: 0.032,
      f1Closed: 270, f1Open: 820, f1Gain: 7.5, f1Q: 2.5,
      f2Closed: 680, f2Open: 1580, f2Gain: 5.8, f2Q: 2.9,
      lpClosed: 540, lpOpen: 5000, lpQ: 1.7,
      nasalFreq: 2050, nasalGain: 2.6,
      baseVibRate: 5.1, baseVibAdd: 0,
      ringMix: 0, ringFreq: 60,
      scoopSemi: 0, brassEnv: 0
    },
    opera: {
      mainType: 'sawtooth',
      subType: 'sine',
      subOctave: 0,
      subMix: 0.34,
      drive: 1.1,
      attack: 0.038,
      release: 0.055,
      f1Closed: 290, f1Open: 740, f1Gain: 11.0, f1Q: 4.1,
      f2Closed: 680, f2Open: 1260, f2Gain: 8.5, f2Q: 4.6,
      lpClosed: 520, lpOpen: 3600, lpQ: 2.2,
      nasalFreq: 2900, nasalGain: 5.8,
      baseVibRate: 6.2, baseVibAdd: 28,
      ringMix: 0, ringFreq: 60,
      scoopSemi: 0, brassEnv: 0
    },
    robot: {
      mainType: 'sawtooth',
      subType: 'square',
      subOctave: 0,
      subMix: 0.42,
      drive: 1.85,
      attack: 0.008,
      release: 0.02,
      f1Closed: 340, f1Open: 1050, f1Gain: 9.0, f1Q: 4.5,
      f2Closed: 820, f2Open: 2250, f2Gain: 8.0, f2Q: 5.0,
      lpClosed: 560, lpOpen: 5800, lpQ: 3.4,
      nasalFreq: 2600, nasalGain: 4.2,
      baseVibRate: 8.5, baseVibAdd: 0,
      ringMix: 0.78, ringFreq: 52,
      scoopSemi: 0, brassEnv: 0
    },
    techno: {
      mainType: 'square',
      subType: 'sawtooth',
      subOctave: -12,
      subMix: 0.48,
      drive: 2.2,
      attack: 0.007,
      release: 0.022,
      f1Closed: 380, f1Open: 1180, f1Gain: 7.5, f1Q: 4.6,
      f2Closed: 900, f2Open: 2500, f2Gain: 7.0, f2Q: 5.0,
      lpClosed: 600, lpOpen: 6800, lpQ: 4.2,
      nasalFreq: 3150, nasalGain: 3.2,
      baseVibRate: 7.2, baseVibAdd: 0,
      ringMix: 0, ringFreq: 60,
      scoopSemi: 0, brassEnv: 0
    },
    cat: {
      mainType: 'sawtooth',
      subType: 'square',
      subOctave: 0,
      subMix: 0.2,
      drive: 1.45,
      attack: 0.018,
      release: 0.04,
      f1Closed: 440, f1Open: 1120, f1Gain: 10.5, f1Q: 4.0,
      f2Closed: 980, f2Open: 2300, f2Gain: 9.0, f2Q: 4.4,
      lpClosed: 600, lpOpen: 5400, lpQ: 2.9,
      nasalFreq: 2800, nasalGain: 5.0,
      baseVibRate: 6.5, baseVibAdd: 10,
      ringMix: 0, ringFreq: 60,
      scoopSemi: -2.0, brassEnv: 0
    },
    chiptune: {
      mainType: 'square',
      subType: 'square',
      subOctave: 12,
      subMix: 0.22,
      drive: 1.0,
      attack: 0.004,
      release: 0.014,
      f1Closed: 420, f1Open: 1200, f1Gain: 4.0, f1Q: 1.8,
      f2Closed: 1100, f2Open: 2800, f2Gain: 3.5, f2Q: 2.0,
      lpClosed: 950, lpOpen: 7600, lpQ: 1.4,
      nasalFreq: 3400, nasalGain: 2.0,
      baseVibRate: 7.5, baseVibAdd: 0,
      ringMix: 0, ringFreq: 60,
      scoopSemi: 0, brassEnv: 0
    },
    brass: {
      mainType: 'sawtooth',
      subType: 'sawtooth',
      subOctave: 0,
      subMix: 0.45,
      drive: 1.7,
      attack: 0.026,
      release: 0.032,
      f1Closed: 320, f1Open: 920, f1Gain: 6.5, f1Q: 2.4,
      f2Closed: 780, f2Open: 1850, f2Gain: 6.0, f2Q: 2.8,
      lpClosed: 420, lpOpen: 5200, lpQ: 2.1,
      nasalFreq: 1950, nasalGain: 4.8,
      baseVibRate: 5.0, baseVibAdd: 0,
      ringMix: 0, ringFreq: 60,
      scoopSemi: 0, brassEnv: 1.0
    },
    violin: {
      mainType: 'sawtooth',
      subType: 'triangle',
      subOctave: 0,
      subMix: 0.28,
      drive: 1.05,
      attack: 0.065,
      release: 0.075,
      f1Closed: 300, f1Open: 640, f1Gain: 7.5, f1Q: 3.2,
      f2Closed: 950, f2Open: 2100, f2Gain: 6.8, f2Q: 3.5,
      lpClosed: 680, lpOpen: 4400, lpQ: 1.5,
      nasalFreq: 3100, nasalGain: 4.5,
      baseVibRate: 5.9, baseVibAdd: 16,
      ringMix: 0, ringFreq: 60,
      scoopSemi: 0, brassEnv: 0
    },
    ghost: {
      mainType: 'sine',
      subType: 'triangle',
      subOctave: 12,
      subMix: 0.24,
      drive: 0.5,
      attack: 0.07,
      release: 0.12,
      f1Closed: 320, f1Open: 980, f1Gain: 5.0, f1Q: 3.6,
      f2Closed: 700, f2Open: 1900, f2Gain: 4.5, f2Q: 3.6,
      lpClosed: 580, lpOpen: 3800, lpQ: 2.5,
      nasalFreq: 1650, nasalGain: 3.0,
      baseVibRate: 6.8, baseVibAdd: 42,
      ringMix: 0, ringFreq: 60,
      scoopSemi: -0.9, brassEnv: 0
    }
  };

  class OtamatoneAudioEngine {
    constructor() {
      this.ctx = null;
      this.isReady = false;
      this.isPlaying = false;

      this.timbre = 'classic';
      this.choirMode = 'solo';
      this.reverbMode = 'room';
      this.vibratoAmount = 0.2;
      this.dynamicVibrato = 0;
      this.masterVolume = 0.85;
      this.currentMidi = 60;
      this.mouthOpen = 0.15;

      this.recordBacking = true;
      this.recordOverdub = true;

      this.beatId = 'off';
      this.bpm = 112;
      this.beatStep = 0;
      this.nextStepTime = 0;
      this.beatTimer = null;
      this.beatPulse = 0;

      this.voices = [];
      this.noiseBuffer = null;
      this.waveData = null;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
        this._buildGraph();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    _makeDistortionCurve(amount) {
      const n = 512;
      const curve = new Float32Array(n);
      const k = amount * 14;
      for (let i = 0; i < n; i++) {
        const x = (i * 2) / n - 1;
        curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
      }
      return curve;
    }

    _createNoiseBuffer(seconds) {
      const len = Math.floor(this.ctx.sampleRate * seconds);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    _createImpulseResponse(duration, decay, bright) {
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * duration);
      const buf = this.ctx.createBuffer(2, len, sr);
      for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / len;
          const env = Math.pow(1 - t, decay);
          const white = Math.random() * 2 - 1;
          lp = lp * (1 - bright) + white * bright;
          data[i] = lp * env;
        }
      }
      return buf;
    }

    _buildGraph() {
      const ctx = this.ctx;

      this.vibLfo = ctx.createOscillator();
      this.vibLfo.type = 'sine';
      this.vibLfo.frequency.value = 5.5;
      this.vibGain = ctx.createGain();
      this.vibGain.gain.value = 10;
      this.vibLfo.connect(this.vibGain);
      this.vibLfo.start();

      this.voiceSum = ctx.createGain();
      this.voiceSum.gain.value = 0.65;

      for (let i = 0; i < 3; i++) {
        const oscMain = ctx.createOscillator();
        const oscSub = ctx.createOscillator();
        const mainGain = ctx.createGain();
        const subGain = ctx.createGain();
        const voiceGain = ctx.createGain();
        const shaper = ctx.createWaveShaper();
        shaper.oversample = '2x';

        oscMain.type = 'sawtooth';
        oscSub.type = 'square';
        mainGain.gain.value = 0.78;
        subGain.gain.value = 0.25;
        voiceGain.gain.value = i === 0 ? 1.0 : 0.0;
        shaper.curve = this._makeDistortionCurve(1.55);

        oscMain.connect(mainGain);
        oscSub.connect(subGain);
        mainGain.connect(shaper);
        subGain.connect(shaper);
        shaper.connect(voiceGain);
        voiceGain.connect(this.voiceSum);

        this.vibGain.connect(oscMain.detune);
        this.vibGain.connect(oscSub.detune);

        oscMain.start();
        oscSub.start();

        this.voices.push({
          oscMain, oscSub, mainGain, subGain, voiceGain, shaper
        });
      }

      // Parallel Ring Modulator Stage (for Robot timbre)
      this.ringDryGain = ctx.createGain();
      this.ringDryGain.gain.value = 1.0;

      this.ringWetGain = ctx.createGain();
      this.ringWetGain.gain.value = 0.0;

      this.ringCarrier = ctx.createOscillator();
      this.ringCarrier.type = 'sine';
      this.ringCarrier.frequency.value = 52;
      this.ringCarrier.start();

      this.ringMul = ctx.createGain();
      this.ringMul.gain.value = 0.0;
      this.ringCarrier.connect(this.ringMul.gain);

      this.postRingSum = ctx.createGain();
      this.voiceSum.connect(this.ringDryGain);
      this.ringDryGain.connect(this.postRingSum);

      this.voiceSum.connect(this.ringMul);
      this.ringMul.connect(this.ringWetGain);
      this.ringWetGain.connect(this.postRingSum);

      // Acoustic Silicone Head & Mouth Formant Chain
      this.hpFilter = ctx.createBiquadFilter();
      this.hpFilter.type = 'highpass';
      this.hpFilter.frequency.value = 115;

      this.cavityLP = ctx.createBiquadFilter();
      this.cavityLP.type = 'lowpass';
      this.cavityLP.frequency.value = 800;
      this.cavityLP.Q.value = 2.3;

      this.formant1 = ctx.createBiquadFilter();
      this.formant1.type = 'peaking';
      this.formant1.frequency.value = 460;
      this.formant1.Q.value = 3.1;
      this.formant1.gain.value = 8.5;

      this.formant2 = ctx.createBiquadFilter();
      this.formant2.type = 'peaking';
      this.formant2.frequency.value = 1050;
      this.formant2.Q.value = 3.6;
      this.formant2.gain.value = 6.5;

      this.nasalPeak = ctx.createBiquadFilter();
      this.nasalPeak.type = 'peaking';
      this.nasalPeak.frequency.value = 2350;
      this.nasalPeak.Q.value = 4.0;
      this.nasalPeak.gain.value = 3.8;

      this.mouthRadiationGain = ctx.createGain();
      this.mouthRadiationGain.gain.value = 0.72;

      this.envGain = ctx.createGain();
      this.envGain.gain.value = 0.0001;

      this.postRingSum.connect(this.hpFilter);
      this.hpFilter.connect(this.cavityLP);
      this.cavityLP.connect(this.formant1);
      this.formant1.connect(this.formant2);
      this.formant2.connect(this.nasalPeak);
      this.nasalPeak.connect(this.mouthRadiationGain);
      this.mouthRadiationGain.connect(this.envGain);

      // Reverb
      this.dryGain = ctx.createGain();
      this.wetGain = ctx.createGain();
      this.convolver = ctx.createConvolver();
      this.otamatoneOut = ctx.createGain();

      this.envGain.connect(this.dryGain);
      this.envGain.connect(this.convolver);
      this.convolver.connect(this.wetGain);
      this.dryGain.connect(this.otamatoneOut);
      this.wetGain.connect(this.otamatoneOut);

      this.backingBus = ctx.createGain();
      this.backingBus.gain.value = 0.52;
      this.overdubBus = ctx.createGain();
      this.overdubBus.gain.value = 0.92;

      this.masterMix = ctx.createGain();
      this.compressor = ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.005;
      this.compressor.release.value = 0.14;

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;

      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.8;
      this.waveData = new Uint8Array(this.analyser.frequencyBinCount);

      this.otamatoneOut.connect(this.masterMix);
      this.backingBus.connect(this.masterMix);
      this.overdubBus.connect(this.masterMix);

      this.masterMix.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.analyser);
      this.analyser.connect(ctx.destination);

      // Recording Mix Bus
      this.recordMix = ctx.createGain();
      this.backingToRec = ctx.createGain();
      this.overdubToRec = ctx.createGain();
      this.backingToRec.gain.value = this.recordBacking ? 1.0 : 0.0;
      this.overdubToRec.gain.value = this.recordOverdub ? 1.0 : 0.0;

      this.otamatoneOut.connect(this.recordMix);
      this.backingBus.connect(this.backingToRec);
      this.backingToRec.connect(this.recordMix);
      this.overdubBus.connect(this.overdubToRec);
      this.overdubToRec.connect(this.recordMix);

      this.recCompressor = ctx.createDynamicsCompressor();
      this.recCompressor.threshold.value = -10;
      this.recCompressor.ratio.value = 3.5;
      this.recordMix.connect(this.recCompressor);

      this.noiseBuffer = this._createNoiseBuffer(0.6);
      this.reverbBuffers = {
        room: this._createImpulseResponse(0.85, 3.0, 0.55),
        bath: this._createImpulseResponse(1.65, 1.9, 0.78),
        hall: this._createImpulseResponse(2.75, 2.3, 0.45)
      };

      this.isReady = true;
      this.setTimbre(this.timbre);
      this.setReverb(this.reverbMode);
      this.setChoirMode(this.choirMode);
      this.setMouth(this.mouthOpen);
    }

    getRecordTapNode() {
      this.ensureContext();
      return this.recCompressor;
    }

    setRecordMixOptions(includeBacking, includeOverdub) {
      this.recordBacking = includeBacking;
      this.recordOverdub = includeOverdub;
      if (!this.isReady) return;
      const now = this.ctx.currentTime;
      this.backingToRec.gain.setTargetAtTime(includeBacking ? 1.0 : 0.0, now, 0.015);
      this.overdubToRec.gain.setTargetAtTime(includeOverdub ? 1.0 : 0.0, now, 0.015);
    }

    setTimbre(id) {
      this.timbre = TIMBRE_PRESETS[id] ? id : 'classic';
      if (!this.isReady) return;
      const p = TIMBRE_PRESETS[this.timbre];
      const now = this.ctx.currentTime;
      for (let i = 0; i < this.voices.length; i++) {
        const v = this.voices[i];
        v.oscMain.type = p.mainType;
        v.oscSub.type = p.subType;
        v.subGain.gain.setTargetAtTime(p.subMix, now, 0.02);
        v.shaper.curve = this._makeDistortionCurve(p.drive);
      }

      this.ringDryGain.gain.setTargetAtTime(1.0 - p.ringMix * 0.65, now, 0.02);
      this.ringWetGain.gain.setTargetAtTime(p.ringMix * 1.15, now, 0.02);
      this.ringCarrier.frequency.setTargetAtTime(p.ringFreq, now, 0.02);

      this.formant1.Q.setTargetAtTime(p.f1Q, now, 0.02);
      this.formant1.gain.setTargetAtTime(p.f1Gain, now, 0.02);
      this.formant2.Q.setTargetAtTime(p.f2Q, now, 0.02);
      this.formant2.gain.setTargetAtTime(p.f2Gain, now, 0.02);
      this.cavityLP.Q.setTargetAtTime(p.lpQ, now, 0.02);
      this.nasalPeak.frequency.setTargetAtTime(p.nasalFreq, now, 0.02);
      this.nasalPeak.gain.setTargetAtTime(p.nasalGain, now, 0.02);
      this.vibLfo.frequency.setTargetAtTime(p.baseVibRate, now, 0.03);
      this._applyVoiceFrequencies(this.currentMidi, 0.012);
      this._updateVibrato();
      this.setMouth(this.mouthOpen);
    }

    setChoirMode(mode) {
      this.choirMode = mode;
      if (!this.isReady) return;
      const now = this.ctx.currentTime;
      if (mode === 'solo') {
        this.voices[0].voiceGain.gain.setTargetAtTime(1.0, now, 0.02);
        this.voices[1].voiceGain.gain.setTargetAtTime(0.0, now, 0.02);
        this.voices[2].voiceGain.gain.setTargetAtTime(0.0, now, 0.02);
      } else {
        this.voices[0].voiceGain.gain.setTargetAtTime(0.68, now, 0.02);
        this.voices[1].voiceGain.gain.setTargetAtTime(0.52, now, 0.02);
        this.voices[2].voiceGain.gain.setTargetAtTime(0.50, now, 0.02);
      }
      this._applyVoiceFrequencies(this.currentMidi, 0.015);
    }

    setReverb(mode) {
      this.reverbMode = mode;
      if (!this.isReady) return;
      const now = this.ctx.currentTime;
      if (mode === 'dry') {
        this.dryGain.gain.setTargetAtTime(1.0, now, 0.03);
        this.wetGain.gain.setTargetAtTime(0.0, now, 0.03);
      } else {
        this.convolver.buffer = this.reverbBuffers[mode] || this.reverbBuffers.room;
        const wet = mode === 'room' ? 0.24 : (mode === 'bath' ? 0.52 : 0.62);
        this.dryGain.gain.setTargetAtTime(1.0 - wet * 0.28, now, 0.03);
        this.wetGain.gain.setTargetAtTime(wet, now, 0.03);
      }
    }

    setVolume(val) {
      this.masterVolume = Math.max(0.05, Math.min(1.0, val));
      if (!this.isReady) return;
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.02);
    }

    setVibratoAmount(val) {
      this.vibratoAmount = Math.max(0, Math.min(1, val));
      this._updateVibrato();
    }

    setDynamicVibrato(val) {
      this.dynamicVibrato = Math.max(0, Math.min(1, val));
      this._updateVibrato();
    }

    _updateVibrato() {
      if (!this.isReady) return;
      const p = TIMBRE_PRESETS[this.timbre];
      const cents = p.baseVibAdd + this.vibratoAmount * 36 + this.dynamicVibrato * 55;
      this.vibGain.gain.setTargetAtTime(cents, this.ctx.currentTime, 0.03);
    }

    _applyVoiceFrequencies(midiFloat, glideTime) {
      if (!this.isReady) return;
      const now = this.ctx.currentTime;
      const p = TIMBRE_PRESETS[this.timbre];
      let intervals = [0, 0, 0];
      let detunes = [0, 0, 0];

      if (this.choirMode === 'choir') {
        detunes = [0, -14, 15];
      } else if (this.choirMode === 'fifth') {
        intervals = [0, 7, -12];
        detunes = [0, 4, -5];
      } else if (this.choirMode === 'chord') {
        intervals = [0, 4, 7];
        detunes = [0, 3, -3];
      }

      const subDetuneExtra = this.timbre === 'brass' ? 7 : 0;

      for (let i = 0; i < 3; i++) {
        const baseMidi = midiFloat + intervals[i];
        const mainFreq = App.Music.midiToFreq(baseMidi) * Math.pow(2, detunes[i] / 1200);
        const subFreq = App.Music.midiToFreq(baseMidi + (p.subOctave || 0)) * Math.pow(2, (detunes[i] + subDetuneExtra) / 1200);
        const v = this.voices[i];
        v.oscMain.frequency.setTargetAtTime(mainFreq, now, glideTime);
        v.oscSub.frequency.setTargetAtTime(subFreq, now, glideTime);
      }
    }

    noteOn(midiFloat) {
      this.ensureContext();
      this.currentMidi = midiFloat;
      const p = TIMBRE_PRESETS[this.timbre];
      const now = this.ctx.currentTime;

      if (p.scoopSemi) {
        this._applyVoiceFrequencies(midiFloat + p.scoopSemi, 0.002);
        setTimeout(() => {
          if (this.isPlaying) {
            this._applyVoiceFrequencies(this.currentMidi, 0.06);
          }
        }, 30);
      } else {
        this._applyVoiceFrequencies(midiFloat, 0.005);
      }

      if (p.brassEnv) {
        this.cavityLP.frequency.cancelScheduledValues(now);
        this.cavityLP.frequency.setValueAtTime(p.lpClosed * 0.85, now);
        this.cavityLP.frequency.exponentialRampToValueAtTime(
          Math.max(450, p.lpClosed * Math.pow(p.lpOpen / p.lpClosed, Math.pow(this.mouthOpen, 1.35)) * 1.45),
          now + 0.075
        );
      }

      if (!this.isPlaying) {
        this.isPlaying = true;
        this.envGain.gain.cancelScheduledValues(now);
        this.envGain.gain.setTargetAtTime(0.85, now, p.attack || 0.012);
      }
    }

    updatePitch(midiFloat, smooth) {
      this.currentMidi = midiFloat;
      if (!this.isReady) return;
      this._applyVoiceFrequencies(midiFloat, smooth ? 0.022 : 0.006);
    }

    noteOff() {
      this.isPlaying = false;
      if (!this.isReady) return;
      const p = TIMBRE_PRESETS[this.timbre];
      const now = this.ctx.currentTime;
      this.envGain.gain.cancelScheduledValues(now);
      this.envGain.gain.setTargetAtTime(0.0001, now, p.release || 0.026);
    }

    setMouth(openVal) {
      const m = Math.max(0, Math.min(1, openVal));
      this.mouthOpen = m;
      if (!this.isReady) return;

      const p = TIMBRE_PRESETS[this.timbre];
      const now = this.ctx.currentTime;

      const curve = Math.pow(m, 1.35);
      const lpFreq = p.lpClosed * Math.pow(p.lpOpen / p.lpClosed, curve);
      const f1Freq = p.f1Closed + (p.f1Open - p.f1Closed) * m;
      const f2Freq = p.f2Closed + (p.f2Open - p.f2Closed) * m;
      const radGain = 0.62 + 0.48 * m;

      this.cavityLP.frequency.setTargetAtTime(lpFreq, now, 0.014);
      this.formant1.frequency.setTargetAtTime(f1Freq, now, 0.014);
      this.formant2.frequency.setTargetAtTime(f2Freq, now, 0.014);
      this.mouthRadiationGain.gain.setTargetAtTime(radGain, now, 0.016);

      if (p.ringMix > 0) {
        this.ringCarrier.frequency.setTargetAtTime(p.ringFreq + m * 68, now, 0.02);
      }
    }

    getAudioTelemetry() {
      if (!this.isReady || !this.analyser) {
        return { level: 0, wave: null };
      }
      this.analyser.getByteTimeDomainData(this.waveData);
      let sum = 0;
      for (let i = 0; i < this.waveData.length; i++) {
        const d = (this.waveData[i] - 128) / 128;
        sum += d * d;
      }
      const rms = Math.sqrt(sum / this.waveData.length);
      return {
        level: Math.min(1, rms * 3.8),
        wave: this.waveData
      };
    }

    setBeat(beatId) {
      this.beatId = beatId;
      if (beatId === 'off' || !App.Music.BEATS[beatId]) {
        this.stopBeat();
        return;
      }
      this.ensureContext();
      if (!this.beatTimer) {
        this.beatStep = 0;
        this.nextStepTime = this.ctx.currentTime + 0.05;
        this.beatTimer = setInterval(() => this._scheduleBeat(), 25);
      }
    }

    setBpm(bpm) {
      this.bpm = Math.max(60, Math.min(180, bpm));
    }

    stopBeat() {
      if (this.beatTimer) {
        clearInterval(this.beatTimer);
        this.beatTimer = null;
      }
      this.beatId = 'off';
    }

    _scheduleBeat() {
      const pattern = App.Music.BEATS[this.beatId];
      if (!pattern || !this.ctx) return;

      const stepDur = (60 / this.bpm) / 4;
      while (this.nextStepTime < this.ctx.currentTime + 0.12) {
        const ev = pattern.steps[this.beatStep % pattern.steps.length];
        if (ev) {
          if (ev.k) this._trigKick(this.nextStepTime, ev.k);
          if (ev.s) this._trigSnare(this.nextStepTime, ev.s);
          if (ev.h) this._trigHihat(this.nextStepTime, ev.h);
          if (ev.r) this._trigRim(this.nextStepTime, ev.r);
          if (ev.b !== undefined) this._trigBass(this.nextStepTime, 36 + ev.b, stepDur * 1.8);
          if (ev.k || ev.r === 1.0) {
            this.beatPulse = 1.0;
          }
        }
        this.nextStepTime += stepDur;
        this.beatStep = (this.beatStep + 1) % pattern.steps.length;
      }
    }

    _trigKick(time, vel) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);
      g.gain.setValueAtTime(0.68 * vel, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.24);
      osc.connect(g);
      g.connect(this.backingBus);
      osc.start(time);
      osc.stop(time + 0.26);
    }

    _trigSnare(time, vel) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1100;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.36 * vel, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.backingBus);
      src.start(time);
      src.stop(time + 0.16);

      const body = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(210, time);
      body.frequency.exponentialRampToValueAtTime(120, time + 0.08);
      bg.gain.setValueAtTime(0.24 * vel, time);
      bg.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
      body.connect(bg);
      bg.connect(this.backingBus);
      body.start(time);
      body.stop(time + 0.11);
    }

    _trigHihat(time, vel) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6800;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18 * vel, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.055);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.backingBus);
      src.start(time);
      src.stop(time + 0.065);
    }

    _trigRim(time, vel) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(vel > 0.8 ? 1150 : 820, time);
      g.gain.setValueAtTime(0.28 * vel, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
      osc.connect(g);
      g.connect(this.backingBus);
      osc.start(time);
      osc.stop(time + 0.05);
    }

    _trigBass(time, midi, dur) {
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(App.Music.midiToFreq(midi), time);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(480, time);
      lp.frequency.exponentialRampToValueAtTime(180, time + dur);
      g.gain.setValueAtTime(0.24, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.backingBus);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }
  }

  App.AudioEngine = OtamatoneAudioEngine;
})(window.OtamatoneApp);
