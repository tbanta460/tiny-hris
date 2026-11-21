"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { jobAbilities, skillById } from "@/Data/memberSkills";
import { useSkillsQuery } from "@/Stores/api/catalog/useSkillsQuery";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import SkillCard from "@/Components/MemberSkills/SkillCard";
import type { AdventurerJob } from "@/Types/guild";

const jobs = Object.keys(jobAbilities) as AdventurerJob[];
export default function GuildSkills() {
  const selected = skillById(useSearchParams().get("skill") ?? "");
  const state = useGuildData(),
    query = useSkillsQuery(state.account.id);
  const [tab, setTab] = useState<"jobs" | "skills">(
    selected ? "skills" : "jobs",
  );
  const [job, setJob] = useState<AdventurerJob | "">(
    selected?.job ?? "Warrior",
  );
  const [kind, setKind] = useState("");
  const [search, setSearch] = useState("");
  const all = query.data ?? [];
  const visible = all.filter(
    (s) =>
      (!job || s.job === job) &&
      (!kind || s.kind === kind) &&
      (!search ||
        `${s.name} ${s.focus}`.toLowerCase().includes(search.toLowerCase())),
  );
  return (
    <div className="skills-page">
      <div className="g-page-heading">
        <h1>Jobs & Skills</h1>
      </div>
      <div
        className="skills-tabs"
        role="tablist"
        aria-label="Job and skill reference"
      >
        <button
          role="tab"
          aria-selected={tab === "jobs"}
          onClick={() => {
            setTab("jobs");
            if (!job) setJob("Warrior");
          }}
        >
          Jobs
        </button>
        <button
          role="tab"
          aria-selected={tab === "skills"}
          onClick={() => {
            setTab("skills");
            setJob("");
          }}
        >
          Skills
        </button>
      </div>
      {tab === "jobs" ? (
        <>
          <div className="skill-job-tabs">
            {jobs.map((id) => (
              <button
                key={id}
                aria-pressed={job === id}
                onClick={() => setJob(id)}
              >
                {id}
              </button>
            ))}
          </div>
          {job ? (
            <section className="skill-innate">
              <h2>{job}</h2>
              <strong>{jobAbilities[job].name}</strong>
              <small>Innate · no slot required</small>
              <p>{jobAbilities[job].description}</p>
            </section>
          ) : null}
        </>
      ) : null}
      <div className="w-bestiary-filters">
        <label>
          Search skills
          <input
            value={search}
            type="search"
            placeholder="Name or field…"
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        {tab === "skills" ? (
          <label>
            Job
            <select
              value={job}
              onChange={(e) => setJob(e.target.value as AdventurerJob | "")}
            >
              <option value="">All jobs</option>
              {jobs.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label>
          Skill type
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">Active & passive</option>
            <option value="active">Active</option>
            <option value="passive">Passive</option>
          </select>
        </label>
      </div>
      {query.isPending ? (
        <p role="status">Opening skill records…</p>
      ) : query.error ? (
        <p role="alert">{query.error.message}</p>
      ) : (
        <>
          {selected ? (
            <section className="skills-selected" aria-label="Selected skill">
              <SkillCard skill={selected} />
            </section>
          ) : null}
          <div className="skills-catalog">
            {visible
              .filter((s) => s.id !== selected?.id)
              .map((s) => (
                <SkillCard key={s.id} skill={s} />
              ))}
          </div>
          {!visible.length ? <p>No skills match these filters.</p> : null}
        </>
      )}
    </div>
  );
}
