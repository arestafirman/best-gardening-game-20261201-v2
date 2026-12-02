// The day/night cycle: the clock is the game's spine. 06:00-20:00 is garden time (plant and
// water); 20:00-02:00 the night market opens and the two night-blooming crops flower. The
// helpers below are pure functions over the hour so the renderer and the world agree.

import { DAY_END_HOUR, DAY_START_HOUR, MARKET_OPEN_HOUR } from './config.js';

/** 'siang' (garden), 'senja' (dusk, market setting up) or 'malam' (market open). */
export function phaseOfHour(hour) {
  if (hour >= MARKET_OPEN_HOUR) return 'malam';
  if (hour >= 18) return 'senja';
  return 'siang';
}

export function isNight(hour) {
  return hour >= MARKET_OPEN_HOUR || hour < 4;
}

export function marketOpen(hour) {
  return hour >= MARKET_OPEN_HOUR;
}

/** Moonflower and Bintang Malam only bloom between 21:00 and 04:00. */
export function nightBloomOpen(hour) {
  return hour >= 21 || hour < 4;
}

/** '21:30' style label; hours past midnight wrap (26 -> 02:00). */
export function clockLabel(hour) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour % 1) * 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

/** Fraction of the day done, for the clock bar in the top strip. */
export function dayProgress(hour) {
  return Math.min(1, Math.max(0, (hour - DAY_START_HOUR) / (DAY_END_HOUR - DAY_START_HOUR)));
}
