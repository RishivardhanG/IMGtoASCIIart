/* ============================================================================
 * eyeDetector.js — 3-Stage Hybrid Eye-Only Detector & 2-Click Smart Snap
 *   Stage 1: MediaPipe Face Landmarker (lazy-loaded on demand, permissive conf)
 *   Stage 2: Padded-Canvas MediaPipe Retry (~40% border for tight macro crops)
 *   Stage 3: Pure-JS Offline Eye-Only Pair Detector (sclera + iris + lid edges
 *            + mirror-symmetry ZNCC; NO mouth/nose/chin needed, < 120 ms!)
 *   Helper : traceEyePairFromPupils() for instant 2-Click Smart Snap
 * ============================================================================ */
(() => {
  'use strict';

  const MEDIAPIPE_BUNDLE_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';
  const MEDIAPIPE_WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
  const MEDIAPIPE_MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

  const MP_EYES = {
    left: {
      // Viewer's left eye (subject's right eye)
      outer: 33,
      inner: 133,
      upper: 159,
      lower: 145,
      contour: [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246],
      upperCurve: [161, 159, 157],
      lowerCurve: [153, 145, 144],
      irisCenter: 468,
      irisRing: [469, 470, 471, 472],
      browLower: [53, 52, 65],
      browAll: [46, 53, 52, 65, 55]
    },
    right: {
      // Viewer's right eye (subject's left eye)
      inner: 362,
      outer: 263,
      upper: 386,
      lower: 374,
      contour: [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398],
      upperCurve: [388, 386, 384],
      lowerCurve: [380, 374, 373],
      irisCenter: 473,
      irisRing: [474, 475, 476, 477],
      browLower: [295, 282, 283],
      browAll: [285, 295, 282, 283, 276]
    }
  };

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / Math.max(1e-6, e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function withTimeout(promise, ms, label) {
    return new Promise((resolve, reject) => {
      const tid = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
      promise.then(
        val => { clearTimeout(tid); resolve(val); },
        err => { clearTimeout(tid); reject(err); }
      );
    });
  }

  /* =========================================================================
   * Stages 1 & 2: Lazy-Loaded MediaPipe Face Landmarker (+ 40% Padded Retry)
   * ========================================================================= */
  let mpLandmarker = null;
  let mpLoadPromise = null;

  async function ensureMediaPipe() {
    if (mpLandmarker) return mpLandmarker;
    if (mpLoadPromise) return mpLoadPromise;

    mpLoadPromise = (async () => {
      const mod = await withTimeout(import(MEDIAPIPE_BUNDLE_URL), 10000, 'MediaPipe import');
      const { FilesetResolver, FaceLandmarker } = mod;
      if (!FilesetResolver || !FaceLandmarker) throw new Error('MediaPipe exports missing');

      const vision = await withTimeout(FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL), 12000, 'WASM init');
      const baseOpts = {
        runningMode: 'IMAGE',
        numFaces: 1,
        minFaceDetectionConfidence: 0.35,
        minFacePresenceConfidence: 0.35,
        minTrackingConfidence: 0.35
      };

      let lm;
      try {
        lm = await withTimeout(FaceLandmarker.createFromOptions(vision, {
          ...baseOpts,
          baseOptions: { modelAssetPath: MEDIAPIPE_MODEL_URL, delegate: 'GPU' }
        }), 16000, 'FaceLandmarker GPU init');
      } catch (_) {
        lm = await withTimeout(FaceLandmarker.createFromOptions(vision, {
          ...baseOpts,
          baseOptions: { modelAssetPath: MEDIAPIPE_MODEL_URL, delegate: 'CPU' }
        }), 20000, 'FaceLandmarker CPU init');
      }
      mpLandmarker = lm;
      return lm;
    })();

    try {
      return await mpLoadPromise;
    } catch (err) {
      mpLoadPromise = null; // allow retry later if user comes back online
      throw err;
    }
  }

  function extractEyeFromLandmarks(landmarks, spec, natW, natH, mapPt) {
    const pt = (idx) => {
      const lm = landmarks[idx];
      const m = mapPt ? mapPt(lm.x, lm.y) : { x: lm.x, y: lm.y };
      return { x: clamp(m.x, 0.004, 0.996), y: clamp(m.y, 0.004, 0.996) };
    };
    const outer = pt(spec.outer);
    const inner = pt(spec.inner);
    const upper = spec.upperCurve.map(pt);
    const lower = spec.lowerCurve.map(pt);
    const contour = spec.contour.map(pt);

    const ic = landmarks[spec.irisCenter] ? pt(spec.irisCenter) : {
      x: (outer.x + inner.x) * 0.5,
      y: (pt(spec.upper).y + pt(spec.lower).y) * 0.5
    };
    let rSum = 0;
    let rCnt = 0;
    const aspectY = natH / Math.max(1, natW);
    for (const ri of spec.irisRing) {
      if (!landmarks[ri]) continue;
      const rp = pt(ri);
      rSum += Math.hypot(rp.x - ic.x, (rp.y - ic.y) * aspectY);
      rCnt++;
    }
    const irisR = clamp(rCnt > 0 ? rSum / rCnt : Math.abs(inner.x - outer.x) * 0.21, 0.008, 0.14);

    // Safe skin-sample box above upper lid, clamped safely below eyebrow landmarks
    const eyeWidth = Math.max(0.02, Math.abs(inner.x - outer.x));
    const upperCenter = pt(spec.upper);
    const upperLidY = Math.min(upperCenter.y, ...upper.map(p => p.y));
    const browYs = spec.browLower.map(i => {
      if (!landmarks[i]) return upperLidY - eyeWidth * 0.55;
      const bp = pt(i);
      return bp.y;
    });
    const browLowerY = Math.max(...browYs);
    const avail = upperLidY - browLowerY;

    const sbW = clamp(eyeWidth * 0.44, 0.025, 0.16);
    const sbX = clamp(upperCenter.x - sbW * 0.5, 0.005, 0.995 - sbW);
    let sbH;
    let sbY;
    if (avail > 0.014) {
      sbH = clamp(avail * 0.44, 0.012, 0.036);
      const minY = browLowerY + Math.max(0.003, avail * 0.20);
      const maxY = upperLidY - Math.max(0.003, avail * 0.16) - sbH;
      sbY = clamp(browLowerY + (avail - sbH) * 0.56, minY, Math.max(minY, maxY));
    } else {
      sbH = 0.014;
      sbY = clamp(upperLidY - 0.024, Math.max(0.005, browLowerY + 0.002), Math.max(0.005, upperLidY - 0.018));
    }

    return {
      outer,
      upper,
      inner,
      lower,
      contour,
      iris: { x: ic.x, y: ic.y, r: irisR },
      skinBox: { x: sbX, y: sbY, w: sbW, h: sbH }
    };
  }

  function buildPaddedCanvas(srcCanvas, padFrac = 0.40) {
    const sw = srcCanvas.width;
    const sh = srcCanvas.height;
    const padX = Math.round(sw * padFrac);
    const padY = Math.round(sh * padFrac);
    const pw = sw + padX * 2;
    const ph = sh + padY * 2;

    const pc = document.createElement('canvas');
    pc.width = pw;
    pc.height = ph;
    const pctx = pc.getContext('2d');

    // Average edge border color (softly darkened) to avoid harsh sharp padding edges
    let avgR = 14, avgG = 10, avgB = 12;
    try {
      const tiny = document.createElement('canvas');
      tiny.width = 16;
      tiny.height = 16;
      const tctx = tiny.getContext('2d');
      tctx.drawImage(srcCanvas, 0, 0, 16, 16);
      const d = tctx.getImageData(0, 0, 16, 16).data;
      let sr = 0, sg = 0, sb = 0, cnt = 0;
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          if (y === 0 || y === 15 || x === 0 || x === 15) {
            const idx = (y * 16 + x) * 4;
            sr += d[idx]; sg += d[idx + 1]; sb += d[idx + 2]; cnt++;
          }
        }
      }
      if (cnt > 0) {
        avgR = Math.round((sr / cnt) * 0.55);
        avgG = Math.round((sg / cnt) * 0.55);
        avgB = Math.round((sb / cnt) * 0.55);
      }
    } catch (_) {}

    pctx.fillStyle = `rgb(${avgR},${avgG},${avgB})`;
    pctx.fillRect(0, 0, pw, ph);
    pctx.drawImage(srcCanvas, padX, padY, sw, sh);

    return {
      canvas: pc,
      mapBack: (mx, my) => ({
        x: (mx * pw - padX) / sw,
        y: (my * ph - padY) / sh
      })
    };
  }

  /* =========================================================================
   * Stage 3 Core Analysis Buffer & Integral Images (Pure JS, ~360 px wide)
   * ========================================================================= */
  function buildAnalysis(srcCanvas, maxW = 360) {
    const natW = srcCanvas.width;
    const natH = srcCanvas.height;
    const scale = Math.min(1, maxW / Math.max(1, natW));
    const W = Math.max(64, Math.round(natW * scale));
    const H = Math.max(40, Math.round(natH * scale));

    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(srcCanvas, 0, 0, W, H);
    const data = ctx.getImageData(0, 0, W, H).data;

    const N = W * H;
    const lum = new Float32Array(N);
    const sat = new Float32Array(N);
    const rArr = new Float32Array(N);
    const gArr = new Float32Array(N);
    const bArr = new Float32Array(N);

    for (let i = 0; i < N; i++) {
      const p = i * 4;
      const r = data[p], g = data[p + 1], b = data[p + 2];
      rArr[i] = r; gArr[i] = g; bArr[i] = b;
      lum[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
      const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
      sat[i] = mx > 4 ? (mx - mn) / mx : 0;
    }

    const stride = W + 1;
    function makeIntegral(arr) {
      const satInt = new Float64Array((W + 1) * (H + 1));
      for (let y = 0; y < H; y++) {
        let rowSum = 0;
        const rOff = y * W;
        const iOff = (y + 1) * stride;
        const pOff = y * stride;
        for (let x = 0; x < W; x++) {
          rowSum += arr[rOff + x];
          satInt[iOff + x + 1] = satInt[pOff + x + 1] + rowSum;
        }
      }
      return satInt;
    }

    function rectMean(ii, x0, y0, x1, y1) {
      const ax0 = clamp(Math.floor(x0), 0, W - 1);
      const ay0 = clamp(Math.floor(y0), 0, H - 1);
      const ax1 = clamp(Math.ceil(x1), ax0 + 1, W);
      const ay1 = clamp(Math.ceil(y1), ay0 + 1, H);
      const sum = ii[ay1 * stride + ax1] - ii[ay0 * stride + ax1] - ii[ay1 * stride + ax0] + ii[ay0 * stride + ax0];
      return sum / ((ax1 - ax0) * (ay1 - ay0));
    }

    const iiLum = makeIntegral(lum);
    const iiSat = makeIntegral(sat);

    // Feature maps: Sobel horizontal lid edges, sclera probability, dark iris/pupil core
    const hEdge = new Float32Array(N);
    const gySigned = new Float32Array(N);
    const gxAbs = new Float32Array(N);
    const sclera = new Float32Array(N);
    const darkCore = new Float32Array(N);
    const locRad = Math.max(10, Math.round(W * 0.065));

    for (let y = 0; y < H; y++) {
      const yUp = y > 0 ? y - 1 : 0;
      const yDn = y < H - 1 ? y + 1 : H - 1;
      for (let x = 0; x < W; x++) {
        const xLt = x > 0 ? x - 1 : 0;
        const xRt = x < W - 1 ? x + 1 : W - 1;
        const i = y * W + x;

        const tl = lum[yUp * W + xLt], tc = lum[yUp * W + x], tr = lum[yUp * W + xRt];
        const ml = lum[y * W + xLt],                         mr = lum[y * W + xRt];
        const bl = lum[yDn * W + xLt], bc = lum[yDn * W + x], br = lum[yDn * W + xRt];

        const gy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);
        const gx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
        gySigned[i] = gy;
        const agx = Math.abs(gx);
        const agy = Math.abs(gy);
        gxAbs[i] = agx;
        // Emphasize horizontal eyelid/lash edges over pure vertical strokes
        const orientBoost = agy >= agx * 0.55 ? 1.0 : 0.45;
        hEdge[i] = clamp(agy / 165, 0, 1) * orientBoost;

        const locL = rectMean(iiLum, x - locRad, y - locRad * 0.65, x + locRad, y + locRad * 0.65);
        const locS = rectMean(iiSat, x - locRad, y - locRad * 0.65, x + locRad, y + locRad * 0.65);

        // Sclera: bright AND clearly lower saturation than warm skin/flowers/crown
        const brightScore = smoothstep(95, 178, lum[i]);
        const absLowSat = 1 - smoothstep(0.08, 0.29, sat[i]);
        const relLowSat = clamp((locS - sat[i]) / 0.16, 0, 1);
        const lowSat = clamp(absLowSat * 0.65 + relLowSat * 0.45, 0, 1);
        const localBright = 0.35 + 0.65 * smoothstep(-10, 34, lum[i] - locL);
        sclera[i] = brightScore * lowSat * localBright;

        // Dark core (iris/pupil): darker than immediate upper/lower/side neighborhood
        const localDip = clamp((locL - lum[i] + 8) / 85, 0, 1);
        const absDark = clamp(1 - lum[i] / 168, 0, 1);
        darkCore[i] = absDark * (0.45 + 0.55 * localDip);
      }
    }

    const iiSclera = makeIntegral(sclera);
    const iiHEdge = makeIntegral(hEdge);
    const iiDark = makeIntegral(darkCore);

    return { W, H, natW, natH, lum, sat, rArr, gArr, bArr, gySigned, gxAbs, hEdge, sclera, darkCore, iiLum, iiSat, iiSclera, iiHEdge, iiDark, rectMean };
  }

  /* =========================================================================
   * Stage 3 Candidate Scoring & Symmetric Mirror Cross-Correlation
   * ========================================================================= */
  function samplePatchZNCC(an, L, R) {
    const pw = 24;
    const ph = 12;
    const ir = 0.5 * (L.ir + R.ir);
    const patchL = new Float32Array(pw * ph);
    const patchR = new Float32Array(pw * ph);
    const { W, H, lum, hEdge } = an;

    let sumL = 0, sumR = 0;
    for (let y = 0; y < ph; y++) {
      const fy = ((y + 0.5) / ph - 0.5) * 2.15;
      for (let x = 0; x < pw; x++) {
        const fx = ((x + 0.5) / pw - 0.5) * 4.2;
        // Horizontally flip L so outer-to-inner orientation matches R!
        const lx = clamp(Math.round(L.cx - fx * L.ir), 0, W - 1);
        const ly = clamp(Math.round(L.cy + fy * L.ir), 0, H - 1);
        const rx = clamp(Math.round(R.cx + fx * R.ir), 0, W - 1);
        const ry = clamp(Math.round(R.cy + fy * R.ir), 0, H - 1);

        const li = ly * W + lx;
        const ri = ry * W + rx;
        // Combine luminance structure + horizontal eyelid edges for robust symmetry matching
        const vL = lum[li] / 255 + hEdge[li] * 0.55;
        const vR = lum[ri] / 255 + hEdge[ri] * 0.55;
        const idx = y * pw + x;
        patchL[idx] = vL;
        patchR[idx] = vR;
        sumL += vL;
        sumR += vR;
      }
    }
    const meanL = sumL / (pw * ph);
    const meanR = sumR / (pw * ph);
    let num = 0, dL = 0, dR = 0;
    for (let i = 0; i < pw * ph; i++) {
      const a = patchL[i] - meanL;
      const b = patchR[i] - meanR;
      num += a * b;
      dL += a * a;
      dR += b * b;
    }
    const denom = Math.sqrt(dL * dR);
    return denom > 1e-6 ? num / denom : 0;
    void ir;
  }

  function detectEyePairPureJS(srcCanvas) {
    const an = buildAnalysis(srcCanvas, 360);
    const { W, H, iiLum, iiSat, iiSclera, iiHEdge, iiDark, rectMean } = an;

    // Candidate iris radii covering eye widths ~12% to ~38% of image width
    // (eyeW ~ 4.15 * ir => ir ~ 0.029 * W .. 0.091 * W)
    const minIr = Math.max(7, Math.round(W * 0.029));
    const maxIr = Math.max(minIr + 4, Math.round(Math.min(W * 0.092, H * 0.22)));
    const radii = [];
    for (let r = minIr; r <= maxIr; r = Math.round(r * 1.24) + (r < 12 ? 1 : 0)) {
      radii.push(r);
      if (radii.length >= 6) break;
    }
    if (!radii.length) return null;

    const rawCandidates = [];
    const stepX = Math.max(3, Math.round(W / 92));
    const stepY = Math.max(3, Math.round(H / 64));

    for (const ir of radii) {
      const marginX = Math.max(Math.round(W * 0.06), Math.round(ir * 1.8));
      const marginYTop = Math.max(Math.round(H * 0.05), Math.round(ir * 0.85));
      const marginYBot = Math.max(Math.round(H * 0.06), Math.round(ir * 0.85));

      for (let cy = marginYTop; cy <= H - marginYBot; cy += stepY) {
        const yNorm = cy / H;
        // Gently prioritize upper ~70% of full paintings (eye-only crops still work across full height!)
        const heightWeight = yNorm <= 0.72 ? 1.0 : lerp(1.0, 0.58, clamp((yNorm - 0.72) / 0.24, 0, 1));

        for (let cx = marginX; cx <= W - marginX; cx += stepX) {
          const xNorm = cx / W;
          // Border penalty avoids grabbing decorative corner flowers/pearls/frames
          const distEdgeX = Math.min(xNorm, 1 - xNorm);
          const distEdgeY = Math.min(yNorm, 1 - yNorm);
          const borderPenalty =
            (distEdgeX < 0.09 ? (0.09 - distEdgeX) * 6.5 : 0) +
            (distEdgeY < 0.06 ? (0.06 - distEdgeY) * 5.0 : 0);

          // 1. Center iris/pupil core
          const irisLum = rectMean(iiLum, cx - ir * 0.62, cy - ir * 0.62, cx + ir * 0.62, cy + ir * 0.62);
          const irisDark = rectMean(iiDark, cx - ir * 0.55, cy - ir * 0.55, cx + ir * 0.55, cy + ir * 0.55);
          const irisSat = rectMean(iiSat, cx - ir * 0.55, cy - ir * 0.55, cx + ir * 0.55, cy + ir * 0.55);
          // Reject super-bright empty patches (forehead/white background)
          if (irisLum > 170) continue;

          // 2. Left & right sclera flanks (CRITICAL bright -> dark -> bright signature!)
          const flL_x0 = cx - ir * 1.95, flL_x1 = cx - ir * 0.88;
          const flR_x0 = cx + ir * 0.88, flR_x1 = cx + ir * 1.95;
          const fl_y0 = cy - ir * 0.42, fl_y1 = cy + ir * 0.56;

          const flLumL = rectMean(iiLum, flL_x0, fl_y0, flL_x1, fl_y1);
          const flLumR = rectMean(iiLum, flR_x0, fl_y0, flR_x1, fl_y1);
          const flSclL = rectMean(iiSclera, flL_x0, fl_y0, flL_x1, fl_y1);
          const flSclR = rectMean(iiSclera, flR_x0, fl_y0, flR_x1, fl_y1);
          const flSatL = rectMean(iiSat, flL_x0, fl_y0, flL_x1, fl_y1);
          const flSatR = rectMean(iiSat, flR_x0, fl_y0, flR_x1, fl_y1);

          const cL = flLumL - irisLum;
          const cR = flLumR - irisLum;
          // Both flanks must be visibly brighter than the iris core (kills flowers, beads, bindi, solid hair!)
          if (Math.min(cL, cR) < 12) continue;

          // Low saturation on sclera flanks strongly rejects warm peach skin flanking heads, pink flowers & bindi!
          const flankLowSat = (1 - smoothstep(0.13, 0.33, Math.max(flSatL, flSatR))) * 0.62 +
                              (1 - smoothstep(0.11, 0.29, 0.5 * (flSatL + flSatR))) * 0.38;
          if (flankLowSat < 0.22 && Math.min(flSclL, flSclR) < 0.12) continue;

          const irisContrast =
            clamp((Math.min(cL, cR) - 10) / 82, 0, 1) * 0.62 +
            clamp(((cL + cR) * 0.5 - 16) / 92, 0, 1) * 0.38;

          const scleraPresence =
            clamp(Math.min(flSclL, flSclR) * 2.2, 0, 1) * 0.58 +
            clamp((flSclL + flSclR) * 1.15, 0, 1) * 0.27 +
            flankLowSat * 0.15;

          // 3. Horizontal eyelid & eyelash edges directly above & below the iris
          const upEdge = rectMean(iiHEdge, cx - ir * 1.45, cy - ir * 1.25, cx + ir * 1.45, cy - ir * 0.48);
          const loEdge = rectMean(iiHEdge, cx - ir * 1.25, cy + ir * 0.48, cx + ir * 1.25, cy + ir * 1.15);
          const lidEdges = clamp(upEdge * 1.65 + loEdge * 1.25, 0, 1);

          // 4. Reject pure vertical hair stripes or solid dark blocks
          const flankBalance = clamp(1 - Math.abs(flLumL - flLumR) / 95, 0, 1);
          const coreBonus = irisDark * 0.26 + (irisSat > 0.18 && irisLum < 145 ? 0.10 : 0);

          const rawScore = (
            irisContrast * 1.30 +
            scleraPresence * 1.75 +
            lidEdges * 0.95 +
            flankLowSat * 0.55 +
            flankBalance * 0.25 +
            coreBonus
          ) * heightWeight - borderPenalty;

          if (rawScore < 0.72) continue;

          rawCandidates.push({
            cx, cy, ir,
            eyeW: ir * 4.2,
            eyeH: ir * 2.0,
            score: rawScore,
            irisContrast,
            scleraPresence,
            lidEdges,
            flankLowSat
          });
        }
      }
    }

    if (!rawCandidates.length) return { found: false, reason: 'no_candidates', confidence: 0, analysis: an };

    // Non-Maximum Suppression to keep top 14 distinct eye candidates
    rawCandidates.sort((a, b) => b.score - a.score);
    const kept = [];
    for (const cand of rawCandidates) {
      let overlaps = false;
      for (const k of kept) {
        const minR = Math.min(cand.ir, k.ir);
        if (Math.hypot(cand.cx - k.cx, cand.cy - k.cy) < minR * 2.4) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) {
        kept.push(cand);
        if (kept.length >= 14) break;
      }
    }

    // Pair matching with horizontal alignment, size symmetry, realistic gap & mirror-symmetry ZNCC
    let bestPair = null;
    for (let i = 0; i < kept.length; i++) {
      for (let j = 0; j < kept.length; j++) {
        if (i === j) continue;
        const L = kept[i];
        const R = kept[j];
        if (L.cx >= R.cx) continue;

        const dx = R.cx - L.cx;
        const dy = Math.abs(R.cy - L.cy);
        const tiltDeg = Math.atan2(dy, dx) * (180 / Math.PI);
        if (tiltDeg > 20) continue;

        const scaleRatio = Math.min(L.ir, R.ir) / Math.max(L.ir, R.ir);
        if (scaleRatio < 0.65) continue;

        const avgEyeW = 0.5 * (L.eyeW + R.eyeW);
        const innerGap = dx - avgEyeW;
        // Realistic horizontal gap between inner corners (0.20x..2.35x eye width; tight macro crops allowed down to 0.16x)
        if (innerGap < avgEyeW * 0.16 || innerGap > avgEyeW * 2.35) continue;

        const mirrorCorr = samplePatchZNCC(an, L, R);
        if (mirrorCorr < 0.12) continue;

        // Slight bonus for pair centered reasonably across the image frame
        const pairMidX = 0.5 * (L.cx + R.cx) / W;
        const centerBonus = (1 - Math.abs(pairMidX - 0.5) * 1.4) * 0.22;

        const pairScore =
          0.5 * (L.score + R.score) +
          1.45 * clamp(mirrorCorr, 0, 1) +
          0.45 * scaleRatio +
          0.35 * (1 - tiltDeg / 22) +
          centerBonus;

        if (!bestPair || pairScore > bestPair.pairScore) {
          bestPair = { L, R, pairScore, mirrorCorr, tiltDeg, scaleRatio, innerGapRatio: innerGap / avgEyeW };
        }
      }
    }

    if (!bestPair) {
      return { found: false, reason: 'no_pair', confidence: 0, candidates: kept, analysis: an };
    }

    const confidence = clamp((bestPair.pairScore - 1.35) / 2.2, 0, 1);
    if (confidence < 0.28) {
      return { found: false, reason: 'low_confidence', confidence, bestPair, candidates: kept, analysis: an };
    }

    const traced = traceEyesInternal(
      an,
      { x: bestPair.L.cx / W, y: bestPair.L.cy / H, rHint: bestPair.L.ir / W },
      { x: bestPair.R.cx / W, y: bestPair.R.cy / H, rHint: bestPair.R.ir / W }
    );

    return {
      found: true,
      stage: 3,
      method: 'eye-only',
      confidence,
      mirrorCorr: bestPair.mirrorCorr,
      tiltDeg: bestPair.tiltDeg,
      boxes: {
        left: {
          x: (bestPair.L.cx - bestPair.L.eyeW * 0.52) / W,
          y: (bestPair.L.cy - bestPair.L.eyeH * 0.56) / H,
          w: (bestPair.L.eyeW * 1.04) / W,
          h: (bestPair.L.eyeH * 1.12) / H
        },
        right: {
          x: (bestPair.R.cx - bestPair.R.eyeW * 0.52) / W,
          y: (bestPair.R.cy - bestPair.R.eyeH * 0.56) / H,
          w: (bestPair.R.eyeW * 1.04) / W,
          h: (bestPair.R.eyeH * 1.12) / H
        }
      },
      candidates: kept.slice(0, 6).map(c => ({ cx: c.cx / W, cy: c.cy / H, ir: c.ir / W, score: c.score })),
      eyes: traced
    };
  }

  /* =========================================================================
   * Step 4: Auto-Trace Exact Eye Contour, Iris Radius & Safe Skin-Sample Box
   *   Shared between Stage 3 Eye-Only Detector AND 2-Click Smart Snap!
   * ========================================================================= */
  function traceSingleEye(an, side, pupilNormX, pupilNormY, hintRadiusNorm) {
    const { W, H, lum, sat, gySigned, gxAbs, sclera } = an;
    const isLeft = side === 'left';

    const px0 = clamp(pupilNormX * W, 8, W - 9);
    const py0 = clamp(pupilNormY * H, 8, H - 9);
    let ir = clamp(hintRadiusNorm * W, 6, Math.min(W * 0.095, H * 0.24));

    // 1. Refine exact pupil/iris center inside a small local search around the hint
    //    Use Gaussian-smoothed darkness around pupil (ignores sharp tiny specular catchlight dot!)
    const searchR = Math.max(3, Math.round(ir * 0.40));
    let bestCx = px0, bestCy = py0, bestCore = -1e9;
    for (let dy = -searchR; dy <= searchR; dy++) {
      const y = clamp(Math.round(py0 + dy), 3, H - 4);
      for (let dx = -searchR; dx <= searchR; dx++) {
        const x = clamp(Math.round(px0 + dx), 3, W - 4);
        let lSum = 0;
        let cnt = 0;
        for (let oy = -2; oy <= 2; oy++) {
          for (let ox = -2; ox <= 2; ox++) {
            lSum += lum[(y + oy) * W + (x + ox)];
            cnt++;
          }
        }
        const avgL = lSum / cnt;
        const distPen = Math.hypot(dx, dy) * 2.0;
        const val = -avgL - distPen;
        if (val > bestCore) {
          bestCore = val;
          bestCx = x;
          bestCy = y;
        }
      }
    }

    // 2. Refine iris radius from horizontal sclera edge transition left & right of iris center
    const findIrisEdgeX = (dir) => {
      const rLo = Math.max(4, Math.round(ir * 0.58));
      const rHi = Math.max(rLo + 3, Math.round(ir * 1.42));
      let bestX = rLo;
      let bestScore = -1e9;
      for (let r = rLo; r <= rHi; r++) {
        const x = Math.round(bestCx + dir * r);
        if (x < 2 || x >= W - 2) break;
        let gradSum = 0;
        let sclOut = 0;
        let darkIn = 0;
        for (let oy = -2; oy <= 2; oy++) {
          const y = clamp(Math.round(bestCy + oy), 1, H - 2);
          const xiIn = clamp(x - dir * 2, 0, W - 1);
          const xiOut = clamp(x + dir * 2, 0, W - 1);
          gradSum += (lum[y * W + xiOut] - lum[y * W + xiIn]) + gxAbs[y * W + x] * 0.15;
          sclOut += sclera[y * W + xiOut];
          darkIn += (1 - lum[y * W + xiIn] / 255);
        }
        const sc = gradSum * 0.25 + sclOut * 30 + darkIn * 14 - Math.abs(r - ir) * 1.8;
        if (sc > bestScore) {
          bestScore = sc;
          bestX = r;
        }
      }
      return bestX;
    };
    const rLeft = findIrisEdgeX(-1);
    const rRight = findIrisEdgeX(+1);
    const refinedIr = clamp(0.5 * (rLeft + rRight), Math.max(6, ir * 0.72), Math.min(W * 0.09, ir * 1.32));
    // Re-center gently horizontally between left/right limbus edges
    bestCx = clamp(bestCx + (rRight - rLeft) * 0.25, refinedIr, W - refinedIr - 1);
    ir = refinedIr;

    // 3. Walk outward along eye midline to locate outer & inner corners where bright sclera ends
    const walkCorner = (dir) => {
      const isOuter = (isLeft && dir < 0) || (!isLeft && dir > 0);
      const startOff = Math.round(ir * 1.15);
      const maxOff = Math.min(Math.round(ir * (isOuter ? 2.48 : 2.18)), dir < 0 ? bestCx - 2 : (W - 3) - bestCx);
      const minOff = Math.round(ir * 1.72);
      let cornerX = clamp(bestCx + dir * ir * (isOuter ? 2.15 : 1.98), 2, W - 3);
      let lowSclStreak = 0;
      let sawBrightSclera = false;

      for (let off = startOff; off <= maxOff; off++) {
        const x = Math.round(bestCx + dir * off);
        let maxS = 0, avgL = 0, minLCol = 255;
        for (let oy = -2; oy <= 4; oy++) {
          const y = clamp(Math.round(bestCy + oy + ir * 0.14), 1, H - 2);
          const i = y * W + x;
          if (sclera[i] > maxS) maxS = sclera[i];
          avgL += lum[i];
          if (lum[i] < minLCol) minLCol = lum[i];
        }
        avgL /= 7;
        if (maxS > 0.20) sawBrightSclera = true;
        if (off >= minOff && (sawBrightSclera || off >= Math.round(ir * 1.92))) {
          if (maxS < 0.13 || (avgL < 95 && minLCol < 60)) {
            lowSclStreak++;
            if (lowSclStreak >= 2) {
              cornerX = x - dir;
              break;
            }
          } else {
            lowSclStreak = 0;
          }
        }
      }

      // Vertical corner refinement: pull toward darkest lash-meeting pixel near cornerX
      let bestY = bestCy + ir * (isOuter ? 0.18 : 0.34);
      let minL = 1e9;
      for (let oy = Math.round(-ir * 0.22); oy <= Math.round(ir * 0.68); oy++) {
        const y = clamp(Math.round(bestCy + oy), 1, H - 2);
        const l = lum[y * W + Math.round(cornerX)];
        const scoreL = l + Math.abs(oy - ir * (isOuter ? 0.18 : 0.36)) * 2.5;
        if (scoreL < minL) {
          minL = scoreL;
          bestY = y;
        }
      }
      return { x: cornerX, y: bestY };
    };

    const leftCorner = walkCorner(-1);
    const rightCorner = walkCorner(+1);
    // Keep outer/inner convention matching app.js!
    const outerPt = isLeft ? leftCorner : rightCorner;
    const innerPt = isLeft ? rightCorner : leftCorner;

    // 4. Trace 3 upper & 3 lower eyelid curve points OUTSIDE the iris catchlight!
    const findUpperY = (sx, baseY, arch) => {
      const targetY = baseY - ir * (0.58 + 0.56 * arch);
      const yMin = clamp(Math.round(bestCy - ir * 1.38), 2, H - 3);
      // Stay cleanly above specular catchlight zone near eye center!
      const minClear = arch > 0.85 ? ir * 0.66 : ir * 0.42;
      const yMax = clamp(Math.round(bestCy - minClear), yMin + 1, H - 2);
      let bestY = clamp(Math.round(targetY), yMin, yMax);
      let bestScore = -1e9;
      const xi = clamp(Math.round(sx), 1, W - 2);
      for (let y = yMin; y <= yMax; y++) {
        const i = y * W + xi;
        const darkAbove = lum[clamp(y - 1, 0, H - 1) * W + xi];
        const brightBelow = lum[clamp(y + 2, 0, H - 1) * W + xi];
        const edge = Math.max(0, gySigned[i]) / 160 + clamp((brightBelow - darkAbove) / 135, 0, 1) * 0.85 + (darkAbove < 78 ? 0.85 : 0);
        const prior = -Math.abs(y - targetY) / Math.max(4, ir * 1.35);
        if (edge + prior * 0.55 > bestScore) {
          bestScore = edge + prior * 0.55;
          bestY = y;
        }
      }
      return bestY;
    };

    const findLowerY = (sx, baseY, arch) => {
      const targetY = baseY + ir * (0.48 + 0.52 * arch);
      const minClear = arch > 0.85 ? ir * 0.68 : ir * 0.36;
      const yMin = clamp(Math.round(bestCy + minClear), 2, H - 3);
      const yMax = clamp(Math.round(bestCy + ir * 1.48), yMin + 1, H - 2);
      let bestY = clamp(Math.round(targetY), yMin, yMax);
      let bestScore = -1e9;
      const xi = clamp(Math.round(sx), 1, W - 2);
      for (let y = yMin; y <= yMax; y++) {
        const i = y * W + xi;
        const brightAbove = lum[clamp(y - 2, 0, H - 1) * W + xi];
        const darkBelow = lum[clamp(y + 1, 0, H - 1) * W + xi];
        const edge = Math.max(0, -gySigned[i]) / 160 + clamp((brightAbove - darkBelow) / 125, 0, 1) * 0.90;
        const prior = -Math.abs(y - targetY) / Math.max(4, ir * 1.35);
        if (edge + prior * 0.55 > bestScore) {
          bestScore = edge + prior * 0.55;
          bestY = y;
        }
      }
      return bestY;
    };

    const fracs = [0.24, 0.50, 0.76];
    const upperYs = [];
    const lowerYs = [];
    const xs = [];
    for (const f of fracs) {
      const x = lerp(outerPt.x, innerPt.x, f);
      const midY = lerp(outerPt.y, innerPt.y, f);
      const arch = Math.sin(Math.PI * f);
      xs.push(x);
      upperYs.push(clamp(findUpperY(x, midY, arch), midY - ir * (0.48 + 0.86 * arch), midY - ir * 0.22));
      lowerYs.push(clamp(findLowerY(x, midY, arch), midY + ir * 0.16, midY + ir * (0.48 + 0.76 * arch)));
    }
    // Enforce smooth convex almond shape so neither curve dips inward on specular highlights
    const uMidCap = Math.min(upperYs[0], upperYs[2]) + ir * 0.08;
    if (upperYs[1] > uMidCap) upperYs[1] = uMidCap;
    const lMidFloor = Math.max(lowerYs[0], lowerYs[2]) - ir * 0.08;
    if (lowerYs[1] < lMidFloor) lowerYs[1] = lMidFloor;

    const upperPts = fracs.map((_, k) => ({ x: clamp(xs[k] / W, 0.005, 0.995), y: clamp(upperYs[k] / H, 0.005, 0.995) }));
    const lowerPts = fracs.map((_, k) => ({ x: clamp(xs[k] / W, 0.005, 0.995), y: clamp(lowerYs[k] / H, 0.005, 0.995) }));
    lowerPts.reverse();

    // 5. Auto-locate lowest-variance smooth skin-sample box above upper lid, stopping below eyebrow band!
    const topLidMidY = Math.min(upperPts[1].y * H, ...upperPts.map(p => p.y * H));
    const eyeSpanW = Math.abs(innerPt.x - outerPt.x);
    const sbW = clamp(eyeSpanW * 0.36, 12, W * 0.14);
    const sbH = clamp(ir * 0.42, 6, Math.max(8, H * 0.036));

    // Detect dark eyebrow band by scanning upward above the upper lid center
    const browScanStart = Math.round(topLidMidY - Math.max(6, ir * 0.55));
    const browScanEnd = Math.max(2, Math.round(topLidMidY - ir * 2.15));
    let browY = Math.max(2, topLidMidY - ir * 1.45);
    let maxSkinRowLum = 0;
    for (let y = browScanStart; y >= browScanEnd; y--) {
      let rowSum = 0, cnt = 0;
      for (let x = Math.round(bestCx - eyeSpanW * 0.22); x <= Math.round(bestCx + eyeSpanW * 0.22); x += 2) {
        const cx = clamp(x, 0, W - 1);
        rowSum += lum[y * W + cx];
        cnt++;
      }
      const rLum = rowSum / Math.max(1, cnt);
      if (rLum > maxSkinRowLum) maxSkinRowLum = rLum;
      else if (maxSkinRowLum > 95 && rLum < maxSkinRowLum * 0.66) {
        browY = y;
        break;
      }
    }

    // Score candidate smooth boxes between browY+pad and topLidMidY-pad
    const bandTop = clamp(browY + 4, 2, Math.max(2, topLidMidY - sbH - 4));
    const bandBot = clamp(topLidMidY - Math.max(5, ir * 0.38) - sbH, bandTop, H - sbH - 2);
    let bestBox = {
      x: clamp(bestCx - sbW * 0.5, 2, W - sbW - 2),
      y: clamp(lerp(bandTop, bandBot, 0.55), 2, H - sbH - 2),
      w: sbW,
      h: sbH
    };
    let bestPatchCost = 1e9;
    const xStart = clamp(Math.round(bestCx - eyeSpanW * 0.28), 2, Math.max(2, W - sbW - 2));
    const xEnd = clamp(Math.round(bestCx + eyeSpanW * 0.28 - sbW), xStart, W - sbW - 2);

    for (let by = Math.round(bandTop); by <= Math.round(bandBot); by += 2) {
      for (let bx = xStart; bx <= xEnd; bx += 3) {
        let sumL = 0, sumL2 = 0, minL = 255, cnt = 0;
        for (let y = by; y < Math.min(H, by + Math.round(sbH)); y++) {
          for (let x = bx; x < Math.min(W, bx + Math.round(sbW)); x++) {
            const v = lum[y * W + x];
            sumL += v;
            sumL2 += v * v;
            if (v < minL) minL = v;
            cnt++;
          }
        }
        if (!cnt) continue;
        const meanL = sumL / cnt;
        const stdL = Math.sqrt(Math.max(0, sumL2 / cnt - meanL * meanL));
        // Reject dark eyebrow hairs / lashes / extreme dark spots
        const darkPen = meanL < 95 ? (95 - meanL) * 1.4 : 0;
        const hairPen = minL < 60 ? (60 - minL) * 0.7 : 0;
        const cost = stdL * 1.8 + darkPen + hairPen;
        if (cost < bestPatchCost) {
          bestPatchCost = cost;
          bestBox = { x: bx, y: by, w: sbW, h: sbH };
        }
      }
    }

    return {
      outer: { x: clamp(outerPt.x / W, 0.005, 0.995), y: clamp(outerPt.y / H, 0.005, 0.995) },
      upper: upperPts,
      inner: { x: clamp(innerPt.x / W, 0.005, 0.995), y: clamp(innerPt.y / H, 0.005, 0.995) },
      lower: lowerPts,
      iris: {
        x: clamp(bestCx / W, 0.005, 0.995),
        y: clamp(bestCy / H, 0.005, 0.995),
        r: clamp(ir / W, 0.012, 0.12)
      },
      skinBox: {
        x: clamp(bestBox.x / W, 0.005, 0.995 - bestBox.w / W),
        y: clamp(bestBox.y / H, 0.005, 0.995 - bestBox.h / H),
        w: clamp(bestBox.w / W, 0.025, 0.22),
        h: clamp(bestBox.h / H, 0.012, 0.08)
      }
    };
  }

  function traceEyesInternal(an, leftHint, rightHint) {
    return {
      left: traceSingleEye(an, 'left', leftHint.x, leftHint.y, leftHint.rHint),
      right: traceSingleEye(an, 'right', rightHint.x, rightHint.y, rightHint.rHint)
    };
  }

  /* =========================================================================
   * Public API
   * ========================================================================= */
  async function detectEyesHybrid(srcCanvas, options = {}) {
    const t0 = performance.now();
    const natW = srcCanvas.width;
    const natH = srcCanvas.height;
    const skipMediaPipe = Boolean(options.skipMediaPipe);
    let mpError = null;

    // Stage 1: MediaPipe Face Landmarker (permissive confidence for partial faces)
    if (!skipMediaPipe) {
      try {
        const landmarker = await ensureMediaPipe();
        const r1 = landmarker.detect(srcCanvas);
        if (r1 && Array.isArray(r1.faceLandmarks) && r1.faceLandmarks.length > 0 && r1.faceLandmarks[0].length >= 468) {
          const lm = r1.faceLandmarks[0];
          const eyes = {
            left: extractEyeFromLandmarks(lm, MP_EYES.left, natW, natH, null),
            right: extractEyeFromLandmarks(lm, MP_EYES.right, natW, natH, null)
          };
          return {
            ok: true,
            stage: 1,
            method: 'mediapipe',
            confidence: 0.95,
            elapsedMs: +(performance.now() - t0).toFixed(1),
            eyes
          };
        }

        // Stage 2: Padded-Canvas MediaPipe Retry (~40% edge-color padding for tight macro crops!)
        const padded = buildPaddedCanvas(srcCanvas, 0.40);
        const r2 = landmarker.detect(padded.canvas);
        if (r2 && Array.isArray(r2.faceLandmarks) && r2.faceLandmarks.length > 0 && r2.faceLandmarks[0].length >= 468) {
          const lm = r2.faceLandmarks[0];
          const eyes = {
            left: extractEyeFromLandmarks(lm, MP_EYES.left, natW, natH, padded.mapBack),
            right: extractEyeFromLandmarks(lm, MP_EYES.right, natW, natH, padded.mapBack)
          };
          // Ensure mapped eye centers remain reasonably inside original frame
          if (eyes.left.iris.x > 0.02 && eyes.left.iris.x < 0.98 && eyes.right.iris.x > 0.02 && eyes.right.iris.x < 0.98) {
            return {
              ok: true,
              stage: 2,
              method: 'mediapipe-padded',
              confidence: 0.88,
              elapsedMs: +(performance.now() - t0).toFixed(1),
              eyes
            };
          }
        }
      } catch (err) {
        // Offline / CDN blocked / WebGL error -> seamlessly fall straight into Stage 3 offline detector!
        mpError = String(err && err.message || err);
      }
    }

    // Stage 3: Dedicated Pure-JS Offline Eye-Only Pair Detector (NO mouth/nose/chin needed!)
    const t3 = performance.now();
    const s3 = detectEyePairPureJS(srcCanvas);
    const s3Ms = +(performance.now() - t3).toFixed(1);
    if (s3 && s3.found) {
      return {
        ok: true,
        stage: 3,
        method: 'eye-only',
        confidence: +s3.confidence.toFixed(3),
        mirrorCorr: +s3.mirrorCorr.toFixed(3),
        tiltDeg: +s3.tiltDeg.toFixed(1),
        boxes: s3.boxes,
        candidates: s3.candidates,
        elapsedMs: +(performance.now() - t0).toFixed(1),
        stage3Ms: s3Ms,
        mpError,
        eyes: s3.eyes
      };
    }

    return {
      ok: false,
      stage: 0,
      method: 'none',
      reason: s3 ? s3.reason : 'failed',
      confidence: s3 ? +(s3.confidence || 0).toFixed(3) : 0,
      elapsedMs: +(performance.now() - t0).toFixed(1),
      stage3Ms: s3Ms,
      mpError
    };
  }

  function traceEyePairFromPupils(srcCanvas, p1Norm, p2Norm) {
    const t0 = performance.now();
    // Auto-sort left vs right regardless of which pupil user clicked first
    const leftPt = p1Norm.x <= p2Norm.x ? p1Norm : p2Norm;
    const rightPt = p1Norm.x <= p2Norm.x ? p2Norm : p1Norm;
    const interDist = Math.max(0.12, Math.hypot(rightPt.x - leftPt.x, (rightPt.y - leftPt.y) * (srcCanvas.height / Math.max(1, srcCanvas.width))));
    // Typical iris radius is ~10.5% - 11.5% of inter-pupillary distance
    const rHint = clamp(interDist * 0.11, 0.018, 0.075);
    const an = buildAnalysis(srcCanvas, 360);
    const eyes = traceEyesInternal(
      an,
      { x: leftPt.x, y: leftPt.y, rHint },
      { x: rightPt.x, y: rightPt.y, rHint }
    );
    return {
      ok: true,
      stage: 4,
      method: '2-click-snap',
      elapsedMs: +(performance.now() - t0).toFixed(1),
      eyes
    };
  }

  window.EyeDetector = {
    detectEyesHybrid,
    detectEyePairPureJS,
    traceEyePairFromPupils,
    MP_EYES
  };
})();
