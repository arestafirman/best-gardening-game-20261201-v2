// The four deterministic screenshot scenes behind ?shot=cover|cook|night|harvest. Each one
// sets the world to a fixed, hand-staged state (a real game state, never a mock render), so
// the same seed always gives the same frame. The cover is a night-market frame with every
// criterion-1 element visible — never a title screen.

import { CROP_BY_ID, DISHES } from './crops.js';

function fillSeeds(state, counts) {
  for (const [id, n] of Object.entries(counts)) state.seeds[id] = n;
}

function fillHarvest(state, counts) {
  for (const [id, n] of Object.entries(counts)) state.harvest[id] = n;
}

function fillDishes(state, counts) {
  for (const [id, n] of Object.entries(counts)) state.dishes[id] = n;
}

/** beds: array of [cropId, stage, moisture] per bed index (null = empty). */
function fillBeds(state, beds) {
  for (let i = 0; i < 16; i += 1) {
    const spec = beds[i];
    const bed = state.beds[i];
    if (!spec) {
      bed.crop = null;
      bed.stage = 0;
      bed.moisture = 55;
      continue;
    }
    bed.crop = spec[0];
    bed.stage = spec[1];
    bed.progress = spec[1];
    bed.moisture = spec[2];
    bed.plantedDay = Math.max(1, state.day - CROP_BY_ID[spec[0]].days + 1);
  }
}

function setCustomers(state, specs) {
  state.customers = specs.map(([type, color, fav, patience, tip]) => ({
    type, color, fav, patience, maxPatience: patience, tip, waiting: 0,
  }));
}

const RICH_SEEDS = {
  cabai: 5, mint: 4, tomat: 4, jagung: 3, labu: 3, terong: 3,
  stroberi: 3, kunyit: 2, moonflower: 4, bintang: 3,
};
const RICH_HARVEST = {
  cabai: 6, mint: 5, tomat: 4, jagung: 4, labu: 3, terong: 3,
  stroberi: 2, kunyit: 2, moonflower: 4, bintang: 2,
};
const RICH_DISHES = { sambal: 3, esteh: 2, suptomat: 2, jagungbakar: 2, labukukus: 1, tehmoon: 2 };

const CUSTOMERS_NIGHT = [
  ['Nenek Sari', '#9775fa', 'suptomat', 5, 12],
  ['Koki Bima', '#ff8787', 'sambal', 3, 20],
  ['Turis Ana', '#ffd43b', 'tehmoon', 4, 25],
];

