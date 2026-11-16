export const DAYS_PER_SEASON = 30;
export const seasons = [
  {
    id: "spring",
    name: "Musim Semi",
    description: "Awal pertumbuhan dan perjalanan baru di Valenwood.",
  },
  {
    id: "summer",
    name: "Musim Panas",
    description: "Hari-hari panas menyelimuti lembah Valenwood.",
  },
  {
    id: "autumn",
    name: "Musim Gugur",
    description: "Masa panen dan persiapan menjelang musim dingin.",
  },
  {
    id: "winter",
    name: "Musim Dingin",
    description: "Musim dingin tiba di permukiman Valenwood.",
  },
] as const;
export const DAYS_PER_YEAR = DAYS_PER_SEASON * seasons.length;

// The persisted absolute day is the single clock for calendar and expeditions.
export function calendarAt(absoluteDay: number) {
  const day = Number.isFinite(absoluteDay)
    ? Math.max(1, Math.floor(absoluteDay))
    : 1;
  const dayOfYear = (day - 1) % DAYS_PER_YEAR;
  const seasonIndex = Math.floor(dayOfYear / DAYS_PER_SEASON);
  return {
    absoluteDay: day,
    year: Math.floor((day - 1) / DAYS_PER_YEAR) + 1,
    seasonIndex,
    season: seasons[seasonIndex],
    dayOfSeason: (dayOfYear % DAYS_PER_SEASON) + 1,
  };
}

export function calendarLabel(day: number) {
  const date = calendarAt(day);
  return `Hari ${date.dayOfSeason} ${date.season.name} · Tahun ${date.year}`;
}
