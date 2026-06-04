"use client";

import { texts } from "@/Configs/Text";
import { useSettingStore } from "@/Stores/useSettingStore";
import type { LanguageCode } from "@/Types/language";

const languages: LanguageCode[] = ["id", "en"];

const LanguageSwitcher = () => {
  const language = useSettingStore((state) => state.language);
  const setLanguage = useSettingStore((state) => state.setLanguage);
  const text = texts[language];

  return (
    <div className="flex items-center gap-2 rounded-full border border-border bg-game-panel-soft p-1">
      <span className="hidden pl-3 text-xs font-semibold text-muted-foreground sm:inline">{text.common.language}</span>
      {languages.map((item) => (
        <button
          key={item}
          onClick={() => setLanguage(item)}
          className={`rounded-full px-3 py-1.5 text-xs font-black uppercase ${language === item ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-game-panel-strong hover:text-foreground"}`}
          type="button"
        >
          {item}
        </button>
      ))}
    </div>
  );
};

export default LanguageSwitcher;
