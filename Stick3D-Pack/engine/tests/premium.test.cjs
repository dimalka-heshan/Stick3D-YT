const {test} = require('node:test');
const assert = require('node:assert/strict');
const {Vector3} = require('three');
const {assetMatrix, ASSETS, MATERIAL_SLOTS} = require('../.test-build/assetCatalog.js');
const {ENVIRONMENTS} = require('../.test-build/environments.js');
const {THEMES} = require('../.test-build/themes.js');
const {surfaceOptions} = require('../.test-build/surfaceDefs.js');
const {CHARACTERS} = require('../.test-build/characterPresets.js');
const {createRig, evaluateRig} = require('../.test-build/rig.js');

test('asset grip alignment keeps the named handle at the requested pose after rotation and scaling', () => {
  const asset = ASSETS.lantern;
  const matrix = assetMatrix(asset, {position: [2, 3, 4], rotation: [0, Math.PI / 2, 0], scale: 2}, 'grip');
  const grip = new Vector3(...asset.sockets.grip.position).applyMatrix4(matrix);
  assert.ok(grip.distanceTo(new Vector3(2, 3, 4)) < 1e-8);
  assert.throws(() => assetMatrix(asset, {}, 'missing'), /missing/);
});
test('colored glass stays transparent while paint overrides preserve opaque surfaces', () => {
  assert.equal(surfaceOptions({kind:'glass', color:'#27af99'}).transparent, true);
  assert.equal(surfaceOptions({kind:'wood', color:'#984311'}).transparent, false);
  assert.equal(surfaceOptions({kind:'metal', roughness:0.73}).roughness, 0.73);
  assert.equal(surfaceOptions({kind:'emissive', color:'#89fbfa'}).emissive, '#89fbfa');
});
test('age and build presets ground their neutral ankles against a shared floor', () => {
  for (const {proportions} of Object.values(CHARACTERS)){
    const rig = createRig(proportions);
    const pose = evaluateRig(rig);
    assert.ok(Math.abs(pose.positions.ankleL[1] - rig.proportions.footHeight) < 1e-8);
    assert.ok(rig.proportions.height > 2);
  }
  assert.ok(CHARACTERS.student.proportions.height < CHARACTERS.engineer.proportions.height);
});
test('authored sets use existing assets, themes and declared material slots', () => {
  for (const [id, definition] of Object.entries(ENVIRONMENTS)) {
    assert.ok(THEMES[definition.theme], id);
    for (const placement of definition.assets) assert.ok(ASSETS[placement.id], id + ' ' + placement.id);
  }
  for (const [id, definition] of [...Object.entries(ENVIRONMENTS), ...Object.entries(ASSETS)]) {
    for (const part of definition.parts) {
      assert.ok(Object.hasOwn(MATERIAL_SLOTS, part.material), id + ' ' + part.material);
    }
  }
});
