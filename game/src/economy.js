// The market economy, kept apart from the world step so the numbers are easy to audit:
// coin prices, reputation stars, the seed shop and the customer queue's payouts. The world
// owns the state; this file answers "what does it cost / pay / do to reputation".

import { CROP_BY_ID, DISH_BY_ID } from './crops.js';

/** Reputation as 0-5 stars, rendered as filled / half / empty stars. */
export function repStars(rep) {
  const full = Math.floor(rep);
  const half = rep - full >= 0.5 ? 1 : 0;
  return { full, half, empty: 5 - full - half };
}

export function repLabel(rep) {
  if (rep >= 4.5) return 'Legendaris!';
  if (rep >= 4) return 'Terkenal';
  if (rep >= 3) return 'Disukai';
  if (rep >= 2) return 'Biasa saja';
  return 'Perlu promosi';
}

/** What a customer pays: dish price + their tip, shown on their card. */
export function customerPayout(dishId, tip) {
  const dish = DISH_BY_ID[dishId];
  return dish ? dish.price + tip : 0;
}

/** Can the player afford this seed right now? */
export function canAffordSeed(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  return crop ? state.coins >= crop.seedPrice : false;
}

/** How many of a dish the player could cook from the harvest on hand. */
export function cookableCount(state, dishId) {
  const dish = DISH_BY_ID[dishId];
  if (!dish) return 0;
  const [a, b] = dish.needs;
  if (a === b) return Math.floor((state.harvest[a] || 0) / 2);
  return Math.min(state.harvest[a] || 0, state.harvest[b] || 0);
}

/** Total value of everything in the harvest basket, at sell prices. */
export function harvestValue(state) {
  let total = 0;
  for (const [id, count] of Object.entries(state.harvest)) {
    const crop = CROP_BY_ID[id];
    if (crop) total += count * crop.sell;
  }
  return total;
}

/** Coins still needed to reach the festival goal. */
export function coinsToGoal(state, goal) {
  return Math.max(0, goal - state.coins);
}
