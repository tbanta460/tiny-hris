"use client";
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
import { formatGold } from "@/Data/guildPrototype";
import { Button, Drawer, Gold } from "@/Components/GuildUI";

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
  return (
    <Drawer
      title="Menutup hari ini"
      eyebrow={`CATATAN GUILD · HARI ${state.day}`}
      onClose={close}
    >
      <div className="g-next-date">
        <CalendarDays size={24} />
        <div>
          <small>Hari berikutnya</small>
          <strong>{calendarLabel(state.day + 1)}</strong>
        </div>
      </div>
      {preview.isPending ? (
        <p role="status">Memeriksa kegiatan guild…</p>
      ) : null}
      {preview.error ? <p role="alert">{preview.error.message}</p> : null}
      <h3 className="g-section-label">YANG DIPERKIRAKAN BESOK</h3>
      <div className="g-summary-row">
        <span>
          <Coins size={17} />
          Kebutuhan {preview.data?.living ?? 0} anggota
        </span>
        <strong>−{preview.data?.upkeep ?? 0} G</strong>
      </div>
      <div className="g-summary-row">
        <span>
          <Tent size={17} />
          Tim yang kembali
        </span>
        <strong>{coming.length + dungeonComing} ekspedisi</strong>
      </div>
      {due.map((member) => (
        <div className="g-summary-row" key={member.id}>
          <span>{member.name}</span>
          <span>
            {member.status === "academy"
              ? "Pendidikan selesai"
              : member.status === "treatment"
                ? "Perawatan selesai"
                : member.status === "expedition"
                  ? "Kembali ke guild"
                  : "Selesai istirahat"}
          </span>
        </div>
      ))}
      {preview.data?.untreated ? (
        <div className="g-callout g-callout-warning">
          <AlertTriangle size={18} />
          <p>
            Ada anggota yang belum mendapat perawatan. Anda tetap bisa
            melanjutkan hari, tetapi mood mereka dapat menurun.
          </p>
        </div>
      ) : null}
      <div className="g-invoice">
        <span>Dana saat ini</span>
        <Gold amount={formatGold(state.gold)} />
        <span>Perkiraan setelah kebutuhan harian*</span>
        <strong>
          {formatGold(Math.max(0, state.gold - (preview.data?.upkeep ?? 0)))} G
        </strong>
        <small>*Belum termasuk imbalan ekspedisi yang kembali.</small>
      </div>
      <div className="g-drawer-actions">
        <Button variant="secondary" onClick={close}>
          Kembali mengelola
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
          Lanjut ke hari {state.day + 1}
          <ArrowRight size={16} />
        </Button>
      </div>
    </Drawer>
  );
}
