// Gesture detection thresholds
export const PINCH_THRESHOLD = 0.1;
export const SWIPE_DISPLACEMENT = 0.15;
export const SWIPE_FRAME_WINDOW = 12;
export const SWIPE_COOLDOWN_MS = 500;

// Coordinate smoothing
export const EMA_ALPHA = 0.3;

// Camera active zone (normalized 0-1)
// The webcam is 640x480 (4:3). The canvas is 16:9.
// We carve a 16:9 rectangle from the center of the 4:3 feed.
// 4:3 = 16:12, so vertically we need to crop from 12 to 9 units = 25% total = 12.5% each side.
// Horizontally we use the full width (0% padding).
export const CAM_PAD_X = 0.05; // small horizontal padding for comfort
export const CAM_PAD_Y = 0.16; // crop top/bottom to get ~16:9 zone

// Drawing
export const MIN_BRUSH_SIZE = 3;
export const MAX_BRUSH_SIZE = 30;
export const DEFAULT_BRUSH_SIZE = 8;
export const DEFAULT_COLOR = '#ff0000';
export const SNAPSHOT_INTERVAL = 20;
export const WALL_TEXTURE_PATH = '/textures/wall.jpg';
export const WALL_FALLBACK_COLOR = '#f5f5f0';

// Color palette (24 swatches)
export const COLOR_PALETTE = [
  '#ff0000', '#ff4444', '#ff8800', '#ffbb00',
  '#ffdd00', '#ffff00', '#66ff00', '#00aa00',
  '#00cc66', '#00cccc', '#0088ff', '#0000ff',
  '#4400ff', '#8800cc', '#cc00cc', '#ff66aa',
  '#ff0066', '#ff99cc', '#ffffff', '#cccccc',
  '#888888', '#444444', '#000000', '#553300',
];

// MediaPipe landmark indices
export const LANDMARK = {
  WRIST: 0,
  THUMB_TIP: 4,
  INDEX_TIP: 8,
  INDEX_PIP: 6,
  MIDDLE_TIP: 12,
  MIDDLE_PIP: 10,
  RING_TIP: 16,
  RING_PIP: 14,
  PINKY_TIP: 20,
  PINKY_PIP: 18,
  INDEX_MCP: 5,
  MIDDLE_MCP: 9,
  RING_MCP: 13,
  PINKY_MCP: 17,
};

// UI
export const WEBCAM_WIDTH = 160;
export const WEBCAM_HEIGHT = 120;
