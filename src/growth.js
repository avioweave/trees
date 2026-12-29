// Growth stages: the same species from a seedling to an old veteran. Pure (no three.js).
//
//   seedling   first or second year: a stem a hand or two tall with a few leaves (conifers: a needle tuft)
//   sapling    1-4 m whip: thin stem, few short branches, the crown reaching low
//   young      pole stage (~45 % of the mature height): slender trunk, narrow crown, lower crown base
//   mature     the species' typical tree (the v0.1-v0.3 tree; the default)
//   veteran    old tree: thicker trunk, wider crown, crooked limbs, some dead limbs and stubs, more hollows / conks
//
// Heights are fractions of the species' mid height (seedling and sapling in meters). Proportions are estimates from
// general forestry descriptions (crown ratio falls and trunk taper rises with age); see docs/SOURCES.md.
export const GROWTH_STAGES = ['seedling', 'sapling', 'young', 'mature', 'veteran'];
export const STAGE_INFO = {
  seedling: { label: 'Seedling', height: [0.12, 0.45], crown: 0.8, radius: 0.55, pts: 0, crook: 0, y0: 0 },
  sapling: { label: 'Sapling', height: [1.2, 3.5], crown: 0.7, radius: 0.45, pts: 0.22, crook: -0.04, y0: -0.12 },
  young: { label: 'Young (pole)', frac: 0.45, crown: 0.78, radius: 0.7, pts: 0.5, crook: -0.02, y0: -0.06 },
  mature: { label: 'Mature', frac: 1, crown: 1, radius: 1, pts: 1, crook: 0, y0: 0 },
  veteran: { label: 'Old veteran', frac: 1.12, crown: 1.2, radius: 1.45, pts: 1.15, crook: 0.1, y0: -0.04, deadLimbs: 0.22 },
};

export function stageOf(s) { return GROWTH_STAGES.includes(s) ? s : 'mature'; }

// default height (m) of a species at a stage (u: 0..1 per tree)
export function stageHeight(sp, stage, u = 0.5) {
  const S = STAGE_INFO[stageOf(stage)];
  const mid = (sp.height_m[0] + sp.height_m[1]) / 2;
  if (S.height) return Math.min(S.height[0] + (S.height[1] - S.height[0]) * u, mid * 0.5);
  return mid * S.frac * (0.9 + 0.2 * u);
}

// stage of a tree of height h (m): a mapped forest gives heights, not ages; veterans are the tallest few
export function stageForHeight(sp, h, u = 0.5) {
  const lo = sp.height_m[0], hi = sp.height_m[1], mid = (lo + hi) / 2;
  if (h < 0.6) return 'seedling';
  if (h < Math.min(4, mid * 0.2)) return 'sapling';
  if (h < mid * 0.6) return 'young';
  if (h > hi * 0.98 && u < 0.5) return 'veteran';
  return 'mature';
}
