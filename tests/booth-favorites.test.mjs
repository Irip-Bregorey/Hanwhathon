import assert from 'node:assert/strict';
import test from 'node:test';
import { createBoothFavorites, favoritesStorageKey, answerFavorites } from '../ai-expo/src/booth-favorites.js';
import { createFavoriteMarkers } from '../ai-expo/src/favorite-markers.js';

const booth = index => ({ id: 'division-' + index, name: '사업부 ' + index });
test('favorites enforce five across floors, allow removal at capacity and persist reloads', () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  const favorites = createBoothFavorites(() => storage);
  let updates = 0;
  const unsubscribe = favorites.subscribe(() => updates++);
  for (let i = 0; i < 5; i++) assert.equal(favorites.toggle((i % 4 + 2) + 'f', booth(i)).ok, true);
  assert.deepEqual(favorites.toggle('5f', booth(6)), { ok: false, reason: 'limit' });
  assert.equal(updates, 5);
  assert.equal(favorites.list().length, 5);
  assert.equal(favorites.toggle('2f', booth(0)).selected, false);
  assert.equal(favorites.toggle('5f', booth(6)).selected, true);
  const restored = createBoothFavorites(() => storage);
  assert.deepEqual(restored.list(), favorites.list());
  assert.equal(restored.has('2f', booth(0)), false);
  assert.equal(restored.has('5f', booth(6)), true);
  assert.deepEqual([...values.keys()], [favoritesStorageKey]);
  const external = favorites.list();
  external[0].name = '변조';
  assert.notEqual(favorites.list()[0].name, '변조');
  unsubscribe();
  favorites.toggle('5f', booth(6));
  assert.equal(updates, 7);
});

test('solid 3D hearts float above booths, follow favorites and dispose their resources', () => {
  const favorites = createBoothFavorites(() => undefined);
  const objects = [];
  const room = { booths: [{ ...booth(1), x: 2, z: -3 }], group: {
    add: object => objects.push(object), remove: object => objects.splice(objects.indexOf(object), 1),
  } };
  const markers = createFavoriteMarkers(room, '2f', favorites);
  const [heart] = objects;
  assert.equal(heart.isMesh, true);
  heart.geometry.computeBoundingBox();
  assert.ok(heart.geometry.boundingBox.max.z - heart.geometry.boundingBox.min.z > .2);
  assert.equal(heart.material.color.getHexString(), 'ff6a13');
  assert.equal(heart.material.map, null, 'no bitmap or white outline');
  assert.deepEqual(heart.position.toArray(), [2, 5, -3]);
  assert.equal(heart.visible, false);
  favorites.toggle('3f', booth(1));
  assert.equal(heart.visible, false, 'another floor with the same ID is separate');
  favorites.toggle('2f', booth(1));
  assert.equal(heart.visible, true);
  markers.update(1000);
  assert.ok(heart.position.y > 5);
  assert.notEqual(heart.rotation.y, 0);
  favorites.toggle('2f', booth(1));
  assert.equal(heart.visible, false);
  let disposed = 0;
  heart.material.addEventListener('dispose', () => disposed++);
  heart.geometry.addEventListener('dispose', () => disposed++);
  markers.dispose();
  assert.equal(objects.length, 0);
  assert.equal(disposed, 2);
});

test('floor-qualified identities and names without IDs remain stable', () => {
  const favorites = createBoothFavorites(() => undefined);
  favorites.toggle('2f', booth(1));
  favorites.toggle('3f', booth(1));
  favorites.toggle('5f', { name: '기술 전시' });
  assert.equal(favorites.list().length, 3);
  assert.equal(favorites.has('5f', { name: '기술 전시' }), true);
  assert.equal(favorites.toggle('5f', { name: '기술 전시' }).selected, false);
});

test('1F and roof cannot be favorited and old selections from these floors are discarded', () => {
  const saved = ['1f', 'roof', '2f', '5f'].map((floorId, i) => ({ floorId, ...booth(i) }));
  const favorites = createBoothFavorites(() => ({ getItem: () => JSON.stringify(saved) }));
  assert.deepEqual(favorites.list().map(item => item.floorId), ['2f', '5f']);
  for (const floorId of ['1f', 'roof']) {
    assert.deepEqual(favorites.toggle(floorId, booth(8)), { ok: false, reason: 'invalid' });
    const room = { booths: [booth(8)], group: { add() { assert.fail('No heart on excluded floors'); } } };
    const markers = createFavoriteMarkers(room, floorId, favorites);
    markers.update(1000);
    markers.dispose();
  }
});

test('corrupt storage, duplicates and blocked storage retain a usable bounded list', () => {
  const corrupt = createBoothFavorites(() => ({ getItem: () => '{broken' }));
  assert.deepEqual(corrupt.list(), []);
  const records = [null, { floorId: 'missing', ...booth(0) }, ...Array.from({ length: 8 }, (_, i) => ({ floorId: '2f', ...booth(i) }))];
  records.splice(3, 0, records[2]);
  const restored = createBoothFavorites(() => ({ getItem: () => JSON.stringify(records) }));
  assert.equal(restored.list().length, 5);
  assert.equal(new Set(restored.list().map(item => item.id)).size, 5);
  const blocked = createBoothFavorites(() => { throw Error('storage blocked'); });
  assert.equal(blocked.toggle('2f', booth(1)).selected, true);
  assert.equal(blocked.has('2f', booth(1)), true);
});

test('chat answers use the current favorites and distinguish empty state and help', () => {
  const favorites = createBoothFavorites(() => undefined);
  assert.match(answerFavorites('내가 찜 누른 부스는 어디야?', favorites.list()), /아직 찜한 부스가 없/);
  favorites.toggle('2f', { id: 'aerospace-ls', name: '한화에어로스페이스 · LS 사업부' });
  favorites.toggle('4f', { id: 'insurance', name: '한화손해보험' });
  assert.match(answerFavorites('내 찜 목록 알려줘', favorites.list()), /2F · 한화에어로스페이스 · LS 사업부/);
  assert.match(answerFavorites('즐겨찾기 어디야?', favorites.list()), /4F · 한화손해보험/);
  favorites.toggle('4f', { id: 'insurance', name: '한화손해보험' });
  assert.doesNotMatch(answerFavorites('찜한 곳 알려줘', favorites.list()), /한화손해보험/);
  assert.match(answerFavorites('찜은 최대 몇 개까지?', []), /최대 5개/);
  assert.equal(answerFavorites('엘리베이터는 어디야?', []), null);
});
