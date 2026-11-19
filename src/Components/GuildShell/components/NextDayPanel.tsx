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
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { dailyUpkeep, formatGold } from "@/Data/guildPrototype";
import { Button, Drawer, Gold } from "@/Components/GuildUI";

export default function NextDayPanel({
  onClose,
  onAdvanced,
}: {
  onClose: () => void;
  onAdvanced: () => void;
}) {
  const state = useGuildPrototypeStore();
  const close = useCallback(() => onClose(), [onClose]);
  const due = state.members.filter(
    (member) => member.availableDay === state.day + 1,
  );
  const coming = state.expeditions.filter(
    (expedition) =>
      expedition.status === "active" && expedition.returnDay === state.day + 1,
  );
  const dungeonComing =
    state.dungeon?.runs.filter(
      (run) => run.phase === "returning" && run.returnDay === state.day + 1,
    ).length ?? 0;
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
      <h3 className="g-section-label">YANG DIPERKIRAKAN BESOK</h3>
      <div className="g-summary-row">
        <span>
          <Coins size={17} />
          Kebutuhan{" "}
          {state.members.filter((entry) => entry.status !== "dead").length}{" "}
          anggota
        </span>
        <strong>−{dailyUpkeep(state)} G</strong>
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
      {state.members.some(
        (member) => member.injury && member.status !== "treatment",
      ) ? (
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
          {formatGold(Math.max(0, state.gold - dailyUpkeep(state)))} G
        </strong>
        <small>*Belum termasuk imbalan ekspedisi yang kembali.</small>
      </div>
      <div className="g-drawer-actions">
        <Button variant="secondary" onClick={close}>
          Kembali mengelola
        </Button>
        <Button
          disabled={state.busy}
          onClick={async () => {
            if (await state.nextDay()) onAdvanced();
          }}
        >
          Lanjut ke hari {state.day + 1}
          <ArrowRight size={16} />
        </Button>
      </div>
    </Drawer>
  );
}
