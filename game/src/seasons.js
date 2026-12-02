// Four tropical seasons and four kinds of weather. A season lasts 7 days; a crop planted in
// its favourite season yields double. Weather is rolled each morning and moves every bed's
// moisture: rain waters for free, a heatwave dries the soil out, a storm soaks it but shakes
// the customers' patience.

export const SEASONS = [
  { name: 'Kemarau', short: 'KEMARAU', color: '#fab005', note: 'panas terik, siram tiap hari' },
  { name: 'Hujan', short: 'HUJAN', color: '#4dabf7', note: 'hujan menyiram gratis' },
  { name: 'Peralihan', short: 'PERALIHAN', color: '#69db7c', note: 'cuaca berubah-ubah' },
  { name: 'Panen Raya', short: 'PANEN RAYA', color: '#f76707', note: 'panen melimpah, hasil x2' },
];

export const SEASON_DAYS = 7;

export const WEATHERS = [
  { name: 'Cerah', moisture: 0, note: 'matahari bersahabat' },
  { name: 'Hujan', moisture: 40, note: 'hujan +40 lembap semua bed' },
  { name: 'Badai', moisture: 20, note: 'badai +20 lembap, pelanggan gelisah' },
  { name: 'Panas', moisture: -25, note: 'panas -25 lembap, tanah cepat kering' },
];

export function seasonForDay(day) {
  return SEASONS[Math.floor((day - 1) / SEASON_DAYS) % SEASONS.length];
}

export function seasonIndexForDay(day) {
  return Math.floor((day - 1) / SEASON_DAYS) % SEASONS.length;
}

/** Day number inside the current season (1..7), for the calendar strip. */
export function dayInSeason(day) {
  return ((day - 1) % SEASON_DAYS) + 1;
}

/** Roll tomorrow's weather from the seeded random source: rain is likelier in the wet season. */
export function rollWeather(random, seasonIndex) {
  const roll = random();
  if (seasonIndex === 1) return roll < 0.45 ? 1 : roll < 0.65 ? 0 : roll < 0.85 ? 2 : 3;
  if (seasonIndex === 0) return roll < 0.55 ? 0 : roll < 0.8 ? 3 : roll < 0.95 ? 1 : 2;
  return roll < 0.4 ? 0 : roll < 0.7 ? 1 : roll < 0.85 ? 3 : 2;
}
