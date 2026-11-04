"use client";
import { useCallback, useState } from "react";
import {
  Check,
  ArrowRight,
  GraduationCap,
  HeartPulse,
  Hammer,
} from "lucide-react";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { Badge, Button, Drawer, Gold, Meter } from "@/Components/GuildUI";
import { formatGold } from "@/Data/guildPrototype";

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
  const close = useCallback(onClose, [onClose]);
  const institution = state.institutions.find(
    (entry) => entry.id === institutionId,
  );
  if (!institution) return null;
  const Icon =
    institution.type === "academy"
      ? GraduationCap
      : institution.type === "healing"
        ? HeartPulse
        : Hammer;
  const status = institution.type === "academy" ? "academy" : "treatment";
  const used = state.members.filter(
    (member) => member.status === status,
  ).length;
  const eligible = state.members.filter(
    (member) =>
      ["ready", "rest"].includes(member.status) &&
      (institution.type !== "academy" ||
        (member.health >= 70 && !member.injury)),
  );
  return (
    <Drawer
      title={institution.name}
      eyebrow="RELASI & LAYANAN LEMBAGA"
      onClose={close}
    >
      <div
        className={`g-institution-banner g-accent-${institution.accent}`}
        style={{ borderRadius: 5, marginBottom: 20 }}
      >
        <Icon size={55} strokeWidth={1} />
      </div>
      <p className="g-body-copy">{institution.description}</p>
      <div className="g-institution-relationship">
        <div>
          <span>Hubungan dengan guild</span>
          <strong>{institution.relationship}/100</strong>
        </div>
        <Meter
          value={institution.relationship}
          tone="green"
          label="Hubungan lembaga"
        />
      </div>
      <ul className="g-services">
        {institution.services.map((service) => (
          <li key={service}>
            <Check size={13} />
            {service}
          </li>
        ))}
      </ul>
      {institution.type === "forge" ? (
        <>
          <div className="g-callout">
            <Hammer size={18} />
            <p>
              Layanan awal: pemeliharaan seluruh perlengkapan yang tersedia di
              gudang. Perlengkapan yang sedang dipakai anggota tetap pada
              kondisinya.
            </p>
          </div>
          <div className="g-invoice">
            <span>Biaya pemeliharaan</span>
            <Gold amount="70" />
          </div>
          <div className="g-drawer-actions">
            <Button variant="secondary" onClick={close}>
              Tutup
            </Button>
            <Button
              disabled={state.busy || state.gold < 70}
              onClick={async () => {
                if (await state.repair()) close();
              }}
            >
              Rawat perlengkapan
              <ArrowRight size={14} />
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="g-detail-info">
            <div>
              <span>Biaya per anggota</span>
              <strong>{formatGold(institution.price)} G</strong>
            </div>
            <div>
              <span>Durasi kegiatan</span>
              <strong>{institution.duration} hari</strong>
            </div>
            <div>
              <span>Kapasitas tersedia</span>
              <strong>
                {Math.max(0, institution.capacity - used)} dari{" "}
                {institution.capacity} tempat
              </strong>
            </div>
            <div>
              <span>Status kerja sama</span>
              <strong>
                {institution.partnership ? "Mitra aktif" : "Layanan umum"}
              </strong>
            </div>
          </div>
          <h3 className="g-section-label">PILIH ANGGOTA YANG AKAN DIKIRIM</h3>
          <label>
            <span className="g-section-note">
              Anggota harus berada di guild dan tidak sedang menjalankan
              kegiatan lain.
            </span>
            <select
              className="g-select"
              style={{ marginTop: 12 }}
              value={selected}
              onChange={(event) => setSelected(event.target.value)}
              aria-label="Pilih anggota untuk layanan"
            >
              <option value="">Pilih anggota…</option>
              {eligible.map((member) => (
                <option value={member.id} key={member.id}>
                  {member.name} · {member.job} {member.injury ? "· Cedera" : ""}
                </option>
              ))}
            </select>
          </label>
          <div className="g-callout">
            <Icon size={18} />
            <p>
              {institution.type === "academy"
                ? "Anggota mengikuti pelatihan job, lalu kembali membawa penilaian mentor dan peningkatan penguasaan. Mereka tidak dapat diutus selama pendidikan."
                : "Anggota menjalani perawatan hingga selesai. Kondisi kesehatan, kelelahan, dan mood mereka akan membaik saat kembali."}
            </p>
          </div>
          <div className="g-drawer-actions">
            <Button variant="secondary" onClick={close}>
              Pertimbangkan dulu
            </Button>
            <Button
              disabled={
                state.busy ||
                !selected ||
                used >= institution.capacity ||
                state.gold < institution.price
              }
              onClick={async () => {
                if (await state.schedule(selected, institution.id)) close();
              }}
            >
              {institution.type === "academy"
                ? "Daftarkan pendidikan"
                : "Jadwalkan perawatan"}
              <ArrowRight size={14} />
            </Button>
          </div>
        </>
      )}
      <div style={{ marginTop: 20 }}>
        <Badge tone="gold">Layanan dalam skenario prototype</Badge>
      </div>
    </Drawer>
  );
}
