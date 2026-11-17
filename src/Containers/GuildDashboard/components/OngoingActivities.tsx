"use client";
import { Compass, GraduationCap } from "lucide-react";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import {
  Badge,
  EmptyState,
  Meter,
  Panel,
  TextLink,
} from "@/Components/GuildUI";

export default function OngoingActivities() {
  const { day, expeditions, requests, members } = useGuildPrototypeStore();
  const active = expeditions.filter((entry) => entry.status === "active");
  const students = members.filter((member) => member.status === "academy");
  return (
    <Panel
      title="Kegiatan yang berlangsung"
      action={<TextLink href="/reports">Buku laporan</TextLink>}
    >
      {active.map((expedition) => {
        const request = requests.find(
          (entry) => entry.id === expedition.requestId,
        )!;
        const remaining = expedition.returnDay - day;
        return (
          <article className="g-activity" key={expedition.id}>
            <span className="g-activity-icon">
              <Compass size={17} />
            </span>
            <div className="g-activity-content">
              <div className="g-activity-title">
                <h3>{request.title}</h3>
                <Badge tone="blue">Ekspedisi</Badge>
              </div>
              <p>
                {expedition.memberIds
                  .map(
                    (id) =>
                      members
                        .find((member) => member.id === id)
                        ?.name.split(" ")[0],
                  )
                  .join(", ")}{" "}
                · {request.location}
              </p>
              <Meter
                value={
                  ((day - expedition.departedDay) /
                    Math.max(
                      1,
                      expedition.returnDay - expedition.departedDay,
                    )) *
                  100
                }
                tone="gold"
                label={`Progress ${request.title}`}
              />
              <div className="g-activity-caption">
                <span>Dalam perjalanan</span>
                <span>{remaining} hari lagi</span>
              </div>
            </div>
          </article>
        );
      })}
      {students.map((member) => (
        <article className="g-activity" key={member.id}>
          <span className="g-activity-icon">
            <GraduationCap size={17} />
          </span>
          <div className="g-activity-content">
            <div className="g-activity-title">
              <h3>Pendidikan {member.name.split(" ")[0]}</h3>
              <Badge tone="violet">Akademi</Badge>
            </div>
            <p>{member.activity}</p>
            <Meter
              value={Math.max(
                0,
                Math.min(
                  100,
                  ((day - (member.training?.startedDay ?? day)) /
                    Math.max(
                      1,
                      (member.availableDay ?? day) -
                        (member.training?.startedDay ?? day),
                    )) *
                    100,
                ),
              )}
              tone="violet"
              label={`Progress pendidikan ${member.name}`}
            />
            <div className="g-activity-caption">
              <span>Latihan berlangsung</span>
              <span>{(member.availableDay ?? day) - day} hari lagi</span>
            </div>
          </div>
        </article>
      ))}
      {!active.length && !students.length ? (
        <EmptyState
          title="Semua sudah kembali"
          description="Susun penugasan berikutnya atau beri anggota kesempatan untuk belajar dan beristirahat."
        />
      ) : null}
    </Panel>
  );
}
