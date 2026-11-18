import { formatGold } from "@/Data/guildPrototype";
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
          <del>{formatGold(base)} G</del>
          <span aria-hidden="true"> → </span>
        </>
      ) : null}
      <strong>{formatGold(amount)} G</strong>
    </span>
  );
}
