"use client";
import { governmentLocked } from "@/Data/government";
import { calendarLabel } from "@/Data/calendar";
import { useCallback } from "react";
import {
  ArrowRight,
  CalendarDays,
  Coins,
  Tent,
  AlertTriangle,
} from "lucide-react";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { formatMoney } from "@/Data/guildPrototype";
import { Button, Drawer, Money } from "@/Components/GuildUI";

import { useNextDayPreviewQuery } from "@/Stores/api/guild/useNextDayPreviewQuery";
import { useNextDayMutation } from "@/Stores/api/guild/useNextDayMutation";

export default function NextDayPanel({
  onClose,
  onAdvanced,
}: {
  onClose: () => void;
  onAdvanced: () => void;
}) {
  const state = useGuildData();
  const close = useCallback(() => onClose(), [onClose]);
  const preview = useNextDayPreviewQuery(state.account.id, state.day);
  const nextDay = useNextDayMutation(state.account.id);
  const due = preview.data?.due ?? [];
  const coming = { length: preview.data?.returningExpeditions ?? 0 };
  const dungeonComing = preview.data?.returningDungeon ?? 0;
  if (governmentLocked(state.government))
    return (
      <Drawer title="Relief operations" onClose={close}>
        <p className="g-body-copy">
          Guild operations are suspended. Advance the day to follow government
          relief efforts and the guild&apos;s fate.
        </p>
        <div className="g-drawer-actions">
          <Button variant="secondary" onClick={close}>
            Review records
          </Button>
          <Button
            disabled={state.busy || state.government?.phase === "closed"}
            onClick={async () => {
              try {
                await nextDay.mutateAsync();
                onAdvanced();
              } catch {}
            }}
          >
            Continue to day {state.day + 1}
            <ArrowRight size={16} />
          </Button>
        </div>
      </Drawer>
    );
  return (
    <Drawer
      title="End the day"
      eyebrow={`GUILD RECORD · DAY ${state.day}`}
      onClose={close}
    >
      <div className="g-next-date">
        <CalendarDays size={24} />
        <div>
          <small>Next day</small>
          <strong>{calendarLabel(state.day + 1)}</strong>
        </div>
      </div>
      {preview.isPending ? (
        <p role="status">Reviewing guild activities…</p>
      ) : null}
      {preview.error ? <p role="alert">{preview.error.message}</p> : null}
      <h3 className="g-section-label">EXPECTED TOMORROW</h3>
      <div className="g-summary-row">
        <span>
          <Coins size={17} /> Upkeep {preview.data?.living ?? 0} members{" "}
        </span>
        <strong>−{formatMoney(preview.data?.upkeep ?? 0)}</strong>
      </div>
      <div className="g-summary-row">
        <span>
          <Tent size={17} /> Returning teams{" "}
        </span>
        <strong>{coming.length + dungeonComing} expeditions </strong>
      </div>
      {due.map((member) => (
        <div className="g-summary-row" key={member.id}>
          <span>{member.name}</span>
          <span>
            {member.status === "academy"
              ? "Training completed"
              : member.status === "treatment"
                ? "Treatment completed"
                : member.status === "expedition"
                  ? "Return to the guild"
                  : "Rest completed"}
          </span>
        </div>
      ))}
      {preview.data?.untreated ? (
        <div className="g-callout g-callout-warning">
          <AlertTriangle size={18} />
          <p>
            {" "}
            Some members still need treatment. You may advance the day, but
            their mood may decline.{" "}
          </p>
        </div>
      ) : null}
      <div className="g-invoice">
        <span>Current funds</span>
        <Money amount={formatMoney(state.gold)} />
        <span>Estimated balance after daily upkeep*</span>
        <strong>
          {formatMoney(Math.max(0, state.gold - (preview.data?.upkeep ?? 0)))}
        </strong>
        <small>*Excludes rewards from returning expeditions.</small>
      </div>
      <div className="g-drawer-actions">
        <Button variant="secondary" onClick={close}>
          {" "}
          Keep managing{" "}
        </Button>
        <Button
          disabled={state.busy || preview.isPending || !!preview.error}
          onClick={async () => {
            try {
              await nextDay.mutateAsync();
              onAdvanced();
            } catch {
              /* Notice is handled by the mutation. */
            }
          }}
        >
          {" "}
          Advance to day {state.day + 1}
          <ArrowRight size={16} />
        </Button>
      </div>
    </Drawer>
  );
}
