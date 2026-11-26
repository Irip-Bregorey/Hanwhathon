import assert from 'node:assert/strict';
import test from 'node:test';
import { crc32 } from 'node:zlib';
import { initialCrop, portraitCrop, portraitRatio } from '../ai-expo/src/floors/1f/badge-crop.js';
import { withPrintDensity } from '../ai-expo/src/floors/1f/badge-png.js';
import { badgeSize } from '../ai-expo/src/floors/1f/badge.js';

test('portrait crop maintains 4:5 and pans within the full frame at every zoom', () => {
  const wide = portraitCrop(1600, 1200);
  assert.deepEqual(wide, { x: 320, y: 0, width: 960, height: 1200, roomX: 640, roomY: 0 });
  const tall = portraitCrop(720, 1280);
  assert.equal(tall.y, (1280 - tall.height) * initialCrop.y);
  for (const [width, height] of [[1600, 1200], [720, 1280], [512, 512]]) {
    for (const [x, y, zoom] of [[0, 0, 1], [1, 1, 2], [-1, 2, 3]]) {
      const crop = portraitCrop(width, height, { x, y, zoom });
      assert.equal(crop.width / crop.height, portraitRatio);
      assert.ok(crop.x >= 0 && crop.x + crop.width <= width);
      assert.ok(crop.y >= 0 && crop.y + crop.height <= height);
    }
  }
});

test('PNG contains a single valid print density chunk and keeps the original image data', async () => {
  const input = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aS+cAAAAASUVORK5CYII=', 'base64');
  const first = await withPrintDensity(input, 3780).arrayBuffer();
  const final = Buffer.from(await withPrintDensity(new Uint8Array(first), badgeSize.pixelsPerMetre).arrayBuffer());
  const density = 33;
  assert.equal(final.toString('ascii', density + 4, density + 8), 'pHYs');
  assert.equal(final.readUInt32BE(density + 8), 20000);
  assert.equal(final.readUInt32BE(density + 12), 20000);
  assert.equal(final[density + 16], 1);
  assert.equal(final.readUInt32BE(density + 17), crc32(final.subarray(density + 4, density + 17)));
  assert.deepEqual(final.subarray(0, density), input.subarray(0, density));
  assert.deepEqual(final.subarray(density + 21), input.subarray(density));
  assert.equal(badgeSize.width / 54, badgeSize.height / 85.6);
  assert.throws(() => withPrintDensity(input.subarray(0, 45), 20000), /Incomplete PNG/);
});
