/* =========================================================
   Otamatone Studio - Native PCM WAV Recorder & Take Manager
   (100% iOS Safari / Android / Desktop compatible + IndexedDB)
   ========================================================= */
window.OtamatoneApp = window.OtamatoneApp || {};

(function (App) {
  'use strict';

  const DB_NAME = 'OtamatoneStudioDB';
  const STORE_NAME = 'takes';
  const DB_VERSION = 1;

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        resolve(null);
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
  }

  function encodeWavStereo(leftChunks, rightChunks, sampleRate) {
    let totalLen = 0;
    for (let i = 0; i < leftChunks.length; i++) {
      totalLen += leftChunks[i].length;
    }

    const numChannels = 2;
    const bytesPerSample = 2;
    const blockAlign = numChannels * bytesPerSample;
    const dataSize = totalLen * blockAlign;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    function writeStr(offset, str) {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    }

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);

    let offset = 44;
    for (let c = 0; c < leftChunks.length; c++) {
      const L = leftChunks[c];
      const R = rightChunks[c];
      for (let i = 0; i < L.length; i++) {
        const sL = Math.max(-1, Math.min(1, L[i]));
        const sR = Math.max(-1, Math.min(1, R[i]));
        view.setInt16(offset, sL < 0 ? sL * 0x8000 : sL * 0x7FFF, true);
        offset += 2;
        view.setInt16(offset, sR < 0 ? sR * 0x8000 : sR * 0x7FFF, true);
        offset += 2;
      }
    }

    return new Blob([buffer], { type: 'audio/wav' });
  }

  function extractWaveformPeaks(leftChunks, barCount) {
    let totalLen = 0;
    for (let i = 0; i < leftChunks.length; i++) totalLen += leftChunks[i].length;
    if (totalLen === 0) return new Array(barCount).fill(0.08);

    const flat = new Float32Array(totalLen);
    let pos = 0;
    for (let i = 0; i < leftChunks.length; i++) {
      flat.set(leftChunks[i], pos);
      pos += leftChunks[i].length;
    }

    const step = Math.max(1, Math.floor(totalLen / barCount));
    const peaks = [];
    for (let b = 0; b < barCount; b++) {
      let maxVal = 0;
      const start = b * step;
      const end = Math.min(totalLen, start + step);
      for (let j = start; j < end; j += 4) {
        const a = Math.abs(flat[j]);
        if (a > maxVal) maxVal = a;
      }
      peaks.push(Math.max(0.06, Math.min(1, maxVal * 1.4)));
    }
    return peaks;
  }

  class StudioRecorder {
    constructor(audioEngine, onChange) {
      this.audio = audioEngine;
      this.onChange = onChange || (() => {});
      this.isRecording = false;
      this.startTime = 0;
      this.leftChunks = [];
      this.rightChunks = [];
      this.processor = null;
      this.silentSink = null;

      this.takes = [];
      this.playingTakeId = null;
      this.loopingTakeId = null;
      this.activeSource = null;
      this.decodedCache = new Map();

    }

    init() {
      return this._loadFromDb();
    }

    async _loadFromDb() {
      const db = await openDb();
      if (!db) return;
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => {
          const rows = req.result || [];
          rows.sort((a, b) => b.createdAt - a.createdAt);
          this.takes = rows;
          this.onChange();
        };
      } catch (e) {
        console.warn('IndexedDB load skipped:', e);
      }
    }

    async _saveToDb(take) {
      const db = await openDb();
      if (!db) return;
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(take);
      } catch (e) {
        console.warn('IndexedDB save failed:', e);
      }
    }

    async _deleteFromDb(id) {
      const db = await openDb();
      if (!db) return;
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
      } catch (e) {
        console.warn('IndexedDB delete failed:', e);
      }
    }

    start() {
      if (this.isRecording) return;
      const ctx = this.audio.ensureContext();
      const tap = this.audio.getRecordTapNode();

      this.leftChunks = [];
      this.rightChunks = [];
      this.isRecording = true;
      this.startTime = performance.now();

      // ScriptProcessorNode works reliably on iOS Safari, Chrome, Firefox & file://
      this.processor = ctx.createScriptProcessor(4096, 2, 2);
      this.silentSink = ctx.createGain();
      this.silentSink.gain.value = 0.0;

      this.processor.onaudioprocess = (ev) => {
        if (!this.isRecording) return;
        const inL = ev.inputBuffer.getChannelData(0);
        const inR = ev.inputBuffer.numberOfChannels > 1
          ? ev.inputBuffer.getChannelData(1)
          : inL;
        this.leftChunks.push(new Float32Array(inL));
        this.rightChunks.push(new Float32Array(inR));
      };

      tap.connect(this.processor);
      this.processor.connect(this.silentSink);
      this.silentSink.connect(ctx.destination);
      this.onChange();
    }

    stop() {
      if (!this.isRecording) return null;
      this.isRecording = false;
      const durationSec = Math.max(0.1, (performance.now() - this.startTime) / 1000);

      try {
        if (this.processor) {
          this.processor.onaudioprocess = null;
          this.processor.disconnect();
        }
        if (this.silentSink) {
          this.silentSink.disconnect();
        }
      } catch (e) {}
      this.processor = null;
      this.silentSink = null;

      const sr = this.audio.ctx ? this.audio.ctx.sampleRate : 44100;
      const blob = encodeWavStereo(this.leftChunks, this.rightChunks, sr);
      const peaks = extractWaveformPeaks(this.leftChunks, 40);

      this.leftChunks = [];
      this.rightChunks = [];

      const takeNum = this.takes.length + 1;
      const take = {
        id: 'take-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        name: 'Take ' + takeNum,
        createdAt: Date.now(),
        duration: durationSec,
        blob: blob,
        peaks: peaks
      };

      this.takes.unshift(take);
      this._saveToDb(take);
      this.onChange();
      return take;
    }

    getElapsedSec() {
      if (!this.isRecording) return 0;
      return (performance.now() - this.startTime) / 1000;
    }

    async playTake(id, loop) {
      const take = this.takes.find((t) => t.id === id);
      if (!take) return;

      // If already playing this exact take & mode, stop it
      if (this.playingTakeId === id && !!loop === (this.loopingTakeId === id)) {
        this.stopPlayback();
        return;
      }

      this.stopPlayback();
      const ctx = this.audio.ensureContext();

      try {
        let audioBuf = this.decodedCache.get(id);
        if (!audioBuf) {
          const arr = await take.blob.arrayBuffer();
          audioBuf = await ctx.decodeAudioData(arr.slice(0));
          this.decodedCache.set(id, audioBuf);
        }

        const src = ctx.createBufferSource();
        src.buffer = audioBuf;
        src.loop = !!loop;
        src.connect(this.audio.overdubBus);

        this.activeSource = src;
        this.playingTakeId = id;
        this.loopingTakeId = loop ? id : null;

        src.onended = () => {
          if (this.activeSource === src) {
            this.activeSource = null;
            this.playingTakeId = null;
            this.loopingTakeId = null;
            this.onChange();
          }
        };

        src.start(0);
        this.onChange();
      } catch (err) {
        console.error('Playback error:', err);
        this.stopPlayback();
      }
    }

    stopPlayback() {
      if (this.activeSource) {
        try {
          this.activeSource.onended = null;
          this.activeSource.stop();
          this.activeSource.disconnect();
        } catch (e) {}
      }
      this.activeSource = null;
      this.playingTakeId = null;
      this.loopingTakeId = null;
      this.onChange();
    }

    deleteTake(id) {
      if (this.playingTakeId === id) {
        this.stopPlayback();
      }
      this.takes = this.takes.filter((t) => t.id !== id);
      this.decodedCache.delete(id);
      this._deleteFromDb(id);
      this.onChange();
    }

    downloadTake(id) {
      const take = this.takes.find((t) => t.id === id);
      if (!take) return;
      const url = URL.createObjectURL(take.blob);
      const a = document.createElement('a');
      const safeName = take.name.replace(/[^a-zA-Z0-9_-]/g, '_');
      a.href = url;
      a.download = 'otamatone_' + safeName + '.wav';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 400);
    }

    async shareTake(id) {
      const take = this.takes.find((t) => t.id === id);
      if (!take) return false;
      const safeName = take.name.replace(/[^a-zA-Z0-9_-]/g, '_');
      const file = new File([take.blob], 'otamatone_' + safeName + '.wav', { type: 'audio/wav' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: 'Otamatone Studio - ' + take.name,
            text: 'オタマトーンで演奏したよ！',
            files: [file]
          });
          return true;
        } catch (e) {
          if (e && e.name === 'AbortError') return true;
        }
      }
      this.downloadTake(id);
      return false;
    }
  }

  App.StudioRecorder = StudioRecorder;
})(window.OtamatoneApp);
