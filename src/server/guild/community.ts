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
  title: "Drive monsters out of the fields",
  kind: "hunt",
  rank: "I",
  location: "Alderfall",
  issuer: "Alderfall Farmers’ Association",
  description: "Stop the root-eating group so farmers can replant.",
  briefing:
    "Farmers found tracks leading from the western forest. Intercept the group before it reaches the capital gate in two days. Village provisions remain limited until supplies arrive or planting resumes.",
  reward: 310,
  duration: 2,
  cost: 45,
  recommended: 48,
  partySize: 2,
  traits: ["Observation", "Defense"],
  threatReduction: 6,
};

const bridge: RequestTemplate = {
  id: "willowmere-bridge",
  title: "Secure Willowmere Bridge",
  kind: "escort",
  rank: "I",
  location: "Willowmere",
  issuer: "Willowmere Village Council",
  description:
    "Help village builders evacuate travelers and install a temporary crossing.",
  briefing:
    "Flooding destroyed the bridge supports. Village builders have brought timber and ropes. Guild members secure the banks and help install a temporary crossing.",
  reward: 240,
  duration: 1,
  cost: 35,
  recommended: 38,
  partySize: 1,
  traits: ["Defense", "Support"],
  threatReduction: 0,
};

const replant: RequestTemplate = {
  id: "alderfall-replant",
  title: "Help replant the fields",
  kind: "gathering",
  rank: "I",
  location: "Alderfall",
  issuer: "Alderfall Farmers’ Association",
  description: "Help farmers prepare plots and sow fast-growing seeds.",
  briefing:
    "The fields are safe. Farmers need help preparing soil and carrying seeds from the granary. They will tend the crops after the team returns.",
  reward: 190,
  duration: 2,
  cost: 25,
  recommended: 35,
  partySize: 1,
  traits: ["Support"],
  threatReduction: 0,
};

const relief: RequestTemplate = {
  id: "alderfall-relief",
  title: "Escort emergency food supplies",
  kind: "escort",
  rank: "II",
  location: "Alderfall",
  issuer: "Alderfall Council & Merchants’ Guild",
  description:
    "Protect the council-funded wheat carts until they reach the village granary.",
  briefing:
    "The council has opened reserve stores and purchased wheat from the city. The merchants provide carts. The guild must escort the shipment through the forest to Alderfall.",
  reward: 460,
  duration: 2,
  cost: 65,
  recommended: 52,
  partySize: 2,
  traits: ["Defense", "Support"],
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
      "Wheat caravan reaches Alderfall",
      "Guild escorts delivered carts to the granary. The keeper recorded supplies equivalent to three days of consumption.",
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
      "Alderfall’s fields are safe",
      "Farmers can resume work. Reserves have not recovered. A replanting request is now available.",
    );
  }
  if (completed.has(replant.id)) {
    report(
      "alderfall-replant",
      "Alderfall begins crop recovery",
      "Farmers are tending the crops. Food reserves will begin recovering on the following day.",
    );
  }
  if (completed.has(relief.id)) {
    report(
      "alderfall-delivery",
      "Emergency wheat reaches Alderfall",
      "The council’s shipment adds five days of food reserves. Field recovery still determines future supply.",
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
      "Alderfall Council opens emergency stores",
      "Reserve wheat gives residents one extra day. The council and merchants request an escort for the next shipment.",
    );
  }
  if (grainDays <= 0 && state.community.grainDays > 0) {
    report(
      "alderfall-shortage",
      "Alderfall faces a food shortage",
      "The granary is empty. Whitehaven warns of malnutrition. Some residents have stopped working to search for food.",
      ["food", "health"],
    );
  }
  if (grainDays > 0 && state.community.grainDays === 0) {
    report(
      "alderfall-food-restored",
      "Food supplies are available again",
      "The granary is distributing food again. Whitehaven reports easing pressure from the shortage.",
      ["food", "health"],
    );
  }
  if (completed.has("herbs"))
    report(
      "whitehaven-herbs",
      "Herbs reach Whitehaven",
      "Healers received moonleaf bundles from the guild expedition and began preparing remedies.",
      ["health"],
    );
  if (completed.has(bridge.id))
    report(
      "willowmere-bridge",
      "Willowmere crossing reopened",
      "Village builders and guild members installed a temporary crossing. Residents and merchants can cross again.",
      ["safety", "access"],
    );
  if (completed.has("mine"))
    report(
      "emberfall-work",
      "Workers return to Emberfall",
      "Foreman Garrick reopened the mine after the guild secured it. Ore shipments can resume.",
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
