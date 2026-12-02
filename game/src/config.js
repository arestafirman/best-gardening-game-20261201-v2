// Every tuning number, colour and screen rectangle in one place. The playfield is a fixed
// 1280x800 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. Layout: top bar (calendar + clock + coins), 4x4 beds hero centre-left,
// night-market stall right, seed / harvest / dish panels and action buttons along the bottom.

export const FIELD = { width: 1280, height: 800 };

/** The simulation's fixed step, in seconds. */
export const STEP = 1 / 60;

/** One game hour lasts this many real seconds while the clock runs. */
export const HOUR_SECONDS = 6;

/** Day runs 06:00 to 02:00 next morning; the market opens at 20:00. */
export const DAY_START_HOUR = 6;
export const DAY_END_HOUR = 26;
export const MARKET_OPEN_HOUR = 20;

/** Coins the player starts with, and the festival goal the HUD shows. */
export const START_COINS = 220;
export const GOAL_COINS = 5000;
export const GOAL_DAY = 28;

export const PALETTE = {
  skyDay: '#ffd9a0',
  skyDusk: '#e8956d',
  skyNight: '#1b2340',
  skyNightDeep: '#12172b',
  soil: '#6b4a2f',
  soilWet: '#4e3423',
  soilDry: '#8a6a45',
  bedEdge: '#3d2b1a',
  grass: '#3f7a3a',
  grassDry: '#7a8a3a',
  leaf: '#2f9e44',
  leafDark: '#1f7a33',
  panel: '#241d33',
  panelEdge: '#f2a541',
  panelLight: '#fff3d6',
  text: '#fff8e7',
  muted: '#c9bfa8',
  coin: '#ffd23f',
  water: '#4fc3f7',
  danger: '#ff6b5e',
  good: '#7ee081',
  stall: '#a63d2f',
  awningA: '#e84a3f',
  awningB: '#fff3d6',
  lantern: '#ffb347',
  lanternGlow: '#ffcf7a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Screen rectangles shared by render.js (drawing) and input.js (hit testing). */
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 60 },
  beds: { x: 24, y: 74, w: 160, h: 92, gapX: 10, gapY: 8, cols: 4, rows: 4 },
  walkway: { x: 24, y: 470, w: 670, h: 44 },
  stall: { x: 710, y: 74, w: 546, h: 392 },
  stallCards: { x: 726, y: 172, w: 514, h: 80, gap: 6 },
  stallRack: { x: 726, y: 434, w: 514, h: 30 },
  seedsPanel: { x: 24, y: 522, w: 446, h: 266 },
  seedSlots: { x: 36, y: 566, w: 78, h: 70, gapX: 8, gapY: 10, perRow: 5 },
  harvestPanel: { x: 482, y: 522, w: 398, h: 266 },
  harvestSlots: { x: 494, y: 566, w: 55, h: 52, gapX: 8 },
  dishSlots: { x: 494, y: 696, w: 55, h: 58, gapX: 8 },
  actionsPanel: { x: 892, y: 522, w: 364, h: 266 },
  buttons: {
    waterAll: { x: 908, y: 556, w: 164, h: 44 },
    cook: { x: 1080, y: 556, w: 160, h: 44 },
    buySeed: { x: 908, y: 608, w: 164, h: 44 },
    endDay: { x: 1080, y: 608, w: 160, h: 44 },
  },
};

/** Where the best coin total is kept between visits (this browser only). */
export const BEST_KEY = 'kebun-pasar-malam.best-coins';
