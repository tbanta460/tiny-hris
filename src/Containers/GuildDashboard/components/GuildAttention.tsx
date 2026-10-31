"use client";
import { HeartPulse, ScrollText, Sprout } from "lucide-react";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { Panel, TextLink } from "@/Components/GuildUI";

export default function GuildAttention() {
  const { members, requests, applicants } = useGuildPrototypeStore();
  const hurt = members.find(
    (member) => member.injury && member.status !== "treatment",
  );
  const urgent = requests.find(
    (request) => request.status === "open" && request.id === "mine",
  );
  return (
    <Panel title="Perlu perhatian" eyebrow="DI MEJA ANDA">
      {hurt ? (
        <article className="g-attention">
          <HeartPulse size={17} />
          <div>
            <h3>{hurt.name.split(" ")[0]} membutuhkan perawatan</h3>
            <p>{hurt.injury}. Whitehaven dapat membantu pemulihannya.</p>
            <TextLink href={`/adventurers/${hurt.id}`}>
              Periksa kondisi
            </TextLink>
          </div>
        </article>
      ) : null}
      {urgent ? (
        <article className="g-attention">
          <ScrollText size={17} />
          <div>
            <h3>Tambang Emberfall belum aman</h3>
            <p>
              Gangguan monster mulai memengaruhi pasokan bijih. Ada permintaan
              baru dari mandor.
            </p>
            <TextLink href="/requests">Baca permintaan</TextLink>
          </div>
        </article>
      ) : null}
      <article className="g-attention">
        <Sprout size={17} />
        <div>
          <h3>
            {applicants.length
              ? `${applicants.length} calon anggota menunggu`
              : "Pendaftaran sudah ditinjau"}
          </h3>
          <p>
            Sesuaikan penerimaan anggota dengan kebutuhan tim dan kemampuan
            guild.
          </p>
          <TextLink href="/recruitment">Tinjau pendaftaran</TextLink>
        </div>
      </article>
    </Panel>
  );
}
