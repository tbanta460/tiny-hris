/** All monetary values, including legacy fields named `gold`, are integer silver. */
export const SILVER_PER_GOLD = 1_000;
const number = new Intl.NumberFormat("en-US");

export function formatMoney(silver: number): string {
  const amount = Number.isFinite(silver) ? Math.trunc(silver) : 0;
  const absolute = Math.abs(amount);
  const gold = Math.floor(absolute / SILVER_PER_GOLD);
  const remainder = absolute % SILVER_PER_GOLD;
  const parts = gold
    ? `${number.format(gold)} gold${remainder ? ` ${number.format(remainder)} silver` : ""}`
    : `${number.format(remainder)} silver`;
  return `${amount < 0 ? "−" : ""}${parts}`;
}
