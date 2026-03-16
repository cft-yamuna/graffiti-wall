# Graffiti Wall — Hand Gesture Drawing Web App

## Overview

A full-screen web canvas that lets users draw graffiti using hand gestures tracked via their webcam. MediaPipe Hands detects hand landmarks; gesture recognition translates those into drawing actions, cursor movement, UI interaction, and panel control — all without touching the keyboard or mouse.

**Stack:** React + Vite, HTML Canvas 2D, `@mediapipe/tasks-vision` (MediaPipe Vision Tasks JS)

**Known limitation:** This app is gesture-only — no keyboard/mouse fallback. Desktop browsers with webcam required.

---

## Architecture

### Component Tree

```
App
├── GraffitiCanvas         — Full-screen <canvas>, all drawing logic (imperative via refs)
├── HandTracker            — MediaPipe Hands setup, webcam stream, emits landmarks
├── WebcamPreview          — Small PiP in top-right corner showing webcam feed
├── ColorPanel             — Slides in from right edge; color swatches + brush size slider
│   ├── ColorSwatch[]      — Individual color buttons
│   └── BrushSizeSlider    — Horizontal slider for brush thickness
└── Toolbar                — Top-left: Undo, Clear, Save buttons
```

### State Management

Canvas drawing is **imperative via refs** — not driven by React state re-renders. This is critical for performance at 30+ fps.

- `canvasRef` — ref to the main `<canvas>` element, all drawing calls go through `canvasRef.current.getContext('2d')`.
- `strokesRef` — `useRef<Stroke[]>` holding the stroke history. Mutated directly, not via `useState`, to avoid re-renders on every point.
- `currentStrokeRef` — `useRef<Stroke>` for the in-progress stroke being drawn.
- React `useState` used only for **UI state**: panel open/closed, selected color, brush size, camera permission status.

### Data Flow

1. `HandTracker` runs MediaPipe Hands on each webcam frame (~30 fps), extracts 21 hand landmarks for **one hand only** (configured `maxNumHands: 1`).
2. Custom hook `useHandGestures` interprets landmarks into gesture states: `idle`, `open-hand`, `pinch`, `fist`, `swipe-left`, `swipe-right`.
3. `GraffitiCanvas` receives gesture + fingertip position; draws on canvas when pinching.
4. Strokes stored in `strokesRef` (each stroke = `{ points[], color, brushSize }`) for undo support.
5. Swipe-left opens the color panel (pulls it in from the right edge); swipe-right closes it.
6. Fist gesture selects hovered UI elements (colors, buttons) or grabs sliders for drag adjustment.

---

## Gesture Detection

### Recognized Gestures

| Gesture | Detection | Action |
|---------|-----------|--------|
| **Open hand** | All fingertip landmarks (8,12,16,20) are above their respective PIP joints (6,10,14,18) in y-axis, and no pinch detected | Move cursor / hover over UI elements |
| **Pinch** | Distance between thumb tip (landmark 4) and index tip (landmark 8) < 0.05 in normalized coords | Draw on canvas |
| **Fist** | All fingertip-to-MCP distances (tips 8,12,16,20 vs MCPs 5,9,13,17) below 0.07 normalized | Select hovered element / grab slider |
| **Swipe left** | Open hand, wrist (landmark 0) x-displacement > 0.15 normalized leftward over a 12-frame window | Open color panel from right edge |
| **Swipe right** | Open hand, wrist x-displacement > 0.15 normalized rightward over a 12-frame window | Close color panel |

### Swipe Guards

- Swipe gestures are **only recognized when the hand is not pinching** (open hand required).
- A cooldown of 500ms after a swipe is detected before another swipe can trigger.
- Swipes require sustained directional movement (12 frames ≈ 400ms at 30fps), not sudden jerks.

### Coordinate Mapping

- MediaPipe returns normalized coords (0–1); multiply by canvas width/height.
- Mirror x-axis so moving hand right moves cursor right.
- Apply exponential moving average smoothing with alpha = 0.3 (balances responsiveness vs. jitter).

### Cursor Feedback

- **Open hand (hover):** Translucent circle at index fingertip position showing current brush size + color. UI elements highlight when hovered.
- **Pinch (drawing):** Circle fills solid; line actively drawn on canvas.
- **No hand detected:** Cursor disappears; subtle "Show your hand to start drawing" hint displayed.

---

## Fist-Drag Interaction (Reusable Pattern)

A generic gesture pattern for slider-type controls, implemented as a reusable hook `useFistDrag`:

1. **Hover** — Open hand over slider element (visual hover highlight).
2. **Grab** — Make a fist to "grab" the slider handle.
3. **Drag** — While fist is held, move hand left/right to decrease/increase the value. Real-time visual feedback shows the current value.
4. **Release** — Open hand to confirm and set the value.

---

## UI Layout

