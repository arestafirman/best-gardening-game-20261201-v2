// Keyboard and pointer input. Clicks are hit-tested against the layout rectangles from
// config.js (beds, seed slots, harvest/dish slots, customer cards, action buttons); one-shot
// presses (end the day, switch tool) are queued as bit flags and taken once by the loop.

import { CROPS, DISHES } from './crops.js';
import { LAYOUT } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_END_DAY = 2;
export const ACTION_TOOL = 4;

const SEED_KEYS = new Set(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0']);

function inside(x, y, rect) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

function bedIndexAt(x, y) {
  const b = LAYOUT.beds;
  for (let i = 0; i < 16; i += 1) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const rect = {
      x: b.x + col * (b.w + b.gapX),
      y: b.y + row * (b.h + b.gapY),
      w: b.w,
      h: b.h,
    };
    if (inside(x, y, rect)) return i;
  }
  return -1;
}

function seedIndexAt(x, y) {
  const s = LAYOUT.seedSlots;
  for (let i = 0; i < 10; i += 1) {
    const col = i % s.perRow;
    const row = Math.floor(i / s.perRow);
    if (inside(x, y, { x: s.x + col * (s.w + s.gapX), y: s.y + row * (s.h + s.gapY), w: s.w, h: s.h })) return i;
  }
  return -1;
}

function dishIndexAt(x, y) {
  const d = LAYOUT.dishSlots;
  for (let i = 0; i < 6; i += 1) {
    if (inside(x, y, { x: d.x + i * (d.w + d.gapX), y: d.y, w: d.w, h: d.h })) return i;
  }
  return -1;
}

function customerSlotAt(x, y) {
  const c = LAYOUT.stallCards;
  for (let slot = 0; slot < 3; slot += 1) {
    if (inside(x, y, { x: c.x, y: c.y + slot * (c.h + c.gap), w: c.w, h: c.h })) return slot;
  }
  return -1;
}

export function createInput(canvas, world) {
  let actions = 0;
  const state = world.state;

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 800 / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function handleClick(x, y) {
    if (state.summary) {
      world.dismissSummary();
      return;
    }
    const bed = bedIndexAt(x, y);
    if (bed >= 0) {
      const b = state.beds[bed];
      if (!b.crop) world.plantBed(bed);
      else if (b.stage >= 4) world.harvestBed(bed);
      else world.waterBed(bed);
      return;
    }
    const seed = seedIndexAt(x, y);
    if (seed >= 0) {
      state.selectedSeed = CROPS[seed].id;
      state.tool = 'tanam';
      return;
    }
    const dish = dishIndexAt(x, y);
    if (dish >= 0) {
      state.selectedDish = DISHES[dish].id;
      world.cookDish(DISHES[dish].id);
      return;
    }
    const slot = customerSlotAt(x, y);
    if (slot >= 0) {
      world.serveCustomer(slot);
      return;
    }
    const b = LAYOUT.buttons;
    if (inside(x, y, b.waterAll)) world.waterAll();
    else if (inside(x, y, b.cook)) world.cookDish(state.selectedDish);
    else if (inside(x, y, b.buySeed)) world.buySeed(state.selectedSeed);
    else if (inside(x, y, b.endDay)) world.endDay();
  }

  canvas.addEventListener('pointerdown', (event) => {
    const p = toField(event);
    handleClick(p.x, p.y);
    actions |= ACTION_CONFIRM;
  });

  window.addEventListener('keydown', (event) => {
    if (SEED_KEYS.has(event.code)) {
      const n = event.code === 'Digit0' ? 9 : Number(event.code.slice(5)) - 1;
      state.selectedSeed = CROPS[n].id;
      state.tool = 'tanam';
    } else if (event.code === 'KeyS') state.tool = 'siram';
    else if (event.code === 'KeyT') state.tool = 'tanam';
    else if (event.code === 'Space' || event.code === 'Enter') {
      if (!event.repeat) actions |= ACTION_END_DAY;
    } else return;
    event.preventDefault();
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
