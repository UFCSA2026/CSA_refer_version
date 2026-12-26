// The UFCSA mascot, sculpted in code. Every part is a distance function (negative inside,
// positive outside) that is turned into a smooth triangle mesh in the visitor's browser,
// so there is no 3D file to download. Units: the gator stands about 2 tall, facing +z.
// Head, jaw, arms and tail are modelled around their own joint, which is their origin.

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

// Spikes fan out over the back of the head: [side, up, back] directions.
const spikes = [];
for (const [turn, tilts] of [[0, [78, 48, 18, -12, -40]], [.95, [52, 20, -14, -44]]]) {
  for (const tilt of tilts) {
    const up = tilt * Math.PI / 180;
    spikes.push([Math.cos(up) * Math.sin(turn), Math.sin(up), -Math.cos(up) * Math.cos(turn)]);
  }
}

// The mouth curves up at the corners into a smile.
export const mouthHole = [0, -.3, .5, .33, .115, .53], smile = .85;
const grin = (x, y) => y - smile * min(x * x, .12);

function head(x, y, z) {
  x = abs(x);
  let d = egg(x, y, z, 0, .05, -.02, .49, .45, .44);
  d = join(d, egg(x, y, z, 0, -.19, .07, .53, .27, .42), .14);
  d = join(d, stick(x, y, z, 0, -.07, .3, 0, -.075, .62, .23, .2), .16);
  d = join(d, egg(x, y, z, .1, -.07, .62, .19, .155, .2), .1);
  d = join(d, ball(x, y, z, .1, .06, .7, .078), .07);
  d = join(d, ball(x, y, z, .2, .27, .17, .21), .08);
  d = join(d, stick(x, y, z, .1, .4, .345, .32, .455, .265, .034, .03), .07);
  for (const [sx, sy, sz] of spikes) {
    d = join(d, stick(x, y, z, sx * .4, sy * .38 + .02, sz * .37, sx * .57, sy * .56 + .03, sz * .56, .15, .055), .045);
  }
  return cut(d, egg(x, grin(x, y), z, ...mouthHole), .03);
}
// Seen from the jaw's own hinge.
function jaw(x, y, z) {
  y = grin(x, y);
  const d = egg(x, y, z, 0, -.14, .34, .3, .115, .4);
  return cut(d, egg(x, y, z, 0, -.045, .36, .25, .095, .36), .035);
}
const tongue = (x, y, z) => cut(egg(x, y, z, 0, -.12, .34, .19, .07, .28), stick(x, y, z, 0, -.03, .15, 0, -.03, .6, .035), .04);
const upperTeeth = [[.09, .765], [.2, .7], [.27, .52]];
const lowerTeeth = [[.15, .62]];
function teeth(x, y, z) {
  x = abs(x); y = grin(x, y);
  let d = 9;
  for (const [tx, tz] of upperTeeth) d = min(d, stick(x, y, z, tx, -.19, tz, tx * .98, -.262, tz, .04, .018));
  return d;
}
function jawTeeth(x, y, z) {
  x = abs(x);
  let d = 9;
  for (const [tx, tz] of lowerTeeth) d = min(d, stick(x, y, z, tx, -.09, tz, tx, 0, tz, .038, .018));
  return d;
}
const eye = (x, y, z) => sqrt(x * x + y * y + z * z) - .19;
const lid = (x, y, z) => cut(sqrt(x * x + y * y + z * z) - .204, z + .01, .02);

