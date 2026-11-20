"use client";
import { BedDouble, Library, HeartPulse, Backpack, Plus } from "lucide-react";
import { Button, Meter, Panel } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";

export default function GuildFacilities() {
  const { members, capacity, expand, gold } = useGuildData();
  return (
    <Panel title="Room to grow" eyebrow="GUILD FACILITIES">
      <div className="g-facility-grid">
        <article className="g-facility">
          <BedDouble size={24} strokeWidth={1.3} />
          <h3>Adventurer lodging</h3>
          <p>
            {members.filter((entry) => entry.status !== "dead").length} of{" "}
            {capacity} places occupied. Suitable accommodation supports member
            wellbeing.{" "}
          </p>
          <Meter
            value={
              (members.filter((entry) => entry.status !== "dead").length /
                capacity) *
              100
            }
            label="Lodging capacity"
          />
          <Button
            style={{ marginTop: 16 }}
            disabled={gold < 600 || capacity >= 12}
            variant="secondary"
            onClick={expand}
          >
            <Plus size={13} /> Add 2 places · 600 silver{" "}
          </Button>
        </article>
        <article className="g-facility">
          <Library size={24} strokeWidth={1.3} />
          <h3>Study room</h3>
          <p>
            {" "}
            A place to read reports and plan development. Specialized education
            is available through Solmere Academy.{" "}
          </p>
          <span className="g-section-note">Basic facility · available</span>
        </article>
        <article className="g-facility">
          <HeartPulse size={24} strokeWidth={1.3} />
          <h3>Resting room</h3>
          <p>
            {" "}
            Members can be scheduled to rest. Injuries are treated with
            Whitehaven’s healers.{" "}
          </p>
          <span className="g-section-note">Basic facility · available</span>
        </article>
        <article className="g-facility">
          <Backpack size={24} strokeWidth={1.3} />
          <h3>Equipment warehouse</h3>
          <p>
            {" "}
            Members may purchase guild stock. Purchased equipment stays in its
            owner’s personal inventory.{" "}
          </p>
          <span className="g-section-note">Basic facility · available</span>
        </article>
      </div>
    </Panel>
  );
}
