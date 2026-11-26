import type {
  GuildReport,
  GuildRequest,
  GuildState,
  StoryId,
} from "@/Types/guild";
import { discover } from "./world";
import { caelChapters } from "@/Data/stories/cael";

type Chapter = {
  title: string;
  narrative: string;
  incident?: {
    id: string;
    kind: "assault" | "poison";
    severity: number;
    locationId: string;
  };
  quest?: Partial<GuildRequest> &
    Pick<GuildRequest, "id" | "title" | "locationId">;
  reveal?: string;
};

const main: Chapter[] = [
  {
    title: "Surat di Balai Guild",
    narrative:
      "Utusan kerajaan meletakkan surat bersegel di meja guildmaster. Seorang petani dari Alderfall menyebut cahaya asing di utara. Party pahlawan memutuskan mendengar kesaksian warga terlebih dahulu.",
  },
  {
    title: "Penyergapan di Alderfall",
    narrative:
      "Saat party pahlawan tiba di Alderfall, goblin menyerbu dari tepi ladang. Pahlawan menghalau barisan depan, sementara warga bersembunyi di lumbung. Sisa kawanan masih mengganggu jalan masuk. Kepala desa meminta tim guild mengamankan lokasi.",
    incident: {
      id: "main-assault-1",
      kind: "assault",
      severity: 18,
      locationId: "alderfall",
    },
    quest: {
      id: "main-secure-alderfall",
      title: "Amankan Alderfall setelah penyergapan",
      locationId: "alderfall",
      kind: "hunt",
      encounter: { monsterId: "goblin-scout", count: 3 },
      resolveIncidentIds: ["main-assault-1"],
    },
  },
  {
    title: "Empedu di Sumur Desa",
    narrative:
      "Sebuah Babi Hutan Batu menerobos ke dekat sumur dan menyemburkan empedu beracun. Pahlawan menumbangkannya, tetapi air sudah terpapar. Warga menutup sumur dan meminta guild membantu pemurnian. Kejadian baru ini membebani desa sesuai kondisinya sekarang.",
    incident: {
      id: "main-poison-2",
      kind: "poison",
      severity: 20,
      locationId: "alderfall",
    },
    quest: {
      id: "main-clean-well",
      title: "Murnikan sumur Alderfall",
      locationId: "alderfall",
      kind: "gathering",
      resolveIncidentIds: ["main-poison-2", "main-assault-2"],
    },
  },
  {
    title: "Jalan Menuju Eldergrove",
    narrative:
      "Di antara barang yang ditemukan di sumur, party mengenali pecahan segel dari Northwatch. Penjaga kerajaan membuka jalur utara menuju desa arsip Eldergrove. Guild kini dapat mengenal desa itu dan menentukan apakah akan memperluas wilayah layanannya.",
    reveal: "eldergrove",
  },
];

const rowan: Chapter[] = [
  {
    title: "Lencana Lama Rowan",
    narrative:
      "Rowan menunjukkan lencana penjaga yang ia simpan sejak meninggalkan garnisun. Ia meminta guildmaster mendengar kisah regunya di Gerbang Barat. Pertemuan tenang ini memperkenalkan masa lalunya.",
  },
  {
    title: "Nama di Buku Penjaga",
    narrative:
      "Rowan menemukan nama mentornya di buku jaga. Ia meminta seseorang mengantar surat terima kasih ke pos lama. Guild dapat membantu tanpa mengubah kondisi masyarakat.",
    quest: {
      id: "rowan-letter",
      title: "Antarkan surat Rowan",
      locationId: "aurelia",
      kind: "escort",
    },
  },
  {
    title: "Janji Membawa Mereka Pulang",
    narrative:
      "Rowan kembali ke balai dan menaruh lencananya di samping peta. Ia menceritakan alasan memilih menjadi pelindung. Percakapan berakhir dengan janji untuk menjaga rekan satu guild.",
  },
];

export const storyChapters = {
  main,
  rowan,
  cael: caelChapters.map(
    (chapter) =>
      ({
        title: chapter.title,
        narrative: "",
      }) satisfies Chapter,
  ),
};

export function advanceNarrative(
  previous: GuildState,
  id: StoryId,
  play: boolean,
) {
  const progress = previous.stories[id];
  const available = storyChapters[id] as readonly Chapter[];
  if (
    (play && progress) ||
    (!play && (!progress || progress.chapter >= available.length - 1))
  )
    return null;
  const index = play ? 0 : progress!.chapter + 1;
  const chapter = available[index];
  if (!chapter) return null;
  const state = structuredClone(previous);
  const reports: GuildReport[] = [];
  const quests: GuildRequest[] = [];
  state.stories[id] = {
    chapter: index,
    startedDay: progress?.startedDay ?? state.day,
    complete: index === available.length - 1,
  };
  // Cael's opening is reading only. Store progress, never duplicate the script
  // in player saves or create unrelated world effects and requests.
  if (id === "cael") return state;
  const source = `${id}-chapter-${index}`;
  if (chapter.incident) {
    state.world.incidents.push({
      ...chapter.incident,
      source,
      openedDay: state.day,
    });
    if (chapter.incident.kind === "poison") {
      state.world.incidents.push({
        id: "main-assault-2",
        source,
        openedDay: state.day,
        kind: "assault",
        severity: 12,
        locationId: "alderfall",
      });
      // The hero's victory leaves a body. Poison already released into the well is tracked separately.
      const remainsId = "remains-main-poison-2";
      state.world.remains.push({
        id: remainsId,
        remainsType: "corpse",
        monsterId: "stone-boar",
        count: 1,
        locationId: "alderfall",
        day: state.day,
      });
      quests.push({
        id: "main-bury-boar",
        title: "Kuburkan bangkai dekat sumur",
        kind: "gathering",
        rank: "I",
        location: "Alderfall",
        locationId: "alderfall",
        remainsId,
        issuer: "Petugas Alderfall",
        description: "Bantu petugas menyingkirkan bangkai dari dekat sumur.",
        briefing:
          "Bangkai Babi Hutan Batu menyimpan risiko penyakit bila dibiarkan tiga hari. Racun di sumur memerlukan penanganan tersendiri.",
        reward: 130,
        duration: 1,
        cost: 15,
        recommended: 25,
        partySize: 1,
        traits: ["Dukungan"],
        postedDay: state.day,
        status: "open",
        threatReduction: 0,
      });
    }
  }
  if (chapter.quest) {
    quests.push({
      kind: "escort",
      rank: "I",
      location:
        chapter.quest.locationId === "aurelia" ? "Aurelia" : "Alderfall",
      issuer: id === "main" ? "Kepala Desa Alderfall" : "Rowan Ashford",
      description: chapter.narrative,
      briefing: chapter.narrative,
      reward: 240,
      duration: 1,
      cost: 30,
      recommended: 38,
      partySize: 1,
      traits: ["Dukungan"],
      postedDay: state.day,
      status: "open",
      threatReduction: 0,
      ...chapter.quest,
    });
  }
  if (chapter.reveal) {
    discover(state.world, "northwatch", state.day, reports);
    discover(state.world, chapter.reveal, state.day, reports);
  }
  reports.unshift({
    id: source,
    day: state.day,
    title: chapter.title,
    body: chapter.narrative,
    type: "world",
    unread: true,
    chapterId: source,
    storyId: id,
    locationIds: chapter.incident ? [chapter.incident.locationId] : undefined,
  });
  state.requests.push(...quests);
  state.reports.unshift(...reports);
  return state;
}
