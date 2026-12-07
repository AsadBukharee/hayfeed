// Seed and grain types shown in the hero: colour, proportions and surface finish.
export const SEEDS = {
  wheat: { color: "#c9974a", scale: [0.42, 1, 0.42], rough: 0.6 },
  corn: { color: "#f2a81d", scale: [0.78, 1, 0.5], rough: 0.35 },
  sunflower: { color: "#2e2a28", scale: [0.5, 1.15, 0.3], rough: 0.5, streak: "#d9d2c4" },
  soybean: { color: "#e3c877", scale: [0.9, 1, 0.9], rough: 0.4 },
  chickpea: { color: "#dfb779", scale: [0.95, 1.05, 0.9], rough: 0.7 },
  peanut: { color: "#c99a5e", scale: [0.62, 1.25, 0.62], rough: 0.85 },
  rice: { color: "#f3ecdc", scale: [0.3, 1.1, 0.3], rough: 0.45 },
};
export const SEED_TYPES = Object.keys(SEEDS);
