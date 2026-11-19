"use client";
import { BookOpen } from "lucide-react";
import { Badge, Button, EmptyState, Panel } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";

import { useReportsListQuery } from "@/Stores/api/reports/useReportsListQuery";

export default function MemberHistory({ memberId }: { memberId: string }) {
  const account = useGuildData((state) => state.account);
  const query = useReportsListQuery(account.id, { memberId });
  const reports =
    query.data?.pages.flatMap((page) => page.data.reports ?? []) ?? [];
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
      {query.isPending ? <p role="status">Membuka riwayat…</p> : null}
      {query.error ? <p role="alert">{query.error.message}</p> : null}
      {query.hasNextPage ? (
        <Button
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          Muat riwayat berikutnya
        </Button>
      ) : null}
    </Panel>
  );
}
