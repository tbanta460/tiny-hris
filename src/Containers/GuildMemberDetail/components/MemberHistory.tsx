"use client";
import { BookOpen } from "lucide-react";
import { Badge, EmptyState, Panel } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";

export default function MemberHistory({ memberId }: { memberId: string }) {
  const reports = useGuildPrototypeStore((state) => state.reports);
  const history = reports.filter((report) =>
    report.memberIds?.includes(memberId),
  );
  return (
    <Panel
      title="Catatan perjalanan"
      eyebrow="PRESTASI, PENDIDIKAN & PENGALAMAN"
    >
      <div className="g-member-task-list">
        {history.length ? (
          history.map((report) => (
            <article key={report.id}>
              <Badge>Hari {report.day}</Badge>
              <h3 style={{ marginTop: 8 }}>{report.title}</h3>
              <p>{report.body}</p>
            </article>
          ))
        ) : (
          <EmptyState
            icon={BookOpen}
            title="Halaman pertama masih kosong"
            description="Penugasan, pendidikan, dan perawatan yang selesai akan tercatat di sini."
          />
        )}
      </div>
    </Panel>
  );
}