export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  state.clockRunning = false;
  state.banner = null;
  state.summary = null;

  if (name === 'cook') {
    // The cook stall: night, 3 orders waiting, a full dish rack, a full harvest basket.
    state.day = 9;
    state.hour = 20.5;
    state.weather = 1;
    state.coins = 860;
    state.rep = 4.0;
    state.selectedDish = 'tehmoon';
    fillSeeds(state, RICH_SEEDS);
    fillHarvest(state, RICH_HARVEST);
    fillDishes(state, RICH_DISHES);
    fillBeds(state, [
      ['cabai', 2, 70], ['mint', 3, 80], ['tomat', 2, 65], ['jagung', 1, 60],
      ['labu', 2, 75], ['terong', 3, 85], ['stroberi', 1, 55], ['kunyit', 2, 70],
      ['moonflower', 2, 80], ['bintang', 1, 75], ['cabai', 3, 70], ['tomat', 1, 60],
      ['mint', 2, 65], ['jagung', 3, 80], ['labu', 1, 55], ['terong', 2, 70],
    ]);
    setCustomers(state, CUSTOMERS_NIGHT);
    state.log = ['Memasak Teh Moonflower — 2 Moonflower dipakai.', 'Koki Bima pesan Sambal Cabai.', 'Turis Ana mau Teh Moonflower +25 tip.'];
    state.gardenerBed = 8;
    state.tool = 'siram';
    return { screen: 'play', best: 0 };
  }

  if (name === 'night') {
    // Night bloom: moonflowers open at 23:00 while the day crops sleep — the day/night proof.
    state.day = 15;
    state.hour = 23;
    state.weather = 0;
    state.coins = 1740;
    state.rep = 4.4;
    state.banner = 'MOONFLOWER MEKAR 21:00–04:00';
    fillSeeds(state, RICH_SEEDS);
    fillHarvest(state, { cabai: 2, mint: 2, tomat: 1, moonflower: 6, bintang: 4 });
    fillDishes(state, { sambal: 1, esteh: 1, suptomat: 1, jagungbakar: 1, labukukus: 0, tehmoon: 3 });
    fillBeds(state, [
      ['moonflower', 4, 85], ['bintang', 4, 80], ['moonflower', 4, 90], ['bintang', 3, 75],
      ['moonflower', 3, 80], ['bintang', 4, 85], ['moonflower', 4, 80], ['bintang', 2, 70],
      ['cabai', 2, 40], ['tomat', 2, 35], ['jagung', 2, 45], ['labu', 1, 40],
      ['mint', 2, 50], ['terong', 1, 35], ['stroberi', 2, 45], ['kunyit', 1, 40],
    ]);
    setCustomers(state, [
      ['Penari Kirana', '#da77f2', 'tehmoon', 4, 22],
      ['Turis Ana', '#ffd43b', 'tehmoon', 4, 25],
      ['Nenek Sari', '#9775fa', 'suptomat', 5, 12],
    ]);
    state.log = ['Moonflower mekar! Panen sekarang sebelum fajar.', 'Bintang Malam bersinar — harga jual x3 di kios.', 'Pasar malam ramai, antrean 3 pelanggan.'];
    state.gardenerBed = 0;
    state.tool = 'siram';
    return { screen: 'play', best: 0 };
  }

  if (name === 'harvest') {
    // The big harvest: 5 crops mature at once on a golden Panen Raya afternoon, day summary up.
    state.day = 18;
    state.hour = 17;
    state.weather = 0;
    state.coins = 2480;
    state.rep = 4.6;
    state.harvestedTotal = 9;
    state.soldTotal = 6;
    fillSeeds(state, RICH_SEEDS);
    fillHarvest(state, RICH_HARVEST);
    fillDishes(state, RICH_DISHES);
    fillBeds(state, [
      ['cabai', 4, 70], ['tomat', 4, 75], ['labu', 4, 80], ['jagung', 4, 65],
      ['stroberi', 4, 70], ['mint', 3, 60], ['terong', 2, 55], ['kunyit', 3, 60],
      ['moonflower', 1, 50], ['bintang', 2, 55], ['cabai', 2, 65], ['tomat', 3, 70],
      ['jagung', 1, 55], ['labu', 2, 60], ['mint', 4, 75], ['terong', 3, 65],
    ]);
    setCustomers(state, CUSTOMERS_NIGHT);
    state.summary = { day: 18, grown: 7, harvested: 9, sold: 6, earned: 480, coins: 2480, goal: false };
    state.log = ['Panen besar! 5 tanaman matang bersamaan.', 'Labu Panen Raya hasil x2 — musim favorit!', 'Hari berakhir: koin +480.'];
    state.gardenerBed = 2;
    state.tool = 'tanam';
    return { screen: 'play', best: 0 };
  }

  // Default: cover — night market, day 12, every criterion-1 element in one frame.
  state.day = 12;
  state.hour = 21.5;
  state.weather = 0;
  state.coins = 1250;
  state.rep = 4.2;
  state.selectedSeed = 'moonflower';
  fillSeeds(state, RICH_SEEDS);
  fillHarvest(state, RICH_HARVEST);
  fillDishes(state, RICH_DISHES);
  fillBeds(state, [
    ['cabai', 4, 75], ['mint', 3, 80], ['tomat', 2, 65], ['jagung', 1, 60],
    ['labu', 2, 70], ['terong', 4, 85], ['stroberi', 3, 55], ['kunyit', 1, 45],
    ['moonflower', 4, 90], ['bintang', 4, 85], ['cabai', 0, 60], ['tomat', 3, 70],
    ['mint', 2, 65], ['jagung', 4, 80], ['labu', 3, 75], ['terong', 2, 25],
  ]);
  setCustomers(state, CUSTOMERS_NIGHT);
  state.log = ['Moonflower mekar di bed 9 — panen sekarang!', 'Koki Bima pesan Sambal Cabai +20 tip.', 'Hujan semalam: semua bed +40 lembap.'];
  state.gardenerBed = 8;
  state.tool = 'siram';
  void DISHES;
  return { screen: 'play', best: 0 };
}
