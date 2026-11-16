"use client";
import { useState } from "react";
import WorldAtlas from "./components/WorldAtlas";
import MonsterBestiary from "./components/MonsterBestiary";

export default function GuildWorldContainer() {
  const [tab, setTab] = useState<"world" | "monsters">("world");
  return (
    <>
      <header className="g-page-heading">
        <h1>{tab === "world" ? "Peta Wilayah" : "Bestiari"}</h1>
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
          Wilayah
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "monsters"}
          className={tab === "monsters" ? "is-active" : ""}
          onClick={() => setTab("monsters")}
        >
          Monster
        </button>
      </div>
      {tab === "world" ? <WorldAtlas /> : <MonsterBestiary />}
    </>
  );
}
