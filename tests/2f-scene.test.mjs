import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from '../ai-expo/node_modules/three/build/three.module.js';
import floor from '../ai-expo/src/floors/2f/index.js';
import { kioskSize, placeBooths, canWalk, walkAreas } from '../ai-expo/src/layout.js';
import { box } from '../ai-expo/src/floors/room.js';

test('both 2F sculptures expose all approach sides and keep the elevator route open', t => {
  const original = globalThis.document;
  t.after(() => { globalThis.document = original; });
  // Canvas text is not rasterized by this scene-geometry test.
  const labels = [];
  globalThis.document = { createElement(tag) {
    assert.equal(tag, 'canvas');
    return { width: 0, height: 0, getContext: () => ({
      fillRect() {}, fillText(text) { labels.push(text); },
    }) };
  } };
  const group = new THREE.Group();
  const blockers = [];
  const block = (x, y, z, w, h, d, color) => {
    const mesh = box(x, y, z, w, h, d, color, group);
    mesh.updateMatrixWorld();
    blockers.push(new THREE.Box3().setFromObject(mesh));
  };
  const booths = placeBooths('2f', floor.booths);
  floor.decorate({ group, booths, block, kioskSize });
  group.updateMatrixWorld(true);
  assert.equal(blockers.length, 3, 'two kiosks plus perimeter wall');
  for (const booth of booths) {
    assert.equal(labels.filter(label => label === booth.name).length, 8, 'desk and banner: four faces each');
    assert.doesNotThrow(() => booth.interaction.update(1000));
    const { min, max } = booth.interaction.bounds;
    for (const position of [
      [min.x - .65, booth.z], [max.x + .65, booth.z],
      [booth.x, min.z - .65], [booth.x, max.z + .65],
    ]) {
      const [x, z] = position;
      assert.ok(canWalk(walkAreas('2f'), x, z, .32));
      assert.ok(blockers.every(blocker => blocker.distanceToPoint(new THREE.Vector3(x, .55, z)) > .32));
      const origin = new THREE.Vector3(x, .6, z);
      const direction = new THREE.Vector3(booth.x, .6, booth.z).sub(origin).normalize();
      const ray = new THREE.Raycaster(origin, direction);
      assert.ok(ray.intersectObjects(booth.interaction.meshes, false).length > 0, booth.id + ': clickable face');
    }
    const beam = group.children.find(mesh => mesh.position.x === booth.x && mesh.geometry?.type === 'CylinderGeometry' && mesh.geometry.parameters.height === 6.8);
    assert.ok(beam);
    booth.interaction.setHovered(true);
    assert.equal(beam.visible, true);
    booth.interaction.setNearby(true);
    booth.interaction.setHovered(false);
    assert.equal(beam.visible, true);
    booth.interaction.setNearby(false);
    assert.equal(beam.visible, false);
  }
  for (let z = -7; z <= 6; z += .5) {
    assert.ok(blockers.every(blocker => blocker.distanceToPoint(new THREE.Vector3(14, .55, z)) > .32), 'east elevator corridor');
  }
});
