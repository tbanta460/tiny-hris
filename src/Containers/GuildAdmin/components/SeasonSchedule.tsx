import { calendarAt, calendarLabel } from "@/Data/calendar";
import { attackTiers } from "@/Data/monsterAttack";
import { locationById } from "@/Data/world";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";

export default function SeasonSchedule() {
  const state = useGuildPrototypeStore();
  const date = calendarAt(state.day);
  const entries = state.eventSystem!.schedule.filter(
    (entry) => entry.seasonKey === `${date.year}-${date.seasonIndex}`,
  );
  const labels = {
    scheduled: "Terjadwal",
    active: "Berjalan",
    done: "Selesai",
    skipped: "Dilewati",
  };
  return (
    <section className="g-panel a-schedule">
      <span className="g-eyebrow">HANYA ADMIN</span>
      <h2>
        Jadwal {date.season.name} · Tahun {date.year}
      </h2>
      <p>
        Daftar ini dibuat sekali. Belum memengaruhi dunia sampai tanggalnya
        tiba. Maksimal satu kelompok efek yang sama per wilayah pada setiap
        rentang, dengan jeda antarpemicu minimal 10 hari.
      </p>
      {entries.length ? (
        <div className="a-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Rentang</th>
                <th>Sasaran</th>
                <th>Tingkat</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td>{calendarLabel(entry.plannedDay)}</td>
                  <td>
                    {calendarAt(entry.windowStart).dayOfSeason}–
                    {calendarAt(entry.windowEnd).dayOfSeason}
                  </td>
                  <td>
                    {locationById(entry.regionId)?.name} ·{" "}
                    {
                      locationById(entry.regionId)?.sites.find(
                        (site) => site.id === entry.siteId,
                      )?.name
                    }
                  </td>
                  <td>{attackTiers[entry.tier].label}</td>
                  <td>
                    {labels[entry.status]}
                    {entry.reason ? <small>{entry.reason}</small> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>
          Tidak ada serangan terjadwal pada musim ini. Rentang tidak wajib
          terisi.
        </p>
      )}
    </section>
  );
}
