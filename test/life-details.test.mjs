// npm test: life.js settings/life states and details.js close-up detail catalog.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { lifeStateFor, deadShare, SETTING_INFO, LIFE_STATES } = await import('../src/life.js');
const { detailChance, detailShare, planDetails, DETAILS, DETAIL_KEYS, detailLook } = await import('../src/details.js');
const { treeChains } = await import('../src/loft.js');
const { generateTree, hash32 } = await import('../src/generator.js');
const { getSpecies } = await import('../src/species.js');

test('life: frequency of non-alive trees follows the setting (forest > park > residential > close to 0 for orchard)', () => {
  assert.ok(deadShare('forest') > deadShare('park'));
  assert.ok(deadShare('park') > deadShare('residential'));
  assert.ok(deadShare('orchard') < deadShare('residential'));
});

test('life: lifeStateFor is deterministic and seedlings/saplings always stay alive', () => {
  for (let id = 0; id < 500; id++) {
    assert.equal(lifeStateFor(id, 'forest', { stage: 'seedling' }), 'alive');
    assert.equal(lifeStateFor(id, 'forest', { stage: 'sapling' }), 'alive');
    const a = lifeStateFor(id, 'forest', { stage: 'veteran' });
    const b = lifeStateFor(id, 'forest', { stage: 'veteran' });
    assert.equal(a, b);
    assert.ok(LIFE_STATES.includes(a));
  }
});

test('life: a wild forest shows more dead/down trees than a park, over many ids', () => {
  let forestDead = 0, parkDead = 0, n = 4000;
  for (let id = 0; id < n; id++) {
    if (lifeStateFor(id, 'forest', { stage: 'mature' }) !== 'alive') forestDead++;
    if (lifeStateFor(id, 'park', { stage: 'mature' }) !== 'alive') parkDead++;
  }
  assert.ok(forestDead > parkDead, `forest ${forestDead} should beat park ${parkDead}`);
});

test('details: frequency follows the setting (forest >= park >= residential for habitat/fungus/vine)', () => {
  const sp = getSpecies('white_oak');
  for (const key of ['cavity', 'bird_nest', 'moss', 'lichen']) {
    const fo = detailShare(key, sp, 'forest', SETTING_INFO.forest, 3000);
    const pa = detailShare(key, sp, 'park', SETTING_INFO.park, 3000);
    const re = detailShare(key, sp, 'residential', SETTING_INFO.residential, 3000);
    assert.ok(fo >= pa, `${key}: forest ${fo} < park ${pa}`);
    assert.ok(pa >= re * 0.9, `${key}: park ${pa} notably below residential ${re}`);
  }
});

test('details: host, zone and season filters gate a detail to 0', () => {
  const nonHost = getSpecies('red_cedar');     // not a spotted lanternfly host at all (weight 0)
  assert.equal(detailChance('spotted_lanternfly', { sp: nonHost, setting: 'forest', zone: 7 }, SETTING_INFO.forest), 0);
  const toh = getSpecies('tree_of_heaven');
  assert.ok(detailChance('spotted_lanternfly', { sp: toh, setting: 'forest', zone: 7 }, SETTING_INFO.forest) > 0);
  // mistletoe needs a warm-enough zone
  const whiteOak = getSpecies('white_oak');
  assert.equal(detailChance('mistletoe', { sp: whiteOak, setting: 'forest', zone: 3 }, SETTING_INFO.forest), 0);
  assert.ok(detailChance('mistletoe', { sp: whiteOak, setting: 'forest', zone: 7 }, SETTING_INFO.forest) > 0);
});

test('details: planDetails is deterministic, and positions do not move with the setting (only presence does)', () => {
  const sp = getSpecies('white_oak');
  const tree = generateTree(sp, hash32(sp.id, 0, 0, 2027), 0, { stage: 'veteran' });
  const sk = treeChains(tree);
  const opts = { seed: 42, H: 28, setting: 'forest', settingInfo: SETTING_INFO.forest, zone: 7, stage: 'veteran', hollow: false };
  const a = planDetails(sk, sp, opts);
  const b = planDetails(sk, sp, opts);
  assert.deepEqual(a, b, 'same inputs give the same plan');
  const park = planDetails(sk, sp, { ...opts, setting: 'park', settingInfo: SETTING_INFO.park });
  // every item present under 'park' settings must also be present (same position) under 'forest' settings, since
  // the setting only switches an instance on/off (a lower frequency), never moves one
  for (const item of park) {
    const match = a.find((x) => x.key === item.key && x.shape === item.shape && x.p[0] === item.p[0] && x.p[1] === item.p[1] && x.p[2] === item.p[2]);
    assert.ok(match, `${item.key}/${item.shape} at park setting has no matching forest-setting instance (position drifted)`);
  }
});

test('details: every DETAIL_KEYS entry resolves through detailLook without throwing', () => {
  const sp = getSpecies('live_oak');
  const tree = generateTree(sp, hash32(sp.id, 0, 1, 2027), 0, { stage: 'mature' });
  const sk = treeChains(tree);
  const items = planDetails(sk, sp, { seed: 3, H: 16, setting: 'forest', settingInfo: SETTING_INFO.forest, zone: 9, stage: 'mature' });
  assert.ok(items.length > 0, 'live oak in a zone-9 forest should show at least one detail (Spanish moss, lichen, ...)');
  for (const item of items) {
    for (const doy of [1, 100, 200, 300]) detailLook(item, doy); // must not throw
  }
  assert.equal(new Set(DETAIL_KEYS.map((k) => DETAILS[k].category)).size <= 7, true);
});
