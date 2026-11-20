import { calendarAt, calendarLabel } from "@/Data/calendar";
import { attackTiers } from "@/Data/monsterAttack";
import { locationById } from "@/Data/world";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";

export default function SeasonSchedule() {
  const state = useGuildData();
  const date = calendarAt(state.day);
  const entries = state.eventSystem!.schedule.filter(
    (entry) => entry.seasonKey === `${date.year}-${date.seasonIndex}`,
  );
  const labels = {
    scheduled: "Scheduled",
    active: "Running",
    done: "Completed",
    skipped: "Skipped",
  };
  return (
    <section className="g-panel a-schedule">
      <span className="g-eyebrow">ADMIN ONLY</span>
      <h2>
        {" "}
        Schedule {date.season.name} · Year {date.year}
      </h2>
      <p>
        {" "}
        This list is generated once. It affects the world only when its date
        arrives. Each region has at most one event per effect group in each
        window, with at least 10 days between triggers.{" "}
      </p>
      {entries.length ? (
        <div className="a-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Window</th>
                <th>Target</th>
                <th>Severity</th>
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
        <p> No attacks are scheduled this season. Windows may remain empty. </p>
      )}
    </section>
  );
}
