// Sapling-to-mature growth over real YEARS, built on @avioweave/growth's age-based lifecycle stage resolver.
// growth.js (GROWTH_STAGES/STAGE_INFO) already describes WHAT each named stage looks like (crown ratio, trunk
// taper, radius, etc. -- see that file's own comments); this module answers WHEN a tree planted on some date is
// in which stage, as of now, and blends CONTINUOUSLY between the current stage's height and the next stage's
// height so a growth timeline reads as smooth growth rather than a visual pop at each named-stage boundary.
//
// A tree's year-over-year maturation is a lifespan concept (age in years), not a within-one-year seasonal concept
// (that's phenology.js here, day-of-year bud/leaf/flower/drop) -- so this uses @avioweave/growth's lifecycle
// module (stageAt/blend), not its phenology module.
import { stageAt, blend } from '@avioweave/growth';
import { stageHeight } from './growth.js';

/**
 * Generic age (years) at which a tree reaches each named growth stage. Real growth rates vary a lot by species
 * (a willow saplings in a few years; an oak takes decades to look "mature"), and this repo's species data has no
 * per-species growth-rate field to draw from, so these are one reasonable forestry-literature-estimate default
 * timeline (estimate; matches the rough framing growth.js's own STAGE_INFO comments already use) -- a host that
 * has real per-species growth-rate data can pass its own config to growthState() instead.
 */
export const DEFAULT_TREE_AGE_STAGES = [
  { name: 'seedling', minAgeYears: 0 },
  { name: 'sapling', minAgeYears: 2 },
  { name: 'young', minAgeYears: 10 },
  { name: 'mature', minAgeYears: 30 },
  { name: 'veteran', minAgeYears: 100 },
];

/** Age in years between a planting date and `now` (both accept anything `new Date(...)` accepts). */
export function ageYears(plantedDate, now = new Date()) {
  const ms = new Date(now).getTime() - new Date(plantedDate).getTime();
  if (!Number.isFinite(ms)) throw new Error('avioweave-trees: ageYears needs valid dates');
  return Math.max(0, ms / (365.25 * 86400000));
}

/**
 * Continuous growth state of a species at a given age (years), relative to its own mature size.
 *  sp: species entry (needs height_m); age: years (use ageYears() for a planted date); u: per-tree random 0..1
 *  (the same per-tree jitter stageHeight already takes); config: stage-threshold list (default above).
 * Returns { stage, nextStage, maturity, ageYears, heightM, scale } where heightM is the blended absolute height
 * (m) and scale is heightM / the species' own mature height -- a host scaling a demo's mature-height display unit
 * multiplies by `scale` instead of using heightM directly, so changing the age config never fights a scene's own
 * unrelated display scaling.
 */
export function growthState(sp, age, u = 0.5, config = DEFAULT_TREE_AGE_STAGES) {
  const r = stageAt(config, age);
  const matureH = stageHeight(sp, 'mature', u);
  const h0 = stageHeight(sp, r.stage, u);
  const h1 = r.nextStage ? stageHeight(sp, r.nextStage, u) : h0;
  const heightM = blend(r, h0, h1);
  return { ...r, heightM, scale: matureH > 0 ? heightM / matureH : 1 };
}

/** Convenience: growthState() directly from a planted date instead of a precomputed age. */
export function growthStateAt(sp, plantedDate, now = new Date(), u = 0.5, config = DEFAULT_TREE_AGE_STAGES) {
  return growthState(sp, ageYears(plantedDate, now), u, config);
}
