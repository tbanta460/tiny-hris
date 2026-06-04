"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { LanguageCode } from "@/Types/language";

type SettingStore = {
  language: LanguageCode;
  setLanguage: (language: LanguageCode) => void;
};

export const useSettingStore = create<SettingStore>()(
  persist(
    (set) => ({
      language: "id",
      setLanguage: (language) => set({ language }),
    }),
    {
      name: "tiny-hris-settings",
    },
  ),
);
