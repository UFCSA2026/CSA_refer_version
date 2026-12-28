import assert from "node:assert/strict";
import { nextZoom, moveCoverCrop, zoomCoverCrop } from "../public/crop-gestures.js";
import { fillCrop, galleryCropStyle, pictureCrop, validCoverCrop, wholeCrop } from "../public/event-calendar.js";

const original = [20, 40, 150];
assert.equal(galleryCropStyle(original), "object-position:20% 40%;transform-origin:20% 40%;scale:1.5");
assert.deepEqual(moveCoverCrop(original, 15, -10), [20, 40, 150, 15, -10]);
assert.deepEqual(original, [20, 40, 150]);

// Zoom around the pointer while keeping the source point underneath it.
const centered = zoomCoverCrop([50, 50, 100], 2);
assert.deepEqual(centered, [50, 50, 200, 0, 0]);
const anchored = zoomCoverCrop([50, 50, 100], 2, .75, .25);
assert.deepEqual(anchored, [50, 50, 200, -25, 25]);
assert.deepEqual(zoomCoverCrop(anchored, .5, .75, .25), [50, 50, 100, 0, 0]);
assert.match(galleryCropStyle(anchored), /translate:-25% 25%/);

let zoom = 1;
for (let i = 0; i < 100; i++) zoom = nextZoom(zoom, 1.15);
assert(zoom > 10000, "No fixed zoom-in ceiling");
for (let i = 0; i < 200; i++) zoom = nextZoom(zoom, 1 / 1.15);
assert(zoom > 0 && zoom < .001, "Zoom out below the fitted image size");
assert(validCoverCrop([50, 50, zoom, -200, 300]));
assert(validCoverCrop([50, 50, 1000000]));
for (const invalid of [[50, 50, 0], [50, 50, -1], [50, 50, Infinity], [50, 50, 100, NaN, 0]])
  assert.equal(validCoverCrop(invalid), false);
assert.equal(nextZoom(1, Infinity), 1);

// Crops measured from the whole picture. A wide picture fits the circle's width at zoom 1.
assert.deepEqual(fillCrop(1.5), { zoom: 1.5, x: 0, y: 0 });
assert.equal(fillCrop(.5).zoom, 2);
assert.equal(galleryCropStyle({ zoom: .5, x: .1, y: -.2 }), "object-fit:contain;scale:0.5;translate:10% -20%");
for (const ratio of [.4, 1, 1.5, 3]) {
  const [width, height] = [Math.min(1, ratio), Math.min(1, 1 / ratio)].map((side) => side * wholeCrop(ratio).zoom);
  assert(Math.abs(Math.hypot(width, height) - 1) < 1e-9, "every corner is inside the circle");
}
// An older crop keeps its view: the same source point sits under every point of the circle.
for (const crop of [[50, 50, 100], [20, 40, 150], [0, 100, 80, 12, -7], [70, 10, 220, -25, 25]]) for (const ratio of [.6, 1, 1.8]) {
  const [ox, oy, scale, dx = 0, dy = 0] = crop.map((part) => part / 100);
  const size = [Math.max(1, ratio), Math.max(1, 1 / ratio)];
  const next = pictureCrop(crop, ratio);
  const fit = [Math.min(1, ratio), Math.min(1, 1 / ratio)];
  for (const point of [0, .3, 1]) [[ox, dx, next.x], [oy, dy, next.y]].forEach(([origin, move, offset], i) => {
    const older = ((point - move - origin) / scale + origin - (1 - size[i]) * origin) / size[i];
    const newer = ((point - .5 - offset) / next.zoom + fit[i] / 2) / fit[i];
    assert(Math.abs(older - newer) < 1e-9, `${crop} ${ratio}`);
  });
}
assert.deepEqual(pictureCrop(undefined, 2), fillCrop(2));
assert.deepEqual(pictureCrop({ zoom: 1, x: .2, y: 0 }, 2), { zoom: 1, x: .2, y: 0 });
assert(validCoverCrop({ zoom: .8, x: -.4, y: 2 }));
for (const invalid of [null, {}, "x", { zoom: 0, x: 0, y: 0 }, { zoom: 1, x: 0 }, { zoom: 1, x: "0;color:red", y: 0 }, { zoom: 1, x: 0, y: 0, z: 1 }, { zoom: NaN, x: 0, y: 0 }])
  assert.equal(validCoverCrop(invalid), false);
console.log("Legacy crops, saved positioning, pointer zoom anchoring and continuous zoom passed.");
