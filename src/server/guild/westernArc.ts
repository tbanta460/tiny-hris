import type {
  CommunityArea,
  GuildReport,
  GuildRequest,
  WesternArc,
} from "@/Types/guild";

const arcId = "western-river";

function chronicle(
  id: string,
  day: number,
  title: string,
  body: string,
  areas: CommunityArea[],
  inArc = true,
): GuildReport {
  return {
    id,
    day,
    title,
    body,
    areas,
    type: "world",
    unread: true,
    ...(inArc ? { arcId } : {}),
  };
}

export function openingChronicle() {
  return [
    chronicle(
      "west-attack",
      18,
      "Serangan di Ladang Barat",
      "Menjelang fajar, kawanan pemakan akar keluar dari Hutan Barat dan merusak petak gandum Alderfall. Petani mundur ke desa. Pengintai memperkirakan kawanan akan mencapai gerbang ibu kota dalam dua hari jika lolos dari ladang.",
      ["food", "safety"],
    ),
    chronicle(
      "river-herbs",
      18,
      "Penyembuh menunggu kiriman herba",
      "Balai Whitehaven meminta moonleaf dari Mistwood untuk menangani warga yang terluka selama musim monster. Seorang petualang sudah berangkat mengambilnya.",
      ["health"],
      false,
    ),
    chronicle(
      "river-crossing",
      18,
      "Jembatan Willowmere roboh",
      "Banjir menggerus penyangga jembatan. Tukang desa menyiapkan kayu dan tali, sementara pedagang memutar lewat jalan hutan yang sering dilewati monster.",
      ["safety", "access"],
      false,
    ),
    chronicle(
      "river-mine",
      18,
      "Pintu tambang Emberfall ditutup",
      "Mandor Garrick menghentikan giliran kerja setelah kawanan terlihat di mulut tambang. Pengiriman bijih ke Ironroot tertunda.",
      ["livelihood"],
      false,
    ),
  ];
}

const gate = {
  id: "west-gate",
  title: "Pertahankan Gerbang Barat",
  kind: "hunt",
  rank: "II",
  location: "Gerbang Ibu Kota",
  issuer: "Garnisun Kerajaan Valencia",
  description: "Bantu penjaga memukul mundur kawanan sebelum hujan tiba.",
  briefing:
    "Gerbang barat bertahan. Satu tim bisa membantu garnisun menghalau kawanan dan mengamankan lereng di atas Sungai Barat sebelum hujan.",
  reward: 420,
  duration: 1,
  cost: 55,
  recommended: 52,
  partySize: 2,
  traits: ["Pertahanan", "Dukungan"],
  threatReduction: 10,
} as const;

const river = {
  id: "west-river",
  title: "Amankan dan murnikan Sungai Barat",
  kind: "gathering",
  rank: "I",
  location: "Sungai Barat",
  issuer: "Penjaga Sungai",
  description:
    "Hentikan aliran racun ke hilir sebelum warga kembali mengambil air.",
  briefing:
    "Tutup titik pengambilan air dan bantu tabib memurnikan mata air. Air aman akan mencegah kasus baru yang bersumber dari sungai.",
  reward: 280,
  duration: 1,
  cost: 30,
  recommended: 38,
  partySize: 1,
  traits: ["Pengetahuan arkanum", "Dukungan"],
  threatReduction: 0,
} as const;

const outbreak = {
  id: "west-outbreak",
  title: "Bantu tabib merawat warga hilir",
  kind: "escort",
  rank: "I",
  location: "Whitehaven",
  issuer: "Balai Penyembuhan Whitehaven",
  description: "Antarkan obat dan bantu perawatan warga hilir.",
  briefing:
    "Tabib membutuhkan kiriman ramuan untuk pasien di desa hilir. Bantu mereka menjangkau warga yang masih sakit.",
  reward: 250,
  duration: 1,
  cost: 30,
  recommended: 35,
  partySize: 1,
  traits: ["Dukungan"],
  threatReduction: 0,
} as const;
const riverOutbreak = {
  ...outbreak,
  id: "west-river-outbreak",
  title: "Antar obat untuk warga terdampak sungai",
} as const;

