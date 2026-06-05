import type { LanguageCode } from "@/Configs/Text";

export const getLocale = (language: LanguageCode) => {
  return language === "id" ? "id-ID" : "en-US";
};

export const formatCurrency = (
  value: number,
  language: LanguageCode,
) => {
  return new Intl.NumberFormat(getLocale(language), {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
};

export const formatDate = (
  value: string,
  language: LanguageCode,
  options?: Intl.DateTimeFormatOptions,
) => {
  return new Intl.DateTimeFormat(getLocale(language), {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  }).format(new Date(`${value}T00:00:00`));
};

export const getStatusTone = (status: string) => {
  switch (status) {
    case "positive":
    case "present":
    case "paid":
    case "approved":
    case "working":
      return "border-game-trust/30 bg-game-trust/10 text-game-trust";

    case "negative":
    case "absent":
    case "rejected":
    case "inactive":
      return "border-game-risk/30 bg-game-risk/10 text-game-risk";

    case "warning":
    case "late":
    case "review":
    case "pending":
      return "border-game-warning/30 bg-game-warning/10 text-game-warning";

    case "leave":
      return "border-game-energy/30 bg-game-energy/10 text-game-energy";

    default:
      return "border-border bg-game-panel-soft text-muted-foreground";
  }
};