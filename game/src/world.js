// The game's rules and state, with no drawing and no browser in it: 16 beds, moisture that
// carries between days, growth stages, harvest, cooking, serving customers, the clock and the
// end-of-day summary. step() advances one fixed step; endDay() closes the day cleanly.

import { CROPS, CROP_BY_ID, CUSTOMERS, DISHES, DISH_BY_ID } from './crops.js';
import { DAY_END_HOUR, DAY_START_HOUR, GOAL_COINS, HOUR_SECONDS, MARKET_OPEN_HOUR, START_COINS } from './config.js';
import { rollWeather, seasonIndexForDay } from './seasons.js';
import { isNight, marketOpen } from './daynight.js';

export const STAGE_NAMES = ['Benih', 'Kecambah', 'Tumbuh', 'Berbunga', 'PANEN'];
export const MAX_STAGE = 4;

export const EVENT_SERVED = 1;
export const EVENT_LEFT = 2;
export const EVENT_DAY_END = 4;
export const EVENT_HARVEST = 8;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRandom(seed) {
  return mulberry32(seed);
}

function emptyBed() {
  return { crop: null, stage: 0, progress: 0, moisture: 55, plantedDay: 0 };
}

export function createWorld(random) {
  const state = {
    day: 1,
    hour: 8,
    weather: 0,
    coins: START_COINS,
    earnedToday: 0,
    rep: 3.5,
    seeds: {},
    harvest: {},
    dishes: {},
    beds: [],
    customers: [],
    log: [],
    selectedSeed: 'cabai',
    selectedDish: 'sambal',
    tool: 'tanam',
    gardenerBed: 5,
    summary: null,
    grownTotal: 0,
    harvestedTotal: 0,
    soldTotal: 0,
    cookedTotal: 0,
    nightPassed: false,
    clockRunning: true,
  };
  for (const crop of CROPS) {
    state.seeds[crop.id] = crop.id === 'cabai' || crop.id === 'mint' ? 3 : 2;
    state.harvest[crop.id] = 0;
  }
  for (const dish of DISHES) state.dishes[dish.id] = 0;
  for (let i = 0; i < 16; i += 1) state.beds.push(emptyBed());

  function log(message) {
    state.log.unshift(message);
    if (state.log.length > 4) state.log.length = 4;
  }

  function spawnCustomer(slot) {
    // A type already waiting never queues twice — the market shows 3 different faces.
    const taken = new Set(state.customers.filter(Boolean).map((c) => c.type));
    const free = CUSTOMERS.filter((c) => !taken.has(c.type));
    const pool = free.length > 0 ? free : CUSTOMERS;
    const pick = pool[Math.floor(random() * pool.length)];
    state.customers[slot] = {
      type: pick.type,
      color: pick.color,
      fav: pick.fav,
      patience: pick.patience,
      maxPatience: pick.patience,
      tip: pick.tip,
      waiting: 0,
    };
  }

  function refreshCustomers() {
    for (let slot = 0; slot < 3; slot += 1) {
      if (!state.customers[slot]) spawnCustomer(slot);
    }
  }

  function reset() {
    state.day = 1;
    state.hour = 8;
    state.weather = 0;
    state.coins = START_COINS;
    state.earnedToday = 0;
    state.rep = 3.5;
    for (const crop of CROPS) {
      state.seeds[crop.id] = crop.id === 'cabai' || crop.id === 'mint' ? 3 : 2;
      state.harvest[crop.id] = 0;
    }
    for (const dish of DISHES) state.dishes[dish.id] = 0;
    state.beds = [];
    for (let i = 0; i < 16; i += 1) state.beds.push(emptyBed());
    state.customers = [];
    refreshCustomers();
    state.log = ['Selamat datang di Kebun Pasar Malam!', 'Tanam benih di bed kosong, siram kalau kering.'];
    state.selectedSeed = 'cabai';
    state.selectedDish = 'sambal';
    state.tool = 'tanam';
    state.gardenerBed = 5;
    state.summary = null;
    state.grownTotal = 0;
    state.harvestedTotal = 0;
    state.soldTotal = 0;
    state.cookedTotal = 0;
    state.nightPassed = false;
    state.clockRunning = true;
  }

  function plantBed(index) {
    const bed = state.beds[index];
    if (!bed || bed.crop) return false;
    const cropId = state.selectedSeed;
    if ((state.seeds[cropId] || 0) <= 0) {
      log('Benih ' + CROP_BY_ID[cropId].name + ' habis — beli dulu!');
      return false;
    }
    state.seeds[cropId] -= 1;
    bed.crop = cropId;
    bed.stage = 0;
    bed.progress = 0;
    bed.moisture = 60;
    bed.plantedDay = state.day;
    state.gardenerBed = index;
    log('Menanam ' + CROP_BY_ID[cropId].name + ' di bed ' + (index + 1) + '.');
    return true;
  }

  function waterBed(index) {
    const bed = state.beds[index];
    if (!bed || !bed.crop) return false;
    bed.moisture = Math.min(100, bed.moisture + 45);
    state.gardenerBed = index;
    log('Menyiram bed ' + (index + 1) + ' — lembap ' + Math.round(bed.moisture) + '%.');
    return true;
  }

  function waterAll() {
    let count = 0;
    for (const bed of state.beds) {
      if (bed.crop && bed.moisture < 70) {
        bed.moisture = Math.min(100, bed.moisture + 45);
        count += 1;
      }
    }
    log(count > 0 ? 'Menyiram ' + count + ' bed sekaligus.' : 'Semua bed sudah cukup lembap.');
    return count;
  }

  function harvestBed(index) {
    const bed = state.beds[index];
    if (!bed || !bed.crop || bed.stage < MAX_STAGE) return 0;
    const crop = CROP_BY_ID[bed.crop];
    const fav = seasonIndexForDay(state.day) === crop.season;
    const yieldCount = fav ? 2 : 1;
    state.harvest[bed.crop] = (state.harvest[bed.crop] || 0) + yieldCount;
    state.harvestedTotal += yieldCount;
    state.earnedToday += 0;
    log('Panen ' + crop.name + ' x' + yieldCount + (fav ? ' (musim favorit x2)!' : '!'));
    state.beds[index] = emptyBed();
    state.beds[index].moisture = bed.moisture;
    return yieldCount;
  }

  function cookDish(dishId) {
    const dish = DISH_BY_ID[dishId];
    if (!dish) return false;
    const [a, b] = dish.needs;
    if (a === b) {
      if ((state.harvest[a] || 0) < 2) {
        log('Butuh 2x ' + CROP_BY_ID[a].name + ' untuk ' + dish.name + '.');
        return false;
      }
      state.harvest[a] -= 2;
    } else {
      if ((state.harvest[a] || 0) < 1 || (state.harvest[b] || 0) < 1) {
        log('Butuh ' + CROP_BY_ID[a].name + ' + ' + CROP_BY_ID[b].name + ' untuk ' + dish.name + '.');
        return false;
      }
      state.harvest[a] -= 1;
      state.harvest[b] -= 1;
    }
    state.dishes[dishId] = (state.dishes[dishId] || 0) + 1;
    state.cookedTotal += 1;
    log('Memasak ' + dish.name + ' — siap dijual!');
    return true;
  }

  function serveCustomer(slot) {
    const customer = state.customers[slot];
    if (!customer) return 0;
    const dish = DISH_BY_ID[customer.fav];
    if ((state.dishes[customer.fav] || 0) <= 0) {
      log(customer.type + ' mau ' + dish.name + ' — masakan habis!');
      return 0;
    }
    state.dishes[customer.fav] -= 1;
    const paid = dish.price + customer.tip;
    state.coins += paid;
    state.earnedToday += paid;
    state.soldTotal += 1;
    state.rep = Math.min(5, state.rep + 0.2);
    log(customer.type + ' beli ' + dish.name + ' +' + paid + ' koin (tip ' + customer.tip + ').');
    spawnCustomer(slot);
    return paid;
  }

  function buySeed(cropId) {
    const crop = CROP_BY_ID[cropId];
    if (!crop) return false;
    if (state.coins < crop.seedPrice) {
      log('Koin kurang untuk benih ' + crop.name + ' (' + crop.seedPrice + ').');
      return false;
    }
    state.coins -= crop.seedPrice;
    state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
    log('Beli benih ' + crop.name + ' -' + crop.seedPrice + ' koin.');
    return true;
  }

  /** Growth for one day: moist beds grow a stage; night crops need the night to have passed. */
  function growDay() {
    let grown = 0;
    for (const bed of state.beds) {
      if (!bed.crop) continue;
      const crop = CROP_BY_ID[bed.crop];
      if (bed.moisture <= 30) continue;
      if (crop.nightOnly && !state.nightPassed) continue;
      if (bed.stage < MAX_STAGE) {
        bed.stage += 1;
        bed.progress = bed.stage;
        grown += 1;
      }
    }
    state.grownTotal += grown;
    return grown;
  }

  function endDay() {
    const grown = growDay();
    const harvested = state.harvestedTotal;
    const sold = state.soldTotal;
    const earned = state.earnedToday;
    for (const bed of state.beds) {
      bed.moisture = Math.max(0, bed.moisture - 15);
    }
    state.day += 1;
    state.hour = DAY_START_HOUR;
    state.weather = rollWeather(random, seasonIndexForDay(state.day));
    const weatherMoisture = [0, 40, 20, -25][state.weather];
    if (weatherMoisture !== 0) {
      for (const bed of state.beds) {
        bed.moisture = Math.min(100, Math.max(0, bed.moisture + weatherMoisture));
      }
    }
    state.nightPassed = false;
    state.earnedToday = 0;
    state.summary = {
      day: state.day - 1,
      grown,
      harvested,
      sold,
      earned,
      coins: state.coins,
      goal: state.coins >= GOAL_COINS,
    };
    log('Hari ' + (state.day - 1) + ' berakhir: tumbuh +' + grown + ', koin +' + earned + '.');
    return state.summary;
  }

  /** One fixed step: the clock runs, patience drains at night, the day ends at 02:00. */
  function step(dt) {
    let events = 0;
    if (!state.clockRunning || state.summary) return events;
    state.hour += dt / HOUR_SECONDS;
    if (state.hour >= MARKET_OPEN_HOUR) state.nightPassed = true;
    if (marketOpen(state.hour)) {
      for (let slot = 0; slot < 3; slot += 1) {
        const customer = state.customers[slot];
        if (!customer) continue;
        customer.waiting += dt / HOUR_SECONDS;
        if (customer.waiting >= customer.patience) {
          log(customer.type + ' pergi kecewa — reputasi turun.');
          state.rep = Math.max(0, state.rep - 0.3);
          spawnCustomer(slot);
          events |= EVENT_LEFT;
        }
      }
    }
    if (state.hour >= DAY_END_HOUR) {
      endDay();
      events |= EVENT_DAY_END;
    }
    return events;
  }

  function dismissSummary() {
    state.summary = null;
  }

  function bedAt(index) {
    return state.beds[index];
  }

  reset();
  return {
    state, reset, step, plantBed, waterBed, waterAll, harvestBed, cookDish,
    serveCustomer, buySeed, endDay, dismissSummary, bedAt, log,
    isNightNow() { return isNight(state.hour); },
  };
}
