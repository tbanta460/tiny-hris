import type { GovernmentState } from "@/Types/government";
export const COLLAPSE_THRESHOLD = 10;
export const COLLAPSE_DAYS = 3;
export const GOVERNMENT_RECOVERY_DAYS = 3;
export const initialGovernment = (day: number): GovernmentState => ({
  phase: "normal",
  criticalDays: 0,
  lastDay: day,
});
export const governmentLocked = (government?: GovernmentState) =>
  !!government &&
  ["takeover", "stabilizing", "secured", "closed"].includes(government.phase);
export const governmentPhaseLabels = {
  normal: "Guild operating",
  warning: "Regional collapse warning",
  takeover: "Government takeover",
  stabilizing: "Relief operations",
  secured: "Region secured",
  closed: "Guild dissolved",
};
