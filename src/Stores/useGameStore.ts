"use client";

import { create } from "zustand";
import { mockDailyObjectives, initialGameStats } from "@/Data/mockGameState";
import { mockEvents } from "@/Data/mockEvents";
import type { PlayerAttendanceStatus } from "@/Types/attendance";
import type { DailyObjective, GameEffect, GameEvent, GameStats } from "@/Types/game";

const clampPercent = (value: number) => Math.max(0, Math.min(100, value));

type GameStore = {
  stats: GameStats;
  events: GameEvent[];
  objectives: DailyObjective[];
  attendanceStatus: PlayerAttendanceStatus;
  rewardClaimed: boolean;
  resolvedEvents: number;
  clockIn: () => void;
  clockOut: () => void;
  claimDailyReward: () => void;
  resolveEvent: (eventId: string, effect: GameEffect) => void;
};

export const useGameStore = create<GameStore>((set) => ({
  stats: initialGameStats,
  events: mockEvents,
  objectives: mockDailyObjectives,
  attendanceStatus: "not-started",
  rewardClaimed: false,
  resolvedEvents: 0,

  clockIn: () =>
    set((state) => ({
      attendanceStatus: "working",
      stats: {
        ...state.stats,
        employeeTrust: clampPercent(state.stats.employeeTrust + 1),
      },
    })),

  clockOut: () =>
    set(() => ({
      attendanceStatus: "clocked-out",
    })),

  claimDailyReward: () =>
    set((state) => {
      if (state.rewardClaimed || state.attendanceStatus === "not-started") {
        return state;
      }

      return {
        rewardClaimed: true,
        stats: {
          ...state.stats,
          officeCash: state.stats.officeCash + 150,
          recruitmentCredits: state.stats.recruitmentCredits + 1,
        },
      };
    }),

  resolveEvent: (eventId, effect) =>
    set((state) => {
      const nextResolvedEvents = state.resolvedEvents + 1;

      return {
        events: state.events.filter((event) => event.id !== eventId),
        resolvedEvents: nextResolvedEvents,
        stats: {
          ...state.stats,
          officeCash: state.stats.officeCash + (effect.officeCash ?? 0),
          reputation: clampPercent(state.stats.reputation + (effect.reputation ?? 0)),
          employeeTrust: clampPercent(state.stats.employeeTrust + (effect.employeeTrust ?? 0)),
          recruitmentCredits: Math.max(0, state.stats.recruitmentCredits + (effect.recruitmentCredits ?? 0)),
        },
        objectives: state.objectives.map((objective) => {
          if (objective.id !== "daily-001") return objective;

          return {
            ...objective,
            progress: Math.min(objective.target, nextResolvedEvents),
          };
        }),
      };
    }),
}));
