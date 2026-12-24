/* =========================================================
   Otamatone Studio - Music Theory, Skins, Beats & Songs
   ========================================================= */
window.OtamatoneApp = window.OtamatoneApp || {};

(function (App) {
  'use strict';

  const NOTE_NAMES_EN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const NOTE_NAMES_JP = ['ド', 'ド#', 'レ', 'レ#', 'ミ', 'ファ', 'ファ#', 'ソ', 'ソ#', 'ラ', 'ラ#', 'シ'];

  // 17 semitones (1.42 octaves: C to F next octave) matches real Otamatone range comfortably
  const OCTAVE_RANGES = {
    LOW: { minMidi: 48, maxMidi: 65, label: 'LOW' }, // C3 - F4
    MID: { minMidi: 60, maxMidi: 77, label: 'MID' }, // C4 - F5
    HI:  { minMidi: 72, maxMidi: 89, label: 'HI'  }  // C5 - F6
  };

  const SCALES = {
    chromatic:  { name: '全音階',     intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
    major:      { name: 'メジャー',   intervals: [0, 2, 4, 5, 7, 9, 11] },
    pentatonic: { name: 'ペンタ',     intervals: [0, 2, 4, 7, 9] },
    minor:      { name: 'マイナー',   intervals: [0, 2, 3, 5, 7, 8, 10] },
    okinawa:    { name: '沖縄音階',   intervals: [0, 4, 5, 7, 11] }
  };


  const TIMBRES = [
    { id: 'classic',  icon: '🎵', name: 'オリジナル', desc: '定番オタマトーン' },
    { id: 'deluxe',   icon: '✨', name: 'デラックス', desc: '太くクリアな上位音' },
    { id: 'opera',    icon: '🎭', name: 'オペラ',     desc: '声楽ビブラート' },
    { id: 'robot',    icon: '🤖', name: 'ロボット',   desc: 'ロボ声リング変調' },
    { id: 'techno',   icon: '⚡', name: 'テクノ',     desc: '鋭いシンセリード' },
    { id: 'cat',      icon: '🐱', name: 'にゃんこ',   desc: 'しゃくりミャーオ' },
    { id: 'chiptune', icon: '👾', name: 'ファミコン', desc: '8bitレトロゲーム音' },
    { id: 'brass',    icon: '🎺', name: 'ラッパ',     desc: '元気な金管ブラス' },
    { id: 'violin',   icon: '🎻', name: 'バイオリン', desc: '滑らかな弦楽音色' },
    { id: 'ghost',    icon: '👻', name: 'おばけ',     desc: 'ゆらゆらテルミン風' }
  ];

  const SKINS = [
    {
      id: 'white',
      name: 'ホワイト',
      bodyLight: '#ffffff',
      bodyMid: '#eef1f8',
      bodyDark: '#c9d0e2',
      stemSide: '#d7ddeb',
      swatch: '#f3f5fb',
      eyeColor: '#1a1c26',
      lipLine: '#383b4a',
      mouthInner: '#281322',
      mouthGlow: '#ff6b9d',
      cheekBlush: 'rgba(255, 120, 160, 0.35)',
      ribbonBg: '#232733',
      neon: false
    },
    {
      id: 'black',
      name: 'ブラック',
      bodyLight: '#494e5f',
      bodyMid: '#262934',
      bodyDark: '#12141b',
      stemSide: '#1b1d26',
      swatch: '#262934',
      eyeColor: '#ffffff',
      lipLine: '#6e748b',
      mouthInner: '#0d0912',
      mouthGlow: '#48dbfb',
      cheekBlush: 'rgba(72, 219, 251, 0.25)',
      ribbonBg: '#12141a',
      neon: false
    },
    {
      id: 'pink',
      name: 'さくらピンク',
      bodyLight: '#ffe4ef',
      bodyMid: '#ff9ec2',
      bodyDark: '#df6595',
      stemSide: '#e878a5',
      swatch: '#ff9ec2',
      eyeColor: '#241822',
      lipLine: '#6f2e4b',
      mouthInner: '#361325',
      mouthGlow: '#ff85b3',
      cheekBlush: 'rgba(255, 70, 125, 0.4)',
      ribbonBg: '#2b2028',
      neon: false
    },
    {
      id: 'yellow',
      name: 'レモン',
      bodyLight: '#fff8c8',
      bodyMid: '#ffd84d',
      bodyDark: '#dda818',
      stemSide: '#e6b724',
      swatch: '#ffd84d',
      eyeColor: '#221c12',
      lipLine: '#6e5210',
      mouthInner: '#301a16',
      mouthGlow: '#ff9f43',
      cheekBlush: 'rgba(255, 110, 90, 0.35)',
      ribbonBg: '#2a261e',
      neon: false
    },
    {
      id: 'blue',
      name: 'スカイブルー',
      bodyLight: '#ddf7ff',
      bodyMid: '#68d2ff',
      bodyDark: '#2f98d8',
      stemSide: '#3aa8e3',
      swatch: '#68d2ff',
      eyeColor: '#122232',
      lipLine: '#1d5478',
      mouthInner: '#171936',
      mouthGlow: '#74f0ff',
      cheekBlush: 'rgba(255, 130, 175, 0.32)',
      ribbonBg: '#1d2733',
      neon: false
    },
    {
      id: 'mint',
      name: 'ミント',
      bodyLight: '#e2fff4',
      bodyMid: '#6ee7b7',
      bodyDark: '#2eb283',
      stemSide: '#39c392',
      swatch: '#6ee7b7',
      eyeColor: '#132822',
      lipLine: '#1d664c',
      mouthInner: '#1b2429',
      mouthGlow: '#7effd4',
      cheekBlush: 'rgba(255, 135, 165, 0.34)',
      ribbonBg: '#1d2a26',
      neon: false
    },
    {
      id: 'gold',
      name: 'ゴールド',
      bodyLight: '#fff4c2',
      bodyMid: '#e8b949',
      bodyDark: '#9e6f18',
      stemSide: '#b88524',
      swatch: '#e8b949',
      eyeColor: '#1f1608',
      lipLine: '#61410b',
      mouthInner: '#291512',
      mouthGlow: '#ffe07d',
      cheekBlush: 'rgba(255, 160, 80, 0.35)',
      ribbonBg: '#241e15',
      neon: false
    },
    {
      id: 'cyber',
      name: 'ネオン',
      bodyLight: '#3d3068',
      bodyMid: '#1f1940',
      bodyDark: '#100c24',
      stemSide: '#291f52',
      swatch: '#5f27cd',
      eyeColor: '#48dbfb',
      lipLine: '#ff6b9d',
      mouthInner: '#0d061c',
      mouthGlow: '#ff47ab',
      cheekBlush: 'rgba(255, 71, 171, 0.45)',
      ribbonBg: '#120e29',
      neon: true
    }
  ];

  // Built-in practice & auto-play songs (all fit cleanly inside MID: C4=60 .. F5=77)
  const SONGS = [
    {
      id: 'twinkle',
      title: 'きらきら星',
      difficulty: '初級 ★☆☆',
      bpm: 108,
      octave: 'MID',
      notes: [
        { midi: 60, beats: 1, mouth: 0.7, lyric: 'き' },
        { midi: 60, beats: 1, mouth: 0.85, lyric: 'ら' },
        { midi: 67, beats: 1, mouth: 0.9, lyric: 'き' },
        { midi: 67, beats: 1, mouth: 0.95, lyric: 'ら' },
        { midi: 69, beats: 1, mouth: 1.0, lyric: 'ひ' },
        { midi: 69, beats: 1, mouth: 0.85, lyric: 'か' },
        { midi: 67, beats: 2, mouth: 0.9, lyric: 'る〜' },
        { midi: 65, beats: 1, mouth: 0.75, lyric: 'お' },
        { midi: 65, beats: 1, mouth: 0.8, lyric: 'そ' },
        { midi: 64, beats: 1, mouth: 0.75, lyric: 'ら' },
        { midi: 64, beats: 1, mouth: 0.8, lyric: 'の' },
        { midi: 62, beats: 1, mouth: 0.65, lyric: 'ほ' },
        { midi: 62, beats: 1, mouth: 0.7, lyric: 'し' },
        { midi: 60, beats: 2, mouth: 0.85, lyric: 'よ〜' }
      ]
    },
    {
      id: 'frog',
      title: 'カエルの合唱',
      difficulty: '初級 ★☆☆',
      bpm: 116,
      octave: 'MID',
      notes: [
        { midi: 60, beats: 1, mouth: 0.7, lyric: 'か' },
        { midi: 62, beats: 1, mouth: 0.8, lyric: 'え' },
        { midi: 64, beats: 1, mouth: 0.85, lyric: 'る' },
        { midi: 65, beats: 1, mouth: 0.9, lyric: 'の' },
        { midi: 64, beats: 1, mouth: 0.8, lyric: 'う' },
        { midi: 62, beats: 1, mouth: 0.75, lyric: 'た' },
        { midi: 60, beats: 2, mouth: 0.9, lyric: 'が〜' },
        { midi: 64, beats: 1, mouth: 0.8, lyric: 'き' },
        { midi: 65, beats: 1, mouth: 0.85, lyric: 'こ' },
        { midi: 67, beats: 1, mouth: 0.9, lyric: 'え' },
        { midi: 69, beats: 1, mouth: 1.0, lyric: 'て' },
        { midi: 67, beats: 1, mouth: 0.85, lyric: 'く' },
        { midi: 65, beats: 1, mouth: 0.8, lyric: 'る' },
        { midi: 64, beats: 2, mouth: 0.9, lyric: 'よ〜' },
        { midi: 60, beats: 1, mouth: 1.0, lyric: 'グァ' },
        { midi: 60, beats: 1, mouth: 1.0, lyric: 'グァ' },
        { midi: 60, beats: 1, mouth: 1.0, lyric: 'グァ' },
        { midi: 60, beats: 1, mouth: 1.0, lyric: 'グァ' },
        { midi: 60, beats: 0.5, mouth: 0.6, lyric: 'ケ' },
        { midi: 60, beats: 0.5, mouth: 0.8, lyric: 'ロ' },
        { midi: 62, beats: 0.5, mouth: 0.6, lyric: 'ケ' },
        { midi: 62, beats: 0.5, mouth: 0.8, lyric: 'ロ' },
        { midi: 64, beats: 0.5, mouth: 0.7, lyric: 'ケ' },
        { midi: 64, beats: 0.5, mouth: 0.9, lyric: 'ロ' },
        { midi: 65, beats: 0.5, mouth: 0.7, lyric: 'ケ' },
        { midi: 65, beats: 0.5, mouth: 0.9, lyric: 'ロ' },
        { midi: 64, beats: 1, mouth: 0.95, lyric: 'グァ' },
        { midi: 62, beats: 1, mouth: 0.95, lyric: 'グァ' },
        { midi: 60, beats: 2, mouth: 1.0, lyric: 'グァ〜!' }
      ]
    },
    {
      id: 'ode',
      title: '歓喜の歌 (ベートーヴェン)',
      difficulty: '中級 ★★☆',
      bpm: 118,
      octave: 'MID',
      notes: [
        { midi: 64, beats: 1, mouth: 0.75, lyric: 'ミ' },
        { midi: 64, beats: 1, mouth: 0.8, lyric: 'ミ' },
        { midi: 65, beats: 1, mouth: 0.85, lyric: 'ファ' },
        { midi: 67, beats: 1, mouth: 0.95, lyric: 'ソ' },
        { midi: 67, beats: 1, mouth: 0.9, lyric: 'ソ' },
        { midi: 65, beats: 1, mouth: 0.8, lyric: 'ファ' },
        { midi: 64, beats: 1, mouth: 0.75, lyric: 'ミ' },
        { midi: 62, beats: 1, mouth: 0.7, lyric: 'レ' },
        { midi: 60, beats: 1, mouth: 0.65, lyric: 'ド' },
        { midi: 60, beats: 1, mouth: 0.7, lyric: 'ド' },
        { midi: 62, beats: 1, mouth: 0.75, lyric: 'レ' },
        { midi: 64, beats: 1, mouth: 0.85, lyric: 'ミ' },
        { midi: 64, beats: 1.5, mouth: 0.9, lyric: 'ミ〜' },
        { midi: 62, beats: 0.5, mouth: 0.7, lyric: 'レ' },
        { midi: 62, beats: 2, mouth: 0.85, lyric: 'レ〜' }
      ]
    },
    {
      id: 'butterfly',
      title: 'ちょうちょう',
      difficulty: '初級 ★☆☆',
      bpm: 112,
      octave: 'MID',
      notes: [
        { midi: 67, beats: 1, mouth: 0.85, lyric: 'ちょ' },
        { midi: 64, beats: 1, mouth: 0.75, lyric: 'う' },
        { midi: 64, beats: 2, mouth: 0.9, lyric: 'ちょ〜' },
        { midi: 65, beats: 1, mouth: 0.85, lyric: 'ちょ' },
        { midi: 62, beats: 1, mouth: 0.75, lyric: 'う' },
        { midi: 62, beats: 2, mouth: 0.9, lyric: 'ちょ〜' },
        { midi: 60, beats: 1, mouth: 0.7, lyric: 'な' },
        { midi: 62, beats: 1, mouth: 0.75, lyric: 'の' },
        { midi: 64, beats: 1, mouth: 0.8, lyric: 'は' },
        { midi: 65, beats: 1, mouth: 0.85, lyric: 'に' },
        { midi: 67, beats: 1, mouth: 0.9, lyric: 'と' },
        { midi: 67, beats: 1, mouth: 0.95, lyric: 'ま' },
        { midi: 67, beats: 2, mouth: 1.0, lyric: 'れ〜' }
      ]
    },
    {
      id: 'birthday',
      title: 'ハッピーバースデー',
      difficulty: '中級 ★★☆',
      bpm: 108,
      octave: 'MID',
      notes: [
        { midi: 60, beats: 0.75, mouth: 0.7, lyric: 'ハッ' },
        { midi: 60, beats: 0.25, mouth: 0.85, lyric: 'ピ' },
        { midi: 62, beats: 1, mouth: 0.9, lyric: 'バー' },
        { midi: 60, beats: 1, mouth: 0.75, lyric: 'ス' },
        { midi: 65, beats: 1, mouth: 0.95, lyric: 'デ' },
        { midi: 64, beats: 2, mouth: 0.85, lyric: 'トゥ〜' },
        { midi: 60, beats: 0.75, mouth: 0.7, lyric: 'ハッ' },
        { midi: 60, beats: 0.25, mouth: 0.85, lyric: 'ピ' },
        { midi: 62, beats: 1, mouth: 0.9, lyric: 'バー' },
        { midi: 60, beats: 1, mouth: 0.75, lyric: 'ス' },
        { midi: 67, beats: 1, mouth: 1.0, lyric: 'デ' },
        { midi: 65, beats: 2, mouth: 0.9, lyric: 'トゥ〜' },
        { midi: 60, beats: 0.75, mouth: 0.75, lyric: 'ハッ' },
        { midi: 60, beats: 0.25, mouth: 0.85, lyric: 'ピ' },
        { midi: 72, beats: 1, mouth: 1.0, lyric: 'バー' },
        { midi: 69, beats: 1, mouth: 0.9, lyric: 'ス' },
        { midi: 65, beats: 1, mouth: 0.85, lyric: 'デ' },
        { midi: 64, beats: 1, mouth: 0.8, lyric: 'ディ' },
        { midi: 62, beats: 2, mouth: 0.9, lyric: 'ア〜' },
        { midi: 70, beats: 0.75, mouth: 0.9, lyric: 'ハッ' },
        { midi: 70, beats: 0.25, mouth: 0.95, lyric: 'ピ' },
        { midi: 69, beats: 1, mouth: 0.95, lyric: 'バー' },
        { midi: 65, beats: 1, mouth: 0.85, lyric: 'ス' },
        { midi: 67, beats: 1, mouth: 0.95, lyric: 'デ' },
        { midi: 65, beats: 2.5, mouth: 1.0, lyric: 'ユー!' }
      ]
    },
    {
      id: 'turkish',
      title: 'トルコ行進曲 (モチーフ)',
      difficulty: '上級 ★★★',
      bpm: 132,
      octave: 'MID',
      notes: [
        { midi: 71, beats: 0.5, mouth: 0.75, lyric: 'シ' },
        { midi: 69, beats: 0.5, mouth: 0.7, lyric: 'ラ' },
        { midi: 68, beats: 0.5, mouth: 0.7, lyric: 'ソ#' },
        { midi: 69, beats: 0.5, mouth: 0.8, lyric: 'ラ' },
        { midi: 72, beats: 1.5, mouth: 1.0, lyric: 'ド〜!' },
        { midi: 74, beats: 0.5, mouth: 0.8, lyric: 'レ' },
        { midi: 72, beats: 0.5, mouth: 0.75, lyric: 'ド' },
        { midi: 71, beats: 0.5, mouth: 0.75, lyric: 'シ' },
        { midi: 72, beats: 0.5, mouth: 0.85, lyric: 'ド' },
        { midi: 76, beats: 1.5, mouth: 1.0, lyric: 'ミ〜!' },
        { midi: 77, beats: 0.5, mouth: 0.9, lyric: 'ファ' },
        { midi: 76, beats: 0.5, mouth: 0.85, lyric: 'ミ' },
        { midi: 75, beats: 0.5, mouth: 0.8, lyric: 'レ#' },
        { midi: 76, beats: 0.5, mouth: 0.9, lyric: 'ミ' },
        { midi: 71, beats: 0.5, mouth: 0.8, lyric: 'シ' },
        { midi: 69, beats: 0.5, mouth: 0.75, lyric: 'ラ' },
        { midi: 72, beats: 2, mouth: 1.0, lyric: 'ド〜!!' }
      ]
    }
  ];

  // 16-step rhythm patterns: k=kick, s=snare, h=hihat, r=rim, b=bass offset (null or semitone from C2=36)
  const BEATS = {
    off: null,
    metronome: {
      steps: [
        { r: 1.0 }, {}, {}, {},
        { r: 0.45 }, {}, {}, {},
        { r: 0.45 }, {}, {}, {},
        { r: 0.45 }, {}, {}, {}
      ]
    },
    pop: {
      steps: [
        { k: 1, h: 0.5, b: 0 }, {}, { h: 0.35 }, {},
        { s: 0.9, h: 0.5 }, {}, { h: 0.35, b: 7 }, { k: 0.6 },
        { k: 0.95, h: 0.5, b: 0 }, {}, { h: 0.35, k: 0.7 }, {},
        { s: 0.95, h: 0.5, b: 5 }, {}, { h: 0.4 }, { b: 7 }
      ]
    },
    march: {
      steps: [
        { k: 1, b: 0 }, {}, { s: 0.3 }, {},
        { s: 0.9, h: 0.4 }, {}, { s: 0.35 }, { s: 0.45 },
        { k: 1, b: 7 }, {}, { s: 0.3 }, {},
        { s: 0.95, h: 0.45 }, {}, { s: 0.45 }, { s: 0.55 }
      ]
    },
    bossa: {
      steps: [
        { k: 0.9, r: 0.7, h: 0.35, b: 0 }, {}, { h: 0.25 }, { k: 0.65, r: 0.75 },
        { h: 0.35 }, {}, { r: 0.7, h: 0.25, b: 7 }, { k: 0.7 },
        { k: 0.9, h: 0.35, b: 0 }, {}, { r: 0.75, h: 0.25 }, { k: 0.6 },
        { h: 0.35, b: 5 }, { r: 0.7 }, { h: 0.25 }, { k: 0.55 }
      ]
    },
    rock: {
      steps: [
        { k: 1, h: 0.65, b: 0 }, {}, { h: 0.5, b: 0 }, { k: 0.7 },
        { s: 1, h: 0.65 }, {}, { k: 0.85, h: 0.5, b: 3 }, {},
        { k: 1, h: 0.65, b: 5 }, {}, { h: 0.5, b: 5 }, {},
        { s: 1, h: 0.65, b: 7 }, {}, { h: 0.55 }, { s: 0.5 }
      ]
    },
    disco: {
      steps: [
        { k: 1, h: 0.35, b: 0 }, {}, { h: 0.75, b: 12 }, {},
        { k: 0.95, s: 0.9, h: 0.35, b: 0 }, {}, { h: 0.75, b: 12 }, {},
        { k: 1, h: 0.35, b: 5 }, {}, { h: 0.75, b: 17 }, {},
        { k: 0.95, s: 0.95, h: 0.35, b: 7 }, {}, { h: 0.8, b: 19 }, {}
      ]
    }
  };

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function formatMidiNote(midiFloat) {
    const rounded = Math.round(midiFloat);
    const cents = Math.round((midiFloat - rounded) * 100);
    const idx = ((rounded % 12) + 12) % 12;
    const oct = Math.floor(rounded / 12) - 1;
    return {
      midi: rounded,
      en: NOTE_NAMES_EN[idx] + oct,
      jp: NOTE_NAMES_JP[idx],
      cents: cents,
      centsLabel: (cents >= 0 ? '+' : '') + cents + '¢'
    };
  }

  function quantizeMidiToScale(midiFloat, scaleId) {
    const scale = SCALES[scaleId] || SCALES.chromatic;
    const intervals = scale.intervals;
    const baseOct = Math.floor(midiFloat / 12);
    let bestMidi = Math.round(midiFloat);
    let bestDist = Infinity;

    for (let oct = baseOct - 1; oct <= baseOct + 1; oct++) {
      for (let i = 0; i < intervals.length; i++) {
        const candidate = oct * 12 + intervals[i];
        const dist = Math.abs(midiFloat - candidate);
        if (dist < bestDist) {
          bestDist = dist;
          bestMidi = candidate;
        }
      }
    }
    return bestMidi;
  }

  function getScaleNotesInRange(octaveKey, scaleId) {
    const range = OCTAVE_RANGES[octaveKey] || OCTAVE_RANGES.MID;
    const scale = SCALES[scaleId] || SCALES.chromatic;
    const list = [];
    for (let m = range.minMidi; m <= range.maxMidi; m++) {
      const pc = ((m % 12) + 12) % 12;
      if (scale.intervals.indexOf(pc) !== -1) {
        list.push({
          midi: m,
          norm: (m - range.minMidi) / (range.maxMidi - range.minMidi),
          jp: NOTE_NAMES_JP[pc],
          en: NOTE_NAMES_EN[pc] + (Math.floor(m / 12) - 1),
          isRoot: pc === 0
        });
      }
    }
    return list;
  }

  App.Music = {
    NOTE_NAMES_EN,
    NOTE_NAMES_JP,
    OCTAVE_RANGES,
    SCALES,
    TIMBRES,
    SKINS,
    SONGS,
    BEATS,
    midiToFreq,
    formatMidiNote,
    quantizeMidiToScale,
    getScaleNotesInRange
  };
})(window.OtamatoneApp);
