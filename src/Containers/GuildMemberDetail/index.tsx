"use client";
import { useCallback, useState } from "react";
import Link from "next/link";
import { ArrowLeft, UsersRound } from "lucide-react";
import { EmptyState } from "@/Components/GuildUI";
import GuildServiceDrawer from "@/Components/GuildServiceDrawer";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import MemberIdentity from "./components/MemberIdentity";
import MemberOverview from "./components/MemberOverview";
import MemberProgression from "./components/MemberProgression";
import MemberHistory from "./components/MemberHistory";
import MemberEquipment from "./components/MemberEquipment";

import { useMemberDetailQuery } from "@/Stores/api/members/useMemberDetailQuery";

export default function GuildMemberDetailContainer({
  memberId,
  initialTab = "overview",
}: {
  memberId: string;
  initialTab?: string;
}) {
  const account = useGuildData((state) => state.account);
  const detail = useMemberDetailQuery(account.id, memberId);
  const members = detail.data?.data.members ?? [];
  const member = members.find((entry) => entry.id === memberId);
  const [tab, setTab] = useState(initialTab);
  const [service, setService] = useState<string | null>(null);
  const close = useCallback(() => setService(null), []);
  return (
    <>
      <header className="g-page-heading">
        <div>
          <Link className="g-text-link" href="/adventurers">
            <ArrowLeft size={12} /> Back to guild members{" "}
          </Link>
          <h1 style={{ marginTop: 12 }}>One name, many possibilities.</h1>
        </div>
        <span className="g-section-note">ADVENTURER PROFILE</span>
      </header>
      {member ? (
        <div className="g-profile-layout">
          <div>
            <MemberIdentity member={member} onService={setService} />
          </div>
          <div className="g-profile-main">
            <div
              className="g-tabs"
              role="tablist"
              aria-label="Adventurer information"
            >
              {[
                ["overview", "Profile & abilities"],
                ["progression", "Education & rank"],
                ["history", "History"],
                ["equipment", "Equipment"],
              ].map(([value, label]) => (
                <button
                  role="tab"
                  aria-selected={tab === value}
                  key={value}
                  className={tab === value ? "is-active" : ""}
                  onClick={() => setTab(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            {tab === "overview" ? (
              <MemberOverview member={member} />
            ) : tab === "progression" ? (
              <MemberProgression member={member} onService={setService} />
            ) : tab === "history" ? (
              <MemberHistory memberId={member.id} />
            ) : (
              <MemberEquipment memberId={member.id} />
            )}
          </div>
        </div>
      ) : (
        <section className="g-panel">
          <EmptyState
            icon={UsersRound}
            title="Adventurer not found"
            description="This member has not joined or is unavailable in the current scenario."
          >
            <Link className="g-button g-button-primary" href="/adventurers">
              {" "}
              Back to member roster{" "}
            </Link>
          </EmptyState>
        </section>
      )}
      {service && member ? (
        <GuildServiceDrawer
          institutionId={service}
          memberId={member.id}
          onClose={close}
        />
      ) : null}
    </>
  );
}
