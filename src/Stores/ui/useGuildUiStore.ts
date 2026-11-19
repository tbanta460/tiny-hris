"use client";
import { create } from "zustand";
import type { GuildNotice } from "@/Types/guild";
export const useGuildUiStore = create<{
  notice: GuildNotice | null;
  resetGeneration: number;
  setNotice: (notice: GuildNotice | null) => void;
  markReset: () => void;
  clear: () => void;
}>((set) => ({
  notice: null,
  resetGeneration: 0,
  setNotice: (notice) => set({ notice }),
  markReset: () =>
    set((state) => ({ resetGeneration: state.resetGeneration + 1 })),
  clear: () => set({ notice: null, resetGeneration: 0 }),
}));
