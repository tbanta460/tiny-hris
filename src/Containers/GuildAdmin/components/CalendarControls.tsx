"use client";
import { useState } from "react";
import Link from "next/link";
import { calendarAt, calendarLabel, seasons } from "@/Data/calendar";
import { nextCalendarDate, graduationPeriod } from "@/Data/academyGraduation";
import { Button } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";

export default function CalendarControls() {
  const state = useGuildPrototypeStore();
  const current = calendarAt(state.day);
  const [season, setSeason] = useState(current.seasonIndex);
  const [day, setDay] = useState(current.dayOfSeason);
  const period = graduationPeriod(state.day);
  const offers = state.applicants.filter(
    (applicant) => !!applicant.recommendation,
  );
  return (
    <section className="g-panel calendar-debug">
      <span className="g-eyebrow">KALENDER PENGUJIAN</span>
      <h2>Musim & kelulusan akademi</h2>
      <p>Sekarang: {calendarLabel(state.day)}</p>
      <div className="calendar-debug-fields">
        <label>
          Musim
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
          Hari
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
      <p>Tujuan: {calendarLabel(nextCalendarDate(state.day, season, day))}</p>
      <Button
        disabled={state.busy}
        onClick={() => state.runCommand(["adminSetCalendar", season, day])}
      >
        Terapkan kalender
      </Button>
      <div className="calendar-debug-presets">
        {[
          [2, 26, "Awal rekomendasi"],
          [3, 5, "Hari terakhir"],
          [3, 6, "Setelah penutupan"],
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
          ? `${offers.length} calon direkomendasikan · tersisa ${period.remaining} hari.`
          : "Rekomendasi tersedia dari Hari 26 Musim Gugur hingga Hari 5 Musim Dingin."}
      </p>
      <Link className="g-text-link" href="/recruitment?source=academy">
        Tinjau rekomendasi lulusan →
      </Link>
      <details className="c-fold">
        <summary>Cara kerja perpindahan kalender</summary>
        <p>
          Kalender maju ke tanggal berikutnya yang dipilih. Tanggal yang sudah
          lewat memakai tahun berikutnya. Tidak menjalankan biaya atau
          perkembangan harian. Sisa waktu kegiatan dan event aktif
          dipertahankan; jadwal musim tujuan disiapkan ulang mulai hari
          berikutnya.
        </p>
      </details>
    </section>
  );
}
