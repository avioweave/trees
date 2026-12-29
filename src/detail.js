// Detail tiers: what is drawn, and which costly features run, by distance from the camera. One knob (`quality`)
// picks the distances; every feature has a radius beyond which it is off, and fades out smoothly before it (dither
// cross-fades between mesh levels, distance fades for wind layers, rates for particles), so an airplane at 1000 m
// pays only for impostors and the trunk bend, and a walker at a tree gets everything.
//
//   tier      to (high)   what is drawn                                          features
//   ground    ~15 m       the near mesh, close: every leaf card, bark            fruit / seeds on twigs, ground litter
//                                                                                objects (v0.3), falling particles
//   near      90 m        full branch mesh + leaf cards (2 variants / species)    translucency, trunk + branch + flutter
//   mid       300 m       crown clusters textured from the bake                  translucency (baked normal / AO),
//                                                                                trunk + branch sway
//   far       1.8 km      billboards (8 views) + top card, one draw for all      translucency (baked), trunk bend
//   aerial    beyond      nothing: let the ground texture carry the canopy       -
//
// Shrubs (v0.4) draw only in ground / near / mid.
export const DETAIL_TIERS = ['ground', 'near', 'mid', 'far', 'aerial'];

// quality presets: TREE_DETAIL key, far radius, particle emitter radius and count scale, wind layer fade distances,
// fruit / fallen-object radii and the leaf-carpet radius (v0.3)
export const QUALITY = {
  low: { detail: 'low', radius: 1200, particles: 0, particleRadius: 0, flutter: 25, branch: 80, fruit: 0, litter: 0, carpet: 0, ground: 10 },
  medium: { detail: 'medium', radius: 1500, particles: 0.5, particleRadius: 60, flutter: 40, branch: 150, fruit: 25, litter: 25, carpet: 80, ground: 12 },
  high: { detail: 'high', radius: 1800, particles: 1, particleRadius: 90, flutter: 60, branch: 220, fruit: 40, litter: 40, carpet: 120, ground: 15 },
  ultra: { detail: 'high', radius: 2400, particles: 1.5, particleRadius: 120, flutter: 90, branch: 320, fruit: 60, litter: 60, carpet: 160, ground: 20 },
};
export const QUALITY_DEFAULT = 'high';
export function qualityPreset(name) { return QUALITY[name] || QUALITY[QUALITY_DEFAULT]; }
