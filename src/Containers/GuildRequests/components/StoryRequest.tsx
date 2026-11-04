import { ArrowRight, Infinity } from "lucide-react";
import { Badge, Button } from "@/Components/GuildUI";
import type { GuildRequest } from "@/Types/guild";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";

export default function StoryRequest({
  request,
  onSelect,
}: {
  request?: GuildRequest;
  onSelect: (id: string) => void;
}) {
  const started = useGuildPrototypeStore((state) =>
    request ? state.storyStarted[request.id] !== undefined : false,
  );
  return (
    <section className="g-story-card">
      <div>
        <span className="g-eyebrow">
          THE AUREL CHRONICLES · BAB {request?.id === "story-2" ? "II" : "I"}
        </span>
        <h2>{request?.title ?? "Bab ini telah diselesaikan"}</h2>
        <p>
          {request?.description ??
            "Guild telah membawa kabar penting bagi kerajaan. Perjalanan berikutnya akan ditulis pada pengembangan cerita selanjutnya."}
        </p>
        <div style={{ marginTop: 12 }}>
          <Badge>
            <Infinity size={11} />
            Tanpa tenggat waktu
          </Badge>{" "}
          {request?.status === "active" ? (
            <Badge>Tim sedang menyelidiki</Badge>
          ) : request ? (
            <Badge>{started ? "Bab dimulai" : "Belum dimulai"}</Badge>
          ) : null}
        </div>
        {request ? (
          <Button onClick={() => onSelect(request.id)}>
            Baca surat kerajaan
            <ArrowRight size={14} />
          </Button>
        ) : null}
      </div>
      <div className="g-story-art">
        <svg viewBox="0 0 180 150" fill="none" aria-hidden="true">
          <circle
            cx="92"
            cy="68"
            r="54"
            stroke="currentColor"
            strokeDasharray="2 6"
            opacity=".45"
          />
          <circle cx="92" cy="68" r="43" stroke="currentColor" opacity=".25" />
          <path
            d="M58 119V66L71 57V38L86 27v40h12V27l15 11v19l13 9v53M44 119h97M70 119V81l10-8m24 0 11 8v38M85 119V98l7-5 7 5v21M57 69l-12-8m80 8 12-8M76 39V20l16-11 16 11v19M85 40v12m14-12v12"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="m18 125 16-28 19 28m79 0 18-35 18 35M92 4v-6"
            stroke="currentColor"
            opacity=".6"
          />
          <path d="M76 139h33" stroke="currentColor" />
        </svg>
      </div>
    </section>
  );
}