function body(x, y, z) {
  x = abs(x);
  let d = egg(x, y, z, 0, .62, 0, .37, .36, .32);
  d = join(d, stick(x, y, z, .2, .42, 0, .23, .14, .01, .175, .145), .06);
  d = join(d, egg(x, y, z, .245, .085, .1, .165, .095, .23), .06);
  d = join(d, stick(x, y, z, 0, .9, 0, 0, 1.06, -.05, .2), .08);
  return max(d, -y);
}
function claws(x, y, z) {
  x = abs(x);
  return min(egg(x, y, z, .135, .055, .27, .05, .05, .075), egg(x, y, z, .245, .06, .31, .053, .055, .075),
    egg(x, y, z, .355, .055, .26, .05, .05, .075));
}
function shirt(x, y, z) {
  x = abs(x);
  let d = egg(x, y, z, 0, .8, 0, .415, .44, .365);
  d = join(d, stick(x, y, z, 0, 1.0, 0, .27, .99, 0, .17, .13), .08);
  d = cut(d, y - .635, .03);
  return cut(d, 1.19 - y, .03);
}
const sleeve = (x, y, z) => cut(stick(x, y, z, 0, .02, 0, 0, -.2, 0, .125, .155), y + .2, .025);
const upperArm = (x, y, z) => stick(x, y, z, 0, -.05, 0, 0, -.27, 0, .1, .108);
function hand(x, y, z) {
  let d = stick(x, y, z, 0, 0, 0, 0, -.18, 0, .108, .1);
  d = join(d, egg(x, y, z, 0, -.27, 0, .145, .135, .115), .05);
  for (const f of [-1, 0, 1]) d = join(d, stick(x, y, z, f * .08, -.33, 0, f * .1, -.38 - (f ? 0 : .025), 0, .06, .054), .03);
  return join(d, stick(x, y, z, 0, -.24, .08, 0, -.29, .14, .055, .05), .04);
}
const tailBones = [[0, 0, 0, .2], [.06, -.14, -.26, .165], [.24, -.21, -.47, .125], [.48, -.15, -.58, .08], [.67, .01, -.6, .025]];
function tail(x, y, z) {
  let d = 9;
  for (let i = 1; i < tailBones.length; i++) {
    const [ax, ay, az, r] = tailBones[i - 1], [bx, by, bz, q] = tailBones[i];
    d = join(d, stick(x, y, z, ax, ay, az, bx, by, bz, r, q), .05);
    if (i < 4) d = join(d, stick(x, y, z, (ax + bx) / 2, (ay + by) / 2 + r * .6, (az + bz) / 2, (ax + bx) / 2 + .03, (ay + by) / 2 + r + .08, (az + bz) / 2 - .02, r * .5, .03), .03);
  }
  return d;
}

export const neck = [0, 1.2, 0];
export const headCentre = [0, 1.62, .03];
const headAbove = (x, y, z) => head(x, y - headCentre[1], z - headCentre[2]);
const shirtNear = (x, y, z) => shirt(x, y, z);

// name: [shape, lowest corner, highest corner, cell size, neighbour that casts shade on it]
export const parts = {
  head: [head, [-.75, -.55, -.75], [.75, .75, .92], .034],
  jaw: [jaw, [-.36, -.32, -.14], [.36, .1, .82], .026],
  tongue: [tongue, [-.24, -.24, 0], [.24, 0, .68], .026],
  teeth: [teeth, [-.35, -.32, .42], [.35, -.06, .84], .016],
  jawTeeth: [jawTeeth, [-.24, -.16, .54], [.24, .05, .7], .016],
  eye: [eye, [-.23, -.23, -.23], [.23, .23, .23], .032],
  lid: [lid, [-.24, -.24, -.05], [.24, .24, .24], .028],
  body: [body, [-.48, -.04, -.4], [.48, 1.3, .4], .036, shirtNear],
  claws: [claws, [-.44, -.02, .16], [.44, .14, .42], .02],
  shirt: [shirt, [-.5, .58, -.42], [.5, 1.24, .42], .032, headAbove],
  sleeve: [sleeve, [-.2, -.24, -.2], [.2, .18, .2], .026],
  upperArm: [upperArm, [-.15, -.42, -.15], [.15, .09, .15], .03],
  hand: [hand, [-.22, -.52, -.16], [.22, .14, .24], .024],
  tail: [tail, [-.26, -.42, -.75], [.76, .4, .26], .028],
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
  const step = [1, nx, nx * ny], e = 1e-3;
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
    let px = low[0] + (i + x / count) * cell, py = low[1] + (j + y / count) * cell, pz = low[2] + (k + z / count) * cell;
    let gx, gy, gz;
    for (let pass = 0; pass < 3; pass++) {
      const d = shape(px, py, pz);
      gx = shape(px + e, py, pz) - d; gy = shape(px, py + e, pz) - d; gz = shape(px, py, pz + e) - d;
      const l = sqrt(gx * gx + gy * gy + gz * gz) || 1;
      gx /= l; gy /= l; gz /= l;
      if (pass < 2) { const move = clamp(d, -cell, cell) * .9; px -= gx * move; py -= gy * move; pz -= gz * move; }
    }
    ids[at] = shade.length;
    points.push(px, py, pz); normals.push(gx, gy, gz);
    // Creases and spots right under another part get less light.
    let light = 1;
    for (const [far, weight] of [[.07, .5], [.18, .4]]) {
      const qx = px + gx * far, qy = py + gy * far, qz = pz + gz * far;
      const near = min(shape(qx, qy, qz), neighbour ? neighbour(qx, qy, qz) : 9);
      light -= weight * clamp(1 - near / far, 0, 1);
    }
    shade.push(light);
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
  return { points: new Float32Array(points), normals: new Float32Array(normals), shade: new Float32Array(shade), index: new Uint16Array(index) };
}
