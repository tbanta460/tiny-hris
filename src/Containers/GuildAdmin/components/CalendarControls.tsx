"use client";
import { useState } from "react";
import Link from "next/link";
import { calendarAt, calendarLabel, seasons } from "@/Data/calendar";
import { nextCalendarDate, graduationPeriod } from "@/Data/academyGraduation";
import { Button } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";

export default function CalendarControls() {
  const state = useGuildData();
  const current = calendarAt(state.day);
  const [season, setSeason] = useState(current.seasonIndex);
  const [day, setDay] = useState(current.dayOfSeason);
  const period = graduationPeriod(state.day);
  const offers = state.applicants.filter(
    (applicant) => !!applicant.recommendation,
  );
  return (
    <section className="g-panel calendar-debug">
      <span className="g-eyebrow">TEST CALENDAR</span>
      <h2>Seasons & academy graduation</h2>
      <p>Current: {calendarLabel(state.day)}</p>
      <div className="calendar-debug-fields">
        <label>
          {" "}
          Season{" "}
          <select
            className="g-select"
            value={season}
            onChange={(event) => setSeason(Number(event.target.value))}
          >
            {seasons.map((item, index) => (
              <option key={item.id} value={index}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {" "}
          Day{" "}
          <select
            className="g-select"
            value={day}
            onChange={(event) => setDay(Number(event.target.value))}
          >
            {Array.from({ length: 30 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p>
        Destination: {calendarLabel(nextCalendarDate(state.day, season, day))}
      </p>
      <Button
        disabled={state.busy}
        onClick={() => state.runCommand(["adminSetCalendar", season, day])}
      >
        {" "}
        Apply calendar{" "}
      </Button>
      <div className="calendar-debug-presets">
        {[
          [2, 26, "Recommendations open"],
          [3, 5, "Last day"],
          [3, 6, "After closing"],
        ].map(([s, d, label]) => (
          <Button
            key={label}
            variant="secondary"
            disabled={state.busy}
            onClick={() => {
              setSeason(Number(s));
              setDay(Number(d));
              void state.runCommand(["adminSetCalendar", Number(s), Number(d)]);
            }}
          >
            {label}
          </Button>
        ))}
      </div>
      <p>
        {period.active
          ? `${offers.length} recommended candidates · remaining ${period.remaining} days.`
          : "Recommendations are available from Autumn 26 through Winter 5."}
      </p>
      <Link className="g-text-link" href="/recruitment?source=academy">
        {" "}
        Review graduate recommendations →{" "}
      </Link>
      <details className="c-fold">
        <summary>How calendar changes work</summary>
        <p>
          {" "}
          Move to the next occurrence of the selected date. Past dates use the
          following year. Daily costs and simulation are not processed.
          Remaining activity and event durations are preserved;
          destination-season schedules are regenerated from the following
          day.{" "}
        </p>
      </details>
    </section>
  );
}
