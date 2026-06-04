import type { LocalizedText } from "./language";

export type GameStatKey = "officeCash" | "reputation" | "employeeTrust" | "recruitmentCredits";

export type GamePhase = "morning" | "afternoon" | "evening" | "endOfDay";

export type GameStats = {
  currentDay: number;
  startDate: string;
  currentDate: string;
  gameYear: number;
  phase: GamePhase;
  officeCash: number;
  reputation: number;
  employeeTrust: number;
  recruitmentCredits: number;
};

export type GameEffect = Partial<{
  officeCash: number;
  reputation: number;
  employeeTrust: number;
  recruitmentCredits: number;
  discipline: number;
  mood: number;
  resentment: number;
}>;

export type GameEventChoice = {
  id: string;
  label: LocalizedText;
  description: LocalizedText;
  effects: GameEffect;
};

export type GameEvent = {
  id: string;
  employeeId: string;
  type: "late" | "payroll" | "request" | "recruitment" | "performance";
  severity: "low" | "medium" | "high";
  title: LocalizedText;
  description: LocalizedText;
  choices: GameEventChoice[];
};

export type DailyObjective = {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  reward: GameEffect;
  progress: number;
  target: number;
};
