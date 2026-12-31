// The UFCSA mascot, sculpted in code. Every part is a distance function (negative inside,
// positive outside) that is turned into a smooth triangle mesh in the visitor's browser,
// so there is no 3D file to download. Units: the gator stands about 2 tall, facing +z.
// The head, arms and tail are modelled around their own joint, which is their origin.

const { sqrt, min, max, abs, ceil, exp, cos } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

function join(a, b, k) {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * .25;
}
const cut = (a, b, k) => -join(-a, b, k);
function ball(x, y, z, cx, cy, cz, r) {
  x -= cx; y -= cy; z -= cz;
  return sqrt(x * x + y * y + z * z) - r;
}
function egg(x, y, z, cx, cy, cz, rx, ry, rz) {
  x = (x - cx) / rx; y = (y - cy) / ry; z = (z - cz) / rz;
  const a = sqrt(x * x + y * y + z * z);
  x /= rx; y /= ry; z /= rz;
  return a < 1e-4 ? -min(rx, ry, rz) : a * (a - 1) / sqrt(x * x + y * y + z * z);
}
// A rounded stick from one point to another, r thick at the start and q at the end.
function stick(x, y, z, ax, ay, az, bx, by, bz, r, q = r) {
  bx -= ax; by -= ay; bz -= az; x -= ax; y -= ay; z -= az;
  const t = clamp((x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  x -= bx * t; y -= by * t; z -= bz * t;
  return sqrt(x * x + y * y + z * z) - mix(r, q, t);
}
function block(x, y, z, cx, cy, cz, hx, hy, hz, r) {
  x = abs(x - cx) - hx; y = abs(y - cy) - hy; z = abs(z - cz) - hz;
  const ox = max(x, 0), oy = max(y, 0), oz = max(z, 0);
  return sqrt(ox * ox + oy * oy + oz * oz) + min(max(x, y, z), 0) - r;
}

// A soft ridge (or, taken away, a crease) around v = 0.
const ridge = (v, width) => exp(-v * v / (width * width));
const ease = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

// Rounded scutes over the back of the head, in rows from the middle outwards: [side, up, back].
const scutes = [];
for (const [turn, tilts, size] of [[0, [54, 30, 6, -18], .056], [.55, [62, 38, 13, -12], .052], [1.05, [36, 12], .044]]) {
  for (const tilt of tilts) {
    const up = tilt * Math.PI / 180;
    scutes.push([Math.cos(up) * Math.sin(turn) * .415, Math.sin(up) * .355 + .02, -Math.cos(up) * cos(turn) * .405, size]);
  }
}

// The mouth line waves along the snout, as on a real alligator, and rises into the cheeks: a closed smile.
export const lip = (z) => -.2 + .165 * ease(.62, .1, z) - .011 * cos(24 * (z - .68)) * ease(.2, .4, z);
export const hinge = [0, -.07, .1];
export const eyeAt = [.185, .258, .214];

function skull(x, y, z) {
  let d = egg(x, y, z, 0, .02, -.03, .42, .35, .39);
  d = join(d, egg(x, y, z, 0, -.13, .04, .455, .23, .37), .16);
  // A long, low snout that widens again at the tip.
  d = join(d, stick(x, y * 1.25, z, 0, -.12, .3, 0, -.165, .74, .245, .185) / 1.12, .2);
  d = join(d, egg(x, y, z, 0, -.125, .78, .215, .135, .165), .1);
  return join(d, ball(x, y, z, .182, .225, .115, .13), .1);
}
// Little paired scutes along the top of the snout, set on its surface.
const along = [[.05, .38, .034], [.056, .49, .031], [.058, .6, .028], [.052, .7, .024]].map(([x, z, r]) => {
  let y = .4;
  while (skull(x, y, z) > 0) y -= .004;
  return [x, y - r * .45, z, r];
});
const brow = [[.115, .322, .07], [.182, .342, .07], [.25, .322, .07]];
function face(x, y, z) {
  x = abs(x);
  let d = skull(x, y, z);
  if (d > .15 || d < -.15) return d;
  if (z < .02) {
    for (const [bx, by, bz, r] of scutes) d = join(d, ball(x, y, z, bx, by, bz, r), .034);
    // The flap over the ear, with its slit.
    d = join(d, egg(x, y, z, .345, .13, -.09, .05, .036, .085), .04);
    d += .012 * ridge(y - .087, .011) * ease(-.17, -.13, z) * ease(0, -.04, z) * ease(.3, .34, x);
  }
  if (z > .28) {
    for (const [bx, by, bz, r] of along) d = join(d, ball(x, y, z, bx, by, bz, r), .03);
    // Raised nostrils with a real opening.
    d = join(d, egg(x, y, z, .084, .002, .852, .056, .05, .06), .045);
    d = cut(d, egg(x, y, z, .086, .042, .884, .027, .018, .03), .014);
  }
  // Scales over the brow, and full lips along both sides of the mouth.
  for (const [bx, by, bz] of brow) d = join(d, ball(x, y, z, bx, by, bz, .026), .026);
  const l = lip(z), soft = ease(.09, .24, z);
  return d - .013 * soft * ridge(y - l - .032, .026) - .008 * soft * ridge(y - l + .03, .022);
}
const head = (x, y, z) => cut(face(x, y, z), max(y - lip(z), .1 - z), .07);
// The jaw is the same face below the mouth line, so it closes without a gap.
const jaw = (x, y, z) => cut(cut(face(x * 1.004, y, z * 1.02), lip(z) + .008 - y, .07), z - .03, .05);
const tongue = (x, y, z) => egg(x, y - lip(z), z, 0, -.014, .5, .135, .042, .28) + .009 * ridge(x, .018) * ease(.8, .66, z);
// A neat row of small rounded teeth follows the edge of each jaw: [side, forward, size].
function row(front, sides, inset, edge) {
  const from = ([x, z, size], sx, sz) => {
    while (face(x, lip(min(z, .9)) + edge, z) < -inset) { x += sx; z += sz; }
    return [x, lip(z), z, size];
  };
  return [...front.map(([x, size]) => from([x, .6, size], 0, .004)), ...sides.map(([z, size]) => from([.03, z, size], .004, 0))];
}
const upper = row([[.052, .8]], [[.8, .85], [.68, 1.2], [.48, .95], [.34, .75]], .02, 0);
const lower = row([[.1, .9]], [[.74, .8]], .04, 0);
function tooth(x, y, z, [tx, ty, tz, size], way) {
  return stick(x, y, z, tx, ty + way * .012, tz, tx + .002, ty - way * .017 * size, tz + .002, .025 * sqrt(size), .0145 * sqrt(size));
}
function teeth(x, y, z) {
  x = abs(x);
  let d = 9;
  for (const at of upper) d = min(d, tooth(x, y, z, at, 1));
  return d;
}
function lowerTeeth(x, y, z) {
  x = abs(x);
  let d = 9;
  for (const at of lower) d = min(d, tooth(x, y, z, at, -1));
  return d;
}
const eyeSize = .112;
const eye = (x, y, z) => sqrt(x * x + y * y + z * z) - eyeSize;
// The lid has a soft rolled rim.
const lid = (x, y, z) => {
  const around = sqrt(x * x + y * y) - eyeSize - .006, front = z - .008;
  return join(cut(sqrt(x * x + y * y + z * z) - eyeSize - .011, z + .006, .014), sqrt(around * around + front * front) - .011, .012);
};

// Three toes fan out from each foot, each with a knuckle and a blunt claw: [side, forward, how far it reaches].
const toes = [[-1, .245], [0, .3], [1, .25]].map(([f, z]) => [.225 + f * .066, .13, .225 + f * .116, z]);
function whole(x, y, z) {
  x = abs(x);
  let d = egg(x, y, z, 0, .6, .01, .37, .37, .33);
  d = join(d, stick(x, y, z, .19, .4, 0, .215, .15, .01, .175, .125), .08);
  if (y < .5) {
    let foot = join(egg(x, y, z, .222, .08, .05, .128, .092, .165), egg(x, y, z, .222, .06, -.07, .098, .07, .085), .05);
    for (const [ax, az, bx, bz] of toes) {
      let toe = stick(x, y, z, ax, .072, az, bx, .054, bz, .06, .05);
      toe = join(toe, ball(x, y, z, mix(ax, bx, .72), .082, mix(az, bz, .72), .038), .03);
      foot = join(foot, toe, .026);
    }
    d = join(d, foot, .07);
    // Skin folds where the ankle bends.
    const front = ease(-.02, .1, z);
    d += .008 * front * (ridge(y - .205 + .25 * (z - .1), .014) + ridge(y - .255 + .25 * (z - .1), .013));
  }
  d = join(d, stick(x, y, z, 0, .9, 0, 0, 1, -.03, .22), .1);
  return cut(d, y, .02);
}
// The feet are the same shape in finer detail; both halves meet without a seam.
const body = (x, y, z) => max(whole(x, y, z), .29 - y);
const feet = (x, y, z) => max(whole(x, y, z), y - .33);
function claws(x, y, z) {
  x = abs(x);
  let d = 9;
  for (const [ax, az, bx, bz] of toes) {
    const l = sqrt((bx - ax) ** 2 + (bz - az) ** 2), dx = (bx - ax) / l, dz = (bz - az) / l;
    d = min(d, join(stick(x, y, z, bx + dx * .02, .064, bz + dz * .02, bx + dx * .055, .05, bz + dz * .055, .031, .025),
      stick(x, y, z, bx + dx * .055, .05, bz + dz * .055, bx + dx * .069, .037, bz + dz * .069, .025, .019), .012));
  }
  return d;
}
function shirt(x, y, z) {
  x = abs(x);
  let d = egg(x, y, z, 0, .79, .005, .41, .45, .365);
  d = join(d, stick(x, y, z, 0, 1.0, 0, .25, .97, 0, .17, .125), .1);
  d = cut(d, y - .625, .035);
  return cut(d, 1.17 - y, .035);
}
const sleeve = (x, y, z) => cut(stick(x, y, z, 0, .02, 0, 0, -.2, 0, .12, .146), y + .19, .03);
// One continuous arm, palm forwards: it bends smoothly at the elbow, wrist and knuckles when it is drawn.
const fingers = [[-.066, -.562, -.097, -.612, -.108, -.655], [0, -.575, 0, -.635, 0, -.684], [.06, -.565, .086, -.617, .094, -.662]];
const thumb = [.062, -.475, .012, .112, -.522, .035, .13, -.566, .05];
// The arm down to the palm, which the closed hands in the wardrobe share.
function wrist(x, y, z) {
  let d = stick(x, y, z, 0, 0, 0, 0, -.27, 0, .098, .088);
  d = join(d, stick(x, y, z, 0, -.27, 0, 0, -.42, 0, .088, .07), .03);
  if (y > -.3) return d;
  // Palm with its pads, then fingers with knuckles.
  d = join(d, egg(x, y, z, 0, -.51, 0, .102, .092, .062), .05);
  d = join(d, egg(x, y, z, .045, -.485, .035, .042, .05, .032), .025);
  return join(d, egg(x, y, z, -.045, -.49, .032, .036, .055, .03), .025);
}
function limb(x, y, z) {
  const d = wrist(x, y, z);
  if (y > -.3) return d;
  let hand = 9;
  for (const [ax, ay, bx, by, cx, cy] of fingers) {
    let f = join(stick(x, y, z, ax, ay, 0, bx, by, .004, .039, .037), stick(x, y, z, bx, by, .004, cx, cy, .014, .037, .034), .008);
    f = join(f, ball(x, y, z, bx, by, -.014, .026), .018);
    f = join(f, egg(x, y, z, cx, cy + .006, .03, .023, .028, .018), .014);
    hand = join(hand, f, .012);
  }
  const [ax, ay, az, bx, by, bz, cx, cy, cz] = thumb;
  hand = join(hand, join(stick(x, y, z, ax, ay, az, bx, by, bz, .042, .036), stick(x, y, z, bx, by, bz, cx, cy, cz, .036, .031), .008), .012);
  return join(d, hand, .024);
}
const arm = (x, y, z) => max(limb(x, y, z), -.4 - y);
const hand = (x, y, z) => max(limb(x, y, z), y + .37);
function nails(x, y, z) {
  let d = 9;
  for (const [, , bx, by, cx, cy] of fingers) {
    const l = sqrt((cx - bx) ** 2 + (cy - by) ** 2), dx = (cx - bx) / l, dy = (cy - by) / l;
    d = min(d, stick(x, y, z, cx + dx * .014, cy + dy * .014, .004, cx + dx * .037, cy + dy * .037, .012, .022, .013));
  }
  return min(d, stick(x, y, z, .136, -.578, .05, .145, -.602, .06, .022, .013));
}
const tailBones = [[0, 0, 0, .205], [.03, -.12, -.25, .165], [.14, -.22, -.48, .125], [.29, -.24, -.65, .09], [.46, -.17, -.76, .058], [.6, -.03, -.77, .028]];
// Upright plates along the tail get smaller towards its tip.
const plates = [];
for (let i = 1; i < tailBones.length; i++) for (const t of i < 4 ? [.25, .75] : [.5]) {
  const [x, y, z, r] = tailBones[i].map((v, axis) => mix(tailBones[i - 1][axis], v, t));
  plates.push([x, y + r * .92, z, r * .2, r * .46, r * .42]);
}
function tail(x, y, z) {
  let d = 9;
  for (let i = 1; i < tailBones.length; i++) {
    const [ax, ay, az, r] = tailBones[i - 1], [bx, by, bz, q] = tailBones[i];
    d = join(d, stick(x, y, z, ax, ay, az, bx, by, bz, r, q), .06);
  }
  if (d < .15) for (const [px, py, pz, rx, ry, rz] of plates) d = join(d, egg(x, y, z, px, py, pz, max(rx, .024), ry, rz), .03);
  return d;
}

// Shared with the wardrobe in gator-wardrobe.js.
export { ball, block, clamp, cut, ease, egg, join, mix, shirt, skull, stick, wrist };
export const neck = [0, 1.13, 0];
export const headCentre = [0, 1.5, .03];
const headAbove = (x, y, z) => face(x, y - headCentre[1], z - headCentre[2]);

// name: [shape, lowest corner, highest corner, cell size, neighbour that casts shade on it]
export const parts = {
  head: [head, [-.6, -.48, -.6], [.6, .6, 1.02], .0215],
  jaw: [jaw, [-.52, -.48, -.04], [.52, .08, 1.0], .024, tongue],
  tongue: [tongue, [-.2, -.32, .16], [.2, .06, .84], .03],
  teeth: [teeth, [-.36, -.3, .28], [.36, 0, .98], .0112],
  lowerTeeth: [lowerTeeth, [-.36, -.3, .3], [.36, .02, .96], .012],
  eye: [eye, [-.17, -.17, -.17], [.17, .17, .17], .026],
  lid: [lid, [-.18, -.18, -.05], [.18, .18, .18], .0165],
  body: [body, [-.48, .2, -.4], [.48, 1.42, .4], .04, shirt],
  feet: [feet, [-.48, -.05, -.24], [.48, .4, .42], .0205],
  claws: [claws, [-.44, -.03, .16], [.44, .14, .46], .0145],
  shirt: [shirt, [-.5, .56, -.42], [.5, 1.22, .44], .029, headAbove],
  sleeve: [sleeve, [-.2, -.24, -.2], [.2, .18, .2], .028],
  arm: [arm, [-.2, -.46, -.15], [.2, .14, .15], .028],
  hand: [hand, [-.2, -.78, -.13], [.22, -.32, .15], .0142],
  nails: [nails, [-.17, -.78, -.05], [.2, -.53, .11], .0105],
  tail: [tail, [-.27, -.42, -.88], [.78, .34, .27], .027],
};

// Naive surface nets: one vertex per cell the surface passes through, then pulled exactly onto it.
export function sculpt([shape, low, high, cell, neighbour]) {
  const [nx, ny, nz] = low.map((v, i) => ceil((high[i] - v) / cell) + 1);
  const field = new Float32Array(nx * ny * nz);
  // Look at blocks of the grid first; only those near the surface are sampled finely.
  const size = 5, reach = size * cell * .87;
  for (let c = 0; c < nz; c += size) for (let b = 0; b < ny; b += size) for (let a = 0; a < nx; a += size) {
    const half = (size - 1) / 2 * cell;
    const middle = shape(low[0] + a * cell + half, low[1] + b * cell + half, low[2] + c * cell + half), away = abs(middle) * .6 > reach;
    const endI = min(a + size, nx), endJ = min(b + size, ny), endK = min(c + size, nz);
    for (let k = c; k < endK; k++) for (let j = b; j < endJ; j++) for (let i = a, at = a + nx * (j + ny * k); i < endI; i++, at++) {
      field[at] = away ? middle : shape(low[0] + i * cell, low[1] + j * cell, low[2] + k * cell);
    }
  }
  const ids = new Int32Array(field.length).fill(-1);
  const points = [], normals = [], shade = [], index = [];
  const step = [1, nx, nx * ny];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const at = i + nx * (j + ny * k);
    let x = 0, y = 0, z = 0, count = 0;
    for (let axis = 0; axis < 3; axis++) for (let c = 0; c < 4; c++) {
      const u = (axis + 1) % 3, v = (axis + 2) % 3, o = [0, 0, 0];
      o[u] = c & 1; o[v] = c >> 1;
      const p = at + o[0] + o[1] * nx + o[2] * nx * ny, a = field[p], b = field[p + step[axis]];
      if ((a < 0) === (b < 0)) continue;
      o[axis] = a / (a - b);
      x += o[0]; y += o[1]; z += o[2]; count++;
    }
    if (!count) continue;
    ids[at] = points.length / 3;
    points.push(low[0] + (i + x / count) * cell, low[1] + (j + y / count) * cell, low[2] + (k + z / count) * cell);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const at = i + nx * (j + ny * k), inside = field[at] < 0;
    for (let axis = 0; axis < 3; axis++) {
      if (inside === (field[at + step[axis]] < 0)) continue;
      const u = step[(axis + 1) % 3], v = step[(axis + 2) % 3];
      const a = ids[at - u - v], b = ids[at - v], c = ids[at], d = ids[at - u];
      if (min(a, b, c, d) < 0) continue;
      inside ? index.push(a, b, c, a, c, d) : index.push(a, c, b, a, d, c);
    }
  }
  const count = points.length / 3;
  let gx, gy, gz;
  function slope(x, y, z, e) {
    // Four samples around the point give both the direction and the distance.
    const a = shape(x + e, y - e, z - e), b = shape(x - e, y - e, z + e), c = shape(x - e, y + e, z - e), d = shape(x + e, y + e, z + e);
    gx = a - b - c + d; gy = c + d - a - b; gz = b + d - a - c;
    const l = sqrt(gx * gx + gy * gy + gz * gz) || 1;
    gx /= l; gy /= l; gz /= l;
    return (a + b + c + d) / 4;
  }
  // Spread the vertices evenly, then put them back on the surface. This keeps edges such as the lips clean.
  for (let pass = 0; pass < 3; pass++) {
    const sums = new Float32Array(count * 3), near = new Uint16Array(count);
    for (let i = 0; i < index.length; i++) {
      const a = index[i], b = index[i % 3 === 2 ? i - 2 : i + 1];
      near[a]++;
      for (let axis = 0; axis < 3; axis++) sums[a * 3 + axis] += points[b * 3 + axis];
    }
    for (let i = 0; i < count; i++) {
      let [x, y, z] = [0, 1, 2].map((axis) => near[i] ? mix(points[i * 3 + axis], sums[i * 3 + axis] / near[i], .6) : points[i * 3 + axis]);
      const back = clamp(slope(x, y, z, .002), -cell, cell) * .95;
      points[i * 3] = x - gx * back; points[i * 3 + 1] = y - gy * back; points[i * 3 + 2] = z - gz * back;
    }
  }
  for (let i = 0; i < count; i++) {
    const x = points[i * 3], y = points[i * 3 + 1], z = points[i * 3 + 2];
    slope(x, y, z, cell * .45);
    normals.push(gx, gy, gz);
    // Creases and spots right under another part get less light.
    let light = 1;
    for (const [far, weight] of [[.07, .5], [.18, .4]]) {
      const qx = x + gx * far, qy = y + gy * far, qz = z + gz * far;
      const close = min(shape(qx, qy, qz), neighbour ? neighbour(qx, qy, qz) : 9);
      light -= weight * clamp(1 - close / far, 0, 1);
    }
    shade.push(light);
  }
  return { points: new Float32Array(points), normals: new Float32Array(normals), shade: new Float32Array(shade), index: new Uint16Array(index) };
}
