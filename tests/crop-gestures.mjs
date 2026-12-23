import assert from "node:assert/strict";
import { nextZoom, moveCoverCrop, zoomCoverCrop } from "../public/crop-gestures.js";
import { galleryCropStyle, validCoverCrop } from "../public/event-calendar.js";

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
console.log("Legacy crops, saved positioning, pointer zoom anchoring and continuous zoom passed.");
