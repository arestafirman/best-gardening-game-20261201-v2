// The catalogue: 10 crops (2 bloom only at night) and 6 dishes cooked from 2 harvests each.
// Every crop has its own days-to-harvest, favourite season (yield x2 there), seed price and
// draw shape, so the choice of what to plant now vs what the season rewards is a real one.

export const CROPS = [
  { id: 'cabai', name: 'Cabai', short: 'Cabai', days: 2, season: 0, nightOnly: false, seedPrice: 12, sell: 18, color: '#e5382e', leaf: '#2f9e44', shape: 'pod' },
  { id: 'mint', name: 'Mint', short: 'Mint', days: 2, season: 1, nightOnly: false, seedPrice: 10, sell: 15, color: '#37b24d', leaf: '#2b8a3e', shape: 'leaf' },
  { id: 'tomat', name: 'Tomat', short: 'Tomat', days: 3, season: 0, nightOnly: false, seedPrice: 14, sell: 22, color: '#f03e3e', leaf: '#2f9e44', shape: 'round' },
  { id: 'jagung', name: 'Jagung', short: 'Jagung', days: 4, season: 2, nightOnly: false, seedPrice: 16, sell: 26, color: '#fab005', leaf: '#66a80f', shape: 'cob' },
  { id: 'labu', name: 'Labu', short: 'Labu', days: 5, season: 3, nightOnly: false, seedPrice: 20, sell: 34, color: '#f76707', leaf: '#2f9e44', shape: 'round' },
  { id: 'terong', name: 'Terong', short: 'Terong', days: 4, season: 1, nightOnly: false, seedPrice: 16, sell: 26, color: '#7048e8', leaf: '#2f9e44', shape: 'pod' },
  { id: 'stroberi', name: 'Stroberi', short: 'Stroberi', days: 5, season: 2, nightOnly: false, seedPrice: 22, sell: 38, color: '#e64980', leaf: '#2f9e44', shape: 'berry' },
  { id: 'kunyit', name: 'Kunyit', short: 'Kunyit', days: 6, season: 1, nightOnly: false, seedPrice: 24, sell: 44, color: '#f08c00', leaf: '#2f9e44', shape: 'root' },
  { id: 'moonflower', name: 'Moonflower', short: 'Moonfl.', days: 3, season: 3, nightOnly: true, seedPrice: 30, sell: 60, color: '#f8f9fa', leaf: '#748ffc', shape: 'moonbloom' },
  { id: 'bintang', name: 'Bintang Malam', short: 'Bintang', days: 4, season: 3, nightOnly: true, seedPrice: 32, sell: 66, color: '#ffd43b', leaf: '#748ffc', shape: 'star' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

/** A dish needs two harvests (same crop twice, except Labu Kukus). Teh Moonflower is the rare one. */
export const DISHES = [
  { id: 'sambal', name: 'Sambal Cabai', short: 'Sambal', needs: ['cabai', 'cabai'], price: 45, color: '#e5382e' },
  { id: 'esteh', name: 'Es Teh Mint', short: 'Es Teh', needs: ['mint', 'mint'], price: 40, color: '#37b24d' },
  { id: 'suptomat', name: 'Sup Tomat', short: 'Sup Tomat', needs: ['tomat', 'tomat'], price: 55, color: '#f03e3e' },
  { id: 'jagungbakar', name: 'Jagung Bakar', short: 'Jagung', needs: ['jagung', 'jagung'], price: 60, color: '#fab005' },
  { id: 'labukukus', name: 'Labu Kukus', short: 'Labu', needs: ['labu', 'stroberi'], price: 75, color: '#f76707' },
  { id: 'tehmoon', name: 'Teh Moonflower', short: 'Teh Moon', needs: ['moonflower', 'moonflower'], price: 150, color: '#f8f9fa', rare: true },
];

export const DISH_BY_ID = Object.fromEntries(DISHES.map((d) => [d.id, d]));

/** 8 customer types who queue at the night market, each with a favourite dish and a tip. */
export const CUSTOMERS = [
  { type: 'Nenek Sari', color: '#9775fa', fav: 'suptomat', patience: 5, tip: 12 },
  { type: 'Bocah Rian', color: '#4dabf7', fav: 'jagungbakar', patience: 4, tip: 8 },
  { type: 'Koki Bima', color: '#ff8787', fav: 'sambal', patience: 3, tip: 20 },
  { type: 'Turis Ana', color: '#ffd43b', fav: 'tehmoon', patience: 4, tip: 25 },
  { type: 'Mhs Dito', color: '#69db7c', fav: 'esteh', patience: 5, tip: 10 },
  { type: 'Dagang Lilis', color: '#f783ac', fav: 'labukukus', patience: 3, tip: 18 },
  { type: 'Kakek Jaya', color: '#ffa94d', fav: 'labukukus', patience: 6, tip: 14 },
  { type: 'Penari Kirana', color: '#da77f2', fav: 'tehmoon', patience: 4, tip: 22 },
];

export function cropName(id) {
  return CROP_BY_ID[id] ? CROP_BY_ID[id].name : id;
}

export function dishName(id) {
  return DISH_BY_ID[id] ? DISH_BY_ID[id].name : id;
}