export function advanceWesternArc(
  previous: WesternArc,
  day: number,
  completed: ReadonlySet<string>,
  treatmentCompleted: boolean,
) {
  const arc = { ...previous };
  const reports: GuildReport[] = [];
  const requests: GuildRequest[] = [];
  const add = (
    id: string,
    title: string,
    body: string,
    areas: CommunityArea[],
  ) => reports.push(chronicle(id, day, title, body, areas));
  const post = (
    entry: typeof gate | typeof river | typeof outbreak | typeof riverOutbreak,
    deadline?: number,
  ) =>
    requests.push({
      ...entry,
      traits: [...entry.traits],
      postedDay: day,
      status: "open",
      deadline,
    });
  let fieldsSecured = false;
  if (arc.phase === "village" && completed.has("alderfall-fields")) {
    arc.phase = "recovery";
    fieldsSecured = true;
    add(
      "west-intercepted",
      "Kawanan dicegat di Alderfall",
      "Tim guild menutup jalur ke ibu kota dan memukul mundur kawanan. Ladang bisa ditanami kembali, meski sebagian panen telah hilang.",
      ["safety"],
    );
  } else if (arc.phase === "village" && day >= 20) {
    arc.phase = "gate";
    post(gate, 22);
    add(
      "west-at-gate",
      "Kawanan mencapai gerbang ibu kota",
      "Penjaga menutup gerbang barat dan mengalihkan gerobak ke jalur lain. Garnisun meminta bantuan sebelum hujan membawa racun dari lereng ke sungai.",
      ["safety", "access"],
    );
  }
  if (arc.phase === "gate" && (completed.has(gate.id) || day >= 23)) {
    arc.phase = "recovery";
    fieldsSecured = true;
    const byGuild = completed.has(gate.id);
    add(
      "west-gate-secured",
      "Gerbang Barat kembali aman",
      byGuild
        ? "Tim guild dan garnisun memukul mundur kawanan. Gerobak kembali melewati gerbang barat."
        : "Pasukan cadangan kerajaan mengusir kawanan. Gerbang dibuka kembali dan petani dapat mulai memulihkan ladang.",
      ["safety", "access"],
    );
  }
  if (arc.phase === "gate" && day === 21) {
    arc.riverDay = day;
    post(river, day + 4);
    add(
      "west-river-tainted",
      "Racun monster mencapai Sungai Barat",
      "Hujan membawa limpasan dari lereng pertempuran ke sungai. Air di hilir berubah keruh. Penjaga sungai meminta guild membantu mengamankan sumber air.",
      ["food"],
    );
  }
  if (
    arc.riverDay !== null &&
    (completed.has(river.id) || day >= arc.riverDay + 5)
  ) {
    arc.riverDay = null;
    add(
      "west-river-clean",
      "Sungai Barat kembali aman",
      completed.has(river.id)
        ? "Tim guild dan tabib memurnikan sumber air. Desa hilir boleh membuka tempat pengambilan air kembali."
        : "Tabib kerajaan menutup sumber racun dan memurnikan air. Penjaga sungai membuka kembali titik pengambilan air.",
      ["food"],
    );
  }
  if (day === 19) {
    arc.outbreakDay = day;
    post(outbreak, 24);
    reports.push(
      chronicle(
        "west-fever-started",
        day,
        "Demam rawa dilaporkan di hilir",
        "Tabib Whitehaven menemukan demam rawa di permukiman hilir. Mereka meminta guild membantu mengantar ramuan ke rumah warga.",
        ["health"],
        false,
      ),
    );
  }
  if (arc.riverDay !== null && day === arc.riverDay + 1) {
    arc.outbreakLinked = true;
    if (arc.outbreakDay === null) {
      arc.outbreakDay = day;
      post(riverOutbreak, day + 5);
      add(
        "west-outbreak-started",
        "Wabah racun dilaporkan di hilir",
        "Tabib Whitehaven menerima warga yang sakit setelah mengambil air dari Sungai Barat. Mereka mengaitkan kasus itu dengan pencemaran dari lereng Gerbang Barat.",
        ["health"],
      );
    } else {
      add(
        "west-outbreak-worse",
        "Air tercemar memperburuk wabah hilir",
        "Tabib Whitehaven melaporkan kondisi pasien demam rawa memburuk setelah air tercemar mencapai desa. Perawatan berlanjut sambil penjaga sungai menutup sumber racun.",
        ["health"],
      );
    }
  }
  const resolvedWater = !arc.outbreakLinked || arc.riverDay === null;
  if (
    arc.outbreakDay !== null &&
    resolvedWater &&
    (treatmentCompleted || day >= arc.outbreakDay + 6)
  ) {
    arc.outbreakDay = null;
    reports.push(
      chronicle(
        "west-outbreak-contained-" + day,
        day,
        "Tabib menyatakan wabah terkendali",
        arc.outbreakLinked
          ? "Sumber air kembali aman. Tabib merawat warga yang masih sakit dan tidak melaporkan penyebaran baru dari sungai."
          : "Tabib merampungkan penanganan demam rawa dan memantau warga yang sudah pulih.",
        ["health"],
        arc.outbreakLinked,
      ),
    );
  }
  if (
    arc.phase === "recovery" &&
    arc.riverDay === null &&
    (!arc.outbreakLinked || arc.outbreakDay === null)
  ) {
    arc.phase = "resolved";
  }
  return { arc, reports, requests, fieldsSecured };
}
