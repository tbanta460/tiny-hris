// Visual positions only; sites and their identities come from Data/world.
export const sitePositions: Record<string, Record<string, [number, number]>> = {
  aurelia: {
    "food-storehouse": [25, 27],
    guildhall: [42, 41],
    square: [51, 61],
    market: [69, 56],
    alley: [79, 33],
    "west-gate": [12, 57],
    "east-gate": [89, 57],
    palace: [49, 19],
    academy: [69, 20],
    healer: [29, 77],
  },
  alderfall: {
    "village-square": [50, 48],
    "west-fields": [17, 40],
    granary: [37, 23],
    well: [68, 33],
    "village-gate": [76, 74],
  },
  willowmere: {
    "fish-market": [57, 28],
    storehouse: [34, 25],
    "willow-square": [45, 48],
    riverside: [58, 74],
    "water-intake": [61, 49],
    watchpost: [50, 16],
  },
  river: { river: [72, 55] },
  bridge: { bridge: [65, 45] },
  eldergrove: { archives: [42, 37], "herb-gardens": [68, 64] },
};
