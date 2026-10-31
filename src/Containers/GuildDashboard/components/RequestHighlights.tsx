"use client";
import { ArrowUpRight, Pickaxe, ScrollText } from "lucide-react";
import Link from "next/link";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { formatGold } from "@/Data/guildPrototype";
import { Gold, Panel, TextLink } from "@/Components/GuildUI";

export default function RequestHighlights() {
  const allRequests = useGuildPrototypeStore((state) => state.requests);
  const requests = allRequests.filter((request) => request.status === "open");
  return (
    <Panel
      title="Dari papan permintaan"
      action={<TextLink href="/requests">Lihat papan</TextLink>}
    >
      {requests.slice(0, 2).map((request) => (
        <article className="g-request-preview" key={request.id}>
          <span className="g-request-preview-icon">
            {request.kind === "story" ? (
              <ScrollText size={19} />
            ) : (
              <Pickaxe size={19} />
            )}
          </span>
          <div>
            <h3>{request.title}</h3>
            <p>
              {request.issuer} · {request.duration} hari
            </p>
          </div>
          <Gold amount={formatGold(request.reward)} />
          <Link href="/requests" aria-label={`Baca ${request.title}`}>
            <ArrowUpRight size={15} />
          </Link>
        </article>
      ))}
    </Panel>
  );
}
