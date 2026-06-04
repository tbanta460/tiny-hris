import { enText } from "./en";
import { idText } from "./id";

export const texts = {
  id: idText,
  en: enText,
} as const;

export type TextDictionary = typeof idText;
export type TextLanguage = keyof typeof texts;
export type LanguageCode = "id" | "en";
