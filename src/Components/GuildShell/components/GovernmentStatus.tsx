"use client";
import Link from "next/link";
import { ShieldAlert, LockKeyhole, ScrollText } from "lucide-react";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import {
  COLLAPSE_DAYS,
  COLLAPSE_THRESHOLD,
  governmentPhaseLabels,
  governmentLocked,
} from "@/Data/government";
import { Button } from "@/Components/GuildUI";

export default function GovernmentStatus({
  onRestart,
}: {
  onRestart: () => void;
}) {
  const state = useGuildData(),
    g = state.government;
  if (!g || g.phase === "normal") return null;
  if (g.phase === "warning")
    return (
      <section className="government-notice" role="alert">
        <ShieldAlert size={24} />
        <div>
          <h2>Regional collapse warning</h2>
          <p>
            All five regional needs are critically low. Restore conditions
            before government takeover becomes irreversible.
          </p>
          <p className="government-caption">
            {g.criticalDays}/{COLLAPSE_DAYS} consecutive critical days ·
            threshold {COLLAPSE_THRESHOLD}/100 for every indicator.
          </p>
          <Link href="/dashboard">Review regional conditions →</Link>
        </div>
      </section>
    );
  const closed = g.phase === "closed";
  const description = {
    takeover:
      "Valencia has taken control of relief operations. Royal troops, healers, and food convoys are approaching. Guild operations are suspended.",
    stabilizing:
      "Relief teams are securing settlements, restoring supplies, and treating residents. Follow their progress in the daily reports.",
    secured:
      "The roads are open and food is reaching homes again. The region is finally safe. Royal officers are expected at the guildhall.",
    closed: `Royal officers have arrested the guildmaster and sealed the guildhall. ${state.guildName} has been dissolved. The region has survived, but your guild's journey ends here.`,
    normal: "",
    warning: "",
  }[g.phase];
  const steps = [
    "Takeover",
    "Relief operations",
    "Region secured",
    "Guild dissolved",
  ];
  const current = {
    takeover: 0,
    stabilizing: 1,
    secured: 2,
    closed: 3,
    normal: 0,
    warning: 0,
  }[g.phase];
  return (
    <section
      className={`government-ending ${closed ? "is-closed" : ""}`}
      aria-labelledby="government-title"
    >
      <div className="government-seal">
        {closed ? <LockKeyhole size={32} /> : <ShieldAlert size={32} />}
      </div>
      <span className="g-eyebrow">
        {closed ? "BAD ENDING · GAME OVER" : "VALENCIA RELIEF OPERATIONS"}
      </span>
      <h1 id="government-title">{governmentPhaseLabels[g.phase]}</h1>
      <p>{description}</p>
      <ol className="government-steps">
        {steps.map((step, i) => (
          <li
            key={step}
            className={i <= current ? "is-reached" : ""}
            aria-current={i === current ? "step" : undefined}
          >
            <span>{i + 1}</span>
            {step}
          </li>
        ))}
      </ol>
      <dl className="government-summary">
        <div>
          <dt>Days managed</dt>
          <dd>{state.day}</dd>
        </div>
        <div>
          <dt>Guild members</dt>
          <dd>{state.counts.members}</dd>
        </div>
        <div>
          <dt>Public trust</dt>
          <dd>{state.publicTrust}/100</dd>
        </div>
      </dl>
      <div className="government-actions">
        <Link href="/reports">
          <ScrollText size={16} />
          Read the final reports
        </Link>
        {!closed && <Link href="/dashboard">View the region</Link>}
        {closed && (
          <Button disabled={state.busy} onClick={onRestart}>
            Start a new game
          </Button>
        )}
      </div>
      {!closed && governmentLocked(g) && (
        <p className="government-caption">
          Advance the day to follow relief operations. This takeover is
          irreversible.
        </p>
      )}
    </section>
  );
}
