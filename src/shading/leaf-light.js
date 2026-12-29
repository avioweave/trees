// Canopy lighting for leaf cards ("natural" look), self-contained GLSL for three.js MeshLambertMaterial patches
// (no sim globals). It replaces Lambert's direct / indirect diffuse terms with:
//   * crown self-shadowing: the crown is an ellipsoid; light reaching a point travels the chord from the point to the
//     ellipsoid surface toward the light, attenuated by exp(-kappa * leafCover * chord) (Beer-Lambert in a leafy
//     medium). Sunny outer leaves are bright, inner and far-side leaves dark, bare trees let the light through.
//   * wrapped diffuse on the crown-outward normal (both card faces use it: no black back faces).
//   * leaf transmission: light passing through a leaf toward the viewer, a forward-scattering lobe around the view
//     direction opposite the light (Barre-Brisebois & Bouchard, GDC 2011 "fast translucency"), tinted yellow-green,
//     scaled by the species' leaf thinness and the same self-shadowing, so backlit crown edges glow and the inner
//     canopy stays dark. A smaller term lets sky light through leaves seen from below.
//   * sky occlusion: indirect light times the card's sky visibility (vertex AO baked from crown density).
//   * waxy sheen: a Blinn-Phong highlight for glossy species (magnolia, holly, live oak).
// Globals the host shader sets before #include <lights_fragment_begin>:
//   tLeaf (1 leaf / blossom card, 0 wood), tThin, tSheen, tAO, tKappa (kappa x cover), tCrownP (crown-normalized
//   position, world-aligned), tCrownR (crown radii in world units: xz, y)
export const LEAF_LIGHT_PARS = `
  varying vec3 vViewPosition;
  struct LambertMaterial { vec3 diffuseColor; float specularStrength; };
  float tLeaf = 0.0, tThin = 0.0, tSheen = 0.0, tAO = 1.0, tKappa = 0.0;
  vec3 tCrownP = vec3(0.0); vec2 tCrownR = vec2(1.0);
  // fraction of light reaching the point from view-space direction L through the crown ellipsoid
  float treeLightVis(vec3 L) {
    vec3 Lw = (vec4(L, 0.0) * viewMatrix).xyz;
    vec3 d = Lw / vec3(tCrownR.x, tCrownR.y, tCrownR.x);
    d = normalize(d);
    float b = dot(tCrownP, d), c = dot(tCrownP, tCrownP) - 1.0;
    float disc = b * b - c;
    float t = disc > 0.0 ? max(0.0, -b + sqrt(disc)) : 0.0;
    return exp(-tKappa * 0.6 * t);
  }
  vec3 treeTransTint(vec3 albedo) {
    // transmitted light is more saturated and yellower than reflected light
    vec3 s = sqrt(max(albedo, vec3(0.0)));
    return s * vec3(1.05, 1.12, 0.45);
  }
  void RE_Direct_Tree(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal,
      const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight) {
    vec3 L = directLight.direction;
    // light scattered inside the crown never lets it go fully dark
    float vis = max(treeLightVis(L), mix(0.3, 0.1, tLeaf));
    float ndl = dot(geometryNormal, L);
    float wrap = mix(0.5, 0.5, tLeaf);
    float diff = clamp((ndl + wrap) / (1.0 + wrap), 0.0, 1.0);
    vec3 irr = directLight.color * vis;
    reflectedLight.directDiffuse += irr * diff * BRDF_Lambert(material.diffuseColor);
    if (tLeaf > 0.5) {
      vec3 Ht = normalize(L + geometryNormal * 0.35);
      float fwd = pow(clamp(dot(geometryViewDir, -Ht), 0.0, 1.0), 4.0) * 2.2 + 0.4 * clamp(-ndl, 0.0, 1.0);
      reflectedLight.directDiffuse += irr * fwd * tThin * BRDF_Lambert(treeTransTint(material.diffuseColor));
      vec3 H = normalize(L + geometryViewDir);
      float sp = pow(clamp(dot(geometryNormal, H), 0.0, 1.0), 28.0) * clamp(ndl * 3.0, 0.0, 1.0);
      reflectedLight.directDiffuse += irr * tSheen * sp * 0.35;
    }
  }
  void RE_IndirectDiffuse_Tree(const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal,
      const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight) {
    // wood: light bounced off the ground and the crown keeps trunks from going black in the shade
    float ao = mix(max(tAO, 1.0) * 1.15, tAO, tLeaf);
    reflectedLight.indirectDiffuse += irradiance * ao * BRDF_Lambert(material.diffuseColor);
    // diffuse sky light reaching the far side of a leaf comes through it too
    reflectedLight.indirectDiffuse += irradiance * tLeaf * tThin * 0.4 * tAO * BRDF_Lambert(treeTransTint(material.diffuseColor));
  }
  #define RE_Direct RE_Direct_Tree
  #define RE_IndirectDiffuse RE_IndirectDiffuse_Tree`;

// after #include <lights_fragment_end>: sky light seen through leaves from below (hemisphere lights)
export const LEAF_SKY_TRANSMISSION = `
  #if NUM_HEMI_LIGHTS > 0
  if (tLeaf > 0.5) {
    vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    float below = clamp(dot(-geometryViewDir, upV), 0.0, 1.0);
    vec3 sky = vec3(0.0);
    #pragma unroll_loop_start
    for (int i = 0; i < NUM_HEMI_LIGHTS; i++) { sky += hemisphereLights[ i ].skyColor; }
    #pragma unroll_loop_end
    reflectedLight.indirectDiffuse += sky * below * below * tThin * 0.45 * (0.35 + 0.65 * tAO) * BRDF_Lambert(treeTransTint(diffuseColor.rgb));
  }
  #endif`;

// sets tCrownP / tCrownR from the world-space point, crown center and radii (vertex stage helper)
export const CROWN_VERTEX_GLSL = `
  vec3 treeCrownP(vec3 wp, vec3 center, vec2 R) { return (wp - center) / vec3(R.x, R.y, R.x); }`;
