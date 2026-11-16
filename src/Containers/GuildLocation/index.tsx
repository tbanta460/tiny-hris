"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import LocationDossier from "@/Components/GuildWorld/LocationDossier";
import DispatchDrawer from "@/Containers/GuildRequests/components/DispatchDrawer";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";

export default function GuildLocationContainer({
  locationId,
}: {
  locationId: string;
}) {
  const known = useGuildPrototypeStore(
    (state) => state.world.discovered[locationId] !== undefined,
  );
  const [request, setRequest] = useState<string | null>(null);
  return (
    <div className="guild-location-page">
      <Link href="/world" className="guild-back-link">
        <ArrowLeft size={14} />
        Peta Wilayah
      </Link>
      {known ? (
        <LocationDossier id={locationId} onRequest={setRequest} asPage />
      ) : (
        <div className="g-panel">
          <h1>Lokasi belum dikenal</h1>
          <p>Jalur menuju tempat ini belum terbuka.</p>
        </div>
      )}
      {request ? (
        <DispatchDrawer requestId={request} onClose={() => setRequest(null)} />
      ) : null}
    </div>
  );
}
