"use client";
import { BedDouble, Library, HeartPulse, Backpack, Plus } from "lucide-react";
import { Button, Meter, Panel } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";

export default function GuildFacilities() {
  const { members, capacity, expand, gold } = useGuildPrototypeStore();
  return (
    <Panel title="Tempat untuk tumbuh" eyebrow="FASILITAS GUILD">
      <div className="g-facility-grid">
        <article className="g-facility">
          <BedDouble size={24} strokeWidth={1.3} />
          <h3>Penginapan petualang</h3>
          <p>
            {members.filter((entry) => entry.status !== "dead").length} dari{" "}
            {capacity} tempat terisi. Ruang tinggal yang layak membantu
            kesejahteraan anggota.
          </p>
          <Meter
            value={
              (members.filter((entry) => entry.status !== "dead").length /
                capacity) *
              100
            }
            label="Kapasitas penginapan"
          />
          <Button
            style={{ marginTop: 16 }}
            disabled={gold < 600 || capacity >= 12}
            variant="secondary"
            onClick={expand}
          >
            <Plus size={13} />
            Tambah 2 tempat · 600 G
          </Button>
        </article>
        <article className="g-facility">
          <Library size={24} strokeWidth={1.3} />
          <h3>Ruang belajar</h3>
          <p>
            Tempat anggota membaca laporan dan merencanakan perkembangan.
            Pendidikan khusus tersedia melalui Akademi Solmere.
          </p>
          <span className="g-section-note">Fasilitas dasar · tersedia</span>
        </article>
        <article className="g-facility">
          <HeartPulse size={24} strokeWidth={1.3} />
          <h3>Ruang istirahat</h3>
          <p>
            Anggota dapat dijadwalkan beristirahat. Penanganan cedera dilakukan
            bersama tabib di Balai Whitehaven.
          </p>
          <span className="g-section-note">Fasilitas dasar · tersedia</span>
        </article>
        <article className="g-facility">
          <Backpack size={24} strokeWidth={1.3} />
          <h3>Gudang perlengkapan</h3>
          <p>
            Semua aset guild dicatat dan dipinjamkan kepada anggota.
            Perlengkapan dapat dipelihara bersama Bengkel Ironroot.
          </p>
          <span className="g-section-note">Fasilitas dasar · tersedia</span>
        </article>
      </div>
    </Panel>
  );
}
