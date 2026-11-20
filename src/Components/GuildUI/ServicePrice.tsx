import { formatMoney } from "@/Data/guildPrototype";
export default function ServicePrice({
  base,
  amount,
}: {
  base: number;
  amount: number;
}) {
  return (
    <span className="relation-price">
      {base !== amount ? (
        <>
          <del>{formatMoney(base)}</del>
          <span aria-hidden="true"> → </span>
        </>
      ) : null}
      <strong>{formatMoney(amount)}</strong>
    </span>
  );
}
