export type GovernmentPhase =
  | "normal"
  | "warning"
  | "takeover"
  | "stabilizing"
  | "secured"
  | "closed";
export interface GovernmentState {
  phase: GovernmentPhase;
  criticalDays: number;
  lastDay: number;
  warningDay?: number;
  takeoverDay?: number;
  closedDay?: number;
}
