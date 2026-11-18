"use client";
import { useCallback, useState } from "react";
import { GraduationCap, HeartPulse, Hammer } from "lucide-react";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { Button, Drawer } from "@/Components/GuildUI";
import { institutionQuote } from "@/Data/institutions";
import ServicePrice from "@/Components/GuildUI/ServicePrice";
import ForgeServices from "./components/ForgeServices";
import TrainingForm from "./components/TrainingForm";

export default function GuildServiceDrawer({
  institutionId,
  memberId,
  onClose,
}: {
  institutionId: string;
  memberId?: string;
  onClose: () => void;
}) {
  const state = useGuildPrototypeStore();
  const [selected, setSelected] = useState(memberId ?? "");
  const close = useCallback(() => onClose(), [onClose]);
  const institution = state.institutions.find(
    (entry) => entry.id === institutionId,
  );
  if (!institution) return null;
  const quote = institutionQuote(institution);
  const academy = institution.type === "academy";
  const Icon = academy
    ? GraduationCap
    : institution.type === "healing"
      ? HeartPulse
      : Hammer;
  const used = state.members.filter(
    (member) => member.status === (academy ? "academy" : "treatment"),
  ).length;
  const eligible = state.members.filter(
    (member) =>
      ["ready", "rest"].includes(member.status) &&
      (!academy || (member.health >= 70 && !member.injury)),
  );
  const member = eligible.find((member) => member.id === selected);
  return (
    <Drawer
      title={institution.name}
      eyebrow={academy ? "PENDIDIKAN ANGGOTA" : "LAYANAN LEMBAGA"}
      onClose={close}
    >
      <div className={`member-service-heading g-accent-${institution.accent}`}>
        <Icon size={30} strokeWidth={1} />
        <p>{institution.subtitle}</p>
      </div>
      <p className="g-section-note relation-quote-note">
        Hubungan {institution.relationship}/100 · {quote.tier.label}
      </p>
      {institution.type === "forge" ? (
        <ForgeServices institution={institution} />
      ) : (
        <>
          <p className="g-section-note">
            {Math.max(0, institution.capacity - used)} dari{" "}
            {institution.capacity} tempat tersedia.
          </p>
          <label className="member-shop-label">
            Anggota
            <select
              className="g-select"
              value={selected}
              onChange={(event) => setSelected(event.target.value)}
              aria-label="Pilih anggota untuk layanan"
            >
              <option value="">Pilih anggota…</option>
              {eligible.map((member) => (
                <option value={member.id} key={member.id}>
                  {member.name} · {member.job}
                  {member.injury ? " · Cedera" : ""}
                </option>
              ))}
            </select>
          </label>
          {academy ? (
            member ? (
              <TrainingForm
                key={member.id}
                member={member}
                institution={institution}
                full={used >= institution.capacity}
                onClose={close}
              />
            ) : (
              <p className="g-section-note">
                Pilih anggota untuk menyusun program latihan.
              </p>
            )
          ) : (
            <>
              <p className="g-body-copy">
                Perawatan memulihkan kesehatan, stamina, dan mood serta
                menangani cedera.
              </p>
              <div className="g-invoice">
                <span>Durasi</span>
                <strong>
                  {quote.baseDays !== quote.days ? (
                    <>
                      <del>{quote.baseDays} hari</del> →{" "}
                    </>
                  ) : null}
                  {quote.days} hari
                </strong>
                <span>Biaya dari kas guild</span>
                <ServicePrice base={quote.baseCost} amount={quote.cost} />
              </div>
              <div className="g-drawer-actions">
                <Button variant="secondary" onClick={close}>
                  Tutup
                </Button>
                <Button
                  disabled={
                    state.busy ||
                    !member ||
                    used >= institution.capacity ||
                    state.gold < quote.cost
                  }
                  onClick={async () => {
                    if (await state.schedule(selected, institution.id)) close();
                  }}
                >
                  Jadwalkan perawatan
                </Button>
              </div>
            </>
          )}
        </>
      )}
    </Drawer>
  );
}
