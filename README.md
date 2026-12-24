# RadhaKrishna — Living Canvas

A zero-dependency, offline-ready HTML5 / CSS3 / vanilla JavaScript web app that brings `assets/radha_krishna.jpg` (or any image you upload/drop) to life in **Numbers / ASCII (`017?`)** matrix mode (default), **Dots** mosaic mode, and **Full Color** mode — with natural per-eye blinking, cursor gaze tracking, a foreground Protect Mask for Krishna's crown and peacock feather, particle scatter-and-assemble reveal, PNG snapshots, and WebM video recording.

## Quick Start (Recommended)

Serve the folder over a local HTTP server so browser `assets/radha_krishna.jpg` auto-loading, `IndexedDB` custom-image persistence, Canvas pixel reading, **Export PNG**, and **Record WebM** all work cleanly without `file://` CORS or storage restrictions:

```bash
cd RadhaKrishna
python -m http.server 8000
```

*(Use `python3 -m http.server 8000` on macOS/Linux if `python` points to Python 2 or is unavailable.)*

Then open:

```text
http://localhost:8000
```

## Controls & Keyboard Shortcuts

| Control / Key | Action |
| --- | --- |
| **Load Image** / Drag & Drop | Load any local JPG, PNG, or WebP (saved in `IndexedDB` across refresh) |
| **Reset Default** | Switch back to `assets/radha_krishna.jpg` and clear the saved custom image |
| **Style** (`1` / `2` / `3`) | Switch between **Numbers/ASCII** (default), **Dots**, and **Full Color** |
| **Replay** (`R`) | Particle scatter-and-assemble reveal in Numbers/Dots, or manual blink in Full Color |
| **Calibrate** (`C`) | Edit eye contours, iris circles, safe skin-sample boxes, and Protect Mask brush; Test Blink; Export/Import JSON |
| **Debug** (`D`) | Show live polygons, blink axes, iris clamp circles, RGB skin swatches, gaze vector, Protect Mask tint, blink %, and FPS |
| **Dark** | Boost pure-black background and contrast |
| **Tune** | Adjust Density/Gap, Glyph/Dot Size, Brightness, Contrast, Gamma, Black Cutoff, Character Set, Blink Speed/Interval, Gaze Strength, Eyelid Shading, Petals, Sparkle, and **Animate-on-Refresh Intro** |
| **Export PNG** (`S`) | Save a clean high-resolution snapshot with no UI overlays |
| **Record WebM** | Record directly from the canvas via `captureStream(60)` + `MediaRecorder` |
| `H` | Hide / show floating UI controls |
| `Space` | Quick manual blink |
| `Esc` | Close Calibrate or Tune panel |

## Persistence Across Refresh (`F5`)

- Your active **mode** (`Numbers/ASCII`, `Dots`, or `Full Color`), **character set**, **Dark** toggle, every **Tune** slider, **Animate-on-Refresh Intro** preference, and **per-image eye calibration + Protect Mask** are auto-saved in `localStorage`.
- Any **custom uploaded image** Blob is stored in `IndexedDB` (`radhakrishna_db_v1`) so high-resolution photos survive page refreshes without hitting `localStorage`'s 5 MB limit.
- First visit plays the particle-assembly intro; subsequent refreshes load seamlessly in the exact saved state (toggle **Animate-on-Refresh Intro** in **Tune** if you want it on every reload).
- Closing **Calibrate (`C`)** automatically restores the mode (`Numbers/ASCII` or `Dots`) you were viewing.
