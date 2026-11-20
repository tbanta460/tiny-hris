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
      "Attack on the Western Fields",
      "Before dawn, root-eating monsters emerged from the western forest and damaged Alderfall’s wheat. Farmers retreated. Scouts expect the group to reach the capital gate in two days if it escapes the fields.",
      ["food", "safety"],
    ),
    chronicle(
      "river-herbs",
      18,
      "Healers await herb supplies",
      "Whitehaven requests Mistwood moonleaf to treat residents injured during monster season. An adventurer is already gathering it.",
      ["health"],
      false,
    ),
    chronicle(
      "river-crossing",
      18,
      "Willowmere Bridge collapsed",
      "Flooding eroded the bridge supports. Village builders prepare timber and ropes while merchants detour through a monster-infested forest road.",
      ["safety", "access"],
      false,
    ),
    chronicle(
      "river-mine",
      18,
      "Emberfall Mine entrance closed",
      "Foreman Garrick stopped work after monsters appeared at the mine entrance. Ore deliveries to Ironroot are delayed.",
      ["livelihood"],
      false,
    ),
  ];
}

const gate = {
  id: "west-gate",
  title: "Defend the West Gate",
  kind: "hunt",
  rank: "II",
  location: "Capital Gate",
  issuer: "Valencia Royal Garrison",
  description: "Help guards repel the group before the rain arrives.",
  briefing:
    "The West Gate is holding. A team can help the garrison repel monsters and secure the slopes above the West River before rain.",
  reward: 420,
  duration: 1,
  cost: 55,
  recommended: 52,
  partySize: 2,
  traits: ["Defense", "Support"],
  threatReduction: 10,
} as const;

const river = {
  id: "west-river",
  title: "Secure and purify the West River",
  kind: "gathering",
  rank: "I",
  location: "West River",
  issuer: "River Wardens",
  description:
    "Stop poison flowing downstream before residents collect water again.",
  briefing:
    "Close the water intake and help healers purify the spring. Safe water prevents new river-related cases.",
  reward: 280,
  duration: 1,
  cost: 30,
  recommended: 38,
  partySize: 1,
  traits: ["Arcane knowledge", "Support"],
  threatReduction: 0,
} as const;

const outbreak = {
  id: "west-outbreak",
  title: "Help healers treat downstream residents",
  kind: "escort",
  rank: "I",
  location: "Whitehaven",
  issuer: "Whitehaven Infirmary",
  description: "Deliver medicine and assist downstream treatment.",
  briefing:
    "Healers need remedies delivered to downstream patients. Help them reach residents who remain ill.",
  reward: 250,
  duration: 1,
  cost: 30,
  recommended: 35,
  partySize: 1,
  traits: ["Support"],
  threatReduction: 0,
} as const;
const riverOutbreak = {
  ...outbreak,
  id: "west-river-outbreak",
  title: "Deliver medicine to river-affected residents",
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
      "Monsters intercepted at Alderfall",
      "The guild team blocked the route to the capital and repelled the group. Fields can be replanted, although part of the harvest was lost.",
      ["safety"],
    );
  } else if (arc.phase === "village" && day >= 20) {
    arc.phase = "gate";
    post(gate, 22);
    add(
      "west-at-gate",
      "Monsters reach the capital gate",
      "Guards closed the West Gate and diverted carts. The garrison requests help before rain washes poison from the slopes into the river.",
      ["safety", "access"],
    );
  }
  if (arc.phase === "gate" && (completed.has(gate.id) || day >= 23)) {
    arc.phase = "recovery";
    fieldsSecured = true;
    const byGuild = completed.has(gate.id);
    add(
      "west-gate-secured",
      "The West Gate is safe again",
      byGuild
        ? "The guild and garrison repelled the group. Carts are passing through the West Gate again."
        : "Royal reserves drove the monsters away. The gate reopened and farmers can restore their fields.",
      ["safety", "access"],
    );
  }
  if (arc.phase === "gate" && day === 21) {
    arc.riverDay = day;
    post(river, day + 4);
    add(
      "west-river-tainted",
      "Monster poison reaches the West River",
      "Rain carried battlefield runoff into the river. Downstream water is cloudy. River wardens request help securing the water source.",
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
      "The West River is safe again",
      completed.has(river.id)
        ? "Guild members and healers purified the water. Downstream villages may reopen their water intakes."
        : "Royal healers contained the poison and purified the water. River wardens reopened collection sites.",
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
        "Marsh fever reported downstream",
        "Whitehaven identified marsh fever downstream. The healers request help delivering remedies to residents.",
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
        "Poison outbreak reported downstream",
        "Whitehaven received patients who used West River water. The cases are linked to contamination from the West Gate slopes.",
        ["health"],
      );
    } else {
      add(
        "west-outbreak-worse",
        "Contaminated water worsens the downstream outbreak",
        "Whitehaven reports that marsh fever worsened after contaminated water reached the village. Treatment continues while wardens contain the poison source.",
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
        "Healers declare the outbreak controlled",
        arc.outbreakLinked
          ? "The water is safe again. Healers treat remaining patients and report no new river-related spread."
          : "Healers completed marsh fever treatment and are monitoring recovered residents.",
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