```
┌──────────────────────────────────────────────────┐
│  [Undo] [Clear] [Save]              ┌──────────┐ │
│                                      │ Webcam   │ │
│                                      │ Preview  │ │
│                                      └──────────┘ │
│                                                    │
│              Full-screen Canvas                    │
│         (white hyperrealistic wall texture)        │
│                                                    │
│                                        ┌─────────┐ │
│                                        │ Color   │ │
│                                        │ Panel   │ │
│                                        │ (slides │ │
│                                        │  in/out)│ │
│                                        └─────────┘ │
│  ○ cursor indicator                                │
└──────────────────────────────────────────────────┘
```

### Z-Order (bottom to top)

1. Canvas (full-screen, z-index 0)
2. Color Panel (z-index 10, slides over canvas)
3. Toolbar buttons (z-index 10)
4. Webcam Preview (z-index 20, always on top)
5. Cursor indicator (z-index 30, topmost)

### Canvas Background

- White hyperrealistic wall texture — a bundled static image (plaster/stucco style JPG, ~200KB) placed in `public/textures/wall.jpg`.
- Drawn onto the canvas at initialization and included in saved images.
- Fallback: plain `#f5f5f0` off-white if image fails to load.

### Color Panel (Right Edge, Slides In/Out)

- 12 color swatches: red, blue, green, yellow, orange, purple, pink, white, black, cyan, magenta, lime.
- Brush size slider using fist-drag interaction (3px – 30px).
- Selected color shown with a highlight ring.
- Hover feedback: swatches scale up + glow when open-hand cursor is over them.
- Fist to select a color.
- While panel is open, drawing is disabled on canvas behind it.

### Toolbar (Top-Left, Always Visible)

- **Undo** — Removes last stroke.
- **Clear** — Requires a confirmation gesture: hover over Clear shows "Are you sure?" state, fist again to confirm, open hand to cancel.
- **Save** — Downloads canvas as PNG.
- Same hover (open hand) + select (fist) interaction as color panel.
- Styled with bold, graffiti aesthetic.

### Webcam Preview (Top-Right Corner)

- Size: 160×120px (fixed), with rounded corners and subtle border.
- Shows mirrored webcam feed.
- Positioned above the color panel (z-index 20) so it's never obscured.

---

## Drawing Engine

### Stroke Drawing

- Collect `{x, y}` points while pinching into current stroke.
- Draw using `ctx.lineTo()` with `lineJoin: 'round'`, `lineCap: 'round'`.
- Apply quadratic Bezier interpolation between points for smooth curves.
- Each completed stroke stored as `{ points[], color, brushSize }`.

### Undo

- Pop last stroke from `strokesRef` array.
- Clear canvas, redraw background texture, replay remaining strokes.
- Use offscreen canvas for replay to avoid flicker.
- **Snapshot optimization:** Cache a bitmap snapshot (`getImageData()`) every 20 strokes. On undo, restore the nearest snapshot and only replay strokes after it, instead of replaying all strokes from scratch.
- No redo support — undo is one-directional (intentionally excluded to keep scope small).

### Save

- Use `canvas.toBlob('image/png')` with `URL.createObjectURL()` to create a download link — more memory-efficient than `toDataURL()` on high-resolution screens.
- Trigger browser download as `graffiti-wall.png`.

### Clear

- Confirmation required (see Toolbar section).
- Empty `strokesRef`, clear snapshot cache, redraw background texture only.

---

## Error Handling & Edge Cases

- **Camera permission:** Show a centered prompt screen before starting: "Allow camera access to draw with hand gestures." If denied, display an error with instructions.
- **No hand detected:** Hide cursor, show hint message. No accidental drawing.
- **Performance:** MediaPipe uses WebGL for GPU acceleration. Throttle gesture updates to `requestAnimationFrame` cadence.
- **Panel open safety:** Disable drawing while color panel is visible to prevent accidental strokes.
- **Single hand:** `maxNumHands: 1` — only one hand tracked. If two hands appear, MediaPipe picks the most confident one.

---

## Tech Dependencies

- `react` + `react-dom` — UI framework
- `vite` — Build tool / dev server
- `@mediapipe/tasks-vision` — Hand landmark detection (Vision Tasks JS API)
- No other runtime dependencies

---

## Verification Plan

1. **Dev server:** `npm run dev` — app loads, camera permission requested.
2. **Hand detection:** Show hand to webcam — cursor appears and follows index fingertip.
3. **Drawing:** Pinch gesture draws smooth colored lines on canvas.
4. **Color panel:** Swipe left opens panel, swipe right closes it. Hover highlights swatches, fist selects a color.
5. **Brush size:** Fist-drag on slider changes brush size, visible in cursor preview.
6. **Undo:** Hover + fist on Undo button removes last stroke correctly.
7. **Clear:** Hover + fist on Clear triggers confirmation; second fist confirms and resets to blank wall.
8. **Save:** Hover + fist on Save downloads a PNG of the current canvas including wall texture.
9. **Edge cases:** No hand → hint shown. Panel open → drawing disabled. Camera denied → error screen.
