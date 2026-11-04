import type {
  CommunityState,
  GuildReport,
  GuildRequest,
  GuildState,
} from "@/Types/guild";

export const initialCommunity: CommunityState = {
  grainDays: 5,
  reserveOpened: false,
};

type CommunityView = Pick<GuildState, "requests" | "community">;

type RequestTemplate = Omit<GuildRequest, "status" | "postedDay">;

const fields: RequestTemplate = {
  id: "alderfall-fields",
  title: "Usir monster dari ladang",
  kind: "hunt",
  rank: "I",
  location: "Alderfall",
  issuer: "Perhimpunan Petani Alderfall",
  description:
    "Hentikan kawanan pemakan akar sebelum ladang siap ditanami kembali.",
  briefing:
    "Petani menemukan jejak kawanan dari Hutan Barat. Cegat mereka sebelum mencapai gerbang ibu kota dua hari lagi. Perbekalan desa tetap terbatas sampai pasokan datang atau petani bisa menanam kembali.",
  reward: 310,
  duration: 2,
  cost: 45,
  recommended: 48,
  partySize: 2,
  traits: ["Pengamatan", "Pertahanan"],
  threatReduction: 6,
};

const bridge: RequestTemplate = {
  id: "willowmere-bridge",
  title: "Amankan Jembatan Willowmere",
  kind: "escort",
  rank: "I",
  location: "Willowmere",
  issuer: "Kepala Desa Willowmere",
  description:
    "Bantu tukang desa mengevakuasi penyeberang dan memasang lintasan sementara.",
  briefing:
    "Banjir merobohkan penyangga jembatan. Tukang desa membawa tali dan kayu. Anggota guild mengamankan tepi sungai dan membantu pemasangan lintasan sementara.",
  reward: 240,
  duration: 1,
  cost: 35,
  recommended: 38,
  partySize: 1,
  traits: ["Pertahanan", "Dukungan"],
  threatReduction: 0,
};

const replant: RequestTemplate = {
  id: "alderfall-replant",
  title: "Bantu tanam ulang ladang",
  kind: "gathering",
  rank: "I",
  location: "Alderfall",
  issuer: "Perhimpunan Petani Alderfall",
  description: "Bantu petani menyiapkan petak dan menanam benih cepat tumbuh.",
  briefing:
    "Ladang sudah aman. Petani membutuhkan bantuan menyiapkan lahan dan mengangkut benih dari lumbung desa. Mereka akan merawat tanaman setelah tim pulang.",
  reward: 190,
  duration: 2,
  cost: 25,
  recommended: 35,
  partySize: 1,
  traits: ["Dukungan"],
  threatReduction: 0,
};

const relief: RequestTemplate = {
  id: "alderfall-relief",
  title: "Kawal kiriman pangan darurat",
  kind: "escort",
  rank: "II",
  location: "Alderfall",
  issuer: "Dewan Alderfall & Serikat Pedagang",
  description:
    "Jaga gerobak gandum yang didanai Dewan hingga tiba di lumbung desa.",
  briefing:
    "Dewan membuka lumbung cadangan dan membeli gandum dari kota. Serikat menyiapkan gerobak. Guild bertanggung jawab membawa kiriman melewati jalur hutan hingga tiba di Alderfall.",
  reward: 460,
  duration: 2,
  cost: 65,
  recommended: 52,
  partySize: 2,
  traits: ["Pertahanan", "Dukungan"],
  threatReduction: 4,
};

const post = (request: RequestTemplate, day: number): GuildRequest => ({
  ...request,
  postedDay: day,
  status: "open",
});

export const openingCommunityRequests = (day: number) => [
  { ...post(fields, day), deadline: day },
  post(bridge, day),
];

