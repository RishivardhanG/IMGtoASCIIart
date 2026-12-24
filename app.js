(() => {
  'use strict';

  /* =========================================================================
   * Default Configuration & Normalized Coordinates (assets/radha_krishna.jpg)
   * Measured carefully against 720x404 native artwork (aspect 1.782178).
   * All coordinates are normalized [0.0 .. 1.0].
   * ========================================================================= */
  const DEFAULT_IMAGE_SRC = 'assets/radha_krishna.jpg';
  const DEFAULT_IMAGE_NAME = 'radha_krishna.jpg';
  const STORAGE_PREFIX = 'radhakrishna_cal_v1::';
  const PREFS_KEY = 'radhakrishna_prefs_v1';
  const VALID_STYLES = ['ascii', 'dots', 'color'];
  const IDB_NAME = 'radhakrishna_db_v1';
  const IDB_STORE = 'images';
  const IDB_CUSTOM_KEY = 'active_custom_image';

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function makeDefaultRadhaKrishnaCalibration() {
    return {
      version: 1,
      eyes: {
        left: {
          // Outer corner (viewer-left) -> Upper lid (3 points) -> Inner tear duct -> Lower lid (3 points)
          outer: { x: 0.212, y: 0.354 },
          upper: [
            { x: 0.258, y: 0.304 },
            { x: 0.308, y: 0.292 },
            { x: 0.364, y: 0.312 }
          ],
          inner: { x: 0.412, y: 0.394 },
          lower: [
            { x: 0.366, y: 0.398 },
            { x: 0.312, y: 0.399 },
            { x: 0.258, y: 0.386 }
          ],
          iris: { x: 0.312, y: 0.333, r: 0.0435 }, // r normalized to image width
          skinBox: { x: 0.278, y: 0.218, w: 0.072, h: 0.024 }
        },
        right: {
          // Inner tear duct (viewer-left, near Krishna's peacock feather) -> Upper lid -> Outer corner -> Lower lid
          outer: { x: 0.832, y: 0.324 },
          upper: [
            { x: 0.784, y: 0.289 },
            { x: 0.720, y: 0.264 },
            { x: 0.659, y: 0.298 }
          ],
          inner: { x: 0.622, y: 0.386 },
          lower: [
            { x: 0.672, y: 0.389 },
            { x: 0.724, y: 0.386 },
            { x: 0.782, y: 0.369 }
          ],
          iris: { x: 0.718, y: 0.312, r: 0.0450 },
          skinBox: { x: 0.684, y: 0.204, w: 0.072, h: 0.026 }
        }
      },
      // Foreground regions protected from eye blinking & iris tracking bleed
      defaultProtectPolys: [
        // Krishna's peacock feather (close to right eye's inner corner)
        [
          [0.548, 0.352], [0.547, 0.298], [0.556, 0.268], [0.578, 0.244],
          [0.604, 0.226], [0.616, 0.221], [0.612, 0.256], [0.613, 0.294],
          [0.619, 0.326], [0.614, 0.352], [0.602, 0.376], [0.576, 0.386]
        ],
        // Krishna's golden crown (mukut), white floral wreath, dark curls & yellow turban
        [
          [0.474, 0.515], [0.476, 0.398], [0.486, 0.356], [0.506, 0.322],
          [0.532, 0.312], [0.568, 0.324], [0.602, 0.362], [0.616, 0.418],
          [0.623, 0.475], [0.628, 0.525]
        ],
        // Radha's head and floral braid
        [
          [0.374, 0.525], [0.392, 0.470], [0.414, 0.436], [0.440, 0.422],
          [0.466, 0.424], [0.486, 0.444], [0.490, 0.525]
        ]
      ]
    };
  }

  function makeGenericCalibration() {
    return {
      version: 1,
      eyes: {
        left: {
          outer: { x: 0.28, y: 0.44 },
          upper: [{ x: 0.32, y: 0.40 }, { x: 0.36, y: 0.39 }, { x: 0.40, y: 0.41 }],
          inner: { x: 0.43, y: 0.45 },
          lower: [{ x: 0.40, y: 0.47 }, { x: 0.36, y: 0.48 }, { x: 0.32, y: 0.47 }],
          iris: { x: 0.36, y: 0.435, r: 0.028 },
          skinBox: { x: 0.32, y: 0.33, w: 0.07, h: 0.03 }
        },
        right: {
          outer: { x: 0.72, y: 0.44 },
          upper: [{ x: 0.68, y: 0.40 }, { x: 0.64, y: 0.39 }, { x: 0.60, y: 0.41 }],
          inner: { x: 0.57, y: 0.45 },
          lower: [{ x: 0.60, y: 0.47 }, { x: 0.64, y: 0.48 }, { x: 0.68, y: 0.47 }],
          iris: { x: 0.64, y: 0.435, r: 0.028 },
          skinBox: { x: 0.61, y: 0.33, w: 0.07, h: 0.03 }
        }
      },
      defaultProtectPolys: []
    };
  }

  // Known sparkle anchors on assets/radha_krishna.jpg (normalized)
  const DEFAULT_SPARKLES = [
    { x: 0.321, y: 0.319, kind: 'eye', eye: 'left', scale: 1.0, phase: 0.2 },
    { x: 0.726, y: 0.295, kind: 'eye', eye: 'right', scale: 1.0, phase: 2.1 },
    { x: 0.503, y: 0.145, kind: 'jewel', scale: 0.78, phase: 0.9 },
    { x: 0.505, y: 0.214, kind: 'jewel', scale: 0.68, phase: 3.4 },
    { x: 0.056, y: 0.354, kind: 'jewel', scale: 0.75, phase: 1.5 },
    { x: 0.125, y: 0.422, kind: 'jewel', scale: 0.72, phase: 4.1 },
    { x: 0.130, y: 0.525, kind: 'jewel', scale: 0.65, phase: 5.0 },
    { x: 0.268, y: 0.042, kind: 'jewel', scale: 0.85, phase: 2.8 },
    { x: 0.325, y: 0.036, kind: 'jewel', scale: 0.72, phase: 0.4 },
    { x: 0.518, y: 0.336, kind: 'jewel', scale: 0.76, phase: 1.9 },
    { x: 0.562, y: 0.332, kind: 'jewel', scale: 0.80, phase: 3.9 },
    { x: 0.545, y: 0.425, kind: 'jewel', scale: 0.68, phase: 5.6 },
    { x: 0.916, y: 0.342, kind: 'jewel', scale: 0.75, phase: 2.5 },
    { x: 0.928, y: 0.478, kind: 'jewel', scale: 0.70, phase: 4.6 },
    { x: 0.432, y: 0.535, kind: 'jewel', scale: 0.62, phase: 1.1 }
  ];

  /* =========================================================================
   * DOM References
   * ========================================================================= */
  const displayCanvas = document.getElementById('displayCanvas');
  const displayCtx = displayCanvas.getContext('2d', { alpha: false });
  const overlayCanvas = document.getElementById('overlayCanvas');
  const overlayCtx = overlayCanvas.getContext('2d');

  const hintBar = document.getElementById('hintBar');
  const dismissHintBtn = document.getElementById('dismissHintBtn');
  const uiHiddenBadge = document.getElementById('uiHiddenBadge');
  const dropVeil = document.getElementById('dropVeil');
  const toastEl = document.getElementById('toast');

  const calibratePanel = document.getElementById('calibratePanel');
  const tunePanel = document.getElementById('tunePanel');
  const calImageInfo = document.getElementById('calImageInfo');
  const calSaveStatus = document.getElementById('calSaveStatus');
  const calSwatchLeft = document.getElementById('calSwatchLeft');
  const calSwatchRight = document.getElementById('calSwatchRight');
  const calRgbLeft = document.getElementById('calRgbLeft');
  const calRgbRight = document.getElementById('calRgbRight');

  const imageFileInput = document.getElementById('imageFileInput');
  const calFileInput = document.getElementById('calFileInput');

  const recordBtn = document.getElementById('recordBtn');
  const recordLabel = document.getElementById('recordLabel');

  /* =========================================================================
   * Offscreen Native-Resolution Canvases (Stage 1)
   * ========================================================================= */
  const origCanvas = document.createElement('canvas');
  const origCtx = origCanvas.getContext('2d', { willReadFrequently: true });

  const stageCanvas = document.createElement('canvas');
  const stageCtx = stageCanvas.getContext('2d');

  const maskCanvas = document.createElement('canvas');
  const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });

  // Masked foreground copy (original image clipped by Protect Mask)
  const protectFgCanvas = document.createElement('canvas');
  const protectFgCtx = protectFgCanvas.getContext('2d');

  // Tinted mask visualization for Debug/Calibrate
  const maskTintCanvas = document.createElement('canvas');
  const maskTintCtx = maskTintCanvas.getContext('2d');

  // Downsample buffer for ASCII / Dots renderer (Stage 2)
  const sampleCanvas = document.createElement('canvas');
  const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });

  /* =========================================================================
   * Application State
   * ========================================================================= */
  const state = {
    imageLoaded: false,
    isDefaultArtwork: true,
    activeImageMode: 'default', // 'default' | 'custom'
    imageName: DEFAULT_IMAGE_NAME,
    currentObjectUrl: null,
    natW: 720,
    natH: 404,
    origImageData: null,

    style: 'ascii', // 'ascii' | 'dots' | 'color' (default: Numbers/ASCII)
    styleBeforeCalibrate: null,
    darkBoost: false,
    animateOnRefresh: true,
    pendingIntroScatter: false,
    calibrating: false,
    calTool: 'handles', // 'handles' | 'paint' | 'erase'
    brushSize: 18, // in native image pixels
    debug: false,
    uiHidden: false,

    // Tuning sliders
    blinkSpeed: 1.0,
    blinkInterval: 4.2,
    gazeEnabled: true,
    gazeStrength: 1.0,
    eyelidShading: 1.0,
    petalsAmount: 14,
    sparkleAmount: 0.75,
    asciiGap: 1.0,
    glyphSize: 8,
    brightness: 1.08,
    contrast: 1.22,
    gamma: 0.95,
    blackCutoff: 18,
    charsetPreset: '017?',
    customCharset: '017?',

    // Calibration data (normalized coordinates)
    calibration: makeDefaultRadhaKrishnaCalibration(),
    eyeCache: { left: null, right: null },
    maskDirty: true,
    hasProtectMaskPixels: false,

    // Blink state machine
    blink: {
      nextTimer: 2.6,
      pendingDouble: false,
      active: false,
      elapsed: 0,
      duration: 0.25,
      hold: 0.042,
      strength: 1.0,
      leftAmount: 0,
      rightAmount: 0,
      forcedAmount: null // optional override for instant inspection
    },

    // Gaze tracking
    pointer: {
      x: 0.5,
      y: 0.5,
      screenX: 0,
      screenY: 0,
      inside: false,
      lastMoveTime: -999
    },
    gaze: {
      targetX: 0,
      targetY: 0,
      curX: 0,
      curY: 0
    },

    // Viewport layout
    viewW: 1280,
    viewH: 720,
    dpr: 1,
    drawRect: { x: 0, y: 0, w: 1280, h: 720 },

    // Performance stats
    fps: 60,
    fpsAccum: 0,
    fpsFrames: 0,

    // Drag/paint interaction inside Calibrate mode
    drag: null,
    hoverPos: null,

    // Video recorder
    recorder: null,
    recChunks: [],
    recStartTime: 0,
    recTimerId: null
  };

  /* =========================================================================
   * Utility Math Functions
   * ========================================================================= */
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function median(arr) {
    if (!arr.length) return 0;
    const copy = arr.slice().sort((a, b) => a - b);
    const mid = copy.length >> 1;
    return copy.length & 1 ? copy[mid] : 0.5 * (copy[mid - 1] + copy[mid]);
  }

  function percentile(sorted, p) {
    if (!sorted.length) return 0;
    const idx = clamp((sorted.length - 1) * p, 0, sorted.length - 1);
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    return lerp(sorted[lo], sorted[hi], idx - lo);
  }

  // Monotone cubic Hermite spline (Fritsch-Carlson) for smooth, overshoot-free eyelids
  function buildMonotoneSpline(xs, ys) {
    const n = xs.length;
    const dxs = new Array(n - 1);
    const ms = new Array(n - 1);
    for (let i = 0; i < n - 1; i++) {
      dxs[i] = Math.max(1e-4, xs[i + 1] - xs[i]);
      ms[i] = (ys[i + 1] - ys[i]) / dxs[i];
    }
    const c1 = new Array(n);
    c1[0] = ms[0];
    c1[n - 1] = ms[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (ms[i - 1] * ms[i] <= 0) {
        c1[i] = 0;
      } else {
        const w1 = dxs[i] + 2 * dxs[i - 1];
        const w2 = 2 * dxs[i] + dxs[i - 1];
        c1[i] = (w1 + w2) / (w1 / ms[i - 1] + w2 / ms[i]);
      }
    }
    return function evalSpline(x) {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      let lo = 0;
      let hi = n - 2;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (x < xs[mid]) hi = mid - 1;
        else if (x > xs[mid + 1]) lo = mid + 1;
        else { lo = mid; break; }
      }
      const i = clamp(lo, 0, n - 2);
      const h = dxs[i];
      const t = (x - xs[i]) / h;
      const t2 = t * t;
      const t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1;
      const h10 = t3 - 2 * t2 + t;
      const h01 = -2 * t3 + 3 * t2;
      const h11 = t3 - t2;
      return h00 * ys[i] + h10 * h * c1[i] + h01 * ys[i + 1] + h11 * h * c1[i + 1];
    };
  }

  let toastTimer = null;
  function showToast(msg, ms = 2400) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, ms);
  }

  /* =========================================================================
   * LocalStorage Calibration Persistence
   * ========================================================================= */
  function storageKey() {
    return `${STORAGE_PREFIX}${state.imageName}::${state.natW}x${state.natH}`;
  }

  function hasValidCalibrationShape(obj) {
    if (!obj || !obj.eyes || !obj.eyes.left || !obj.eyes.right) return false;
    for (const side of ['left', 'right']) {
      const e = obj.eyes[side];
      if (!e.outer || !e.inner || !e.iris || !e.skinBox) return false;
      if (!Array.isArray(e.upper) || e.upper.length !== 3) return false;
      if (!Array.isArray(e.lower) || e.lower.length !== 3) return false;
    }
    return true;
  }

  let saveDebounce = null;
  function scheduleSaveCalibration(immediate = false) {
    const doSave = () => {
      try {
        const payload = {
          version: 1,
          imageName: state.imageName,
          naturalWidth: state.natW,
          naturalHeight: state.natH,
          eyes: state.calibration.eyes,
          maskDataUrl: maskCanvas.width ? maskCanvas.toDataURL('image/png') : null
        };
        localStorage.setItem(storageKey(), JSON.stringify(payload));
        calSaveStatus.textContent = 'Auto-saved locally';
      } catch (err) {
        calSaveStatus.textContent = 'Local save unavailable (quota/privacy)';
      }
    };
    if (immediate) {
      clearTimeout(saveDebounce);
      doSave();
    } else {
      calSaveStatus.textContent = 'Saving…';
      clearTimeout(saveDebounce);
      saveDebounce = setTimeout(doSave, 220);
    }
  }

  function tryLoadSavedCalibration() {
    try {
      const raw = localStorage.getItem(storageKey());
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!hasValidCalibrationShape(parsed)) return false;
      state.calibration.eyes = parsed.eyes;
      if (parsed.maskDataUrl) {
        const img = new Image();
        img.onload = () => {
          maskCtx.clearRect(0, 0, state.natW, state.natH);
          maskCtx.drawImage(img, 0, 0, state.natW, state.natH);
          state.maskDirty = true;
          rebuildProtectLayers();
          rebuildAllEyeCaches();
        };
        img.src = parsed.maskDataUrl;
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  /* =========================================================================
   * Protect Mask Utilities
   * ========================================================================= */
  function paintDefaultProtectMask() {
    maskCtx.clearRect(0, 0, state.natW, state.natH);
    const polys = state.calibration.defaultProtectPolys || [];
    if (!polys.length) {
      state.maskDirty = true;
      rebuildProtectLayers();
      return;
    }

    // Draw feathered soft-edge mask polygons onto maskCanvas
    maskCtx.save();
    maskCtx.fillStyle = '#ffffff';
    try { maskCtx.filter = 'blur(1.4px)'; } catch (_) {}
    for (const poly of polys) {
      maskCtx.beginPath();
      for (let i = 0; i < poly.length; i++) {
        const px = poly[i][0] * state.natW;
        const py = poly[i][1] * state.natH;
        if (i === 0) maskCtx.moveTo(px, py);
        else maskCtx.lineTo(px, py);
      }
      maskCtx.closePath();
      maskCtx.fill();
    }
    maskCtx.restore();
    state.maskDirty = true;
    rebuildProtectLayers();
  }

  function rebuildProtectLayers() {
    const w = state.natW;
    const h = state.natH;
    if (protectFgCanvas.width !== w || protectFgCanvas.height !== h) {
      protectFgCanvas.width = w;
      protectFgCanvas.height = h;
      maskTintCanvas.width = w;
      maskTintCanvas.height = h;
    }
    // Check if mask has any non-zero pixels
    const mData = maskCtx.getImageData(0, 0, w, h).data;
    let any = false;
    for (let i = 3; i < mData.length; i += 16) {
      if (mData[i] > 4) { any = true; break; }
    }
    if (!any) {
      for (let i = 3; i < mData.length; i += 4) {
        if (mData[i] > 4) { any = true; break; }
      }
    }
    state.hasProtectMaskPixels = any;

    // Build masked foreground copy of untouched original pixels
    protectFgCtx.clearRect(0, 0, w, h);
    if (any) {
      protectFgCtx.globalCompositeOperation = 'source-over';
      protectFgCtx.drawImage(origCanvas, 0, 0);
      protectFgCtx.globalCompositeOperation = 'destination-in';
      protectFgCtx.drawImage(maskCanvas, 0, 0);
      protectFgCtx.globalCompositeOperation = 'source-over';
    }

    // Build translucent cyan mask preview tint for Calibrate / Debug overlays
    maskTintCtx.clearRect(0, 0, w, h);
    if (any) {
      maskTintCtx.fillStyle = 'rgba(72, 224, 255, 0.42)';
      maskTintCtx.fillRect(0, 0, w, h);
      maskTintCtx.globalCompositeOperation = 'destination-in';
      maskTintCtx.drawImage(maskCanvas, 0, 0);
      maskTintCtx.globalCompositeOperation = 'source-over';
    }
    state.maskDirty = false;
  }

  function applyMaskBrushStroke(nx0, ny0, nx1, ny1, erase) {
    const r = Math.max(2, state.brushSize);
    const x0 = nx0 * state.natW;
    const y0 = ny0 * state.natH;
    const x1 = nx1 * state.natW;
    const y1 = ny1 * state.natH;
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(dist / Math.max(1.5, r * 0.25)));

    maskCtx.save();
    maskCtx.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = lerp(x0, x1, t);
      const cy = lerp(y0, y1, t);
      const grad = maskCtx.createRadialGradient(cx, cy, r * 0.55, cx, cy, r);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      maskCtx.fillStyle = grad;
      maskCtx.beginPath();
      maskCtx.arc(cx, cy, r, 0, Math.PI * 2);
      maskCtx.fill();
    }
    maskCtx.restore();
    state.maskDirty = true;
    rebuildProtectLayers();
    scheduleSaveCalibration();
  }

  /* =========================================================================
   * Stage 1 Eye Geometry, Safe Skin Sampling & Iris Extraction
   * ========================================================================= */
  function readOrigPixel(x, y) {
    const w = state.natW;
    const h = state.natH;
    const xi = clamp(Math.round(x), 0, w - 1);
    const yi = clamp(Math.round(y), 0, h - 1);
    const idx = (yi * w + xi) * 4;
    const d = state.origImageData.data;
    return [d[idx], d[idx + 1], d[idx + 2]];
  }

  function luminance(r, g, b) {
    return 0.299 * r + 0.587 * g + 0.114 * b;
  }

  function sampleSafeSkinPatch(skinBox) {
    const w = state.natW;
    const h = state.natH;
    const d = state.origImageData.data;

    const x0 = clamp(Math.floor(skinBox.x * w), 0, w - 1);
    const y0 = clamp(Math.floor(skinBox.y * h), 0, h - 1);
    const x1 = clamp(Math.ceil((skinBox.x + skinBox.w) * w), x0 + 1, w);
    const y1 = clamp(Math.ceil((skinBox.y + skinBox.h) * h), y0 + 1, h);

    const raw = [];
    const lums = [];
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const idx = (y * w + x) * 4;
        const r = d[idx], g = d[idx + 1], b = d[idx + 2];
        const lum = luminance(r, g, b);
        raw.push({ x, y, r, g, b, lum, u: (x - x0) / Math.max(1, x1 - x0 - 1), v: (y - y0) / Math.max(1, y1 - y0 - 1) });
        lums.push(lum);
      }
    }

    if (!raw.length) {
      return {
        rgb: [212, 152, 134],
        upperRgb: [204, 146, 130],
        lowerRgb: [222, 166, 148],
        leftRgb: [205, 145, 128],
        rightRgb: [205, 145, 128],
        validCount: 0,
        totalCount: 0,
        rejectedCount: 0,
        samples: []
      };
    }

    const sortedLums = lums.slice().sort((a, b) => a - b);
    const p68 = percentile(sortedLums, 0.68);
    const p96 = percentile(sortedLums, 0.96);

    // Filter out dark eyebrow/eyelash hairs and extreme specular glare
    let valid = raw.filter(p => p.lum >= Math.max(68, p68 * 0.77) && p.lum <= p96 * 1.09);

    // Also guard against non-skin outliers (e.g. peacock feather green/blue or brow black)
    if (valid.length >= 6) {
      const medR = median(valid.map(p => p.r));
      const medG = median(valid.map(p => p.g));
      const medB = median(valid.map(p => p.b));
      const medWarmth = medR - medB;
      const colorFiltered = valid.filter(p => {
        const dist = Math.hypot(p.r - medR, p.g - medG, p.b - medB);
        const warmthOk = medWarmth < 15 || (p.r - p.b) >= medWarmth * 0.45 - 12;
        return dist < 58 && warmthOk;
      });
      if (colorFiltered.length >= 8) valid = colorFiltered;
    }

    // Fallback if user dragged box mostly onto dark eyebrow hairs
    if (valid.length < 8) {
      const byLum = raw.slice().sort((a, b) => b.lum - a.lum);
      valid = byLum.slice(0, Math.max(4, Math.floor(byLum.length * 0.3)));
    }

    const avg = list => {
      if (!list.length) return null;
      let sr = 0, sg = 0, sb = 0;
      for (const p of list) { sr += p.r; sg += p.g; sb += p.b; }
      return [sr / list.length, sg / list.length, sb / list.length];
    };

    const rgb = avg(valid) || [212, 152, 134];
    const upperRgb = avg(valid.filter(p => p.v <= 0.45)) || rgb;
    const lowerRgb = avg(valid.filter(p => p.v >= 0.55)) || rgb;
    const leftRgb = avg(valid.filter(p => p.u <= 0.38)) || rgb;
    const rightRgb = avg(valid.filter(p => p.u >= 0.62)) || rgb;

    // Extract gentle zero-mean grain residuals from valid pixels
    const residuals = valid.map(p => [p.r - rgb[0], p.g - rgb[1], p.b - rgb[2]]);

    return {
      rgb: rgb.map(v => Math.round(clamp(v, 0, 255))),
      upperRgb: upperRgb.map(v => clamp(v, 0, 255)),
      lowerRgb: lowerRgb.map(v => clamp(v, 0, 255)),
      leftRgb: leftRgb.map(v => clamp(v, 0, 255)),
      rightRgb: rightRgb.map(v => clamp(v, 0, 255)),
      validCount: valid.length,
      totalCount: raw.length,
      rejectedCount: raw.length - valid.length,
      residuals
    };
  }

  function buildLidTextureCanvas(skin, lowerBaseRgb, isUpper, lidColColors) {
    const tw = 128;
    const th = 72;
    const c = document.createElement('canvas');
    c.width = tw;
    c.height = th;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(tw, th);
    const out = img.data;

    const seedNoise = (x, y) => {
      const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      return n - Math.floor(n) - 0.5;
    };

    const res = skin.residuals || [];
    const baseR = isUpper ? skin.rgb[0] : lowerBaseRgb[0];
    const baseG = isUpper ? skin.rgb[1] : lowerBaseRgb[1];
    const baseB = isUpper ? skin.rgb[2] : lowerBaseRgb[2];

    for (let y = 0; y < th; y++) {
      const v = y / (th - 1); // 0 = upper seam (toward brow / real eyeshadow), 1 = lash margin
      for (let x = 0; x < tw; x++) {
        const u = x / (tw - 1); // 0 = outer corner, 1 = inner corner

        let r, g, b, alpha = 255;
        if (isUpper) {
          // Sample real per-column rosy peach-pink eyeshadow color directly above the lash root
          const colIdx = clamp(Math.floor(u * (lidColColors.length - 1)), 0, lidColColors.length - 1);
          const colRgb = lidColColors[colIdx];
          // Blend safe skin-box gradient seamlessly with actual per-column eyelid eyeshadow hue
          const sideR = lerp(skin.leftRgb[0], skin.rightRgb[0], u);
          const sideG = lerp(skin.leftRgb[1], skin.rightRgb[1], u);
          const sideB = lerp(skin.leftRgb[2], skin.rightRgb[2], u);

          // Top anchors directly to exact neighboring eyeshadow color; lower dome warms smoothly into soft peach-pink
          const lidMatch = lerp(0.86, 0.56, v);
          r = lerp(lerp(sideR, baseR, 0.5), colRgb[0], lidMatch);
          g = lerp(lerp(sideG, baseG, 0.5), colRgb[1], lidMatch);
          b = lerp(lerp(sideB, baseB, 0.5), colRgb[2], lidMatch);

          // Delicate spherical center highlight mimicking smooth light over the closed eyeball dome
          const dome = Math.exp(-Math.pow((u - 0.48) / 0.34, 2)) * Math.exp(-Math.pow((v - 0.58) / 0.36, 2));
          r += dome * 18;
          g += dome * 13;
          b += dome * 11;

          // Subtle natural warm shadow deepening right toward the outer/inner corners
          const edgeDark = Math.pow(Math.abs(u - 0.5) * 2, 2.2) * 18;
          r -= edgeDark;
          g -= edgeDark * 0.9;
          b -= edgeDark * 0.8;

          // Feathered vertical alpha at top seam so the lid melts invisibly into the real eyeshadow!
          alpha = Math.round(smoothstep(0.0, 0.24, v) * 255);
        } else {
          // Lower lid softly fades up from natural warm cheek skin with gentle shadow near lash rim
          r = lerp(lowerBaseRgb[0] - 8, baseR, 0.24 * (1 - v));
          g = lerp(lowerBaseRgb[1] - 10, baseG, 0.24 * (1 - v));
          b = lerp(lowerBaseRgb[2] - 9, baseB, 0.24 * (1 - v));
          // Feather bottom edge invisibly into cheek/lower waterline
          alpha = Math.round(smoothstep(0.0, 0.36, 1 - v) * 255);
        }

        // Subtle organic skin micro-grain sampled from actual skin patch
        let grainR = 0, grainG = 0, grainB = 0;
        if (res.length > 0) {
          const idx = (x * 7 + y * 31) % res.length;
          grainR = res[idx][0] * 0.14;
          grainG = res[idx][1] * 0.14;
          grainB = res[idx][2] * 0.14;
        }
        const fine = seedNoise(x, y) * 2.5;
        const p = (y * tw + x) * 4;
        out[p] = clamp(r + grainR + fine, 0, 255);
        out[p + 1] = clamp(g + grainG + fine * 0.88, 0, 255);
        out[p + 2] = clamp(b + grainB + fine * 0.82, 0, 255);
        out[p + 3] = alpha;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  function buildEyeCache(side) {
    const e = state.calibration.eyes[side];
    const w = state.natW;
    const h = state.natH;

    const outerPx = { x: e.outer.x * w, y: e.outer.y * h };
    const innerPx = { x: e.inner.x * w, y: e.inner.y * h };

    // Local eye axis u (outer -> inner) and perpendicular downward axis v (aspect-correct pixel space)
    const dxAxis = innerPx.x - outerPx.x;
    const dyAxis = innerPx.y - outerPx.y;
    const length = Math.max(12, Math.hypot(dxAxis, dyAxis));
    const ux = dxAxis / length;
    const uy = dyAxis / length;

    // Perpendicular pointing toward +y (downward on screen)
    let vx = -uy;
    let vy = ux;
    if (vy < 0) { vx = -vx; vy = -vy; }

    const toLocal = (px, py) => {
      const rx = px - outerPx.x;
      const ry = py - outerPx.y;
      return { s: rx * ux + ry * uy, d: rx * vx + ry * vy };
    };
    const toWorld = (s, d) => ({
      x: outerPx.x + ux * s + vx * d,
      y: outerPx.y + uy * s + vy * d
    });

    // Convert upper & lower control points into local (s, d) and sort monotonically by s
    const buildCurve = (pts, fallbackSign) => {
      const localPts = [
        { s: 0, d: 0 },
        ...pts.map(pt => toLocal(pt.x * w, pt.y * h)),
        { s: length, d: 0 }
      ].sort((a, b) => a.s - b.s);

      // Enforce strictly increasing s and sane endpoint bounds
      for (let i = 1; i < localPts.length; i++) {
        if (localPts[i].s <= localPts[i - 1].s + 1) {
          localPts[i].s = localPts[i - 1].s + 1;
        }
      }
      const scaleS = length / localPts[localPts.length - 1].s;
      for (let i = 0; i < localPts.length; i++) {
        localPts[i].s *= scaleS;
      }
      localPts[0].s = 0;
      localPts[0].d = 0;
      localPts[localPts.length - 1].s = length;
      localPts[localPts.length - 1].d = 0;

      const xs = localPts.map(p => p.s);
      const ys = localPts.map(p => p.d);
      const fn = buildMonotoneSpline(xs, ys);
      const N = 96;
      const samples = new Float32Array(N + 1);
      let maxMag = 0;
      for (let i = 0; i <= N; i++) {
        const s = (i / N) * length;
        let d = fn(s);
        if (fallbackSign < 0) d = Math.min(0, d);
        else d = Math.max(0, d);
        samples[i] = d;
        maxMag = Math.max(maxMag, Math.abs(d));
      }
      return { samples, maxMag, localPts };
    };

    const upper = buildCurve(e.upper, -1);
    const lower = buildCurve(e.lower, +1);
    const N = upper.samples.length - 1;

    // Sample safe upper-lid peach-pink skin patch
    const skin = sampleSafeSkinPatch(e.skinBox);

    // Sample per-column eyeshadow/skin colors directly above the upper lash line (rejecting dark lashes & brows)
    // so the descending eyelid hue (rosy peach-pink vs warm inner crease) matches the painting 1:1!
    const dOrig = state.origImageData.data;
    const rawCols = [];
    const baseSkinLum = luminance(skin.rgb[0], skin.rgb[1], skin.rgb[2]);
    for (let i = 0; i <= 32; i++) {
      const idxS = Math.round((i / 32) * N);
      const s = (idxS / N) * length;
      const du = upper.samples[idxS];
      const candidates = [];
      for (let off = 4; off <= 17; off += 1.5) {
        const wp = toWorld(s, du - off);
        const xi = clamp(Math.round(wp.x), 0, w - 1);
        const yi = clamp(Math.round(wp.y), 0, h - 1);
        const idx = (yi * w + xi) * 4;
        const r = dOrig[idx], g = dOrig[idx + 1], b = dOrig[idx + 2];
        const lum = luminance(r, g, b);
        // Reject dark lashes and very cool non-skin pixels (e.g. peacock feather)
        if (lum >= Math.max(92, baseSkinLum * 0.72) && (r - b) >= 6 && r > g) {
          candidates.push([r, g, b, lum]);
        }
      }
      if (candidates.length >= 2) {
        // Use the brighter 65% to skip fine lash wisps crossing the eyeshadow
        candidates.sort((a, b) => b[3] - a[3]);
        const keep = candidates.slice(0, Math.max(2, Math.ceil(candidates.length * 0.65)));
        rawCols.push([
          median(keep.map(c => c[0])),
          median(keep.map(c => c[1])),
          median(keep.map(c => c[2]))
        ]);
      } else {
        rawCols.push([skin.rgb[0], skin.rgb[1], skin.rgb[2]]);
      }
    }
    // Smooth the column eyeshadow profile gently with a 5-tap box filter
    const lidColColors = rawCols.map((_, i) => {
      let sr = 0, sg = 0, sb = 0, cnt = 0;
      for (let j = -2; j <= 2; j++) {
        const k = clamp(i + j, 0, rawCols.length - 1);
        sr += rawCols[k][0]; sg += rawCols[k][1]; sb += rawCols[k][2]; cnt++;
      }
      return [sr / cnt, sg / cnt, sb / cnt];
    });

    // Sample clean lower-lid skin strip right below the lower eyelashes (filtering dark lashes)
    const lowerSamples = [];
    for (let i = 14; i <= N - 14; i += 2) {
      const s = (i / N) * length;
      const dStart = lower.samples[i] + 5;
      for (let off = 0; off < 10; off += 2) {
        const wp = toWorld(s, dStart + off);
        const xi = clamp(Math.round(wp.x), 0, w - 1);
        const yi = clamp(Math.round(wp.y), 0, h - 1);
        const idx = (yi * w + xi) * 4;
        const r = dOrig[idx], g = dOrig[idx + 1], b = dOrig[idx + 2];
        const lum = luminance(r, g, b);
        if (lum >= Math.max(92, baseSkinLum * 0.78) && r > g) {
          lowerSamples.push([r, g, b]);
        }
      }
    }
    let lowerRgb = skin.lowerRgb.slice();
    if (lowerSamples.length >= 6) {
      lowerRgb = [
        median(lowerSamples.map(c => c[0])),
        median(lowerSamples.map(c => c[1])),
        median(lowerSamples.map(c => c[2]))
      ];
      lowerRgb[0] = lerp(lowerRgb[0], skin.rgb[0], 0.25);
      lowerRgb[1] = lerp(lowerRgb[1], skin.rgb[1], 0.25);
      lowerRgb[2] = lerp(lowerRgb[2], skin.rgb[2], 0.25);
    }

    // Build textured eyelid canvases matching the actual eyeshadow tone
    const upperTex = buildLidTextureCanvas(skin, lowerRgb, true, lidColColors);
    const lowerTex = buildLidTextureCanvas(skin, lowerRgb, false, lidColColors);

    // Iris parameters in pixel space
    const irisPx = { x: e.iris.x * w, y: e.iris.y * h };
    const irisRadius = Math.max(6, e.iris.r * w);
    const irisLocal = toLocal(irisPx.x, irisPx.y);

    // Sample clean sclera color (inside eye opening, outside iris radius + margin, excluding dark lash shadow & pink tear duct)
    const scleraSamples = [];
    for (let i = 10; i <= N - 14; i += 2) {
      const s = (i / N) * length;
      const du = upper.samples[i];
      const dl = lower.samples[i];
      const openH = dl - du;
      if (openH < 4) continue;
      for (let f = 0.42; f <= 0.88; f += 0.14) {
        const d = lerp(du, dl, f);
        const wp = toWorld(s, d);
        const distIris = Math.hypot(wp.x - irisPx.x, wp.y - irisPx.y);
        if (distIris < irisRadius + 2.5) continue;
        // Skip inner corner caruncle
        const tS = s / length;
        if (tS > 0.84) continue;
        const [r, g, b] = readOrigPixel(wp.x, wp.y);
        const lum = luminance(r, g, b);
        if (lum > 110 && (r - g) < 42) {
          scleraSamples.push([r, g, b, lum]);
        }
      }
    }
    let scleraRgb = [214, 188, 179];
    if (scleraSamples.length >= 4) {
      scleraSamples.sort((a, b) => b[3] - a[3]);
      // Take the cleaner upper-half sclera pixels to avoid lower lash shadow darkening
      const clean = scleraSamples.slice(0, Math.max(3, Math.ceil(scleraSamples.length * 0.65)));
      scleraRgb = [
        Math.round(median(clean.map(c => c[0]))),
        Math.round(median(clean.map(c => c[1]))),
        Math.round(median(clean.map(c => c[2])))
      ];
    }

    // Extract feathered iris stamp canvas so gaze shift moves the real painted amber-brown iris crisply
    const stampHalf = Math.ceil(irisRadius + 4);
    const stampSize = stampHalf * 2;
    const irisCanvas = document.createElement('canvas');
    irisCanvas.width = stampSize;
    irisCanvas.height = stampSize;
    const ictx = irisCanvas.getContext('2d');
    ictx.drawImage(
      origCanvas,
      irisPx.x - stampHalf, irisPx.y - stampHalf, stampSize, stampSize,
      0, 0, stampSize, stampSize
    );
    ictx.globalCompositeOperation = 'destination-in';
    const rg = ictx.createRadialGradient(stampHalf, stampHalf, Math.max(1, irisRadius * 0.86), stampHalf, stampHalf, irisRadius + 1.4);
    rg.addColorStop(0, 'rgba(255,255,255,1)');
    rg.addColorStop(0.65, 'rgba(255,255,255,0.92)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ictx.fillStyle = rg;
    ictx.fillRect(0, 0, stampSize, stampSize);
    ictx.globalCompositeOperation = 'source-over';

    // Maximum natural gaze shift in pixels (subtle, strictly clamped to sclera width)
    const eyeHalfH = (upper.maxMag + lower.maxMag) * 0.5;
    const maxShiftX = Math.max(2.0, Math.min(length * 0.044, (length * 0.5 - irisRadius) * 0.28));
    const maxShiftY = Math.max(1.0, Math.min(eyeHalfH * 0.12, 3.6));

    // Precompute world polygon points for fast debug/hit testing
    const contourPoly = [];
    for (let i = 0; i <= N; i++) {
      contourPoly.push(toWorld((i / N) * length, upper.samples[i]));
    }
    for (let i = N; i >= 0; i--) {
      contourPoly.push(toWorld((i / N) * length, lower.samples[i]));
    }

    // Center of eye in normalized coords
    const centerWorld = toWorld(length * 0.5, 0);

    return {
      side,
      outerPx,
      innerPx,
      centerNorm: { x: centerWorld.x / w, y: centerWorld.y / h },
      length,
      ux, uy, vx, vy,
      N,
      upperSamples: upper.samples,
      lowerSamples: lower.samples,
      upperMaxMag: upper.maxMag,
      lowerMaxMag: lower.maxMag,
      contourPoly,
      skin,
      lowerRgb: lowerRgb.map(v => Math.round(clamp(v, 0, 255))),
      scleraRgb,
      upperTex,
      lowerTex,
      irisPx,
      irisLocal,
      irisRadius,
      irisCanvas,
      stampHalf,
      maxShiftX,
      maxShiftY
    };
  }

  function rebuildAllEyeCaches() {
    if (!state.imageLoaded || !state.origImageData) return;
    state.eyeCache.left = buildEyeCache('left');
    state.eyeCache.right = buildEyeCache('right');
    updateCalSwatches();
  }

  function updateCalSwatches() {
    const L = state.eyeCache.left;
    const R = state.eyeCache.right;
    if (L) {
      const s = L.skin.rgb;
      calSwatchLeft.style.background = `rgb(${s[0]},${s[1]},${s[2]})`;
      calRgbLeft.textContent = `${s[0]}, ${s[1]}, ${s[2]}`;
    }
    if (R) {
      const s = R.skin.rgb;
      calSwatchRight.style.background = `rgb(${s[0]},${s[1]},${s[2]})`;
      calRgbRight.textContent = `${s[0]}, ${s[1]}, ${s[2]}`;
    }
  }

  /* =========================================================================
   * Stage 1 Rendering: Iris Gaze Tracking + Realistic Textured Eyelid Blinking
   * ========================================================================= */
  function traceLocalEyeClip(ctx, eye, topPad = 0, botPad = 0) {
    const { N, length, upperSamples, lowerSamples } = eye;
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const s = (i / N) * length;
      const t = i / N;
      const taper = Math.sin(Math.PI * t);
      const d = upperSamples[i] - topPad * taper;
      if (i === 0) ctx.moveTo(s, d);
      else ctx.lineTo(s, d);
    }
    for (let i = N; i >= 0; i--) {
      const s = (i / N) * length;
      const t = i / N;
      const taper = Math.sin(Math.PI * t);
      const d = lowerSamples[i] + botPad * taper;
      ctx.lineTo(s, d);
    }
    ctx.closePath();
  }

  function renderEyeGaze(ctx, eye, gazeX, gazeY) {
    const mag = Math.hypot(gazeX, gazeY);
    if (mag < 0.015) return;

    // Convert viewport gaze vector into local eye shifts
    const worldShiftX = gazeX * eye.maxShiftX * state.gazeStrength;
    const worldShiftY = gazeY * eye.maxShiftY * state.gazeStrength;
    const localShiftS = worldShiftX * eye.ux + worldShiftY * eye.uy;
    const localShiftD = worldShiftX * eye.vx + worldShiftY * eye.vy;

    // Clamp shift strictly inside safe eye bounds
    const sShift = clamp(localShiftS, -eye.maxShiftX, eye.maxShiftX);
    const dShift = clamp(localShiftD, -eye.maxShiftY, eye.maxShiftY);

    ctx.save();
    ctx.translate(eye.outerPx.x, eye.outerPx.y);
    ctx.transform(eye.ux, eye.uy, eye.vx, eye.vy, 0, 0);

    // Strictly clip inside open eyelid opening so iris never bleeds over lashes or sclera rim
    traceLocalEyeClip(ctx, eye, -0.6, -0.4);
    ctx.clip();

    // Seamlessly fill tiny vacated sclera sliver behind the original iris footprint
    const [sr, sg, sb] = eye.scleraRgb;
    const ix0 = eye.irisLocal.s;
    const iy0 = eye.irisLocal.d;
    const r = eye.irisRadius;
    const scleraGrad = ctx.createRadialGradient(ix0, iy0, r * 0.25, ix0, iy0, r + 1.5);
    scleraGrad.addColorStop(0, `rgba(${sr},${sg},${sb},1)`);
    scleraGrad.addColorStop(0.84, `rgba(${sr},${sg},${sb},0.98)`);
    scleraGrad.addColorStop(1, `rgba(${sr},${sg},${sb},0)`);
    ctx.fillStyle = scleraGrad;
    ctx.beginPath();
    ctx.arc(ix0, iy0, r + 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Draw the real painted iris shifted toward the cursor
    ctx.drawImage(
      eye.irisCanvas,
      ix0 + sShift - eye.stampHalf,
      iy0 + dShift - eye.stampHalf
    );

    // Re-apply subtle natural upper-eyelid ambient shadow over the top of the shifted eyeball
    const shadowGrad = ctx.createLinearGradient(0, -eye.upperMaxMag, 0, eye.upperMaxMag * 0.12);
    shadowGrad.addColorStop(0, 'rgba(20, 9, 7, 0.72)');
    shadowGrad.addColorStop(0.42, 'rgba(24, 11, 8, 0.30)');
    shadowGrad.addColorStop(1, 'rgba(24, 11, 8, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.fillRect(0, -eye.upperMaxMag - 4, eye.length, eye.upperMaxMag * 1.15 + 4);

    ctx.restore();
  }

  function renderEyeBlink(ctx, eye, b) {
    if (b <= 0.002) return;

    const { N, length, upperSamples, lowerSamples, upperTex, lowerTex } = eye;
    const shading = state.eyelidShading;
    const upperPad = 2.6; // subtle top feather to swallow original upper lash line cleanly
    const lowerPad = 1.6;

    // Helper: serene gently curved meeting line = ~82% upper lid descent + ~18% lower lid lift
    // Slight natural downward crescent bow in the center avoids a flat straight closed seam
    const curUpper = new Float32Array(N + 1);
    const curLower = new Float32Array(N + 1);
    const topAnchor = new Float32Array(N + 1);
    const botAnchor = new Float32Array(N + 1);

    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const taper = Math.sin(Math.PI * t);
      const du = upperSamples[i];
      const dl = lowerSamples[i];
      const meet = du + (0.80 + 0.06 * taper) * (dl - du) + 2.2 * taper * taper;
      curUpper[i] = lerp(du, meet, b);
      curLower[i] = lerp(dl, meet, b);
      // Extend top anchor slightly upward so feathered alpha melts invisibly into original eyeshadow
      topAnchor[i] = du - (6.5 + 3.0 * b) * taper;
      botAnchor[i] = dl + (3.2 + 1.4 * b) * taper;
    }

    ctx.save();
    ctx.translate(eye.outerPx.x, eye.outerPx.y);
    ctx.transform(eye.ux, eye.uy, eye.vx, eye.vy, 0, 0);

    // -----------------------------------------------------------------------
    // 1. Subtle contact shadow cast by descending upper lid onto sclera/iris
    // -----------------------------------------------------------------------
    if (b < 0.96) {
      const shadowDepth = (3.0 + 7.5 * Math.sin(b * Math.PI * 0.85)) * (0.45 + 0.55 * shading);
      ctx.save();
      traceLocalEyeClip(ctx, eye, 0, 0);
      ctx.clip();
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const s = (i / N) * length;
        if (i === 0) ctx.moveTo(s, curUpper[i] - 1);
        else ctx.lineTo(s, curUpper[i] - 1);
      }
      for (let i = N; i >= 0; i--) {
        const s = (i / N) * length;
        ctx.lineTo(s, curUpper[i] + shadowDepth * Math.sin(Math.PI * (i / N)));
      }
      ctx.closePath();
      const csGrad = ctx.createLinearGradient(0, -eye.upperMaxMag * 0.6, 0, eye.lowerMaxMag);
      csGrad.addColorStop(0, `rgba(28, 12, 10, ${0.44 * (1 - b * 0.35)})`);
      csGrad.addColorStop(1, `rgba(28, 12, 10, ${0.18 * (1 - b * 0.35)})`);
      ctx.fillStyle = csGrad;
      ctx.fill();
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // 2. Textured descending UPPER eyelid (vertical strip projection, feathered top edge!)
    // -----------------------------------------------------------------------
    const slices = 56;
    const tw = upperTex.width;
    const th = upperTex.height;

    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const s = (i / N) * length;
      if (i === 0) ctx.moveTo(s, topAnchor[i]);
      else ctx.lineTo(s, topAnchor[i]);
    }
    for (let i = N; i >= 0; i--) {
      const s = (i / N) * length;
      ctx.lineTo(s, curUpper[i] + 0.8);
    }
    ctx.closePath();
    ctx.clip();

    // Draw feathered textured skin strips smoothly wrapping the curved almond eyelid
    const sliceW = length / slices;
    for (let k = 0; k < slices; k++) {
      const i0 = Math.floor((k / slices) * N);
      const i1 = Math.min(N, Math.ceil(((k + 1) / slices) * N));
      const yTop = Math.min(topAnchor[i0], topAnchor[i1]) - 0.5;
      const yBot = Math.max(curUpper[i0], curUpper[i1]) + 0.9;
      const sh = Math.max(1, yBot - yTop);
      const srcX = (k / slices) * (tw - 1);
      const srcW = Math.max(1, tw / slices);
      ctx.drawImage(upperTex, srcX, 0, srcW, th, k * sliceW - 0.4, yTop, sliceW + 0.9, sh);
    }

    // Subtle soft spherical shading (NO hard cartoon outline stroke along the top!)
    if (shading > 0.01) {
      const cx = length * 0.48;
      const cy = lerp(-eye.upperMaxMag * 0.15, eye.lowerMaxMag * 0.25, b);
      const domeR = Math.max(length * 0.40, 22);
      const domeGrad = ctx.createRadialGradient(cx, cy, domeR * 0.08, cx, cy, domeR);
      domeGrad.addColorStop(0, `rgba(255, 226, 218, ${0.14 * b * shading})`);
      domeGrad.addColorStop(0.65, `rgba(255, 210, 200, ${0.03 * b * shading})`);
      domeGrad.addColorStop(1, `rgba(76, 30, 32, ${0.14 * b * shading})`);
      ctx.fillStyle = domeGrad;
      ctx.fillRect(-2, -eye.upperMaxMag - 12, length + 4, eye.upperMaxMag + eye.lowerMaxMag + 22);

      // Gentle rosy-espresso shading directly above the descending lash root (never at top seam)
      ctx.strokeStyle = `rgba(48, 20, 22, ${0.26 * shading * (0.4 + 0.6 * b)})`;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 4; i <= N - 4; i++) {
        const s = (i / N) * length;
        const d = curUpper[i] - 1.3;
        if (i === 4) ctx.moveTo(s, d);
        else ctx.lineTo(s, d);
      }
      ctx.stroke();
    }
    ctx.restore();

    // -----------------------------------------------------------------------
    // 3. Textured rising LOWER eyelid (~18% gentle upward lift, feathered bottom!)
    // -----------------------------------------------------------------------
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const s = (i / N) * length;
      if (i === 0) ctx.moveTo(s, curLower[i] - 0.5);
      else ctx.lineTo(s, curLower[i] - 0.5);
    }
    for (let i = N; i >= 0; i--) {
      const s = (i / N) * length;
      ctx.lineTo(s, botAnchor[i]);
    }
    ctx.closePath();
    ctx.clip();

    const ltw = lowerTex.width;
    const lth = lowerTex.height;
    for (let k = 0; k < slices; k++) {
      const i0 = Math.floor((k / slices) * N);
      const i1 = Math.min(N, Math.ceil(((k + 1) / slices) * N));
      const yTop = Math.min(curLower[i0], curLower[i1]) - 0.7;
      const yBot = Math.max(botAnchor[i0], botAnchor[i1]) + 0.7;
      const sh = Math.max(1, yBot - yTop);
      const srcX = (k / slices) * (ltw - 1);
      const srcW = Math.max(1, ltw / slices);
      ctx.drawImage(lowerTex, srcX, 0, srcW, lth, k * sliceW - 0.4, yTop, sliceW + 0.9, sh);
    }
    ctx.restore();

    // -----------------------------------------------------------------------
    // 4. Velvety tapered dark curved UPPER eyelash line moving with the lid
    // -----------------------------------------------------------------------
    const lashBaseHalf = 1.65 + 1.05 * (1 - b * 0.15);
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const s = t * length;
      // Slightly fuller toward the outer-center third for graceful painted eye shape
      const taper = Math.pow(Math.sin(Math.PI * t), 0.7) * (1.16 - 0.30 * t);
      const d = curUpper[i] - lashBaseHalf * taper * 1.1;
      if (i === 0) ctx.moveTo(s, d);
      else ctx.lineTo(s, d);
    }
    for (let i = N; i >= 0; i--) {
      const t = i / N;
      const s = t * length;
      const taper = Math.pow(Math.sin(Math.PI * t), 0.7) * (1.16 - 0.30 * t);
      ctx.lineTo(s, curUpper[i] + lashBaseHalf * taper * 0.9);
    }
    ctx.closePath();
    ctx.fillStyle = `rgba(22, 10, 9, ${0.84 + 0.12 * b})`;
    ctx.fill();

    // Softly blurred shadow halo along lash base so line feels silky rather than hard-edged
    ctx.strokeStyle = `rgba(34, 14, 13, ${0.42 * (0.5 + 0.5 * b)})`;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 3; i <= N - 3; i++) {
      const s = (i / N) * length;
      if (i === 3) ctx.moveTo(s, curUpper[i] + 0.4);
      else ctx.lineTo(s, curUpper[i] + 0.4);
    }
    ctx.stroke();

    // Delicate OUTWARD-swept feathered resting lash wisps (no rigid vertical comb!)
    const lashCount = 16;
    for (let k = 2; k <= lashCount - 3; k++) {
      const t = k / lashCount; // 0 = outer corner, 1 = inner corner
      const idx = Math.round(t * N);
      const s0 = t * length;
      const d0 = curUpper[idx] + 0.6;
      const outerWeight = clamp(1.22 - 1.15 * t, 0.25, 1.0);
      const len = (4.0 + 4.8 * outerWeight) * b;
      if (len < 0.8) continue;
      // Strongly fan outward toward the outer wing (left on local axis s=0)
      const sweepS = -len * (0.85 + 0.35 * (1 - t));
      const dropD = len * (0.36 + 0.22 * (1 - t));
      ctx.strokeStyle = `rgba(26, 12, 10, ${(0.24 + 0.28 * outerWeight) * b})`;
      ctx.lineWidth = 0.65 + 0.45 * outerWeight;
      ctx.beginPath();
      ctx.moveTo(s0, d0);
      ctx.quadraticCurveTo(s0 + sweepS * 0.48, d0 + dropD * 0.72, s0 + sweepS, d0 + dropD * 0.42);
      ctx.stroke();
    }

    // Soft resting lower eyelash rim meeting seamlessly at closure
    ctx.strokeStyle = `rgba(48, 22, 20, ${0.22 + 0.24 * b})`;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let i = 4; i <= N - 4; i++) {
      const s = (i / N) * length;
      const d = curLower[i] + 0.35;
      if (i === 4) ctx.moveTo(s, d);
      else ctx.lineTo(s, d);
    }
    ctx.stroke();

    ctx.restore();
  }

  function renderStage1() {
    if (!state.imageLoaded) return;
    if (state.maskDirty) rebuildProtectLayers();

    // Start fresh every frame from untouched native-resolution original image
    stageCtx.drawImage(origCanvas, 0, 0);

    const leftEye = state.eyeCache.left;
    const rightEye = state.eyeCache.right;
    const gx = state.gazeEnabled ? state.gaze.curX : 0;
    const gy = state.gazeEnabled ? state.gaze.curY : 0;

    // 1. Apply subtle cursor gaze tracking strictly inside open eye polygons
    if (state.gazeEnabled && !state.calibrating) {
      if (leftEye) renderEyeGaze(stageCtx, leftEye, gx, gy);
      if (rightEye) renderEyeGaze(stageCtx, rightEye, gx, gy);
    }

    // 2. Apply realistic textured eyelid blink per eye
    const bL = state.blink.forcedAmount !== null ? state.blink.forcedAmount : state.blink.leftAmount;
    const bR = state.blink.forcedAmount !== null ? state.blink.forcedAmount : state.blink.rightAmount;
    if (leftEye && bL > 0.002) renderEyeBlink(stageCtx, leftEye, bL);
    if (rightEye && bR > 0.002) renderEyeBlink(stageCtx, rightEye, bR);

    // 3. Re-composite untouched foreground Protect Mask pixels (Krishna's crown, peacock feather, curls, Radha's head)
    if (state.hasProtectMaskPixels) {
      stageCtx.drawImage(protectFgCanvas, 0, 0);
    }
  }

  /* =========================================================================
   * Blink Timing State Machine (Physiological Asymmetric Curve)
   * ========================================================================= */
  function triggerManualBlink(strength = 1.0) {
    state.blink.active = true;
    state.blink.elapsed = 0;
    state.blink.strength = strength;
    const baseCloseOpen = 0.255; // seconds at speed 1.0
    state.blink.duration = baseCloseOpen / state.blinkSpeed;
    state.blink.hold = 0.042 / Math.max(0.55, state.blinkSpeed);
    state.blink.pendingDouble = false;
  }

  function evalAsymmetricBlink(elapsed, duration, hold) {
    // Fast smooth ease-in close (~35%), brief hold (~40ms), gentler damped ease-out reopen (~65%)
    const closeDur = duration * 0.35;
    const openDur = duration * 0.65;
    const total = closeDur + hold + openDur;
    if (elapsed <= 0 || elapsed >= total) return 0;

    if (elapsed < closeDur) {
      const t = elapsed / closeDur;
      // Fast natural close decelerating slightly as upper lid meets lower lid
      return Math.pow(Math.sin(t * Math.PI * 0.5), 1.35);
    }
    if (elapsed < closeDur + hold) {
      return 1;
    }
    const u = (elapsed - closeDur - hold) / openDur;
    // Gentler damped ease-out reopen
    return Math.pow(1 - u, 2.15);
  }

  function updateBlinkAndGaze(dt, nowSec) {
    const bl = state.blink;

    if (bl.forcedAmount !== null) {
      bl.leftAmount = bl.forcedAmount;
      bl.rightAmount = bl.forcedAmount;
    } else if (bl.active) {
      bl.elapsed += dt;
      const closeDur = bl.duration * 0.35;
      const total = bl.duration + bl.hold;
      // Subtle organic micro-desync (12ms) between left & right eyelids
      bl.leftAmount = evalAsymmetricBlink(bl.elapsed, bl.duration, bl.hold) * bl.strength;
      bl.rightAmount = evalAsymmetricBlink(bl.elapsed - 0.011, bl.duration, bl.hold) * bl.strength;

      if (bl.elapsed >= total + 0.02 && closeDur >= 0) {
        bl.active = false;
        bl.leftAmount = 0;
        bl.rightAmount = 0;
        if (bl.pendingDouble) {
          bl.pendingDouble = false;
          bl.nextTimer = 0.12 + Math.random() * 0.08;
        } else {
          // Randomized natural interval centered on blinkInterval (default ~3s - 6s)
          const jitter = 0.72 + Math.random() * 0.66;
          bl.nextTimer = state.blinkInterval * jitter;
        }
      }
    } else if (!state.calibrating) {
      bl.nextTimer -= dt;
      if (bl.nextTimer <= 0) {
        bl.active = true;
        bl.elapsed = 0;
        bl.strength = 1.0;
        const speedVar = 0.92 + Math.random() * 0.18;
        bl.duration = (0.255 * speedVar) / state.blinkSpeed;
        bl.hold = (0.038 + Math.random() * 0.016) / Math.max(0.55, state.blinkSpeed);
        // Rare subtle double-blink (~16% probability)
        bl.pendingDouble = Math.random() < 0.16;
      }
    } else {
      bl.leftAmount = 0;
      bl.rightAmount = 0;
    }

    // Gaze tracking with gentle idle drift when cursor hasn't moved recently
    const idleTime = nowSec - state.pointer.lastMoveTime;
    if (state.gazeEnabled && state.pointer.inside && idleTime < 3.0) {
      const dr = state.drawRect;
      const cx = dr.x + dr.w * 0.51;
      const cy = dr.y + dr.h * 0.34;
      const nx = clamp((state.pointer.screenX - cx) / Math.max(120, dr.w * 0.42), -1, 1);
      const ny = clamp((state.pointer.screenY - cy) / Math.max(90, dr.h * 0.42), -1, 1);
      state.gaze.targetX = nx;
      state.gaze.targetY = ny;
    } else if (state.gazeEnabled) {
      // Serene slow ambient idle gaze drift
      state.gaze.targetX = Math.sin(nowSec * 0.47) * 0.24 + Math.sin(nowSec * 0.19 + 1.4) * 0.14;
      state.gaze.targetY = Math.sin(nowSec * 0.33 + 0.7) * 0.14;
    } else {
      state.gaze.targetX = 0;
      state.gaze.targetY = 0;
    }

    const follow = 1 - Math.exp(-dt * 6.5);
    state.gaze.curX = lerp(state.gaze.curX, state.gaze.targetX, follow);
    state.gaze.curY = lerp(state.gaze.curY, state.gaze.targetY, follow);
  }

  /* =========================================================================
   * Ambient Drifting Pink Rose Petals & Catchlight / Jewelry Sparkle
   * ========================================================================= */
  const MAX_PETALS = 48;
  const petals = [];
  for (let i = 0; i < MAX_PETALS; i++) {
    petals.push({
      x: Math.random(),
      y: Math.random(),
      vx: 0.014 + Math.random() * 0.022,
      vy: 0.022 + Math.random() * 0.032,
      size: 6 + Math.random() * 11,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 1.4,
      tilt: Math.random() * Math.PI * 2,
      tiltSpeed: 0.9 + Math.random() * 1.4,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.012 + Math.random() * 0.018,
      hueShift: Math.random()
    });
  }

  function drawPetals(ctx, dr, dt, nowSec) {
    const count = Math.round(clamp(state.petalsAmount, 0, MAX_PETALS));
    if (count <= 0) return;

    ctx.save();
    ctx.beginPath();
    ctx.rect(dr.x, dr.y, dr.w, dr.h);
    ctx.clip();

    for (let i = 0; i < count; i++) {
      const p = petals[i];
      p.x += (p.vx + Math.sin(nowSec * 0.7 + p.swayPhase) * p.swayAmp) * dt;
      p.y += p.vy * dt;
      p.rot += p.rotSpeed * dt;
      p.tilt += p.tiltSpeed * dt;

      if (p.y > 1.08 || p.x > 1.1) {
        p.x = Math.random() * 0.9 - 0.1;
        p.y = -0.06 - Math.random() * 0.12;
      }

      const sx = dr.x + p.x * dr.w;
      const sy = dr.y + p.y * dr.h;
      const scaleX = 0.25 + 0.75 * Math.abs(Math.cos(p.tilt));
      const sz = p.size * (dr.w / 1050 + 0.35);

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(p.rot);
      ctx.scale(scaleX, 1);

      const alpha = 0.28 + 0.24 * (1 - p.hueShift * 0.5);
      const r1 = 250;
      const g1 = Math.round(170 + p.hueShift * 38);
      const b1 = Math.round(192 + p.hueShift * 34);
      const grad = ctx.createRadialGradient(0, -sz * 0.18, sz * 0.1, 0, 0, sz);
      grad.addColorStop(0, `rgba(255, 228, 236, ${alpha})`);
      grad.addColorStop(0.55, `rgba(${r1}, ${g1}, ${b1}, ${alpha * 0.92})`);
      grad.addColorStop(1, `rgba(220, 102, 136, ${alpha * 0.52})`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -sz * 0.95);
      ctx.bezierCurveTo(sz * 0.88, -sz * 0.7, sz * 0.82, sz * 0.55, 0, sz * 0.92);
      ctx.bezierCurveTo(-sz * 0.75, sz * 0.55, -sz * 0.86, -sz * 0.65, 0, -sz * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawSparkles(ctx, dr, nowSec) {
    const amount = state.sparkleAmount;
    if (amount <= 0.01 || !state.isDefaultArtwork) return;

    const bL = state.blink.forcedAmount !== null ? state.blink.forcedAmount : state.blink.leftAmount;
    const bR = state.blink.forcedAmount !== null ? state.blink.forcedAmount : state.blink.rightAmount;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const sp of DEFAULT_SPARKLES) {
      let sx = sp.x;
      let sy = sp.y;
      let vis = 1;

      if (sp.kind === 'eye') {
        const eye = state.eyeCache[sp.eye];
        const b = sp.eye === 'left' ? bL : bR;
        vis = clamp(1 - b * 1.9, 0, 1);
        if (eye && state.gazeEnabled && !state.calibrating) {
          sx += (state.gaze.curX * eye.maxShiftX * state.gazeStrength * 0.85) / state.natW;
          sy += (state.gaze.curY * eye.maxShiftY * state.gazeStrength * 0.85) / state.natH;
        }
      }
      if (vis <= 0.02) continue;

      const tw = 0.5 + 0.5 * Math.sin(nowSec * (sp.kind === 'eye' ? 1.8 : 1.35) + sp.phase);
      const sharp = Math.pow(tw, sp.kind === 'eye' ? 3.2 : 5.0);
      const intensity = (sp.kind === 'eye' ? 0.22 + 0.58 * sharp : 0.1 + 0.55 * sharp) * amount * vis;
      if (intensity < 0.03) continue;

      const x = dr.x + sx * dr.w;
      const y = dr.y + sy * dr.h;
      const radius = (sp.kind === 'eye' ? 14 : 18) * sp.scale * (0.75 + 0.55 * sharp) * (dr.w / 1100 + 0.35);

      const rg = ctx.createRadialGradient(x, y, 0, x, y, radius);
      rg.addColorStop(0, `rgba(255, 250, 232, ${intensity * 0.92})`);
      rg.addColorStop(0.28, `rgba(255, 224, 178, ${intensity * 0.42})`);
      rg.addColorStop(1, 'rgba(255, 210, 150, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();

      // Delicate 4-point star flare (no shadowBlur!)
      if (sharp > 0.3) {
        const arm = radius * 1.45;
        ctx.strokeStyle = `rgba(255, 248, 228, ${intensity * 0.72})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(x - arm, y); ctx.lineTo(x + arm, y);
        ctx.moveTo(x, y - arm); ctx.lineTo(x, y + arm);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /* =========================================================================
   * Stage 2: Colored ASCII & Dots Renderer + Typed-Array Spring Particle Reveal
   * ========================================================================= */
  const particleSys = {
    cols: 0,
    rows: 0,
    count: 0,
    cellW: 0,
    cellH: 0,
    key: '',
    // Typed Float32Array buffers for smooth 60fps spring physics (zero GC pressure)
    px: null,
    py: null,
    vx: null,
    vy: null,
    tx: null,
    ty: null,
    delay: null,
    scatterTime: 0,
    scattering: false,
    settled: true
  };

  // Quantized color string cache so thousands of ASCII/Dot draws avoid GC churn
  const colorCache = new Map();
  function fastRgbString(r, g, b) {
    const rq = r & 252;
    const gq = g & 252;
    const bq = b & 252;
    const key = (rq << 16) | (gq << 8) | bq;
    let s = colorCache.get(key);
    if (!s) {
      s = `rgb(${rq},${gq},${bq})`;
      if (colorCache.size > 24000) colorCache.clear();
      colorCache.set(key, s);
    }
    return s;
  }

  function activeCharset() {
    const raw = state.charsetPreset === 'custom' ? state.customCharset : state.charsetPreset;
    return raw && raw.length ? raw : '017?';
  }

  function ensureParticleGrid(dr) {
    const baseStep = Math.max(4, state.glyphSize * state.asciiGap);
    const cellW = baseStep;
    const cellH = state.style === 'ascii' ? baseStep * 1.12 : baseStep;
    const cols = clamp(Math.floor(dr.w / cellW), 24, 240);
    const rows = clamp(Math.floor(dr.h / cellH), 16, 150);
    const gridKey = `${cols}x${rows}:${Math.round(dr.x)}:${Math.round(dr.y)}:${Math.round(dr.w)}:${Math.round(dr.h)}:${state.style}`;

    if (particleSys.key === gridKey && particleSys.tx) return;

    const count = cols * rows;
    particleSys.cols = cols;
    particleSys.rows = rows;
    particleSys.count = count;
    particleSys.cellW = dr.w / cols;
    particleSys.cellH = dr.h / rows;
    particleSys.key = gridKey;

    if (!particleSys.px || particleSys.px.length !== count) {
      particleSys.px = new Float32Array(count);
      particleSys.py = new Float32Array(count);
      particleSys.vx = new Float32Array(count);
      particleSys.vy = new Float32Array(count);
      particleSys.tx = new Float32Array(count);
      particleSys.ty = new Float32Array(count);
      particleSys.delay = new Float32Array(count);
    }

    const cw = particleSys.cellW;
    const ch = particleSys.cellH;
    for (let r = 0; r < rows; r++) {
      const y = dr.y + (r + 0.5) * ch;
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const x = dr.x + (c + 0.5) * cw;
        particleSys.tx[i] = x;
        particleSys.ty[i] = y;
        if (!particleSys.scattering) {
          particleSys.px[i] = x;
          particleSys.py[i] = y;
          particleSys.vx[i] = 0;
          particleSys.vy[i] = 0;
        }
      }
    }
    if (sampleCanvas.width !== cols || sampleCanvas.height !== rows) {
      sampleCanvas.width = cols;
      sampleCanvas.height = rows;
    }
  }

  function triggerParticleScatter() {
    ensureParticleGrid(state.drawRect);
    const { count, tx, ty, px, py, vx, vy, delay } = particleSys;
    const dr = state.drawRect;
    const cx = dr.x + dr.w * 0.5;
    const cy = dr.y + dr.h * 0.42;
    const maxR = Math.hypot(dr.w, dr.h) * 0.6;

    for (let i = 0; i < count; i++) {
      const dx = tx[i] - cx;
      const dy = ty[i] - cy;
      const dist = Math.hypot(dx, dy) + 1;
      const ang = Math.atan2(dy, dx) + (Math.random() - 0.5) * 1.15;
      const burst = (180 + Math.random() * 520) * (0.5 + 0.8 * (dist / maxR));
      // Launch particles outward from home position with swirling drift, then spring cleanly back
      px[i] = tx[i] + Math.cos(ang) * burst * 0.58 + (Math.random() - 0.5) * 140;
      py[i] = ty[i] + Math.sin(ang) * burst * 0.58 + (Math.random() - 0.5) * 140;
      vx[i] = Math.cos(ang + 0.8) * (120 + Math.random() * 260);
      vy[i] = Math.sin(ang + 0.8) * (120 + Math.random() * 260);
      // Stagger assembly slightly from center eyes outward (~0..0.48s)
      delay[i] = (dist / maxR) * 0.34 + Math.random() * 0.16;
    }
    particleSys.scatterTime = 0;
    particleSys.scattering = true;
    particleSys.settled = false;
  }

  function stepParticles(dt) {
    if (!particleSys.scattering || particleSys.settled) return;

    const clampedDt = Math.min(dt, 0.033);
    particleSys.scatterTime += clampedDt;
    const tNow = particleSys.scatterTime;

    const { count, px, py, vx, vy, tx, ty, delay } = particleSys;
    // Critically damped spring calibrated for crisp ~1.8s - 2.4s settle
    const k = 32.0;
    const damping = 0.82;
    let maxErr = 0;

    for (let i = 0; i < count; i++) {
      if (tNow < delay[i]) {
        // Brief outward coast before snapping into spring attraction
        px[i] += vx[i] * clampedDt * 0.45;
        py[i] += vy[i] * clampedDt * 0.45;
        vx[i] *= 0.94;
        vy[i] *= 0.94;
        maxErr = 999;
        continue;
      }
      const dx = tx[i] - px[i];
      const dy = ty[i] - py[i];
      vx[i] = (vx[i] + dx * k * clampedDt) * damping;
      vy[i] = (vy[i] + dy * k * clampedDt) * damping;
      px[i] += vx[i] * clampedDt;
      py[i] += vy[i] * clampedDt;

      const err = Math.abs(dx) + Math.abs(dy) + (Math.abs(vx[i]) + Math.abs(vy[i])) * 0.08;
      if (err > maxErr) maxErr = err;
    }

    if (maxErr < 0.45 && tNow > 1.2) {
      for (let i = 0; i < count; i++) {
        px[i] = tx[i];
        py[i] = ty[i];
        vx[i] = 0;
        vy[i] = 0;
      }
      particleSys.scattering = false;
      particleSys.settled = true;
    }
  }

  function renderMosaic(ctx, dr, dt, isDots) {
    ensureParticleGrid(dr);
    stepParticles(dt);

    const { cols, rows, cellW, cellH, px, py } = particleSys;

    // Hardware-accelerated downsample of Stage 1 animated buffer
    sampleCtx.drawImage(stageCanvas, 0, 0, cols, rows);
    const pixels = sampleCtx.getImageData(0, 0, cols, rows).data;

    // Pure black background
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, state.viewW, state.viewH);

    // Build tone-mapping lookup table (Brightness, Contrast, Gamma, Dark Boost)
    // ASCII glyphs cover less pixel area than solid dots, so gently lift shadows/midtones
    // (avoiding crushing amber irises & warm peach skin into black or clipped red!)
    const bright = state.brightness * (isDots ? 1.0 : 1.18) * (state.darkBoost ? 1.08 : 1.0);
    const contrast = isDots
      ? state.contrast * (state.darkBoost ? 1.32 : 1.0)
      : (0.88 + (state.contrast - 1.0) * 0.65) * (state.darkBoost ? 1.18 : 1.0);
    const invGamma = 1 / Math.max(0.2, state.gamma * (isDots ? 1.0 : 1.12));
    const cutoff = (isDots ? state.blackCutoff : Math.max(0, state.blackCutoff - 6)) + (state.darkBoost ? 16 : 0);

    const lut = new Uint8Array(256);
    for (let v = 0; v < 256; v++) {
      let c = v / 255;
      c = Math.pow(clamp(c * bright, 0, 1), invGamma);
      c = clamp((c - 0.5) * contrast + 0.5, 0, 1);
      lut[v] = Math.round(c * 255);
    }

    const chars = activeCharset();
    const charLen = chars.length;
    const isClassicRamp = state.charsetPreset === ' .:-=+*#%@';
    let lastColor = '';

    if (isDots) {
      const dotSize = Math.max(1.6, Math.min(cellW, cellH) * 0.78);
      const half = dotSize * 0.5;
      const useSquares = dotSize < 4.2;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const p = i * 4;
          const cr = lut[pixels[p]];
          const cg = lut[pixels[p + 1]];
          const cb = lut[pixels[p + 2]];
          const lum = 0.299 * cr + 0.587 * cg + 0.114 * cb;
          if (lum < cutoff) continue;

          const col = fastRgbString(cr, cg, cb);
          if (col !== lastColor) {
            ctx.fillStyle = col;
            lastColor = col;
          }
          const x = px[i];
          const y = py[i];
          if (useSquares) {
            ctx.fillRect(x - half, y - half, dotSize, dotSize);
          } else {
            const rad = half * (0.48 + 0.54 * (lum / 255));
            ctx.beginPath();
            ctx.arc(x, y, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      return;
    }

    // Colored ASCII Matrix rendering
    const fontPx = Math.max(6, Math.round(Math.min(cellW, cellH) * 1.36));
    ctx.font = `900 ${fontPx}px "Cascadia Mono", "Consolas", "SF Mono", "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const p = i * 4;
        const cr = lut[pixels[p]];
        const cg = lut[pixels[p + 1]];
        const cb = lut[pixels[p + 2]];
        const lum = 0.299 * cr + 0.587 * cg + 0.114 * cb;
        if (lum < cutoff) continue;

        let ch;
        if (isClassicRamp) {
          const ci = clamp(Math.floor((lum / 255) * (charLen - 1)), 0, charLen - 1);
          ch = chars[ci];
          if (ch === ' ') continue;
        } else {
          // Rock-steady grid indexing for "017?" matrix / custom repeating text
          ch = chars[(r * 3 + c + (lum > 185 ? 1 : 0)) % charLen];
          if (ch === ' ') continue;
        }

        const col = fastRgbString(cr, cg, cb);
        if (col !== lastColor) {
          ctx.fillStyle = col;
          lastColor = col;
        }
        ctx.fillText(ch, px[i], py[i]);
      }
    }
  }

  /* =========================================================================
   * Overlay Renderer: Calibrate [C] Handles & Debug [D] Telemetry
   * ========================================================================= */
  function normToScreen(nx, ny) {
    return {
      x: state.drawRect.x + nx * state.drawRect.w,
      y: state.drawRect.y + ny * state.drawRect.h
    };
  }

  function screenToNorm(sx, sy) {
    return {
      x: clamp((sx - state.drawRect.x) / Math.max(1, state.drawRect.w), 0, 1),
      y: clamp((sy - state.drawRect.y) / Math.max(1, state.drawRect.h), 0, 1)
    };
  }

  function drawOverlay() {
    overlayCtx.clearRect(0, 0, state.viewW, state.viewH);
    if (!state.calibrating && !state.debug) return;

    const dr = state.drawRect;

    // Protect Mask translucent overlay tint
    if (state.hasProtectMaskPixels && (state.debug || state.calTool === 'paint' || state.calTool === 'erase')) {
      overlayCtx.save();
      overlayCtx.globalAlpha = state.calibrating ? 0.8 : 0.65;
      overlayCtx.drawImage(maskTintCanvas, dr.x, dr.y, dr.w, dr.h);
      overlayCtx.restore();
    }

    // Debug visualization
    if (state.debug) {
      drawDebugOverlay(overlayCtx, dr);
    }

    // Calibrate handles & brush preview
    if (state.calibrating) {
      drawCalibrateHandles(overlayCtx, dr);
    }
  }

  function drawDebugOverlay(ctx, dr) {
    const scaleX = dr.w / state.natW;
    const scaleY = dr.h / state.natH;

    for (const side of ['left', 'right']) {
      const eye = state.eyeCache[side];
      if (!eye) continue;
      const color = side === 'left' ? '#5ce6d0' : '#ff9f6e';

      // Live eye contour polygon
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < eye.contourPoly.length; i++) {
        const px = dr.x + eye.contourPoly[i].x * scaleX;
        const py = dr.y + eye.contourPoly[i].y * scaleY;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      // Perpendicular blink axis arrow
      const cx = dr.x + eye.centerNorm.x * dr.w;
      const cy = dr.y + eye.centerNorm.y * dr.h;
      const arrowLen = Math.max(24, eye.upperMaxMag * scaleY * 1.45);
      const ax = cx + eye.vx * arrowLen;
      const ay = cy + eye.vy * arrowLen;
      drawArrow(ctx, cx, cy - eye.vy * arrowLen * 0.45, ax, ay, '#ffe066', 2);

      // Iris clamp circle (max shift range) + current shifted iris center
      const icx = dr.x + (eye.irisPx.x / state.natW) * dr.w;
      const icy = dr.y + (eye.irisPx.y / state.natH) * dr.h;
      ctx.strokeStyle = 'rgba(255, 212, 92, 0.72)';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(
        icx, icy,
        eye.maxShiftX * state.gazeStrength * scaleX,
        eye.maxShiftY * state.gazeStrength * scaleY,
        0, 0, Math.PI * 2
      );
      ctx.stroke();
      ctx.setLineDash([]);

      // Live iris boundary circle
      const gx = state.gazeEnabled ? state.gaze.curX * eye.maxShiftX * state.gazeStrength * scaleX : 0;
      const gy = state.gazeEnabled ? state.gaze.curY * eye.maxShiftY * state.gazeStrength * scaleY : 0;
      ctx.strokeStyle = 'rgba(255, 212, 92, 0.42)';
      ctx.beginPath();
      ctx.arc(icx + gx, icy + gy, eye.irisRadius * scaleX, 0, Math.PI * 2);
      ctx.stroke();

      // Gaze vector arrow
      if (state.gazeEnabled) {
        drawArrow(ctx, icx, icy, icx + gx * 2.4, icy + gy * 2.4, '#ff6ec7', 1.8);
      }

      // Safe skin-sample box outline + swatch chip with exact RGB
      const sb = state.calibration.eyes[side].skinBox;
      const bx = dr.x + sb.x * dr.w;
      const by = dr.y + sb.y * dr.h;
      const bw = sb.w * dr.w;
      const bh = sb.h * dr.h;
      ctx.strokeStyle = '#ff79b0';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(bx, by, bw, bh);

      const [r, g, b] = eye.skin.rgb;
      const [sr, sg, sb2] = eye.scleraRgb;
      const chipY = by - 26;
      ctx.fillStyle = 'rgba(12, 8, 12, 0.85)';
      ctx.fillRect(bx, chipY, 152, 22);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(bx + 3, chipY + 3, 16, 16);
      ctx.fillStyle = `rgb(${sr},${sg},${sb2})`;
      ctx.fillRect(bx + 21, chipY + 3, 10, 16);
      ctx.fillStyle = '#f9efe6';
      ctx.font = '11px "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`rgb(${r},${g},${b})`, bx + 36, chipY + 11.5);
      ctx.restore();
    }

    // Telemetry pill top-right
    const bL = Math.round((state.blink.forcedAmount !== null ? state.blink.forcedAmount : state.blink.leftAmount) * 100);
    const bR = Math.round((state.blink.forcedAmount !== null ? state.blink.forcedAmount : state.blink.rightAmount) * 100);
    const lines = [
      `FPS: ${state.fps.toFixed(0)}   Style: ${state.style}`,
      `Blink  L: ${String(bL).padStart(3)}%   R: ${String(bR).padStart(3)}%`,
      `Gaze   x: ${state.gaze.curX.toFixed(2)}  y: ${state.gaze.curY.toFixed(2)}`,
      `Image  ${state.natW}×${state.natH}   Mask: ${state.hasProtectMaskPixels ? 'ON' : 'empty'}`
    ];
    if (state.style !== 'color') {
      lines.push(`Grid   ${particleSys.cols}×${particleSys.rows} (${particleSys.count})`);
    }
    const padX = 12;
    const lineH = 16;
    const boxW = 248;
    const boxH = lines.length * lineH + 14;
    const bx = state.viewW - boxW - 14;
    const by = 14;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 7, 10, 0.84)';
    ctx.strokeStyle = 'rgba(240, 188, 116, 0.45)';
    ctx.lineWidth = 1;
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeRect(bx, by, boxW, boxH);
    ctx.fillStyle = '#f9efe6';
    ctx.font = '11px "Cascadia Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    lines.forEach((ln, idx) => ctx.fillText(ln, bx + padX, by + 8 + idx * lineH));
    ctx.restore();
  }

  function drawArrow(ctx, x0, y0, x1, y1, color, lw) {
    const ang = Math.atan2(y1 - y0, x1 - x0);
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 2) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    const head = Math.min(8, Math.max(4, len * 0.35));
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - Math.cos(ang - 0.5) * head, y1 - Math.sin(ang - 0.5) * head);
    ctx.lineTo(x1 - Math.cos(ang + 0.5) * head, y1 - Math.sin(ang + 0.5) * head);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCalibrateHandles(ctx, dr) {
    const handlesMode = state.calTool === 'handles';

    for (const side of ['left', 'right']) {
      const e = state.calibration.eyes[side];
      const eye = state.eyeCache[side];
      const col = side === 'left' ? '#5ce6d0' : '#ff9f6e';

      // Contour polygon preview
      if (eye) {
        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        const scaleX = dr.w / state.natW;
        const scaleY = dr.h / state.natH;
        eye.contourPoly.forEach((pt, idx) => {
          const sx = dr.x + pt.x * scaleX;
          const sy = dr.y + pt.y * scaleY;
          if (idx === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      if (!handlesMode) continue;

      // Skin sample box
      const sb = e.skinBox;
      const sx = dr.x + sb.x * dr.w;
      const sy = dr.y + sb.y * dr.h;
      const sw = sb.w * dr.w;
      const sh = sb.h * dr.h;
      ctx.save();
      ctx.strokeStyle = '#ff79b0';
      ctx.fillStyle = 'rgba(255, 121, 176, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeRect(sx, sy, sw, sh);
      // Resize handle bottom-right
      ctx.fillStyle = '#ff79b0';
      ctx.fillRect(sx + sw - 5, sy + sh - 5, 10, 10);
      ctx.restore();

      // Iris circle + center + resize handle
      const ip = normToScreen(e.iris.x, e.iris.y);
      const irPx = e.iris.r * dr.w;
      ctx.save();
      ctx.strokeStyle = '#ffd45c';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(ip.x, ip.y, irPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      drawHandle(ctx, ip.x, ip.y, 5.5, '#ffd45c');
      drawHandle(ctx, ip.x + irPx, ip.y, 4.5, '#fff3b0');

      // Contour control handles
      const corners = [e.outer, e.inner];
      corners.forEach(p => {
        const q = normToScreen(p.x, p.y);
        drawHandle(ctx, q.x, q.y, 5.5, col);
      });
      [...e.upper, ...e.lower].forEach(p => {
        const q = normToScreen(p.x, p.y);
        drawHandle(ctx, q.x, q.y, 4.8, col, '#1a1116');
      });
    }

    // Live circular brush cursor when painting/erasing Protect Mask
    if (!handlesMode && state.hoverPos) {
      const brushScreenR = (state.brushSize / state.natW) * dr.w;
      ctx.save();
      ctx.strokeStyle = state.calTool === 'paint' ? '#4ce8ff' : '#ff6b81';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(state.hoverPos.x, state.hoverPos.y, Math.max(3, brushScreenR), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawHandle(ctx, x, y, r, strokeColor, fillColor = '#0c080b') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fillColor;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = strokeColor;
    ctx.stroke();
    ctx.restore();
  }

  /* =========================================================================
   * Calibration Hit-Testing & Pointer Dragging
   * ========================================================================= */
  function hitTestCalibration(sx, sy) {
    const rHit = 11;
    for (const side of ['left', 'right']) {
      const e = state.calibration.eyes[side];

      // Skin box resize corner first
      const sb = e.skinBox;
      const rx = state.drawRect.x + (sb.x + sb.w) * state.drawRect.w;
      const ry = state.drawRect.y + (sb.y + sb.h) * state.drawRect.h;
      if (Math.hypot(sx - rx, sy - ry) < 12) {
        return { type: 'skinResize', side };
      }

      // Iris radius handle
      const ip = normToScreen(e.iris.x, e.iris.y);
      const irPx = e.iris.r * state.drawRect.w;
      if (Math.hypot(sx - (ip.x + irPx), sy - ip.y) < rHit) {
        return { type: 'irisRadius', side };
      }
      if (Math.hypot(sx - ip.x, sy - ip.y) < rHit) {
        return { type: 'irisCenter', side };
      }

      // Outer / Inner corners
      for (const k of ['outer', 'inner']) {
        const p = normToScreen(e[k].x, e[k].y);
        if (Math.hypot(sx - p.x, sy - p.y) < rHit) {
          return { type: 'corner', side, key: k };
        }
      }

      // Upper / Lower curve points
      for (const group of ['upper', 'lower']) {
        for (let idx = 0; idx < e[group].length; idx++) {
          const p = normToScreen(e[group][idx].x, e[group][idx].y);
          if (Math.hypot(sx - p.x, sy - p.y) < rHit) {
            return { type: 'curve', side, group, idx };
          }
        }
      }

      // Skin box body move
      const bx = state.drawRect.x + sb.x * state.drawRect.w;
      const by = state.drawRect.y + sb.y * state.drawRect.h;
      const bw = sb.w * state.drawRect.w;
      const bh = sb.h * state.drawRect.h;
      if (sx >= bx && sx <= bx + bw && sy >= by && sy <= by + bh) {
        const n = screenToNorm(sx, sy);
        return { type: 'skinMove', side, offX: n.x - sb.x, offY: n.y - sb.y };
      }
    }
    return null;
  }

  overlayCanvas.addEventListener('pointerdown', (ev) => {
    if (!state.calibrating || !state.imageLoaded) return;
    const rect = overlayCanvas.getBoundingClientRect();
    const sx = ev.clientX - rect.left;
    const sy = ev.clientY - rect.top;
    const n = screenToNorm(sx, sy);

    if (state.calTool === 'paint' || state.calTool === 'erase') {
      overlayCanvas.setPointerCapture(ev.pointerId);
      state.drag = { type: 'brush', erase: state.calTool === 'erase', lastX: n.x, lastY: n.y };
      applyMaskBrushStroke(n.x, n.y, n.x, n.y, state.drag.erase);
      return;
    }

    const hit = hitTestCalibration(sx, sy);
    if (hit) {
      overlayCanvas.setPointerCapture(ev.pointerId);
      state.drag = hit;
    }
  });

  overlayCanvas.addEventListener('pointermove', (ev) => {
    const rect = overlayCanvas.getBoundingClientRect();
    const sx = ev.clientX - rect.left;
    const sy = ev.clientY - rect.top;
    state.hoverPos = { x: sx, y: sy };

    if (!state.calibrating || !state.drag) return;
    const n = screenToNorm(sx, sy);

    if (state.drag.type === 'brush') {
      applyMaskBrushStroke(state.drag.lastX, state.drag.lastY, n.x, n.y, state.drag.erase);
      state.drag.lastX = n.x;
      state.drag.lastY = n.y;
      return;
    }

    const e = state.calibration.eyes[state.drag.side];
    switch (state.drag.type) {
      case 'corner':
        e[state.drag.key].x = n.x;
        e[state.drag.key].y = n.y;
        break;
      case 'curve':
        e[state.drag.group][state.drag.idx].x = n.x;
        e[state.drag.group][state.drag.idx].y = n.y;
        break;
      case 'irisCenter':
        e.iris.x = n.x;
        e.iris.y = n.y;
        break;
      case 'irisRadius':
        e.iris.r = clamp(Math.hypot(n.x - e.iris.x, (n.y - e.iris.y) * (state.natH / state.natW)), 0.008, 0.14);
        break;
      case 'skinMove':
        e.skinBox.x = clamp(n.x - state.drag.offX, 0, 1 - e.skinBox.w);
        e.skinBox.y = clamp(n.y - state.drag.offY, 0, 1 - e.skinBox.h);
        break;
      case 'skinResize':
        e.skinBox.w = clamp(n.x - e.skinBox.x, 0.02, 0.3);
        e.skinBox.h = clamp(n.y - e.skinBox.y, 0.015, 0.2);
        break;
    }
    rebuildAllEyeCaches();
    scheduleSaveCalibration();
  });

  const endDrag = () => { state.drag = null; };
  overlayCanvas.addEventListener('pointerup', endDrag);
  overlayCanvas.addEventListener('pointercancel', endDrag);
  overlayCanvas.addEventListener('pointerleave', () => { state.hoverPos = null; });

  /* =========================================================================
   * Layout & Resize Handling
   * ========================================================================= */
  function resizeDisplay() {
    state.viewW = window.innerWidth;
    state.viewH = window.innerHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);

    displayCanvas.width = Math.round(state.viewW * state.dpr);
    displayCanvas.height = Math.round(state.viewH * state.dpr);
    displayCtx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    overlayCanvas.width = Math.round(state.viewW * state.dpr);
    overlayCanvas.height = Math.round(state.viewH * state.dpr);
    overlayCtx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    updateDrawRect();
  }

  function updateDrawRect() {
    const vw = state.viewW;
    const vh = state.viewH;
    const aspect = state.natW / Math.max(1, state.natH);
    let w = vw;
    let h = vw / aspect;
    if (h > vh) {
      h = vh;
      w = vh * aspect;
    }
    state.drawRect = {
      x: Math.round((vw - w) * 0.5),
      y: Math.round((vh - h) * 0.5),
      w: Math.round(w),
      h: Math.round(h)
    };
  }

  window.addEventListener('resize', resizeDisplay);

  /* =========================================================================
   * Main Animation Loop
   * ========================================================================= */
  let lastTime = performance.now();

  function frame(nowMs) {
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTime) * 0.001));
    lastTime = nowMs;
    const nowSec = nowMs * 0.001;

    // Smooth FPS readout
    state.fpsAccum += dt;
    state.fpsFrames++;
    if (state.fpsAccum >= 0.45) {
      state.fps = state.fpsFrames / state.fpsAccum;
      state.fpsAccum = 0;
      state.fpsFrames = 0;
    }

    if (state.imageLoaded) {
      updateBlinkAndGaze(dt, nowSec);
      renderStage1();

      const dr = state.drawRect;
      if (state.style === 'color') {
        displayCtx.fillStyle = state.darkBoost ? '#000000' : '#060406';
        displayCtx.fillRect(0, 0, state.viewW, state.viewH);
        displayCtx.drawImage(stageCanvas, dr.x, dr.y, dr.w, dr.h);
        if (!state.calibrating) {
          drawPetals(displayCtx, dr, dt, nowSec);
          drawSparkles(displayCtx, dr, nowSec);
        }
      } else {
        renderMosaic(displayCtx, dr, dt, state.style === 'dots');
      }

      drawOverlay();
    }

    requestAnimationFrame(frame);
  }

  /* =========================================================================
   * Image Loading (Default Asset + File Picker + Drag-and-Drop)
   * ========================================================================= */
  /* =========================================================================
   * IndexedDB Helper (stores custom uploaded image Blobs without 5MB limit)
   * ========================================================================= */
  function openImageDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
    });
  }

  async function saveCustomImageBlob(file) {
    try {
      const db = await openImageDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put({
          blob: file,
          name: file.name || 'custom-image',
          type: file.type || 'image/png',
          savedAt: Date.now()
        }, IDB_CUSTOM_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      return true;
    } catch (_) {
      return false;
    }
  }

  async function loadCustomImageBlob() {
    try {
      const db = await openImageDb();
      const record = await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(IDB_CUSTOM_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
      db.close();
      return record && record.blob ? record : null;
    } catch (_) {
      return null;
    }
  }

  async function deleteCustomImageBlob() {
    try {
      const db = await openImageDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(IDB_CUSTOM_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch (_) {}
  }

  function revokeCurrentObjectUrl() {
    if (state.currentObjectUrl) {
      try { URL.revokeObjectURL(state.currentObjectUrl); } catch (_) {}
      state.currentObjectUrl = null;
    }
  }

  function loadImageFromElement(img, name, isDefault) {
    state.natW = img.naturalWidth;
    state.natH = img.naturalHeight;
    state.imageName = name;
    state.isDefaultArtwork = isDefault;
    state.activeImageMode = isDefault ? 'default' : 'custom';

    origCanvas.width = state.natW;
    origCanvas.height = state.natH;
    origCtx.drawImage(img, 0, 0, state.natW, state.natH);
    try {
      state.origImageData = origCtx.getImageData(0, 0, state.natW, state.natH);
    } catch (err) {
      // Canvas tainted (e.g. file:// without data-URI fallback)
      if (isDefault && window.DEFAULT_IMAGE_DATA_URL && img.src !== window.DEFAULT_IMAGE_DATA_URL) {
        const fb = new Image();
        fb.onload = () => loadImageFromElement(fb, DEFAULT_IMAGE_NAME, true);
        fb.src = window.DEFAULT_IMAGE_DATA_URL;
        return false;
      }
      showToast('Canvas blocked by browser file:// security. Run: python -m http.server 8000', 6000);
      return false;
    }

    stageCanvas.width = state.natW;
    stageCanvas.height = state.natH;
    maskCanvas.width = state.natW;
    maskCanvas.height = state.natH;

    state.calibration = isDefault ? makeDefaultRadhaKrishnaCalibration() : makeGenericCalibration();
    paintDefaultProtectMask();
    const loadedSaved = tryLoadSavedCalibration();

    state.imageLoaded = true;
    calImageInfo.textContent = `${name} · ${state.natW} × ${state.natH} px`;
    updateDrawRect();
    rebuildAllEyeCaches();
    particleSys.key = '';

    // Run scatter-and-assemble animation on open/refresh (or manual blink in Full Color)
    if (state.pendingIntroScatter) {
      state.pendingIntroScatter = false;
      if (state.style !== 'color') {
        triggerParticleScatter();
      } else {
        setTimeout(() => { if (!state.calibrating) triggerManualBlink(1.0); }, 280);
      }
    }

    if (loadedSaved) {
      calSaveStatus.textContent = 'Loaded saved calibration';
    } else if (isDefault) {
      calSaveStatus.textContent = 'Default alignment + crown mask active';
    } else {
      calSaveStatus.textContent = 'Custom image — align eyes in Calibrate [C]';
    }
    return true;
  }

  function loadDefaultArtwork(clearCustom = false) {
    revokeCurrentObjectUrl();
    if (clearCustom) {
      deleteCustomImageBlob();
      state.activeImageMode = 'default';
      state.imageName = DEFAULT_IMAGE_NAME;
      savePrefs();
    }
    const useEmbeddedFirst = window.location.protocol === 'file:' && Boolean(window.DEFAULT_IMAGE_DATA_URL);
    const img = new Image();
    img.onload = () => {
      const ok = loadImageFromElement(img, DEFAULT_IMAGE_NAME, true);
      if (ok && clearCustom) showToast('Reset to default assets/radha_krishna.jpg');
    };
    img.onerror = () => {
      if (!useEmbeddedFirst && window.DEFAULT_IMAGE_DATA_URL) {
        const fb = new Image();
        fb.onload = () => {
          const ok = loadImageFromElement(fb, DEFAULT_IMAGE_NAME, true);
          if (ok && clearCustom) showToast('Reset to default assets/radha_krishna.jpg');
        };
        fb.onerror = () => showToast(`Could not load ${DEFAULT_IMAGE_SRC}.`, 5000);
        fb.src = window.DEFAULT_IMAGE_DATA_URL;
      } else {
        showToast(`Could not load ${DEFAULT_IMAGE_SRC}. Run: python -m http.server 8000`, 5000);
      }
    };
    img.src = useEmbeddedFirst ? window.DEFAULT_IMAGE_DATA_URL : DEFAULT_IMAGE_SRC;
  }

  function loadBlobAsActiveImage(blob, name, persistToDb) {
    revokeCurrentObjectUrl();
    const objUrl = URL.createObjectURL(blob);
    state.currentObjectUrl = objUrl;
    const img = new Image();
    img.onload = async () => {
      const isDefault = name === DEFAULT_IMAGE_NAME && img.naturalWidth === 720 && img.naturalHeight === 404;
      loadImageFromElement(img, name, isDefault);
      if (persistToDb) {
        if (isDefault) {
          await deleteCustomImageBlob();
        } else {
          const ok = await saveCustomImageBlob(blob);
          showToast(ok ? `Loaded "${name}" (saved across refresh)` : `Loaded "${name}"`);
        }
        savePrefs();
      }
    };
    img.onerror = () => {
      revokeCurrentObjectUrl();
      showToast('Could not decode image file. Falling back to default.');
      loadDefaultArtwork(true);
    };
    img.src = objUrl;
  }

  function loadLocalFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('Please choose an image file (JPG, PNG, WebP).');
      return;
    }
    loadBlobAsActiveImage(file, file.name, true);
  }

  async function bootInitialImage() {
    if (state.activeImageMode === 'custom') {
      const rec = await loadCustomImageBlob();
      if (rec && rec.blob) {
        loadBlobAsActiveImage(rec.blob, rec.name || state.imageName || 'custom-image', false);
        return;
      }
      // Graceful fallback if IndexedDB entry was cleared
      state.activeImageMode = 'default';
      savePrefs();
    }
    loadDefaultArtwork(false);
  }

  // Drag-and-drop anywhere on page
  let dragDepth = 0;
  window.addEventListener('dragenter', (ev) => {
    ev.preventDefault();
    dragDepth++;
    dropVeil.hidden = false;
  });
  window.addEventListener('dragover', (ev) => ev.preventDefault());
  window.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dropVeil.hidden = true;
  });
  window.addEventListener('drop', (ev) => {
    ev.preventDefault();
    dragDepth = 0;
    dropVeil.hidden = true;
    const file = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
    if (file) loadLocalFile(file);
  });

  /* =========================================================================
   * Export PNG [S] & Record WebM Video
   * ========================================================================= */
  function exportCleanPng() {
    if (!state.imageLoaded) return;
    let outCanvas;
    if (state.style === 'color') {
      // High-res clean snapshot (at least 2x native or current viewport draw area)
      const exportW = Math.max(state.drawRect.w * state.dpr, state.natW * 2);
      const scale = exportW / state.drawRect.w;
      const exportH = Math.round(state.drawRect.h * scale);
      outCanvas = document.createElement('canvas');
      outCanvas.width = Math.round(exportW);
      outCanvas.height = exportH;
      const octx = outCanvas.getContext('2d');
      octx.drawImage(stageCanvas, 0, 0, outCanvas.width, outCanvas.height);
      const fakeRect = { x: 0, y: 0, w: outCanvas.width, h: outCanvas.height };
      drawPetals(octx, fakeRect, 0, performance.now() * 0.001);
      drawSparkles(octx, fakeRect, performance.now() * 0.001);
    } else {
      // Export clean ASCII / Dots displayCanvas (ZERO UI overlays)
      outCanvas = displayCanvas;
    }

    const link = document.createElement('a');
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    link.download = `radhakrishna-${state.style}-${stamp}.png`;
    link.href = outCanvas.toDataURL('image/png');
    link.click();
    showToast(`Exported PNG (${outCanvas.width}×${outCanvas.height})`);
  }

  function toggleWebmRecording() {
    if (state.recorder && state.recorder.state === 'recording') {
      state.recorder.stop();
      return;
    }
    if (typeof displayCanvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      showToast('WebM recording is not supported in this browser.', 4000);
      return;
    }

    const stream = displayCanvas.captureStream(60);
    const mimeCandidates = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm'
    ];
    const mimeType = mimeCandidates.find(m => MediaRecorder.isTypeSupported(m)) || '';
    try {
      state.recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 })
        : new MediaRecorder(stream);
    } catch (err) {
      showToast(`Recording error: ${err.message}`, 4000);
      return;
    }

    state.recChunks = [];
    state.recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) state.recChunks.push(ev.data);
    };
    state.recorder.onstop = () => {
      clearInterval(state.recTimerId);
      recordBtn.classList.remove('recording');
      recordLabel.textContent = 'Record WebM';
      const blob = new Blob(state.recChunks, { type: mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      a.download = `radhakrishna-${state.style}-${stamp}.webm`;
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast(`Saved WebM (${(blob.size / (1024 * 1024)).toFixed(2)} MB)`);
    };

    state.recorder.start(100);
    state.recStartTime = Date.now();
    recordBtn.classList.add('recording');
    recordLabel.textContent = 'Stop 0:00';
    state.recTimerId = setInterval(() => {
      const s = Math.floor((Date.now() - state.recStartTime) / 1000);
      const mm = Math.floor(s / 60);
      const ss = String(s % 60).padStart(2, '0');
      recordLabel.textContent = `Stop ${mm}:${ss}`;
    }, 250);
    showToast('Recording started — click Stop when ready.');
  }

  /* =========================================================================
   * Persisted View & Tuning Preferences (survives page refresh)
   * ========================================================================= */
  function savePrefs() {
    try {
      const payload = {
        style: state.calibrating && state.styleBeforeCalibrate ? state.styleBeforeCalibrate : state.style,
        activeImageMode: state.activeImageMode,
        customImageName: state.activeImageMode === 'custom' ? state.imageName : null,
        darkBoost: state.darkBoost,
        animateOnRefreshV2: state.animateOnRefresh,
        blinkSpeed: state.blinkSpeed,
        blinkInterval: state.blinkInterval,
        gazeEnabled: state.gazeEnabled,
        gazeStrength: state.gazeStrength,
        eyelidShading: state.eyelidShading,
        petalsAmount: state.petalsAmount,
        sparkleAmount: state.sparkleAmount,
        asciiGap: state.asciiGap,
        glyphSize: state.glyphSize,
        brightness: state.brightness,
        contrast: state.contrast,
        gamma: state.gamma,
        blackCutoff: state.blackCutoff,
        charsetPreset: state.charsetPreset,
        customCharset: state.customCharset,
        hintDismissed: hintBar.hidden
      };
      localStorage.setItem(PREFS_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function loadAndApplyPrefs() {
    let saved = null;
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch (_) {}

    const isFirstVisit = !saved;

    if (saved && typeof saved === 'object') {
      const numFields = [
        ['blinkSpeed', 'blinkSpeed', 0.4, 2.2, v => `${v.toFixed(2)}×`, 1],
        ['blinkInterval', 'blinkInterval', 1.5, 10, v => `${v.toFixed(1)} s`, 1],
        ['gazeStrength', 'gazeStrength', 0, 1.5, v => `${Math.round(v * 100)}%`, 100],
        ['eyelidShading', 'eyelidShading', 0, 1.5, v => `${Math.round(v * 100)}%`, 100],
        ['petalsAmount', 'petalsAmount', 0, 45, v => `${Math.round(v)}`, 1],
        ['sparkleAmount', 'sparkleAmount', 0, 1.5, v => `${Math.round(v * 100)}%`, 100],
        ['asciiGap', 'asciiGap', 0.7, 1.8, v => v.toFixed(2), 1],
        ['glyphSize', 'glyphSize', 5, 18, v => `${Math.round(v)} px`, 1],
        ['brightness', 'brightness', 0.5, 1.8, v => v.toFixed(2), 1],
        ['contrast', 'contrast', 0.5, 2.4, v => v.toFixed(2), 1],
        ['gamma', 'gamma', 0.5, 2.2, v => v.toFixed(2), 1],
        ['blackCutoff', 'blackCutoff', 0, 120, v => `${Math.round(v)}`, 1]
      ];
      for (const [key, id, lo, hi, fmt, mult] of numFields) {
        if (typeof saved[key] === 'number' && Number.isFinite(saved[key])) {
          const val = clamp(saved[key], lo, hi);
          state[key] = val;
          const el = document.getElementById(id);
          const out = document.getElementById(`${id}Val`);
          if (el) el.value = String(val * mult);
          if (out) out.textContent = fmt(val);
        }
      }
      if (saved.activeImageMode === 'custom') {
        state.activeImageMode = 'custom';
        if (typeof saved.customImageName === 'string' && saved.customImageName) {
          state.imageName = saved.customImageName;
        }
      }
      if (typeof saved.gazeEnabled === 'boolean') {
        state.gazeEnabled = saved.gazeEnabled;
        const gEl = document.getElementById('gazeEnabled');
        if (gEl) gEl.checked = saved.gazeEnabled;
      }
      if (typeof saved.animateOnRefreshV2 === 'boolean') {
        state.animateOnRefresh = saved.animateOnRefreshV2;
        const aEl = document.getElementById('animateOnRefresh');
        if (aEl) aEl.checked = saved.animateOnRefreshV2;
      } else {
        state.animateOnRefresh = true;
        const aEl = document.getElementById('animateOnRefresh');
        if (aEl) aEl.checked = true;
      }
      if (typeof saved.darkBoost === 'boolean') {
        setDarkBoost(saved.darkBoost, false);
      }
      if (typeof saved.customCharset === 'string' && saved.customCharset.length) {
        state.customCharset = saved.customCharset;
        customCharset.value = saved.customCharset;
      }
      if (typeof saved.charsetPreset === 'string') {
        const optExists = Array.from(charsetPreset.options).some(o => o.value === saved.charsetPreset);
        if (optExists) {
          state.charsetPreset = saved.charsetPreset;
          charsetPreset.value = saved.charsetPreset;
          customCharset.hidden = saved.charsetPreset !== 'custom';
          if (saved.charsetPreset !== 'custom') customCharset.value = saved.charsetPreset;
        }
      }
      if (saved.hintDismissed === true) {
        hintBar.hidden = true;
      }
    }

    // URL hash takes precedence; default on first open is Numbers/ASCII ('ascii')
    const hashStyle = (window.location.hash || '').replace(/^#/, '').toLowerCase();
    const initialStyle = VALID_STYLES.includes(hashStyle)
      ? hashStyle
      : (saved && VALID_STYLES.includes(saved.style) ? saved.style : 'ascii');

    state.pendingIntroScatter = isFirstVisit || state.animateOnRefresh;
    setStyle(initialStyle, false, false);
  }

  /* =========================================================================
   * UI Wiring & State Controls
   * ========================================================================= */
  function setStyle(styleName, autoScatter = true, persist = true) {
    if (!VALID_STYLES.includes(styleName)) styleName = 'ascii';
    state.style = styleName;
    document.body.classList.toggle('mode-ascii', styleName === 'ascii');
    document.body.classList.toggle('mode-dots', styleName === 'dots');
    document.querySelectorAll('.tb-seg[data-style]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.style === styleName);
    });
    if (persist) {
      savePrefs();
      try {
        window.history.replaceState(null, '', `#${styleName}`);
      } catch (_) {}
    }
    if (styleName !== 'color' && autoScatter) {
      particleSys.key = '';
      triggerParticleScatter();
    }
  }

  function setCalibrating(on) {
    if (on === state.calibrating) return;
    state.calibrating = on;
    document.body.classList.toggle('calibrating', on);
    calibratePanel.hidden = !on;
    document.getElementById('calibrateBtn').classList.toggle('active', on);
    if (on) {
      // Remember active display mode so closing Calibrate restores Numbers/Dots without overwriting prefs
      state.styleBeforeCalibrate = state.style;
      hintBar.hidden = true;
      state.blink.active = false;
      state.blink.leftAmount = 0;
      state.blink.rightAmount = 0;
      if (state.style !== 'color') setStyle('color', false, false);
    } else if (state.styleBeforeCalibrate) {
      const prev = state.styleBeforeCalibrate;
      state.styleBeforeCalibrate = null;
      if (prev !== state.style) setStyle(prev, false, false);
    }
  }

  function setDebug(on) {
    state.debug = on;
    document.getElementById('debugBtn').classList.toggle('active', on);
  }

  function setDarkBoost(on, persist = true) {
    state.darkBoost = on;
    document.body.classList.toggle('dark-boost', on);
    document.getElementById('darkBtn').classList.toggle('active', on);
    if (persist) savePrefs();
  }

  function setUiHidden(on) {
    state.uiHidden = on;
    document.body.classList.toggle('ui-hidden', on);
    uiHiddenBadge.hidden = !on;
  }

  function replayAction() {
    if (state.style === 'color') {
      triggerManualBlink(1.0);
    } else {
      triggerParticleScatter();
    }
  }

  // Bind toolbar buttons
  document.getElementById('loadImageBtn').addEventListener('click', () => imageFileInput.click());
  document.getElementById('resetDefaultBtn').addEventListener('click', () => loadDefaultArtwork(true));
  imageFileInput.addEventListener('change', (ev) => {
    const f = ev.target.files && ev.target.files[0];
    if (f) loadLocalFile(f);
    imageFileInput.value = '';
  });

  document.querySelectorAll('.tb-seg[data-style]').forEach(btn => {
    btn.addEventListener('click', () => setStyle(btn.dataset.style, true));
  });

  document.getElementById('replayBtn').addEventListener('click', replayAction);
  document.getElementById('calibrateBtn').addEventListener('click', () => setCalibrating(!state.calibrating));
  document.getElementById('closeCalBtn').addEventListener('click', () => setCalibrating(false));
  document.getElementById('debugBtn').addEventListener('click', () => setDebug(!state.debug));
  document.getElementById('darkBtn').addEventListener('click', () => setDarkBoost(!state.darkBoost));
  document.getElementById('tuneBtn').addEventListener('click', () => {
    const open = tunePanel.hidden;
    tunePanel.hidden = !open;
    document.getElementById('tuneBtn').classList.toggle('active', open);
  });
  document.getElementById('closeTuneBtn').addEventListener('click', () => {
    tunePanel.hidden = true;
    document.getElementById('tuneBtn').classList.remove('active');
  });
  document.getElementById('exportPngBtn').addEventListener('click', exportCleanPng);
  recordBtn.addEventListener('click', toggleWebmRecording);
  dismissHintBtn.addEventListener('click', () => { hintBar.hidden = true; savePrefs(); });
  uiHiddenBadge.addEventListener('click', () => setUiHidden(false));

  // Calibration panel controls
  document.querySelectorAll('[data-cal-tool]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.calTool = btn.dataset.calTool;
      document.querySelectorAll('[data-cal-tool]').forEach(b => b.classList.toggle('active', b === btn));
    });
  });

  const brushSizeInput = document.getElementById('brushSize');
  const brushSizeVal = document.getElementById('brushSizeVal');
  brushSizeInput.addEventListener('input', () => {
    state.brushSize = Number(brushSizeInput.value);
    brushSizeVal.textContent = `${state.brushSize} px`;
  });

  document.getElementById('clearMaskBtn').addEventListener('click', () => {
    maskCtx.clearRect(0, 0, state.natW, state.natH);
    state.maskDirty = true;
    rebuildProtectLayers();
    scheduleSaveCalibration(true);
    showToast('Protect mask cleared');
  });

  document.getElementById('restoreCrownMaskBtn').addEventListener('click', () => {
    paintDefaultProtectMask();
    scheduleSaveCalibration(true);
    showToast('Default crown & feather mask restored');
  });

  document.getElementById('calTestBlinkBtn').addEventListener('click', () => {
    // Temporarily run a blink even while calibrating so user can verify alignment directly
    triggerManualBlink(1.0);
  });

  document.getElementById('resetCalBtn').addEventListener('click', () => {
    state.calibration = state.isDefaultArtwork ? makeDefaultRadhaKrishnaCalibration() : makeGenericCalibration();
    paintDefaultProtectMask();
    rebuildAllEyeCaches();
    scheduleSaveCalibration(true);
    showToast('Alignment reset to defaults');
  });

  document.getElementById('exportCalBtn').addEventListener('click', () => {
    const payload = {
      version: 1,
      imageName: state.imageName,
      naturalWidth: state.natW,
      naturalHeight: state.natH,
      eyes: state.calibration.eyes,
      maskDataUrl: maskCanvas.toDataURL('image/png')
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.download = `calibration-${state.imageName.replace(/\.[^.]+$/, '')}.json`;
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    showToast('Calibration JSON exported');
  });

  document.getElementById('importCalBtn').addEventListener('click', () => calFileInput.click());
  calFileInput.addEventListener('change', (ev) => {
    const f = ev.target.files && ev.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!hasValidCalibrationShape(parsed)) throw new Error('Invalid calibration JSON format');
        state.calibration.eyes = parsed.eyes;
        if (parsed.maskDataUrl) {
          const img = new Image();
          img.onload = () => {
            maskCtx.clearRect(0, 0, state.natW, state.natH);
            maskCtx.drawImage(img, 0, 0, state.natW, state.natH);
            state.maskDirty = true;
            rebuildProtectLayers();
            scheduleSaveCalibration(true);
          };
          img.src = parsed.maskDataUrl;
        } else {
          scheduleSaveCalibration(true);
        }
        rebuildAllEyeCaches();
        showToast('Calibration imported');
      } catch (err) {
        showToast(`Import failed: ${err.message}`, 4000);
      }
    };
    reader.readAsText(f);
    calFileInput.value = '';
  });

  // Tune drawer sliders
  const bindSlider = (id, key, fmt, transform = Number) => {
    const input = document.getElementById(id);
    const out = document.getElementById(`${id}Val`);
    const update = (persist = true) => {
      const val = transform(input.value);
      state[key] = val;
      if (out) out.textContent = fmt(val);
      if (persist) savePrefs();
    };
    input.addEventListener('input', () => update(true));
    update(false);
  };

  bindSlider('blinkSpeed', 'blinkSpeed', v => `${v.toFixed(2)}×`);
  bindSlider('blinkInterval', 'blinkInterval', v => `${v.toFixed(1)} s`);
  bindSlider('gazeStrength', 'gazeStrength', v => `${Math.round(v * 100)}%`, v => Number(v) / 100);
  bindSlider('eyelidShading', 'eyelidShading', v => `${Math.round(v * 100)}%`, v => Number(v) / 100);
  bindSlider('petalsAmount', 'petalsAmount', v => `${Math.round(v)}`);
  bindSlider('sparkleAmount', 'sparkleAmount', v => `${Math.round(v * 100)}%`, v => Number(v) / 100);
  bindSlider('asciiGap', 'asciiGap', v => v.toFixed(2));
  bindSlider('glyphSize', 'glyphSize', v => `${Math.round(v)} px`);
  bindSlider('brightness', 'brightness', v => v.toFixed(2));
  bindSlider('contrast', 'contrast', v => v.toFixed(2));
  bindSlider('gamma', 'gamma', v => v.toFixed(2));
  bindSlider('blackCutoff', 'blackCutoff', v => `${Math.round(v)}`);

  document.getElementById('gazeEnabled').addEventListener('change', (ev) => {
    state.gazeEnabled = ev.target.checked;
    savePrefs();
  });
  document.getElementById('animateOnRefresh').addEventListener('change', (ev) => {
    state.animateOnRefresh = ev.target.checked;
    savePrefs();
  });
  document.getElementById('tuneManualBlinkBtn').addEventListener('click', () => triggerManualBlink(1.0));

  const charsetPreset = document.getElementById('charsetPreset');
  const customCharset = document.getElementById('customCharset');
  charsetPreset.addEventListener('change', () => {
    state.charsetPreset = charsetPreset.value;
    customCharset.hidden = charsetPreset.value !== 'custom';
    if (charsetPreset.value !== 'custom') customCharset.value = charsetPreset.value;
    savePrefs();
  });
  customCharset.addEventListener('input', () => {
    state.customCharset = customCharset.value || '017?';
    savePrefs();
  });

  // Mouse cursor tracking for iris gaze
  window.addEventListener('pointermove', (ev) => {
    state.pointer.screenX = ev.clientX;
    state.pointer.screenY = ev.clientY;
    state.pointer.inside = true;
    state.pointer.lastMoveTime = performance.now() * 0.001;
  });
  window.addEventListener('pointerleave', () => {
    state.pointer.inside = false;
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (ev) => {
    const tag = ev.target && ev.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;

    const key = ev.key.toLowerCase();
    if (key === 'c') setCalibrating(!state.calibrating);
    else if (key === 'd') setDebug(!state.debug);
    else if (key === 'r') replayAction();
    else if (key === 's') { ev.preventDefault(); exportCleanPng(); }
    else if (key === 'h') setUiHidden(!state.uiHidden);
    else if (key === ' ') { ev.preventDefault(); triggerManualBlink(1.0); }
    else if (key === '1') setStyle('ascii', true);
    else if (key === '2') setStyle('dots', true);
    else if (key === '3') setStyle('color', true);
    else if (key === 'escape') {
      if (state.calibrating) setCalibrating(false);
      if (!tunePanel.hidden) {
        tunePanel.hidden = true;
        document.getElementById('tuneBtn').classList.remove('active');
      }
    }
  });

  // Expose lightweight runtime interface for clean diagnostics/inspection
  window.radhaKrishnaApp = {
    getState: () => ({
      imageLoaded: state.imageLoaded,
      imageName: state.imageName,
      activeImageMode: state.activeImageMode,
      isDefaultArtwork: state.isDefaultArtwork,
      natW: state.natW,
      natH: state.natH,
      style: state.style,
      darkBoost: state.darkBoost,
      animateOnRefresh: state.animateOnRefresh,
      debug: state.debug,
      calibrating: state.calibrating,
      blinkL: state.blink.leftAmount,
      blinkR: state.blink.rightAmount,
      leftSkinRgb: state.eyeCache.left ? state.eyeCache.left.skin.rgb : null,
      rightSkinRgb: state.eyeCache.right ? state.eyeCache.right.skin.rgb : null,
      leftScleraRgb: state.eyeCache.left ? state.eyeCache.left.scleraRgb : null,
      rightScleraRgb: state.eyeCache.right ? state.eyeCache.right.scleraRgb : null,
      hasProtectMask: state.hasProtectMaskPixels,
      scattering: particleSys.scattering,
      fps: state.fps
    }),
    setForcedBlink: (val) => {
      state.blink.forcedAmount = val;
      if (val !== null) {
        state.blink.leftAmount = val;
        state.blink.rightAmount = val;
      }
    },
    setGazeOffset: (gx, gy) => {
      state.gaze.curX = gx;
      state.gaze.curY = gy;
      state.gaze.targetX = gx;
      state.gaze.targetY = gy;
      state.pointer.lastMoveTime = -999;
    },
    setStyle,
    setDebug,
    setCalibrating,
    exportCleanDataUrl: () => {
      if (state.style === 'color') {
        const c = document.createElement('canvas');
        c.width = state.natW * 2;
        c.height = state.natH * 2;
        const octx = c.getContext('2d');
        octx.drawImage(stageCanvas, 0, 0, c.width, c.height);
        return c.toDataURL('image/png');
      }
      return displayCanvas.toDataURL('image/png');
    }
  };

  /* =========================================================================
   * Boot
   * ========================================================================= */
  window.addEventListener('hashchange', () => {
    const h = (window.location.hash || '').replace(/^#/, '').toLowerCase();
    if (VALID_STYLES.includes(h) && h !== state.style) {
      setStyle(h, false, true);
    }
  });
  resizeDisplay();
  loadAndApplyPrefs();
  bootInitialImage();
  requestAnimationFrame(frame);
})();
