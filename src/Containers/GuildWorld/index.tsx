"use client";
import { useState } from "react";
import GuildShell from "@/Components/GuildShell";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import WorldAtlas from "./components/WorldAtlas";
import MonsterBestiary from "./components/MonsterBestiary";
import DispatchDrawer from "@/Containers/GuildRequests/components/DispatchDrawer";

export default function GuildWorldContainer() {
  const [tab, setTab] = useState<"world" | "monsters">("world");
  const [request, setRequest] = useState<string | null>(null);
  const state = useGuildPrototypeStore();
  return (
    <GuildShell section="Atlas & Bestiari">
      <header className="g-page-heading">
        <div>
          <span className="g-eyebrow">CATATAN PENJELAJAH SILVERBRANCH</span>
          <h1>Atlas & Bestiari</h1>
          <p>
            Kenali tempat, jalur, dan makhluk yang menentukan kehidupan
            Valenwood.
          </p>
        </div>
      </header>
      <div
        className="g-tabs w-page-tabs"
        role="tablist"
        aria-label="Buku penjelajah"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "world"}
          className={tab === "world" ? "is-active" : ""}
          onClick={() => setTab("world")}
        >
          Peta & Wilayah
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "monsters"}
          className={tab === "monsters" ? "is-active" : ""}
          onClick={() => setTab("monsters")}
        >
          Bestiari Monster
        </button>
      </div>
      {tab === "world" ? (
        <WorldAtlas onRequest={setRequest} />
      ) : (
        <MonsterBestiary />
      )}
      {request && state.requests.some((entry) => entry.id === request) ? (
        <DispatchDrawer requestId={request} onClose={() => setRequest(null)} />
      ) : null}
    </GuildShell>
  );
}
