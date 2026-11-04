import type { GuildReport, GuildState } from "@/Types/guild";

export function advanceStory(
  state: GuildState,
  day: number,
  completed: ReadonlySet<string>,
) {
  const reports: GuildReport[] = [];
  const record = (
    chapterId: string,
    key: string,
    title: string,
    body: string,
  ) => {
    reports.push({
      id: `${chapterId}-${key}`,
      day,
      title,
      body,
      chapterId,
      type: "world",
      unread: true,
    });
  };
  const opening = state.storyStarted["story-1"] === day - 1;
  if (opening) {
    record(
      "story-1",
      "opening",
      "Segel Utara bergetar",
      "Utusan kerajaan tiba bersama kabar dari Northwatch. Getaran dari menara merobohkan atap lumbung Alderfall dan merusak gandum setara dua hari konsumsi. Dewan meminta guild menyelidiki segel di menara.",
    );
  }
  if (state.storyStarted["story-2"] === day - 1) {
    record(
      "story-2",
      "opening",
      "Surat dari Arsip Eldergrove",
      "Para penjaga arsip menemukan gambar segel yang cocok dengan catatan dari Northwatch. Mereka menunggu tim guild untuk membuka ruang arsip.",
    );
  }
  if (completed.has("story-1")) {
    record(
      "story-1",
      "ending",
      "Laporan dari Northwatch",
      "Tim menemukan lambang pengikut Raja Iblis di balik segel. Dewan membuka bab penyelidikan berikutnya di Arsip Eldergrove.",
    );
  }
  if (completed.has("story-2")) {
    record(
      "story-2",
      "ending",
      "Jejak menuju Raja Iblis",
      "Arsip mengungkap bahwa segel Northwatch merupakan bagian dari jaringan lama. Guild menyerahkan salinan temuan kepada Dewan.",
    );
  }
  return { reports, grainLoss: opening ? 2 : 0 };
}
