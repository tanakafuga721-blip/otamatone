/* =========================================================
   Otamatone Studio - Main Controller, Multi-Touch & UI
   ========================================================= */
window.OtamatoneApp = window.OtamatoneApp || {};

(function (App) {
  'use strict';

  const STORAGE_KEY = 'otamatone_studio_prefs_v1';

  const DEFAULT_PREFS = {
    octave: 'MID',
    timbre: 'classic',
    wahMode: 'twohand',   // twohand | onehand | autowah | tilt
    pitchMode: 'guide',   // free | guide | snap
    scaleId: 'chromatic',
    choirMode: 'solo',
    reverbMode: 'room',
    vibrato: 20,
    volume: 85,
    bpm: 112,
    skinId: 'white',
    accessoryId: 'none',
    stageId: 'studio',
    stemDirection: 'real' // real | intuitive
  };

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, DEFAULT_PREFS);
      return Object.assign({}, DEFAULT_PREFS, JSON.parse(raw));
    } catch (e) {
      return Object.assign({}, DEFAULT_PREFS);
    }
  }

  function savePrefs(prefs) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (e) {}
  }

  function formatDuration(sec) {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    const whole = Math.floor(rem);
    const tenth = Math.floor((rem - whole) * 10);
    return String(m).padStart(2, '0') + ':' + String(whole).padStart(2, '0') + '.' + tenth;
  }

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  // Core instances
  const prefs = loadPrefs();
  const audio = new App.AudioEngine();
  const canvas = $('otamatone-canvas');
  const renderer = new App.OtamatoneRenderer(canvas);
  const recorder = new App.StudioRecorder(audio, () => renderTakesList());

  // Interaction & Runtime State
  const state = {
    isPlaying: false,
    currentMidi: 60,
    mouthOpen: 0.14,
    manualMouth: 0.14,
    cheekPressed: false,
    stemPointerId: null,
    mouthPointerId: null,
    stemStartX: 0,
    stemLastY: 0,
    stemLastTime: 0,
    mouthStartY: 0,
    wiggleVibrato: 0,
    shakeVibrato: 0,
    gyroEnabled: false,
    tiltX: 0,
    tiltMouth: 0.25,
    autoWahClock: 0,
    hasInteracted: false,
    activeDrawer: null,

    // Song Practice / Demo state
    songMode: 'none', // none | demo | practice
    activeSong: null,
    songNoteIndex: 0,
    demoTimer: null,
    practiceHoldTime: 0,
    practiceCooldown: 0,

    // Active keyboard key (for PC testing)
    activeKeyMidi: null,
    spaceHeld: false
  };

  // Toast helper
  let toastTimeout = null;
  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  // ---------- Apply Preferences to Audio & UI ----------
  function applyPrefs() {
    audio.setTimbre(prefs.timbre);
    audio.setChoirMode(prefs.choirMode);
    audio.setReverb(prefs.reverbMode);
    audio.setVibratoAmount(prefs.vibrato / 100);
    audio.setVolume(prefs.volume / 100);
    audio.setBpm(prefs.bpm);

    // Sync theme-color meta tag for PWA status bar polish
    const metaTheme = $('meta-theme-color');
    if (metaTheme) metaTheme.setAttribute('content', renderer.getThemeColor(prefs.stageId));

    // Sync octave buttons
    document.querySelectorAll('.oct-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.oct === prefs.octave);
    });

    // Quick side buttons text
    const wahLabels = { twohand: '両手', onehand: '片手', autowah: 'オート', tilt: '傾き' };
    $('quick-wah-text').textContent = wahLabels[prefs.wahMode] || '両手';

    const snapLabels = { free: 'フリー', guide: 'ガイド', snap: '吸着' };
    $('quick-snap-text').textContent = snapLabels[prefs.pitchMode] || 'ガイド';

    // Sync drawer choices
    syncChoiceGroup('timbre-choices', prefs.timbre);
    document.querySelectorAll('.timbre-pill').forEach((btn) => {
      const isAct = btn.dataset.val === prefs.timbre;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });
    syncChoiceGroup('wah-mode-choices', prefs.wahMode);
    syncChoiceGroup('pitch-mode-choices', prefs.pitchMode);
    syncChoiceGroup('scale-choices', prefs.scaleId);
    syncChoiceGroup('choir-choices', prefs.choirMode);
    syncChoiceGroup('reverb-choices', prefs.reverbMode);
    syncChoiceGroup('accessory-choices', prefs.accessoryId);
    syncChoiceGroup('stage-choices', prefs.stageId);
    syncChoiceGroup('stem-dir-choices', prefs.stemDirection);

    $('slider-vibrato').value = prefs.vibrato;
    $('val-vibrato').textContent = prefs.vibrato + '%';
    $('slider-volume').value = prefs.volume;
    $('val-volume').textContent = prefs.volume + '%';
    $('slider-bpm').value = prefs.bpm;
    $('val-bpm').textContent = prefs.bpm + ' BPM';

    document.querySelectorAll('.skin-swatch').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.skin === prefs.skinId);
    });

    savePrefs(prefs);
  }

  function syncChoiceGroup(containerId, activeVal) {
    const el = $(containerId);
    if (!el) return;
    el.querySelectorAll('.choice-chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.val === activeVal);
    });
  }

  function bindChoiceGroup(containerId, prefKey, afterChange) {
    const el = $(containerId);
    if (!el) return;
    el.addEventListener('click', (e) => {
      const btn = e.target.closest('.choice-chip');
      if (!btn) return;
      prefs[prefKey] = btn.dataset.val;
      applyPrefs();
      if (afterChange) afterChange(btn.dataset.val);
    });
  }

  // ---------- Pitch Computation ----------
  function computeMidiFromY(y) {
    const norm = renderer.yToNormalizedPitch(y, prefs.stemDirection);
    const range = App.Music.OCTAVE_RANGES[prefs.octave] || App.Music.OCTAVE_RANGES.MID;
    const rawMidi = range.minMidi + norm * (range.maxMidi - range.minMidi);
    if (prefs.pitchMode === 'snap') {
      return App.Music.quantizeMidiToScale(rawMidi, prefs.scaleId);
    }
    return rawMidi;
  }

  function hideInitialHints() {
    if (!state.hasInteracted) {
      state.hasInteracted = true;
      $('touch-hint').classList.add('faded');
    }
  }

  // ---------- Multi-Touch Stage Controls ----------
  function getCanvasCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top
    };
  }

  // ---------- iOS Safari Anti-Loupe / Anti-Magnifier Guard ----------
  function clearAnySelection() {
    try {
      const sel = window.getSelection && window.getSelection();
      if (sel && sel.rangeCount > 0) sel.removeAllRanges();
    } catch (e) {}
  }

  ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach((evtName) => {
    canvas.addEventListener(evtName, (ev) => {
      ev.preventDefault();
      if (evtName === 'touchstart') clearAnySelection();
    }, { passive: false });
  });

  const stageWrap = $('stage-wrap');
  stageWrap.addEventListener('touchstart', (ev) => {
    if (!ev.target.closest('button, input, label')) {
      ev.preventDefault();
      clearAnySelection();
    }
  }, { passive: false });

  document.addEventListener('contextmenu', (ev) => ev.preventDefault());
  document.addEventListener('selectstart', (ev) => {
    if (ev.target && ev.target.tagName !== 'INPUT') ev.preventDefault();
  });
  ['gesturestart', 'gesturechange', 'gestureend'].forEach((evtName) => {
    document.addEventListener(evtName, (ev) => ev.preventDefault(), { passive: false });
  });

  canvas.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    audio.ensureContext();
    hideInitialHints();

    if (state.songMode === 'demo') {
      stopSongMode();
    }

    const pt = getCanvasCoords(ev);
    const zone = renderer.hitTest(pt.x, pt.y);

    if (zone === 'head' && state.mouthPointerId === null) {
      state.mouthPointerId = ev.pointerId;
      state.cheekPressed = true;
      state.mouthStartY = pt.y;
      state.manualMouth = 0.78; // Instant tactile pop open when squeezing cheeks!
      renderer.addImpulse(pt.x < renderer.geo.headCx ? 1.4 : -1.4);
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      return;
    }

    if ((zone === 'stem' || state.stemPointerId === null) && zone !== 'head') {
      state.stemPointerId = ev.pointerId;
      state.stemStartX = pt.x;
      state.stemLastY = pt.y;
      state.stemLastTime = performance.now();
      state.autoWahClock = 0;

      const midi = computeMidiFromY(pt.y);
      state.currentMidi = midi;
      state.isPlaying = true;
      audio.noteOn(midi);

      if (prefs.wahMode === 'onehand') {
        state.manualMouth = 0.45;
      }
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
    }
  }, { passive: false });

  canvas.addEventListener('pointermove', (ev) => {
    if (ev.pointerId === state.stemPointerId) {
      ev.preventDefault();
      const pt = getCanvasCoords(ev);
      const now = performance.now();
      const dy = pt.y - state.stemLastY;
      const dtMs = Math.max(8, now - state.stemLastTime);
      const speedY = Math.abs(dy) / dtMs;

      // Subtle rapid finger wiggle adds organic vibrato!
      if (speedY > 0.14 && speedY < 1.8) {
        state.wiggleVibrato = Math.min(1, state.wiggleVibrato + 0.12);
      }
      state.stemLastY = pt.y;
      state.stemLastTime = now;

      const midi = computeMidiFromY(pt.y);
      state.currentMidi = midi;
      audio.updatePitch(midi, prefs.pitchMode === 'snap');

      if (prefs.wahMode === 'onehand') {
        const dx = pt.x - state.stemStartX;
        // Slide right to open mouth wide, slide left to close mouth!
        state.manualMouth = Math.max(0.02, Math.min(1.0, 0.45 + dx / 82));
      }
    } else if (ev.pointerId === state.mouthPointerId) {
      ev.preventDefault();
      const pt = getCanvasCoords(ev);
      // Dragging vertically or inward smoothly modulates mouth openness
      const dy = pt.y - state.mouthStartY;
      const dxCenter = Math.abs(pt.x - renderer.geo.headCx) / Math.max(40, renderer.geo.headRx);
      const baseFromDrag = 0.78 - dy / 110;
      const pinchBoost = (1 - Math.min(1, dxCenter)) * 0.25;
      state.manualMouth = Math.max(0.02, Math.min(1.0, baseFromDrag + pinchBoost));
    }
  }, { passive: false });

  function releasePointer(ev) {
    if (ev.pointerId === state.stemPointerId) {
      state.stemPointerId = null;
      state.practiceCooldown = 0;
      if (state.activeKeyMidi === null && state.songMode !== 'demo') {
        state.isPlaying = false;
        audio.noteOff();
      }
    }
    if (ev.pointerId === state.mouthPointerId) {
      state.mouthPointerId = null;
      state.cheekPressed = false;
      state.manualMouth = 0.12;
    }
  }

  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);

  // ---------- PC Keyboard Support (Easy testing on Windows/Mac) ----------
  const KEY_TO_SEMITONE = {
    KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5,
    KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11,
    KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16
  };

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat || ev.target.tagName === 'INPUT') return;
    if (ev.code === 'Space') {
      ev.preventDefault();
      state.spaceHeld = true;
      state.cheekPressed = true;
      state.manualMouth = 0.92;
      return;
    }
    if (KEY_TO_SEMITONE[ev.code] !== undefined) {
      audio.ensureContext();
      hideInitialHints();
      if (state.songMode === 'demo') stopSongMode();
      const range = App.Music.OCTAVE_RANGES[prefs.octave] || App.Music.OCTAVE_RANGES.MID;
      const midi = range.minMidi + KEY_TO_SEMITONE[ev.code];
      state.activeKeyMidi = midi;
      state.currentMidi = midi;
      state.isPlaying = true;
      audio.noteOn(midi);
    }
  });

  window.addEventListener('keyup', (ev) => {
    if (ev.code === 'Space') {
      state.spaceHeld = false;
      state.cheekPressed = false;
      state.manualMouth = 0.12;
      return;
    }
    if (KEY_TO_SEMITONE[ev.code] !== undefined) {
      const range = App.Music.OCTAVE_RANGES[prefs.octave] || App.Music.OCTAVE_RANGES.MID;
      const midi = range.minMidi + KEY_TO_SEMITONE[ev.code];
      if (state.activeKeyMidi === midi) {
        state.activeKeyMidi = null;
        if (state.stemPointerId === null) {
          state.isPlaying = false;
          audio.noteOff();
        }
      }
    }
  });

  // ---------- Gyroscope / Accelerometer (Shake Vibrato & Tilt Wah) ----------
  let lastAcc = { x: 0, y: 0, z: 0 };

  function handleDeviceMotion(ev) {
    const acc = ev.accelerationIncludingGravity || ev.acceleration;
    if (!acc) return;
    const dx = (acc.x || 0) - lastAcc.x;
    const dy = (acc.y || 0) - lastAcc.y;
    const dz = (acc.z || 0) - lastAcc.z;
    lastAcc = { x: acc.x || 0, y: acc.y || 0, z: acc.z || 0 };

    const jerk = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (jerk > 2.2) {
      state.shakeVibrato = Math.min(1, state.shakeVibrato + jerk * 0.08);
      renderer.addImpulse((Math.random() - 0.5) * 1.4);
    }
  }

  function handleDeviceOrientation(ev) {
    if (ev.gamma !== null) {
      state.tiltX = Math.max(-1, Math.min(1, ev.gamma / 35));
    }
    if (ev.beta !== null) {
      // Holding phone upright (~65deg) closed, tilting flatter or forward opens mouth
      const norm = (ev.beta - 25) / 55;
      state.tiltMouth = Math.max(0.05, Math.min(1, 1 - norm));
    }
  }

  async function toggleGyro(forceOn) {
    if (state.gyroEnabled && !forceOn) {
      state.gyroEnabled = false;
      window.removeEventListener('devicemotion', handleDeviceMotion);
      window.removeEventListener('deviceorientation', handleDeviceOrientation);
      updateGyroBtn();
      showToast('ジャイロ・振りセンサー OFF');
      return;
    }

    try {
      if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        const res = await DeviceMotionEvent.requestPermission();
        if (res !== 'granted') {
          showToast('センサー許可がオフになっています');
          return;
        }
      }
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        try { await DeviceOrientationEvent.requestPermission(); } catch (e) {}
      }
      state.gyroEnabled = true;
      window.addEventListener('devicemotion', handleDeviceMotion);
      window.addEventListener('deviceorientation', handleDeviceOrientation);
      updateGyroBtn();
      showToast('📱 振りビブラート / 傾きセンサー ON!');
    } catch (err) {
      showToast('この端末ではセンサーを利用できません');
    }
  }

  function updateGyroBtn() {
    const btn = $('btn-gyro-toggle');
    btn.classList.toggle('active', state.gyroEnabled);
    btn.setAttribute('aria-pressed', String(state.gyroEnabled));
    btn.textContent = state.gyroEnabled ? 'ON' : 'OFF';
  }

  // ---------- Practice & Auto-Play Demo Engine ----------
  function startDemoSong(song) {
    stopSongMode();
    audio.ensureContext();
    hideInitialHints();

    if (song.octave && prefs.octave !== song.octave) {
      prefs.octave = song.octave;
      applyPrefs();
    }

    state.songMode = 'demo';
    state.activeSong = song;
    state.songNoteIndex = 0;

    $('song-banner').classList.remove('hidden');
    $('song-mode-badge').textContent = '自動演奏デモ';
    $('song-banner-title').textContent = song.title;
    $('btn-demo-toggle').classList.add('playing');
    $('demo-btn-icon').textContent = '■';

    playNextDemoNote();
  }

  function playNextDemoNote() {
    if (state.songMode !== 'demo' || !state.activeSong) return;
    const notes = state.activeSong.notes;
    if (state.songNoteIndex >= notes.length) {
      stopSongMode();
      showToast('🎵 デモ演奏おわり！');
      return;
    }

    const note = notes[state.songNoteIndex];
    $('song-banner-progress').textContent = (state.songNoteIndex + 1) + ' / ' + notes.length;

    state.currentMidi = note.midi;
    state.isPlaying = true;
    state.manualMouth = note.mouth;
    audio.noteOn(note.midi);
    audio.setMouth(note.mouth);

    const ms = (60 / state.activeSong.bpm) * note.beats * 1000;
    const gap = Math.min(80, ms * 0.18);

    state.demoTimer = setTimeout(() => {
      if (state.songMode !== 'demo') return;
      audio.noteOff();
      state.isPlaying = false;
      state.manualMouth = 0.14;
      state.songNoteIndex++;
      state.demoTimer = setTimeout(playNextDemoNote, gap);
    }, Math.max(90, ms - gap));
  }

  function startPracticeSong(song) {
    stopSongMode();
    audio.ensureContext();
    hideInitialHints();

    if (song.octave && prefs.octave !== song.octave) {
      prefs.octave = song.octave;
      applyPrefs();
    }
    if (prefs.pitchMode === 'free') {
      prefs.pitchMode = 'guide';
      applyPrefs();
    }

    state.songMode = 'practice';
    state.activeSong = song;
    state.songNoteIndex = 0;
    state.practiceHoldTime = 0;

    $('song-banner').classList.remove('hidden');
    $('song-mode-badge').textContent = 'ガイド練習';
    $('song-banner-title').textContent = song.title;
    $('song-banner-progress').textContent = '1 / ' + song.notes.length;

    closeDrawer();
    showToast('🎯 光るマーカーをなぞって弾こう！');
  }

  function stopSongMode() {
    clearTimeout(state.demoTimer);
    state.demoTimer = null;
    if (state.songMode === 'demo') {
      state.isPlaying = false;
      audio.noteOff();
      state.manualMouth = 0.14;
    }
    state.songMode = 'none';
    state.activeSong = null;
    state.songNoteIndex = 0;
    $('song-banner').classList.add('hidden');
    $('btn-demo-toggle').classList.remove('playing');
    $('demo-btn-icon').textContent = '▶';
  }

  // ---------- Recorder UI & Meter ----------
  function toggleRecording() {
    audio.ensureContext();
    if (recorder.isRecording) {
      const take = recorder.stop();
      if (take) {
        showToast('🎙️ ' + take.name + ' を保存しました (' + formatDuration(take.duration) + ')');
      }
    } else {
      recorder.start();
      showToast('● 録音中... 自由に演奏してね！');
    }
    updateRecButtons();
  }

  function updateRecButtons() {
    const rec = recorder.isRecording;
    $('btn-quick-rec').classList.toggle('recording', rec);
    $('rec-label').textContent = rec ? 'STOP' : 'REC';
    if (!rec) $('rec-timer').textContent = '';

    $('btn-sheet-rec').classList.toggle('recording', rec);
    $('sheet-rec-label').textContent = rec ? '録音を停止して保存' : '録音スタート';
    if (!rec) $('rec-big-time').textContent = '00:00.0';
  }

  function renderTakesList() {
    const listEl = $('takes-list');
    const badge = $('rec-count-badge');
    const count = recorder.takes.length;
    badge.textContent = String(count);
    badge.classList.toggle('hidden', count === 0);

    if (count === 0) {
      listEl.innerHTML = '<div class="empty-state">まだ録音がありません。<br>上の「録音スタート」で演奏を録ってみよう！</div>';
      return;
    }

    listEl.innerHTML = '';
    recorder.takes.forEach((take) => {
      const isPlaying = recorder.playingTakeId === take.id;
      const isLooping = recorder.loopingTakeId === take.id;

      const card = document.createElement('div');
      card.className = 'take-card' + (isPlaying ? ' playing' : '');

      const barsHtml = (take.peaks || []).map((p) => {
        const pct = Math.max(12, Math.round(p * 100));
        return `<div class="take-wave-bar" style="height:${pct}%"></div>`;
      }).join('');

      const dateStr = new Date(take.createdAt).toLocaleTimeString('ja-JP', {
        hour: '2-digit', minute: '2-digit'
      });

      card.innerHTML = `
        <div class="take-top">
          <div class="take-name">${take.name}</div>
          <div class="take-meta">${formatDuration(take.duration)} ・ ${dateStr}</div>
        </div>
        <div class="take-wave">${barsHtml}</div>
        <div class="take-controls">
          <button class="take-btn ${isPlaying && !isLooping ? 'active' : ''}" data-act="play">${isPlaying && !isLooping ? '■ 停止' : '▶ 再生'}</button>
          <button class="take-btn ${isLooping ? 'active' : ''}" data-act="loop">${isLooping ? '🔁 ループ中' : '🔁 ループ'}</button>
          <button class="take-btn" data-act="share">📤 保存/共有</button>
          <button class="take-btn danger" data-act="del" aria-label="削除">🗑</button>
        </div>
      `;

      card.addEventListener('click', (e) => {
        const btn = e.target.closest('.take-btn');
        if (!btn) return;
        const act = btn.dataset.act;
        if (act === 'play') recorder.playTake(take.id, false);
        else if (act === 'loop') recorder.playTake(take.id, true);
        else if (act === 'share') {
          recorder.shareTake(take.id).then((shared) => {
            if (!shared) showToast('💾 WAVファイルをダウンロードしました');
          });
        } else if (act === 'del') {
          recorder.deleteTake(take.id);
          showToast('テイクを削除しました');
        }
      });

      listEl.appendChild(card);
    });
  }

  // ---------- Drawer & Dynamic Lists Setup ----------
  const DRAWER_TITLES = {
    sound: '🎛️ サウンド・演奏設定',
    record: '🎙️ 録音 & ループスタジオ',
    songs: '🎵 リズム伴奏 & お手本曲',
    style: '🎨 オタマトーン着せ替え'
  };

  function openDrawer(tab) {
    if (state.activeDrawer === tab) {
      closeDrawer();
      return;
    }
    state.activeDrawer = tab;
    $('sheet-title').textContent = DRAWER_TITLES[tab] || '';
    $('sheet-backdrop').classList.remove('hidden');
    $('bottom-sheet').classList.remove('hidden');

    document.querySelectorAll('.sheet-pane').forEach((p) => p.classList.add('hidden'));
    const targetPane = $('pane-' + tab);
    if (targetPane) targetPane.classList.remove('hidden');

    document.querySelectorAll('.dock-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.drawer === tab);
    });
  }

  function closeDrawer() {
    state.activeDrawer = null;
    $('sheet-backdrop').classList.add('hidden');
    $('bottom-sheet').classList.add('hidden');
    document.querySelectorAll('.dock-btn').forEach((btn) => btn.classList.remove('active'));
  }

  function selectTimbre(timbreId, announce) {
    prefs.timbre = timbreId;
    applyPrefs();
    const activePill = $('timbre-quick-bar').querySelector('.timbre-pill.active');
    if (activePill && activePill.scrollIntoView) {
      try {
        activePill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      } catch (e) {}
    }
    if (announce) {
      const meta = App.Music.TIMBRES.find((t) => t.id === timbreId);
      if (meta) showToast(meta.icon + ' ' + meta.name + '（' + meta.desc + '）');
    }
  }

  function buildDynamicUI() {
    // Quick Timbre Switcher Bar (main screen) & Sound Drawer Timbre Grid (all 10 timbres)
    const quickBar = $('timbre-quick-bar');
    const drawerTimbreBox = $('timbre-choices');
    App.Music.TIMBRES.forEach((t) => {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'timbre-pill';
      pill.dataset.val = t.id;
      pill.setAttribute('role', 'tab');
      pill.innerHTML = `<span>${t.icon}</span><span>${t.name}</span>`;
      pill.addEventListener('click', () => selectTimbre(t.id, true));
      quickBar.appendChild(pill);

      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'choice-chip timbre-choice-btn';
      chip.dataset.val = t.id;
      chip.innerHTML = `<span class="timbre-choice-title">${t.icon} ${t.name}</span><span class="timbre-choice-desc">${t.desc}</span>`;
      drawerTimbreBox.appendChild(chip);
    });

    // Skins swatch grid
    const skinBox = $('skin-choices');
    App.Music.SKINS.forEach((skin) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skin-swatch';
      btn.dataset.skin = skin.id;
      btn.innerHTML = `<span class="swatch-dot" style="background:${skin.swatch}"></span><span>${skin.name}</span>`;
      btn.addEventListener('click', () => {
        prefs.skinId = skin.id;
        applyPrefs();
      });
      skinBox.appendChild(btn);
    });

    // Songs list
    const songsBox = $('songs-list');
    App.Music.SONGS.forEach((song) => {
      const card = document.createElement('div');
      card.className = 'song-card';
      card.innerHTML = `
        <div>
          <div class="song-card-title">${song.title}</div>
          <div class="song-card-meta">${song.difficulty} ・ BPM ${song.bpm}</div>
        </div>
        <div class="song-card-btns">
          <button class="song-act-btn" data-act="demo" type="button">▶ 聴く</button>
          <button class="song-act-btn primary" data-act="practice" type="button">🎯 練習</button>
        </div>
      `;
      card.querySelector('[data-act="demo"]').addEventListener('click', () => {
        closeDrawer();
        startDemoSong(song);
      });
      card.querySelector('[data-act="practice"]').addEventListener('click', () => {
        startPracticeSong(song);
      });
      songsBox.appendChild(card);
    });
  }

  // ---------- Wire All Event Listeners ----------
  function bindEvents() {
    // Bottom dock
    document.querySelectorAll('.dock-btn').forEach((btn) => {
      btn.addEventListener('click', () => openDrawer(btn.dataset.drawer));
    });
    $('btn-sheet-close').addEventListener('click', closeDrawer);
    $('sheet-backdrop').addEventListener('click', closeDrawer);

    // Quick HUD & side controls
    $('btn-quick-rec').addEventListener('click', toggleRecording);
    $('btn-sheet-rec').addEventListener('click', toggleRecording);

    $('btn-demo-toggle').addEventListener('click', () => {
      if (state.songMode === 'demo') {
        stopSongMode();
      } else {
        const randomSong = App.Music.SONGS[Math.floor(Math.random() * App.Music.SONGS.length)];
        startDemoSong(randomSong);
      }
    });

    $('btn-song-stop').addEventListener('click', stopSongMode);
    $('btn-song-restart').addEventListener('click', () => {
      if (!state.activeSong) return;
      if (state.songMode === 'demo') startDemoSong(state.activeSong);
      else if (state.songMode === 'practice') startPracticeSong(state.activeSong);
    });

    $('btn-help').addEventListener('click', () => $('help-modal').classList.remove('hidden'));
    $('btn-help-close').addEventListener('click', () => $('help-modal').classList.add('hidden'));
    $('help-modal').addEventListener('click', (e) => {
      if (e.target === $('help-modal')) $('help-modal').classList.add('hidden');
    });

    // Octave 3-way switch
    document.querySelectorAll('.oct-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        prefs.octave = btn.dataset.oct;
        applyPrefs();
        showToast('オクターブ: ' + prefs.octave);
      });
    });

    // Quick Wah cycle button
    $('btn-quick-wah').addEventListener('click', () => {
      const order = ['twohand', 'onehand', 'autowah', 'tilt'];
      const next = order[(order.indexOf(prefs.wahMode) + 1) % order.length];
      prefs.wahMode = next;
      applyPrefs();
      if (next === 'tilt' && !state.gyroEnabled) toggleGyro(true);
      const tips = {
        twohand: '🤏 両手ワウ: ほっぺを摘まんで口を開閉',
        onehand: '👆 片手ワウ: ステムを左右スライドで口を開閉',
        autowah: '✨ オートワウ: 音に合わせて自動でワウ！',
        tilt: '📱 傾きワウ: スマホを傾けて口を開閉'
      };
      showToast(tips[next]);
    });

    // Quick Pitch Assist cycle button
    $('btn-quick-snap').addEventListener('click', () => {
      const order = ['free', 'guide', 'snap'];
      const next = order[(order.indexOf(prefs.pitchMode) + 1) % order.length];
      prefs.pitchMode = next;
      applyPrefs();
      const tips = {
        free: 'フリー音階 (実機リアルモード)',
        guide: 'フレットガイド表示モード',
        snap: '音階吸着モード (外さない！)'
      };
      showToast(tips[next]);
    });

    // Sound choices
    bindChoiceGroup('timbre-choices', 'timbre', (val) => selectTimbre(val, true));
    bindChoiceGroup('wah-mode-choices', 'wahMode', (val) => {
      if (val === 'tilt' && !state.gyroEnabled) toggleGyro(true);
    });
    bindChoiceGroup('pitch-mode-choices', 'pitchMode');
    bindChoiceGroup('scale-choices', 'scaleId');
    bindChoiceGroup('choir-choices', 'choirMode');
    bindChoiceGroup('reverb-choices', 'reverbMode');
    bindChoiceGroup('accessory-choices', 'accessoryId');
    bindChoiceGroup('stage-choices', 'stageId');
    bindChoiceGroup('stem-dir-choices', 'stemDirection');

    // Rhythm Beat choices
    $('beat-choices').addEventListener('click', (e) => {
      const btn = e.target.closest('.choice-chip');
      if (!btn) return;
      const beatId = btn.dataset.val;
      syncChoiceGroup('beat-choices', beatId);
      audio.setBeat(beatId);
      if (beatId !== 'off') showToast('🥁 リズム伴奏 ON!');
    });

    // Sliders
    $('slider-vibrato').addEventListener('input', (e) => {
      prefs.vibrato = Number(e.target.value);
      applyPrefs();
    });
    $('slider-volume').addEventListener('input', (e) => {
      prefs.volume = Number(e.target.value);
      applyPrefs();
    });
    $('slider-bpm').addEventListener('input', (e) => {
      prefs.bpm = Number(e.target.value);
      applyPrefs();
    });

    // Gyro button
    $('btn-gyro-toggle').addEventListener('click', () => toggleGyro(false));

    // Recording mix checkboxes
    const syncRecMix = () => {
      audio.setRecordMixOptions($('chk-rec-backing').checked, $('chk-rec-overdub').checked);
    };
    $('chk-rec-backing').addEventListener('change', syncRecMix);
    $('chk-rec-overdub').addEventListener('change', syncRecMix);

    // Silence audio cleanly when app goes to background (mobile friendly!)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        state.stemPointerId = null;
        state.mouthPointerId = null;
        state.isPlaying = false;
        audio.noteOff();
        if (state.songMode === 'demo') stopSongMode();
      }
    });

    window.addEventListener('resize', () => renderer.resize());
  }

  // ---------- Main 60fps Animation & Control Loop ----------
  let lastFrame = performance.now();
  const recMeterCanvas = $('rec-meter-canvas');
  const recMeterCtx = recMeterCanvas.getContext('2d');

  function drawRecMeter(waveData, isRec) {
    const w = recMeterCanvas.width;
    const h = recMeterCanvas.height;
    recMeterCtx.clearRect(0, 0, w, h);

    recMeterCtx.strokeStyle = isRec ? '#ff4757' : '#48dbfb';
    recMeterCtx.lineWidth = 2;
    recMeterCtx.beginPath();
    if (!waveData) {
      recMeterCtx.moveTo(0, h / 2);
      recMeterCtx.lineTo(w, h / 2);
    } else {
      const step = w / waveData.length;
      for (let i = 0; i < waveData.length; i += 2) {
        const v = (waveData[i] - 128) / 128;
        const x = i * step;
        const y = h / 2 + v * (h * 0.44);
        if (i === 0) recMeterCtx.moveTo(x, y);
        else recMeterCtx.lineTo(x, y);
      }
    }
    recMeterCtx.stroke();
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;

    // Decay dynamic vibrato sources smoothly
    state.wiggleVibrato = Math.max(0, state.wiggleVibrato - dt * 1.9);
    state.shakeVibrato = Math.max(0, state.shakeVibrato - dt * 2.2);
    const dynVib = Math.min(1, state.wiggleVibrato + state.shakeVibrato);
    audio.setDynamicVibrato(dynVib);

    // Compute active mouth openness based on Wah Mode
    let targetMouth = state.manualMouth;
    if (state.songMode !== 'demo') {
      if (prefs.wahMode === 'autowah') {
        if (state.isPlaying) {
          state.autoWahClock += dt;
          // Cute rhythmic wah-wah modulation!
          const env = Math.min(1, state.autoWahClock * 5.2);
          const lfo = 0.5 + 0.5 * Math.sin(state.autoWahClock * 9.5);
          targetMouth = 0.22 + env * (0.42 + lfo * 0.36);
        } else {
          targetMouth = 0.1;
        }
      } else if (prefs.wahMode === 'tilt' && state.gyroEnabled) {
        targetMouth = state.cheekPressed ? state.manualMouth : state.tiltMouth;
      }
    }
    state.mouthOpen = targetMouth;
    audio.setMouth(state.mouthOpen);

    // Decay beat visual pulse
    audio.beatPulse = Math.max(0, audio.beatPulse - dt * 4.5);

    // Check practice mode hit detection
    let practiceTarget = null;
    if (state.songMode === 'practice' && state.activeSong) {
      practiceTarget = state.activeSong.notes[state.songNoteIndex] || null;
      if (state.practiceCooldown > 0) {
        state.practiceCooldown = Math.max(0, state.practiceCooldown - dt);
      }
      if (practiceTarget && state.isPlaying && state.practiceCooldown <= 0) {
        const diff = Math.abs(state.currentMidi - practiceTarget.midi);
        if (diff <= 0.52) {
          state.practiceHoldTime += dt;
          if (state.practiceHoldTime >= 0.15) {
            state.practiceHoldTime = 0;
            state.practiceCooldown = 0.28;
            const range = App.Music.OCTAVE_RANGES[prefs.octave] || App.Music.OCTAVE_RANGES.MID;
            const norm = (practiceTarget.midi - range.minMidi) / (range.maxMidi - range.minMidi);
            renderer.triggerHitSparkle(norm, prefs.stemDirection);
            state.songNoteIndex++;
            if (state.songNoteIndex >= state.activeSong.notes.length) {
              const finishedTitle = state.activeSong.title;
              stopSongMode();
              showToast('🎉 「' + finishedTitle + '」クリア！上手！！');
            } else {
              $('song-banner-progress').textContent = (state.songNoteIndex + 1) + ' / ' + state.activeSong.notes.length;
            }
          }
        } else {
          state.practiceHoldTime = Math.max(0, state.practiceHoldTime - dt * 2);
        }
      }
    }

    // Audio telemetry
    const tel = audio.getAudioTelemetry();

    // Update top Tuner HUD
    const dot = $('tuner-dot');
    dot.classList.toggle('active', state.isPlaying);
    if (state.isPlaying) {
      const info = App.Music.formatMidiNote(state.currentMidi);
      $('tuner-note').textContent = info.jp + ' ' + info.en;
      $('tuner-cents').textContent = info.centsLabel;
    } else {
      $('tuner-note').textContent = '---';
      $('tuner-cents').textContent = prefs.octave;
    }

    // Update Recording timers & waveform meter
    if (recorder.isRecording) {
      const elapsed = formatDuration(recorder.getElapsedSec());
      $('rec-timer').textContent = elapsed;
      $('rec-big-time').textContent = elapsed;
    }
    if (state.activeDrawer === 'record') {
      drawRecMeter(tel.wave, recorder.isRecording);
    }

    // Render 60fps Otamatone Canvas
    renderer.render(dt, {
      isPlaying: state.isPlaying,
      currentMidi: state.currentMidi,
      mouthOpen: state.mouthOpen,
      cheekPressed: state.cheekPressed,
      audioLevel: tel.level,
      waveData: tel.wave,
      beatPulse: audio.beatPulse,
      vibratoLevel: Math.min(1, prefs.vibrato / 100 + dynVib),
      tiltX: state.gyroEnabled ? state.tiltX : 0,
      skinId: prefs.skinId,
      accessoryId: prefs.accessoryId,
      stageId: prefs.stageId,
      octave: prefs.octave,
      pitchMode: prefs.pitchMode,
      scaleId: prefs.scaleId,
      stemDirection: prefs.stemDirection,
      wahMode: prefs.wahMode,
      practiceTarget: practiceTarget
    });

    requestAnimationFrame(tick);
  }

  // ---------- Boot ----------
  buildDynamicUI();
  bindEvents();
  applyPrefs();
  renderTakesList();
  recorder.init();
  requestAnimationFrame(tick);
})(window.OtamatoneApp);
