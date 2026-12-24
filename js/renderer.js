/* =========================================================
   Otamatone Studio - Realistic 60fps Canvas Renderer
   ========================================================= */
window.OtamatoneApp = window.OtamatoneApp || {};

(function (App) {
  'use strict';

  const STAGE_THEMES = {
    studio: { bgTop: '#141225', bgBot: '#241c44', themeColor: '#141225', light: false },
    wood:   { bgTop: '#3a261a', bgBot: '#1f130c', themeColor: '#2c1c13', light: false },
    pastel: { bgTop: '#ffd9eb', bgBot: '#cde9ff', themeColor: '#ffd9eb', light: true  },
    live:   { bgTop: '#090814', bgBot: '#181030', themeColor: '#090814', light: false }
  };

  class OtamatoneRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      this.width = 375;
      this.height = 640;

      // Dynamic visual physics state
      this.time = 0;
      this.mouthVisual = 0.08;
      this.squishVisual = 0;
      this.swayAngle = 0;
      this.swayVel = 0;
      this.blinkTimer = 3.2;
      this.blinkAmount = 0; // 0 = open, 1 = closed
      this.hitFlash = 0;

      // Particles
      this.notes = [];
      this.ripples = [];
      this.sparkles = [];
      this.noteSpawnAccum = 0;
      this.rippleSpawnAccum = 0;

      // Computed layout geometry
      this.geo = {};
      this.resize();
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      this.width = Math.max(260, rect.width);
      this.height = Math.max(360, rect.height);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);

      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      this._computeGeometry();
    }

    _computeGeometry() {
      const w = this.width;
      const h = this.height;
      // Offset slightly right on narrow screens to keep clear of left quick-dock
      const cx = w < 460 ? w * 0.545 : w * 0.5;
      // Compact head positioned cleanly at bottom so lower stem notes have plenty of room!
      const headRx = Math.min(w * 0.255, h * 0.165, 114);
      const headRy = headRx * 0.83;
      const headCy = h - headRy - Math.max(10, h * 0.022);

      const stemWidth = Math.max(54, Math.min(headRx * 0.62, 68));
      const ribbonWidth = stemWidth * 0.62;
      const stemTop = Math.max(12, h * 0.022);
      // Clear separation between bottom of playable ribbon and top of face
      const stemBottom = headCy - headRy * 0.88;
      const ribbonTop = stemTop + 18;
      const ribbonBottom = stemBottom - 4;
      const ribbonPad = 10;

      this.geo = {
        cx,
        headCx: cx - headRx * 0.03,
        headCy,
        headRx,
        headRy,
        stemX: cx - stemWidth / 2,
        stemWidth,
        stemTop,
        stemBottom,
        ribbonX: cx - ribbonWidth / 2,
        ribbonWidth,
        ribbonTop,
        ribbonBottom,
        ribbonLen: Math.max(120, ribbonBottom - ribbonTop),
        ribbonPlayTop: ribbonTop + ribbonPad,
        ribbonPlayBottom: ribbonBottom - ribbonPad,
        ribbonPlayLen: Math.max(96, (ribbonBottom - ribbonPad) - (ribbonTop + ribbonPad))
      };
    }

    getThemeColor(stageId) {
      return (STAGE_THEMES[stageId] || STAGE_THEMES.studio).themeColor;
    }

    hitTest(x, y) {
      const g = this.geo;
      // 1. STEM HAS TOP PRIORITY across the entire playable ribbon + generous bottom margin
      const stemHitHalf = Math.max(84, g.stemWidth * 2.0);
      if (
        Math.abs(x - g.cx) <= stemHitHalf &&
        y >= g.stemTop - 36 &&
        y <= g.ribbonBottom + 16
      ) {
        return 'stem';
      }

      // 2. HEAD / CHEEK zone strictly below the stem clearance boundary
      const dx = (x - g.headCx) / (g.headRx * 1.18);
      const dy = (y - g.headCy) / (g.headRy * 1.12);
      if (y > g.ribbonBottom + 12 && dx * dx + dy * dy <= 1.0) {
        return 'head';
      }

      return 'none';
    }

    yToNormalizedPitch(y, stemDirection) {
      const g = this.geo;
      let t = (y - g.ribbonPlayTop) / g.ribbonPlayLen;
      t = Math.max(0, Math.min(1, t));
      return stemDirection === 'intuitive' ? (1 - t) : t;
    }

    normalizedPitchToY(norm, stemDirection) {
      const g = this.geo;
      const t = stemDirection === 'intuitive' ? (1 - norm) : norm;
      return g.ribbonPlayTop + t * g.ribbonPlayLen;
    }

    triggerHitSparkle(normPitch, stemDirection) {
      const g = this.geo;
      const y = this.normalizedPitchToY(normPitch, stemDirection);
      this.hitFlash = 1.0;
      const colors = ['#48dbfb', '#ffd166', '#ff6b9d', '#6ee7b7'];
      for (let i = 0; i < 14; i++) {
        const ang = (Math.PI * 2 * i) / 14 + Math.random() * 0.3;
        const spd = 70 + Math.random() * 140;
        this.sparkles.push({
          x: g.cx,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 3 + Math.random() * 4,
          life: 1.0,
          color: colors[i % colors.length]
        });
      }
    }

    addImpulse(strength) {
      this.swayVel += strength;
    }

    render(dt, state) {
      const ctx = this.ctx;
      const g = this.geo;
      this.time += dt;

      const skin = App.Music.SKINS.find((s) => s.id === state.skinId) || App.Music.SKINS[0];
      const stage = STAGE_THEMES[state.stageId] || STAGE_THEMES.studio;

      // Smooth spring mouth & silicone squish physics
      const targetMouth = state.mouthOpen;
      this.mouthVisual += (targetMouth - this.mouthVisual) * Math.min(1, dt * 18);
      const targetSquish = state.cheekPressed ? (0.35 + targetMouth * 0.65) : (targetMouth * 0.55);
      this.squishVisual += (targetSquish - this.squishVisual) * Math.min(1, dt * 15);

      // Spring-damper stem & flag sway (reacts to vibrato, shake, and beat)
      const vibWiggle = state.isPlaying
        ? Math.sin(this.time * 34) * (state.vibratoLevel * 0.04 + state.audioLevel * 0.012)
        : 0;
      const targetSway = vibWiggle + (state.tiltX || 0) * 0.08;
      const springK = 85;
      const damping = 9.5;
      this.swayVel += ((targetSway - this.swayAngle) * springK - this.swayVel * damping) * dt;
      this.swayAngle += this.swayVel * dt;

      // Natural blinking
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.blinkTimer = 2.6 + Math.random() * 3.8;
        this.blinkAmount = 1.0;
      }
      if (this.blinkAmount > 0) {
        this.blinkAmount = Math.max(0, this.blinkAmount - dt * 6.5);
      }

      if (this.hitFlash > 0) {
        this.hitFlash = Math.max(0, this.hitFlash - dt * 3.2);
      }

      // Spawn sound particles & ripples when playing
      if (state.isPlaying && state.audioLevel > 0.04) {
        const rate = 3.5 + this.mouthVisual * 7.5;
        this.noteSpawnAccum += dt * rate;
        if (this.noteSpawnAccum >= 1) {
          this.noteSpawnAccum = 0;
          const glyphs = ['♪', '♫', '♬', '♩'];
          const palette = ['#48dbfb', '#ff6b9d', '#ffd166', '#7effd4', '#c56cf0'];
          this.notes.push({
            x: g.headCx + (Math.random() - 0.5) * g.headRx * 0.45,
            y: g.headCy + g.headRy * 0.24,
            vx: (Math.random() - 0.5) * 65 + (Math.random() > 0.5 ? 25 : -25),
            vy: -(65 + Math.random() * 75 + this.mouthVisual * 45),
            rot: (Math.random() - 0.5) * 0.5,
            vrot: (Math.random() - 0.5) * 2.2,
            glyph: glyphs[Math.floor(Math.random() * glyphs.length)],
            color: palette[Math.floor(Math.random() * palette.length)],
            size: 16 + this.mouthVisual * 12 + Math.random() * 6,
            life: 1.0
          });
        }

        this.rippleSpawnAccum += dt * (2.2 + this.mouthVisual * 3.6);
        if (this.rippleSpawnAccum >= 1) {
          this.rippleSpawnAccum = 0;
          this.ripples.push({
            x: g.headCx,
            y: g.headCy + g.headRy * 0.24,
            r: 18 + this.mouthVisual * 22,
            maxR: g.headRx * (1.2 + this.mouthVisual * 0.8),
            life: 1.0,
            color: skin.mouthGlow
          });
        }
      }

      // Clear & draw background stage
      this._drawBackground(ctx, stage, state);

      // Draw live waveform behind Otamatone
      this._drawBackdropWave(ctx, state, skin, stage);

      // Apply subtle sway pivot around head center
      ctx.save();
      ctx.translate(g.headCx, g.headCy);
      ctx.rotate(this.swayAngle);
      ctx.translate(-g.headCx, -g.headCy);

      // Draw Stem + Flag + Ribbon + Fret Guides + Practice Target
      this._drawStemAndFlag(ctx, skin, state, stage);

      // Draw Silicone Head + Face + Mouth + Accessories
      this._drawHead(ctx, skin, state);

      ctx.restore();

      // Draw floating mouth wah arc indicator when cheek is touched or one-hand playing
      if (state.cheekPressed || (state.isPlaying && state.wahMode === 'onehand')) {
        this._drawMouthMeterArc(ctx, state, stage);
      }

      // Draw touch feedback & particles on top
      this._updateAndDrawEffects(ctx, dt);
    }

    _drawBackground(ctx, stage, state) {
      const w = this.width;
      const h = this.height;
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, stage.bgTop);
      grad.addColorStop(1, stage.bgBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      if (state.stageId === 'wood') {
        // Subtle warm wood grain planks
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
        ctx.lineWidth = 1.5;
        const step = 48;
        for (let x = 0; x < w; x += step) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
      } else if (state.stageId === 'pastel') {
        // Soft floating pastel bokeh bubbles
        const bubbles = [
          { x: w * 0.2, y: h * 0.18, r: 58, c: 'rgba(255, 255, 255, 0.35)' },
          { x: w * 0.82, y: h * 0.28, r: 74, c: 'rgba(255, 195, 225, 0.35)' },
          { x: w * 0.16, y: h * 0.72, r: 66, c: 'rgba(170, 225, 255, 0.38)' }
        ];
        for (let i = 0; i < bubbles.length; i++) {
          const b = bubbles[i];
          ctx.fillStyle = b.c;
          ctx.beginPath();
          ctx.arc(b.x, b.y + Math.sin(this.time * 0.9 + i) * 8, b.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (state.stageId === 'live') {
        // Animated concert stage spotlights!
        const pulse = 0.14 + state.audioLevel * 0.24 + state.beatPulse * 0.12;
        const beam1 = Math.sin(this.time * 0.8) * w * 0.24;
        const beam2 = Math.cos(this.time * 0.65) * w * 0.24;

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const g1 = ctx.createLinearGradient(w * 0.15, 0, w * 0.5 + beam1, h);
        g1.addColorStop(0, `rgba(72, 219, 251, ${pulse})`);
        g1.addColorStop(1, 'rgba(72, 219, 251, 0)');
        ctx.fillStyle = g1;
        ctx.beginPath();
        ctx.moveTo(w * 0.15, 0);
        ctx.lineTo(w * 0.28 + beam1, h);
        ctx.lineTo(w * 0.78 + beam1, h);
        ctx.closePath();
        ctx.fill();

        const g2 = ctx.createLinearGradient(w * 0.85, 0, w * 0.5 + beam2, h);
        g2.addColorStop(0, `rgba(255, 107, 157, ${pulse})`);
        g2.addColorStop(1, 'rgba(255, 107, 157, 0)');
        ctx.fillStyle = g2;
        ctx.beginPath();
        ctx.moveTo(w * 0.85, 0);
        ctx.lineTo(w * 0.22 + beam2, h);
        ctx.lineTo(w * 0.72 + beam2, h);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        // Studio ambient radial glow behind head
        const g = this.geo;
        const glowR = g.headRx * (1.8 + state.audioLevel * 0.45);
        const rg = ctx.createRadialGradient(g.headCx, g.headCy, 10, g.headCx, g.headCy, glowR);
        rg.addColorStop(0, `rgba(116, 85, 255, ${0.22 + state.audioLevel * 0.18})`);
        rg.addColorStop(1, 'rgba(116, 85, 255, 0)');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, w, h);
      }
    }

    _drawBackdropWave(ctx, state, skin, stage) {
      if (!state.waveData || !state.isPlaying) return;
      const g = this.geo;
      const wave = state.waveData;
      const yBase = g.headCy;

      ctx.save();
      ctx.beginPath();
      const slice = this.width / wave.length;
      for (let i = 0; i < wave.length; i += 2) {
        const v = (wave[i] - 128) / 128;
        const x = i * slice;
        const y = yBase + v * (36 + this.mouthVisual * 46);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = stage.light ? 'rgba(90, 100, 210, 0.35)' : skin.mouthGlow;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    _drawStemAndFlag(ctx, skin, state, stage) {
      const g = this.geo;

      // 1. Curved eighth-note flag at top right of stem
      const flagX = g.stemX + g.stemWidth * 0.72;
      const flagY = g.stemTop + 10;
      const flagW = Math.min(this.width * 0.26, 98);
      const flagH = Math.min(this.height * 0.17, 108);

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 6;

      const flagGrad = ctx.createLinearGradient(flagX, flagY, flagX + flagW, flagY + flagH);
      flagGrad.addColorStop(0, skin.bodyLight);
      flagGrad.addColorStop(0.55, skin.bodyMid);
      flagGrad.addColorStop(1, skin.bodyDark);

      ctx.fillStyle = flagGrad;
      ctx.beginPath();
      ctx.moveTo(flagX - 4, flagY);
      ctx.bezierCurveTo(
        flagX + flagW * 0.62, flagY + flagH * 0.08,
        flagX + flagW * 1.06, flagY + flagH * 0.48,
        flagX + flagW * 0.88, flagY + flagH * 0.98
      );
      ctx.bezierCurveTo(
        flagX + flagW * 0.64, flagY + flagH * 0.68,
        flagX + flagW * 0.32, flagY + flagH * 0.55,
        flagX - 4, flagY + flagH * 0.48
      );
      ctx.closePath();
      ctx.fill();

      // 2. Sculpted 3D Stem Body
      const stemGrad = ctx.createLinearGradient(g.stemX, 0, g.stemX + g.stemWidth, 0);
      stemGrad.addColorStop(0, skin.bodyDark);
      stemGrad.addColorStop(0.24, skin.bodyLight);
      stemGrad.addColorStop(0.65, skin.bodyMid);
      stemGrad.addColorStop(1, skin.stemSide);

      ctx.fillStyle = stemGrad;
      this._roundRect(ctx, g.stemX, g.stemTop, g.stemWidth, (g.headCy - g.stemTop), g.stemWidth * 0.45);
      ctx.fill();
      ctx.restore();

      if (skin.neon) {
        ctx.save();
        ctx.strokeStyle = '#48dbfb';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#48dbfb';
        ctx.shadowBlur = 12;
        this._roundRect(ctx, g.stemX + 1, g.stemTop + 1, g.stemWidth - 2, g.stemBottom - g.stemTop + 26, g.stemWidth * 0.45);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Recessed Matte-Black Ribbon Controller Strip
      ctx.save();
      ctx.fillStyle = skin.ribbonBg;
      this._roundRect(ctx, g.ribbonX, g.ribbonTop, g.ribbonWidth, g.ribbonLen, g.ribbonWidth * 0.42);
      ctx.fill();

      // Subtle inner inset highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Subtle tactile micro-ridges along ribbon
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      for (let y = g.ribbonTop + 14; y < g.ribbonBottom - 10; y += 10) {
        ctx.beginPath();
        ctx.moveTo(g.ribbonX + 5, y);
        ctx.lineTo(g.ribbonX + g.ribbonWidth - 5, y);
        ctx.stroke();
      }
      ctx.restore();

      // 4. Scale / Fret Guides (when pitchMode is 'guide' or 'snap')
      if (state.pitchMode !== 'free' || state.practiceTarget) {
        const notes = App.Music.getScaleNotesInRange(state.octave, state.scaleId);
        const textColor = stage.light ? 'rgba(30, 34, 62, 0.85)' : 'rgba(235, 240, 255, 0.82)';
        const lineColor = stage.light ? 'rgba(40, 50, 90, 0.25)' : 'rgba(255, 255, 255, 0.24)';

        ctx.save();
        ctx.font = '700 10.5px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';

        for (let i = 0; i < notes.length; i++) {
          const n = notes[i];
          const y = this.normalizedPitchToY(n.norm, state.stemDirection);
          const isCurrent = state.isPlaying && Math.abs(state.currentMidi - n.midi) < 0.42;

          ctx.strokeStyle = isCurrent ? '#48dbfb' : (n.isRoot ? '#ffd166' : lineColor);
          ctx.lineWidth = isCurrent ? 2.6 : (n.isRoot ? 1.8 : 1.1);
          ctx.beginPath();
          ctx.moveTo(g.ribbonX + 3, y);
          ctx.lineTo(g.ribbonX + g.ribbonWidth - 3, y);
          ctx.stroke();

          // Show label on right side of stem (skip sharps if chromatic to prevent crowding)
          const showLabel = state.scaleId !== 'chromatic' || n.jp.indexOf('#') === -1 || isCurrent;
          if (showLabel) {
            ctx.fillStyle = isCurrent ? '#48dbfb' : (n.isRoot ? '#ffd166' : textColor);
            ctx.fillText(n.jp, g.stemX + g.stemWidth + 9, y);
          }
        }
        ctx.restore();
      }

      // 5. Practice Song Target Marker
      if (state.practiceTarget) {
        const range = App.Music.OCTAVE_RANGES[state.octave] || App.Music.OCTAVE_RANGES.MID;
        const targetNorm = Math.max(0, Math.min(1,
          (state.practiceTarget.midi - range.minMidi) / (range.maxMidi - range.minMidi)
        ));
        const ty = this.normalizedPitchToY(targetNorm, state.stemDirection);
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 8);

        ctx.save();
        ctx.shadowColor = '#ffd166';
        ctx.shadowBlur = 14 + pulse * 10;
        ctx.fillStyle = '#ffd166';
        this._roundRect(ctx, g.ribbonX - 5, ty - 7, g.ribbonWidth + 10, 14, 7);
        ctx.fill();

        // Target lyric & note callout pill to the right
        const noteInfo = App.Music.formatMidiNote(state.practiceTarget.midi);
        const label = '◀ ' + noteInfo.jp + (state.practiceTarget.lyric ? '「' + state.practiceTarget.lyric + '」' : '');
        const pillX = g.stemX + g.stemWidth + 34;
        ctx.font = '800 12px -apple-system, BlinkMacSystemFont, sans-serif';
        const tw = ctx.measureText(label).width;
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.fillStyle = '#ffd166';
        this._roundRect(ctx, pillX, ty - 14, tw + 18, 28, 14);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#181428';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, pillX + 9, ty);
        ctx.restore();
      }

      // 6. Active Touch Pressure Indicator on Ribbon
      if (state.isPlaying) {
        const range = App.Music.OCTAVE_RANGES[state.octave] || App.Music.OCTAVE_RANGES.MID;
        const curNorm = Math.max(0, Math.min(1,
          (state.currentMidi - range.minMidi) / (range.maxMidi - range.minMidi)
        ));
        const py = this.normalizedPitchToY(curNorm, state.stemDirection);

        ctx.save();
        ctx.shadowColor = '#48dbfb';
        ctx.shadowBlur = 18;
        ctx.fillStyle = '#48dbfb';
        this._roundRect(ctx, g.ribbonX + 2, py - 9, g.ribbonWidth - 4, 18, 8);
        ctx.fill();

        // Outer glowing ring
        ctx.strokeStyle = 'rgba(72, 219, 251, 0.65)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(g.cx, py, 20 + state.audioLevel * 10, 0, Math.PI * 2);
        ctx.stroke();

        // Floating pitch badge on left side of stem (away from right thumb!)
        const info = App.Music.formatMidiNote(state.currentMidi);
        const badgeText = info.jp + ' ' + info.en;
        ctx.font = '800 12px -apple-system, BlinkMacSystemFont, sans-serif';
        const bw = ctx.measureText(badgeText).width + 18;
        const bx = g.stemX - bw - 12;
        ctx.shadowColor = 'rgba(0,0,0,0.35)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = 'rgba(20, 18, 40, 0.9)';
        this._roundRect(ctx, bx, py - 14, bw, 28, 14);
        ctx.fill();
        ctx.strokeStyle = '#48dbfb';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, bx + bw / 2, py);
        ctx.restore();
      }
    }

    _drawHead(ctx, skin, state) {
      const g = this.geo;
      const sq = this.squishVisual;
      const scaleX = 1 - sq * 0.085 + state.beatPulse * 0.018;
      const scaleY = 1 + sq * 0.065 - state.beatPulse * 0.015;
      const rx = g.headRx * scaleX;
      const ry = g.headRy * scaleY;

      ctx.save();
      ctx.translate(g.headCx, g.headCy);

      // Grounded drop shadow
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse(4, ry * 0.92, rx * 0.82, ry * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Silicone oval head with rich 3D radial lighting
      ctx.save();
      ctx.rotate(-0.08); // Classic subtle musical-note tilt!

      const headGrad = ctx.createRadialGradient(-rx * 0.34, -ry * 0.38, rx * 0.08, 0, 0, rx * 1.18);
      headGrad.addColorStop(0, skin.bodyLight);
      headGrad.addColorStop(0.62, skin.bodyMid);
      headGrad.addColorStop(1, skin.bodyDark);

      ctx.shadowColor = skin.neon ? 'rgba(255, 71, 171, 0.45)' : 'rgba(0, 0, 0, 0.36)';
      ctx.shadowBlur = skin.neon ? 26 : 24;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Neon edge outline if cyber skin
      if (skin.neon) {
        ctx.save();
        ctx.rotate(-0.08);
        ctx.strokeStyle = '#ff6b9d';
        ctx.lineWidth = 2.2;
        ctx.shadowColor = '#ff6b9d';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx - 1, ry - 1, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Soft silicone specular sheen on upper-left brow
      ctx.save();
      ctx.rotate(-0.22);
      const specGrad = ctx.createRadialGradient(-rx * 0.25, -ry * 0.48, 2, -rx * 0.25, -ry * 0.48, rx * 0.45);
      specGrad.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
      specGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = specGrad;
      ctx.beginPath();
      ctx.ellipse(-rx * 0.25, -ry * 0.48, rx * 0.36, ry * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Cheek tactile pinch halos (glow softly when squeezing!)
      const cheekAlpha = 0.25 + this.mouthVisual * 0.55 + (state.cheekPressed ? 0.25 : 0);
      ctx.save();
      ctx.globalAlpha = Math.min(1, cheekAlpha);
      ctx.fillStyle = skin.cheekBlush;
      ctx.beginPath();
      ctx.ellipse(-rx * 0.64, ry * 0.08, rx * 0.17, ry * 0.12, 0, 0, Math.PI * 2);
      ctx.ellipse(rx * 0.64, ry * 0.06, rx * 0.17, ry * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Eyes (classic cute round dots with blink + subtle gaze + singing expression)
      const eyeY = -ry * 0.17;
      const eyeSpread = rx * 0.31;
      const eyeBaseR = Math.max(7.5, rx * 0.086);
      const lookX = state.isPlaying ? Math.sin(this.time * 2) * 1.4 : 0;
      const lookY = state.isPlaying ? -2.2 : 0;
      const happySquint = state.isPlaying && (state.vibratoLevel > 0.45 || this.mouthVisual > 0.85);

      for (let side = -1; side <= 1; side += 2) {
        const ex = side * eyeSpread + lookX;
        const ey = eyeY + (side > 0 ? -2 : 1) + lookY;

        ctx.save();
        ctx.fillStyle = skin.eyeColor;
        ctx.strokeStyle = skin.eyeColor;

        if (this.blinkAmount > 0.45) {
          // Blinking line
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(ex - eyeBaseR, ey);
          ctx.quadraticCurveTo(ex, ey + 3, ex + eyeBaseR, ey);
          ctx.stroke();
        } else if (happySquint) {
          // Excited singing arc eyes ^ ^
          ctx.lineWidth = 3.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(ex - eyeBaseR, ey + 2);
          ctx.quadraticCurveTo(ex, ey - eyeBaseR * 1.15, ex + eyeBaseR, ey + 2);
          ctx.stroke();
        } else {
          // Classic adorable glossy dot eye
          const r = eyeBaseR * (1 + state.audioLevel * 0.12);
          ctx.beginPath();
          ctx.arc(ex, ey, r, 0, Math.PI * 2);
          ctx.fill();

          // Specular eye catchlight
          ctx.fillStyle = skin.id === 'black' ? 'rgba(200,235,255,0.65)' : 'rgba(255, 255, 255, 0.9)';
          ctx.beginPath();
          ctx.arc(ex - r * 0.32, ey - r * 0.32, r * 0.32, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Realistic Silicone Hinged Mouth
      const mouthY = ry * 0.24;
      const m = this.mouthVisual;
      const mouthW = rx * (0.44 + m * 0.14);
      const mouthH = ry * (0.025 + Math.pow(m, 1.15) * 0.41);

      ctx.save();
      if (m < 0.04) {
        // Closed silicone slit smile
        ctx.strokeStyle = skin.lipLine;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-mouthW, mouthY - 3);
        ctx.quadraticCurveTo(0, mouthY + 9, mouthW, mouthY - 3);
        ctx.stroke();
      } else {
        // Open resonant hollow silicone mouth
        ctx.beginPath();
        ctx.moveTo(-mouthW, mouthY);
        ctx.bezierCurveTo(
          -mouthW * 0.72, mouthY - mouthH * 1.15,
          mouthW * 0.72, mouthY - mouthH * 1.15,
          mouthW, mouthY
        );
        ctx.bezierCurveTo(
          mouthW * 0.75, mouthY + mouthH * 1.35,
          -mouthW * 0.75, mouthY + mouthH * 1.35,
          -mouthW, mouthY
        );
        ctx.closePath();

        const innerGrad = ctx.createRadialGradient(0, mouthY + mouthH * 0.15, 2, 0, mouthY, mouthW);
        innerGrad.addColorStop(0, state.isPlaying ? '#4a1b34' : skin.mouthInner);
        innerGrad.addColorStop(1, '#140812');
        ctx.fillStyle = innerGrad;
        ctx.fill();

        // Inner cute acoustic tongue/resonance shadow when wide open
        if (m > 0.18) {
          ctx.save();
          ctx.clip();
          ctx.fillStyle = skin.mouthGlow;
          ctx.globalAlpha = 0.55 + state.audioLevel * 0.4;
          ctx.beginPath();
          ctx.ellipse(0, mouthY + mouthH * 0.72, mouthW * 0.56, mouthH * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Subtle silicone lip rim
        ctx.strokeStyle = skin.lipLine;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      ctx.restore();

      // Accessories on head
      this._drawAccessory(ctx, state.accessoryId, rx, ry, eyeY, eyeSpread, state.beatPulse);

      ctx.restore();
    }

    _drawAccessory(ctx, accId, rx, ry, eyeY, eyeSpread, beatPulse) {
      if (!accId || accId === 'none') return;
      ctx.save();

      if (accId === 'sunglasses') {
        const gw = rx * 0.42;
        const gh = ry * 0.25;
        ctx.fillStyle = '#11131a';
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2.6;
        // Left & right lenses
        this._roundRect(ctx, -eyeSpread - gw * 0.55, eyeY - gh * 0.52, gw, gh, 8);
        ctx.fill(); ctx.stroke();
        this._roundRect(ctx, eyeSpread - gw * 0.45, eyeY - gh * 0.52, gw, gh, 8);
        ctx.fill(); ctx.stroke();
        // Bridge
        ctx.beginPath();
        ctx.moveTo(-eyeSpread + gw * 0.45, eyeY - 2);
        ctx.lineTo(eyeSpread - gw * 0.45, eyeY - 2);
        ctx.stroke();
        // Lens glare
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-eyeSpread - gw * 0.28, eyeY - gh * 0.28);
        ctx.lineTo(-eyeSpread + gw * 0.05, eyeY + gh * 0.22);
        ctx.moveTo(eyeSpread - gw * 0.18, eyeY - gh * 0.28);
        ctx.lineTo(eyeSpread + gw * 0.15, eyeY + gh * 0.22);
        ctx.stroke();
      } else if (accId === 'ribbon') {
        ctx.translate(-rx * 0.46, -ry * 0.72);
        ctx.rotate(-0.38);
        ctx.fillStyle = '#ff4d7d';
        ctx.strokeStyle = '#b3204b';
        ctx.lineWidth = 2;
        // Left & right wings
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-30, -20, -28, 6);
        ctx.quadraticCurveTo(-22, 22, 0, 4);
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(30, -20, 28, 6);
        ctx.quadraticCurveTo(22, 22, 0, 4);
        ctx.fill(); ctx.stroke();
        // Center knot
        ctx.fillStyle = '#ff85a7';
        ctx.beginPath();
        ctx.arc(0, 2, 7, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      } else if (accId === 'tophat') {
        ctx.translate(rx * 0.24, -ry * 0.85);
        ctx.rotate(0.22);
        // Brim
        ctx.fillStyle = '#1b1d28';
        ctx.beginPath();
        ctx.ellipse(0, 8, rx * 0.42, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        // Crown
        this._roundRect(ctx, -rx * 0.26, -ry * 0.48, rx * 0.52, ry * 0.54, 7);
        ctx.fill();
        // Red silk band
        ctx.fillStyle = '#e8416f';
        ctx.fillRect(-rx * 0.26, -8, rx * 0.52, 11);
      } else if (accId === 'crown') {
        ctx.translate(0, -ry * 0.88);
        const cw = rx * 0.44;
        const ch = ry * 0.34;
        const cg = ctx.createLinearGradient(0, -ch, 0, 8);
        cg.addColorStop(0, '#fff2a6');
        cg.addColorStop(1, '#e6a817');
        ctx.fillStyle = cg;
        ctx.strokeStyle = '#9c6a08';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-cw, 6);
        ctx.lineTo(-cw * 1.08, -ch * 0.82);
        ctx.lineTo(-cw * 0.42, -ch * 0.24);
        ctx.lineTo(0, -ch * 1.05);
        ctx.lineTo(cw * 0.42, -ch * 0.24);
        ctx.lineTo(cw * 1.08, -ch * 0.82);
        ctx.lineTo(cw, 6);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Crown jewels
        ctx.fillStyle = '#ff477e';
        ctx.beginPath();
        ctx.arc(0, -ch * 0.25, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#48dbfb';
        ctx.beginPath();
        ctx.arc(-cw * 0.52, -ch * 0.14, 3.5, 0, Math.PI * 2);
        ctx.arc(cw * 0.52, -ch * 0.14, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (accId === 'headphones') {
        const bounce = beatPulse * 4;
        ctx.strokeStyle = '#2d3247';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(0, -ry * 0.05 - bounce, rx * 1.02, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
        ctx.strokeStyle = '#48dbfb';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Ear cups
        for (let side = -1; side <= 1; side += 2) {
          ctx.fillStyle = '#25293b';
          this._roundRect(ctx, side * rx * 0.96 - 11, -ry * 0.26 - bounce, 22, ry * 0.52, 10);
          ctx.fill();
          ctx.fillStyle = '#ff6b9d';
          this._roundRect(ctx, side * rx * 0.96 - 4, -ry * 0.14 - bounce, 8, ry * 0.28, 4);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    _drawMouthMeterArc(ctx, state, stage) {
      const g = this.geo;
      const r = g.headRx * 1.16;
      const startAng = -0.35;
      const endAng = 0.55;
      const curAng = startAng + (endAng - startAng) * this.mouthVisual;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = stage.light ? 'rgba(30, 34, 62, 0.18)' : 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(g.headCx, g.headCy, r, startAng, endAng);
      ctx.stroke();

      ctx.strokeStyle = '#ff6b9d';
      ctx.shadowColor = '#ff6b9d';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(g.headCx, g.headCy, r, startAng, curAng);
      ctx.stroke();
      ctx.restore();
    }

    _updateAndDrawEffects(ctx, dt) {
      // Concentric sound ripples
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.life -= dt * 1.5;
        rp.r += (rp.maxR - rp.r) * Math.min(1, dt * 4.5);
        if (rp.life <= 0) {
          this.ripples.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = rp.life * 0.45;
        ctx.lineWidth = 2.5 * rp.life;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Floating musical notes
      for (let i = this.notes.length - 1; i >= 0; i--) {
        const n = this.notes[i];
        n.life -= dt * 0.95;
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        n.vy *= 0.985;
        n.rot += n.vrot * dt;
        if (n.life <= 0) {
          this.notes.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(n.x, n.y);
        ctx.rotate(n.rot);
        ctx.globalAlpha = Math.min(1, n.life * 1.4);
        ctx.fillStyle = n.color;
        ctx.font = `700 ${Math.round(n.size)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(n.glyph, 0, 0);
        ctx.restore();
      }

      // Practice hit sparkles
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const sp = this.sparkles[i];
        sp.life -= dt * 1.8;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= 0.93;
        sp.vy *= 0.93;
        if (sp.life <= 0) {
          this.sparkles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = sp.life;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * sp.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  }

  App.OtamatoneRenderer = OtamatoneRenderer;
})(window.OtamatoneApp);
