import type { LanguageCode } from "@/Configs/Text";
import type { GamePhase, GameStats } from "@/Types/game";

const localeMap: Record<LanguageCode, string> = {
  id: "id-ID",
  en: "en-US",
};

export const getGameYear = (currentDate: string, startDate: string) => {
  const current = new Date(`${currentDate}T00:00:00`);
  const start = new Date(`${startDate}T00:00:00`);
  return Math.max(1, current.getFullYear() - start.getFullYear() + 1);
};

export const formatGameDate = (date: string, language: LanguageCode) => {
  return new Intl.DateTimeFormat(localeMap[language], {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));
};

export const formatGameWeekday = (date: string, language: LanguageCode) => {
  return new Intl.DateTimeFormat(localeMap[language], {
    weekday: "long",
  }).format(new Date(`${date}T00:00:00`));
};

export const getPhaseLabelKey = (phase: GamePhase): GamePhase => {
  if (phase === "morning") return "morning";
  if (phase === "afternoon") return "afternoon";
  if (phase === "evening") return "evening";
  return "endOfDay";
};

export const buildGameCalendarDisplay = (stats: GameStats, language: LanguageCode) => {
  return {
    gameYear: getGameYear(stats.currentDate, stats.startDate),
    date: formatGameDate(stats.currentDate, language),
    weekday: formatGameWeekday(stats.currentDate, language),
    phaseKey: getPhaseLabelKey(stats.phase),
  };
};
