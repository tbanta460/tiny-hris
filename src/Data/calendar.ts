export const DAYS_PER_SEASON = 30;
export const seasons = [
  {
    id: "spring",
    name: "Spring",
    description: "A season of growth and new journeys in Valenwood.",
  },
  {
    id: "summer",
    name: "Summer",
    description: "Warm days settle over the Valenwood valley.",
  },
  {
    id: "autumn",
    name: "Autumn",
    description: "Harvest time and preparations for winter.",
  },
  {
    id: "winter",
    name: "Winter",
    description: "Winter reaches Valenwood’s settlements.",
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
  return `Day ${date.dayOfSeason} ${date.season.name} · Year ${date.year}`;
}
