// The UFCSA mascot, sculpted in code. Every part is a distance function (negative inside,
// positive outside) that is turned into a smooth triangle mesh in the visitor's browser,
// so there is no 3D file to download. Units: the gator stands about 2 tall, facing +z.
// The head, arms and tail are modelled around their own joint, which is their origin.

const { sqrt, min, max, abs, floor, ceil } = Math;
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

const ease = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

// Soft bumps over the back of the head, in one long and two short rows: [side, up, back].
const bumps = [];
for (const [turn, tilts] of [[0, [70, 44, 18, -8]], [.62, [50, 22, -6]]]) {
  for (const tilt of tilts) {
    const up = tilt * Math.PI / 180;
    bumps.push([Math.cos(up) * Math.sin(turn), Math.sin(up), -Math.cos(up) * Math.cos(turn)]);
  }
}

// The mouth line runs along the snout and rises into the cheeks: a closed smile.
export const lip = (z) => -.2 + .165 * ease(.62, .1, z);
export const hinge = [0, -.07, .1];
export const eyeAt = [.185, .258, .214];

function face(x, y, z) {
  x = abs(x);
  let d = egg(x, y, z, 0, .02, -.03, .42, .35, .39);
  d = join(d, egg(x, y, z, 0, -.13, .04, .455, .23, .37), .16);
  // A long, low snout that widens again at the tip.
  d = join(d, stick(x, y * 1.25, z, 0, -.12, .3, 0, -.165, .74, .245, .185) / 1.12, .2);
  d = join(d, egg(x, y, z, 0, -.125, .78, .215, .135, .165), .1);
  d = join(d, ball(x, y, z, .08, -.015, .845, .052), .06);
  d = join(d, ball(x, y, z, .182, .225, .115, .13), .1);
  for (const [bx, by, bz] of bumps) d = join(d, ball(x, y, z, bx * .41, by * .35 + .02, bz * .4, .062), .06);
  return d;
}
const head = (x, y, z) => cut(face(x, y, z), max(y - lip(z), .1 - z), .07);
// The jaw is the same face below the mouth line, so it closes without a gap.
const jaw = (x, y, z) => cut(cut(face(x * 1.004, y, z * 1.02), lip(z) + .008 - y, .07), z - .03, .05);
const tongue = (x, y, z) => egg(x, y - lip(z), z, 0, -.012, .5, .13, .04, .27);
// Just two small teeth on each side, peeking over the lip.
const teethAt = [.66, .5].map((z) => {
  let x = .1;
  while (face(x, lip(z), z) < -.012) x += .004;
  return [x, lip(z), z];
});
function teeth(x, y, z) {
  x = abs(x);
  let d = 9;
  for (const [tx, ty, tz] of teethAt) d = min(d, stick(x, y, z, tx, ty + .015, tz, tx + .002, ty - .03, tz, .024, .013));
  return d;
}
const eyeSize = .112;
const eye = (x, y, z) => sqrt(x * x + y * y + z * z) - eyeSize;
const lid = (x, y, z) => cut(sqrt(x * x + y * y + z * z) - eyeSize - .011, z + .006, .014);