export function advanceCommunity(
  state: CommunityView,
  day: number,
  completed: ReadonlySet<string>,
  fieldsSecured: boolean,
  storyGrainLoss: number,
): {
  community: CommunityState;
  requests: GuildRequest[];
  reports: GuildReport[];
} {
  const requests: GuildRequest[] = [];
  const reports: GuildReport[] = [];
  const report = (
    id: string,
    title: string,
    body: string,
    areas: GuildReport["areas"] = ["food"],
  ) => {
    reports.push({
      id: `${id}-${day}`,
      day,
      title,
      body,
      type: "world",
      unread: true,
      areas,
    });
  };
  const isComplete = (id: string) =>
    state.requests.some(
      (request) => request.id === id && request.status === "completed",
    );
  const wasReplanted = isComplete(replant.id);
  let grainDays =
    state.community.grainDays + (wasReplanted ? 1 : -1) - storyGrainLoss;
  let { reserveOpened } = state.community;
  if (completed.has("caravan")) {
    grainDays += 3;
    report(
      "alderfall-caravan",
      "Karavan gandum tiba di Alderfall",
      "Pengawal guild membawa gerobak hingga ke lumbung. Juru lumbung mencatat kiriman setara tiga hari konsumsi.",
      ["food", "access"],
    );
  }
  if (completed.has(relief.id)) grainDays += 5;

  if (
    fieldsSecured &&
    !state.requests.some((request) => request.id === replant.id)
  ) {
    requests.push(post(replant, day));
    report(
      "alderfall-fields",
      "Ladang Alderfall sudah aman",
      "Petani dapat kembali bekerja. Cadangan belum pulih. Surat permintaan untuk membantu tanam ulang kini tersedia.",
    );
  }
  if (completed.has(replant.id)) {
    report(
      "alderfall-replant",
      "Alderfall memulai pemulihan panen",
      "Petani mengambil alih perawatan tanaman. Cadangan pangan akan mulai pulih pada pergantian hari berikutnya.",
    );
  }
  if (completed.has(relief.id)) {
    report(
      "alderfall-delivery",
      "Gandum darurat tiba di Alderfall",
      "Kiriman Dewan menambah cadangan setara lima hari konsumsi. Pemulihan ladang tetap menentukan pasokan berikutnya.",
    );
  }
  if (
    grainDays <= 2 &&
    !reserveOpened &&
    !wasReplanted &&
    !completed.has(replant.id)
  ) {
    reserveOpened = true;
    grainDays += 1;
    requests.push(post(relief, day));
    report(
      "alderfall-council",
      "Dewan Alderfall membuka lumbung darurat",
      "Pembagian gandum dari cadangan memberi warga satu hari tambahan. Dewan dan Serikat Pedagang meminta guild mengawal kiriman berikutnya.",
    );
  }
  if (grainDays <= 0 && state.community.grainDays > 0) {
    report(
      "alderfall-shortage",
      "Alderfall mulai kekurangan pangan",
      "Persediaan di lumbung habis. Whitehaven melaporkan risiko kurang gizi. Sebagian warga berhenti bekerja untuk mencari makanan.",
      ["food", "health"],
    );
  }
  if (grainDays > 0 && state.community.grainDays === 0) {
    report(
      "alderfall-food-restored",
      "Persediaan pangan kembali tersedia",
      "Lumbung kembali membagikan pangan. Whitehaven mencatat tekanan akibat kekurangan pangan mulai berkurang.",
      ["food", "health"],
    );
  }
  if (completed.has("herbs"))
    report(
      "whitehaven-herbs",
      "Herba tiba di Whitehaven",
      "Penyembuh menerima ikatan moonleaf dari ekspedisi guild dan mulai menyiapkan ramuan.",
      ["health"],
    );
  if (completed.has(bridge.id))
    report(
      "willowmere-bridge",
      "Lintasan Willowmere dibuka",
      "Tukang desa dan guild memasang lintasan sementara. Warga dan pedagang dapat kembali menyeberang.",
      ["safety", "access"],
    );
  if (completed.has("mine"))
    report(
      "emberfall-work",
      "Pekerja kembali ke Emberfall",
      "Mandor Garrick membuka pintu tambang setelah guild mengamankannya. Pengiriman bijih dapat dilanjutkan.",
      ["livelihood"],
    );
  return {
    community: {
      grainDays: Math.max(0, Math.min(10, grainDays)),
      reserveOpened,
    },
    requests,
    reports,
  };
}