function body(x, y, z) {
  x = abs(x);
  let d = egg(x, y, z, 0, .6, .01, .37, .37, .33);
  d = join(d, stick(x, y, z, .19, .4, 0, .215, .15, .01, .175, .14), .08);
  d = join(d, egg(x, y, z, .23, .085, .09, .155, .092, .21), .08);
  d = join(d, stick(x, y, z, 0, .9, 0, 0, 1, -.03, .22), .1);
  return cut(d, y, .02);
}
function claws(x, y, z) {
  x = abs(x);
  return min(egg(x, y, z, .135, .05, .245, .042, .04, .055), egg(x, y, z, .232, .055, .283, .045, .043, .055),
    egg(x, y, z, .328, .05, .235, .042, .04, .055));
}
function shirt(x, y, z) {
  x = abs(x);
  let d = egg(x, y, z, 0, .79, .005, .41, .45, .365);
  d = join(d, stick(x, y, z, 0, 1.0, 0, .25, .97, 0, .17, .125), .1);
  d = cut(d, y - .625, .035);
  return cut(d, 1.17 - y, .035);
}
const sleeve = (x, y, z) => cut(stick(x, y, z, 0, .02, 0, 0, -.2, 0, .12, .146), y + .19, .03);
// One continuous arm: it bends smoothly at the elbow and wrist when it is drawn.
function arm(x, y, z) {
  let d = stick(x, y, z, 0, 0, 0, 0, -.42, 0, .098, .088);
  d = join(d, egg(x, y, z, 0, -.51, .005, .115, .118, .092), .07);
  for (const f of [-1, 0, 1]) d = join(d, stick(x, y, z, f * .062, -.56, .01, f * .078, -.615 - (f ? 0 : .02), .03, .046, .041), .035);
  return join(d, stick(x, y, z, -.05, -.48, .06, -.075, -.53, .115, .043, .038), .045);
}
const tailBones = [[0, 0, 0, .205], [.03, -.12, -.25, .165], [.14, -.22, -.48, .125], [.29, -.24, -.65, .09], [.46, -.17, -.76, .058], [.6, -.03, -.77, .028]];
function tail(x, y, z) {
  let d = 9;
  for (let i = 1; i < tailBones.length; i++) {
    const [ax, ay, az, r] = tailBones[i - 1], [bx, by, bz, q] = tailBones[i];
    d = join(d, stick(x, y, z, ax, ay, az, bx, by, bz, r, q), .06);
    if (i < 5) d = join(d, ball(x, y, z, (ax + bx) / 2, (ay + by) / 2 + (r + q) * .5, (az + bz) / 2, r * .36), .05);
  }
  return d;
}

export const neck = [0, 1.13, 0];
export const headCentre = [0, 1.5, .03];
const headAbove = (x, y, z) => face(x, y - headCentre[1], z - headCentre[2]);

// name: [shape, lowest corner, highest corner, cell size, neighbour that casts shade on it]
export const parts = {
  head: [head, [-.6, -.48, -.6], [.6, .6, 1.02], .0215],
  jaw: [jaw, [-.52, -.48, -.04], [.52, .08, 1.0], .022, tongue],
  tongue: [tongue, [-.18, -.3, .18], [.18, .04, .82], .024],
  teeth: [teeth, [-.36, -.3, .42], [.36, -.06, .74], .011],
  eye: [eye, [-.17, -.17, -.17], [.17, .17, .17], .022],
  lid: [lid, [-.18, -.18, -.05], [.18, .18, .18], .019],
  body: [body, [-.48, -.05, -.4], [.48, 1.42, .4], .032, shirt],
  claws: [claws, [-.42, -.02, .14], [.42, .13, .38], .016],
  shirt: [shirt, [-.5, .56, -.42], [.5, 1.22, .44], .028, headAbove],
  sleeve: [sleeve, [-.2, -.24, -.2], [.2, .18, .2], .024],
  arm: [arm, [-.2, -.72, -.15], [.2, .14, .21], .021],
  tail: [tail, [-.27, -.42, -.88], [.78, .3, .27], .026],
};

// Naive surface nets: one vertex per cell the surface passes through, then pulled exactly onto it.
export function sculpt([shape, low, high, cell, neighbour]) {
  const [nx, ny, nz] = low.map((v, i) => ceil((high[i] - v) / cell) + 1);
  const field = new Float32Array(nx * ny * nz);
  for (let k = 0, at = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx;) {
    const d = shape(low[0] + i * cell, low[1] + j * cell, low[2] + k * cell);
    // Far from the surface, the next few samples cannot cross it.
    const same = clamp(floor(abs(d) / cell * .6), 1, nx - i);
    field.fill(d, at, at + same);
    at += same; i += same;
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
    gx = shape(x + e, y, z) - shape(x - e, y, z); gy = shape(x, y + e, z) - shape(x, y - e, z); gz = shape(x, y, z + e) - shape(x, y, z - e);
    const l = sqrt(gx * gx + gy * gy + gz * gz) || 1;
    gx /= l; gy /= l; gz /= l;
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
      slope(x, y, z, .004);
      const back = clamp(shape(x, y, z), -cell, cell) * .95;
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
