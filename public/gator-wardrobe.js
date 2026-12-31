// Everything the mascot can wear on the Student Hub stage. Like the mascot itself, each piece is a
// distance function that the visitor's browser turns into a mesh, only when somebody puts it on.
import { ball, block, clamp, cut, ease, egg, join, mix, shirt, skull, stick, wrist } from "./gator-model.js";

const { sqrt, min, max, abs, sin, cos, atan2, PI, floor, hypot } = Math;

/* More shapes. */
// A flat outline (d, negative inside) given a thickness, with a soft edge.
const slab = (d, h, r = .006) => { d += r; h += r; return min(max(d, h), 0) + hypot(max(d, 0), max(h, 0)) - r; };
const ring = (x, y, z, cx, cy, cz, R, r) => hypot(hypot(x - cx, z - cz) - R, y - cy) - r;
const drum = (x, y, z, cx, cy, cz, R, half, r = .008) => slab(hypot(x - cx, z - cz) - R, abs(y - cy) - half, r);
// A hollow round wall from y = low to high; its radius goes from R to Q.
const wall = (x, y, z, cx, cz, low, high, R, Q, thick) => slab(abs(hypot(x - cx, z - cz) - mix(R, Q, clamp((y - low) / (high - low), 0, 1))) - thick, abs(y - (low + high) / 2) - (high - low) / 2);
const spin = (x, y, a) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];
// Folds a full turn into n equal wedges around +x, so one copy of a shape becomes n.
function around(x, y, n, turn = 0) {
  const a = atan2(y, x) - turn, wedge = 2 * PI / n, r = hypot(x, y), b = a - wedge * Math.round(a / wedge);
  return [r * cos(b), r * sin(b)];
}
const box2 = (x, y, hx, hy, r) => { x = abs(x) - hx + r; y = abs(y) - hy + r; return hypot(max(x, 0), max(y, 0)) + min(max(x, y), 0) - r; };
function star2(x, y, r, n = 5, inner = .5) {
  const [u, v] = around(y, x, n), a = PI / n, bx = r * inner * cos(a), by = r * inner * sin(a);
  // One edge runs from the tip (r, 0) to the notch (bx, by).
  const ex = bx - r, ey = by, l = hypot(ex, ey);
  return ((u - r) * ey - abs(v) * ex) / l;
}
function heart2(x, y, s) {
  x = abs(x) / s; y = y / s + .55;
  const d = y + x > 1 ? hypot(x - .25, y - .75) - sqrt(2) / 4 : min(hypot(x, y - 1), hypot(x - .5 * max(x + y, 0), y - .5 * max(x + y, 0))) * Math.sign(x - y);
  return d * s;
}
const chain = (list, pick) => (x, y, z) => { let d = 9; for (const item of list) d = min(d, pick(x, y, z, item)); return d; };

/* Head pieces share the head's coordinates: the crown of the head is near y = .37, the eyes face +z. */
const headTop = (x, y, z, grow) => egg(x, y, z, 0, .1, -.1, .37 + grow, .31 + grow, .34 + grow);
const dome = (grow, low = .2) => (x, y, z) => {
  // A soft cap that stops behind the eyes.
  const edge = low + .3 * max(z + .02, 0);
  return cut(headTop(x, y, z, grow), y - edge, .03);
};
const eyeGlass = (shape, half, z0 = .352) => (x, y, z) => {
  x = abs(x);
  const u = (x - .192) * cos(.12) + (z - z0) * sin(.12) * -1, w = (x - .192) * sin(.12) + (z - z0) * cos(.12);
  return slab(shape(u, y - .25), abs(w) - half, .004);
};
const frameOf = (shape, thick = .013, arms = true) => {
  const rim = eyeGlass((u, v) => abs(shape(u, v)) - thick, .014);
  return (x, y, z) => {
    x = abs(x);
    let d = join(rim(x, y, z), stick(x, y, z, 0, .268, .362, .075, .262, .36, .0125), .01);
    if (arms) d = min(d, stick(x, y, z, .312, .27, .335, .4, .235, -.04, .0125));
    return d;
  };
};
const lensBox = [[-.42, .08, -.09], [.42, .44, .42]];
const lens = {
  wayfarer: (u, v) => box2(u, v + .012 * u / .12, .118, .092, .045),
  round: (u, v) => hypot(u, v) - .112,
  heart: (u, v) => heart2(u, v - .012, .235),
  star: (u, v) => star2(u, v, .168, 5, .56),
  aviator: (u, v) => join(hypot(u, v - .005) - .1, hypot(u - .035, v + .035) - .082, .05),
};
const pixel = (x, y, z) => {
  x = abs(x);
  let d = block(x, y, z, .15, .315, .36, .24, .018, .012, .003);
  d = min(d, block(x, y, z, .19, .262, .362, .12, .045, .012, .003), block(x, y, z, .19, .2, .362, .075, .022, .012, .003));
  return min(d, block(x, y, z, .392, .315, .2, .012, .016, .165, .003));
};

function crown(x, y, z) {
  const u = x, w = z + .13, a = atan2(w, u), r = hypot(u, w), peak = abs(cos(a * 3.5));
  const top = .41 + .15 * peak * peak * peak;
  let d = slab(abs(r - .222 - .16 * (y - .3)) - .013, max((y - top) * .55, .27 - y), .006);
  for (let i = 0; i < 7; i++) { const t = i * 2 * PI / 7; d = join(d, ball(u, y, w, cos(t) * .267, .572, sin(t) * .267, .023), .012); }
  return join(d, ring(x, y, z, 0, .29, -.13, .224, .02), .012);
}
const gems = (x, y, z) => { const [r, v] = around(x, z + .13, 7, PI / 7); return egg(r, y, v, .247, .362, 0, .016, .028, .024); };

const coneHat = (x, y, z) => {
  [y, z] = spin(y - .4, z + .06, -.1);
  const r = hypot(x, z), top = .285 - .47 * r - .03 * cos(min(r, .7) * 4.5);
  return slab((abs(y - top) - .013) * .88, r - .64, .008);
};
const hatCord = (x, y, z) => { x = abs(x); const t = clamp((.36 - y) / .72, 0, 1); return max(hypot(x - .43 - .05 * sin(t * PI) + .24 * t * t, z + .02 - .1 * t) - .013, y - .38, -.36 - y); };

function board(x, y, z) {
  [y, z] = spin(y - .56, z + .02, .07);
  return slab(box2(x, z, .23, .42, .03), abs(y) - .017, .008);
}
const beads = (x, y, z) => {
  z = abs(z + .02) - .395;
  const gap = .068, n = clamp(Math.round(x / gap), -3, 3), row = clamp(Math.round((y - .37) / .034), 0, 4);
  return hypot(x - n * gap, y - .37 - row * .034, z) - .0145;
};
const emperorCap = (x, y, z) => join(drum(x, y, z, 0, .4, -.12, .19, .13, .03), stick(x, y, z, -.29, .4, -.12, .29, .4, -.12, .016), .012);

const gradBoard = (x, y, z) => { const [u, w] = spin(x, z + .1, .62); return slab(box2(u, w, .31, .31, .01), abs(y - .455 - .02 * z) - .012, .006); };
const gradCap = (x, y, z) => cut(drum(x, y, z, 0, .32, -.1, .285, .13, .02), headTop(x, y, z, -.03), .02);
const tassel = (x, y, z) => {
  let d = min(egg(x, y, z, 0, .475, -.1, .03, .018, .03), stick(x, y, z, 0, .476, -.1, .36, .466, .02, .0085), stick(x, y, z, .36, .466, .02, .372, .32, .025, .0085));
  return min(d, stick(x, y, z, .372, .315, .025, .374, .19, .026, .017, .032));
};

const capBill = (x, y, z) => { const r = hypot(x, (z + .37) * .9); return max(slab(abs(y - .235 + .5 * x * x + .06 * (z + .4)) - .012, r - .27, .008), z + .33); };
const capButton = (x, y, z) => egg(x, y, z, 0, .447, -.1, .035, .02, .035);

function partyHat(x, y, z) {
  [x, y] = spin(x - .02, y - .3, -.12); z += .1;
  const r = hypot(x, z);
  return max((r - .185 * (1 - y / .5)) * .93, -y - .02, y - .5);
}
const partyPom = (x, y, z) => { [x, y] = spin(x - .02, y - .3, -.12); const a = atan2(z + .1, x); return ball(x, y, z, 0, .5, -.1, .055) - .008 * sin(a * 7) * sin(y * 90); };

const santa = (x, y, z) => {
  let d = cut(headTop(x, y, z, .03), y - .27 - .3 * max(z + .02, 0), .02);
  d = join(d, stick(x, y, z, .0, .38, -.12, .1, .62, -.2, .24, .13), .1);
  return join(d, stick(x, y, z, .1, .62, -.2, .36, .56, -.28, .12, .045), .05);
};
// A rolled rim that follows the bottom of a soft cap.
const rim = (low, thick) => (x, y, z) => {
  const edge = low + .3 * max(z + .02, 0), r = headTop(x, y, z, .015);
  return hypot(r, (y - edge) * .92) - thick;
};
const santaPom = (x, y, z) => ball(x, y, z, .385, .53, -.29, .07);

const tigerEars = (x, y, z) => { x = abs(x); return cut(egg(x, y, z, .27, .42, -.12, .1, .12, .05), egg(x, y, z, .27, .43, -.055, .06, .08, .04), .015); };
const tigerPoms = (x, y, z) => { x = abs(x); return min(ball(x, y, z, .43, .17, -.08, .062), ball(x, y, z, .27, .54, -.12, .035)); };

const chefTop = (x, y, z) => {
  const [r, v] = around(x, z + .1, 7);
  let d = egg(x, y, z, 0, .62, -.1, .26, .12, .26);
  return join(join(d, egg(r, y, v, .2, .62, 0, .115, .12, .1), .05), drum(x, y, z, 0, .5, -.1, .2, .06, .03), .06);
};
const chefBand = (x, y, z) => wall(x, y, z, 0, -.1, .27, .46, .245, .235, .014);

const flowerSpots = Array.from({ length: 11 }, (_, i) => { const a = i / 11 * 2 * PI + .3; return [sin(a) * .3, .335 + .06 * Math.max(cos(a), 0) + .012 * sin(i * 5), cos(a) * .235 - .13, i % 3]; });
const blossoms = (kind) => chain(flowerSpots.filter((spot) => spot[3] === kind), (x, y, z, [a, b, c]) => {
  const px = x - a, py = y - b, pz = z - c, [u, v] = around(px, pz, 5);
  return egg(u, py, v, .05, .012, 0, .048, .034, .041);
});
const blossomHearts = chain(flowerSpots, (x, y, z, [a, b, c]) => ball(x, y, z, a, b + .032, c, .029));
const vine = (x, y, z) => { const a = atan2(x, z + .12), y0 = .32 + .05 * max(cos(a), 0); return hypot(hypot(x / .3, (z + .13) / .235) * .27 - .27, y - y0) - .022 - .008 * sin(a * 17); };

const headband = (x, y, z) => { const r = hypot(x / .445, (y - .04) / .385); return max(hypot((r - 1) * .4, z + .1) - .026, .06 - y); };
const earCups = (x, y, z) => { x = abs(x); const r = hypot(y - .06, z + .1); return slab(r - .105, abs(x - .46) - .042, .03); };
const earPads = (x, y, z) => { x = abs(x); return hypot(hypot(y - .06, z + .1) - .078, x - .415) - .03; };

const beaniePom = (x, y, z) => ball(x, y, z, 0, .53, -.12, .085) - .008 * sin(x * 70) * sin(y * 70) * sin(z * 70);

const wizardBrim = (x, y, z) => { const r = hypot(x, z + .12); return slab(abs(y - .425 + .1 * r - .02 * sin(atan2(x, z + .12) * 3)) - .014, r - .5, .01); };
const wizardCone = (x, y, z) => join(stick(x, y, z, 0, .41, -.12, .03, .7, -.16, .235, .11), stick(x, y, z, .03, .7, -.16, .16, .88, -.26, .108, .025), .05);
const hatBand = (R, y0) => (x, y, z) => wall(x, y, z, 0, -.12, y0, y0 + .06, R, R - .02, .016);

const cowboyBrim = (x, y, z) => { const r = hypot(x / 1.12, z + .1); return slab((abs(y - .37 - .9 * max(abs(x) - .2, 0) ** 2 * 2) - .013) * .8, r - .46, .01); };
const cowboyCrown = (x, y, z) => cut(join(egg(x, y, z, 0, .42, -.1, .24, .27, .27), drum(x, y, z, 0, .4, -.1, .22, .06, .04), .05), egg(x, y, z, 0, .74, -.08, .07, .13, .2), .06);

const bunny = (x, y, z) => { x = abs(x); const [u, v] = spin(x - .13, y - .36, .16); return cut(egg(u, v, z, 0, .24, -.12, .085, .28, .045), egg(u, v, z, 0, .24, -.065, .048, .21, .04), .012); };
const bunnyIn = (x, y, z) => { x = abs(x); const [u, v] = spin(x - .13, y - .36, .16); return egg(u, v, z, 0, .23, -.095, .05, .2, .022); };
const pandaEars = (x, y, z) => { x = abs(x); return egg(x, y, z, .27, .4, -.1, .115, .11, .07); };
const thinBand = (x, y, z) => { const r = hypot(x / .4, (y - .06) / .355); return max(hypot((r - 1) * .37, z + .1) - .018, .1 - y); };

const halo = (x, y, z) => { [y, z] = spin(y - .62, z + .08, -.16); return ring(x, y, z, 0, 0, 0, .23, .026); };

const topknot = (x, y, z) => join(egg(x, y, z, 0, .5, -.16, .125, .125, .125), headTop(x, y, z, .012) + max(.27 + .3 * max(z + .02, 0) - y, 0) * 1.4, .05);
const ponytail = (x, y, z) => {
  let d = join(stick(x, y, z, 0, .47, -.22, .02, .4, -.42, .07, .085), stick(x, y, z, .02, .4, -.42, .1, -.06, -.52, .085, .075), .05);
  return join(d, stick(x, y, z, .1, -.06, -.52, .16, -.38, -.46, .075, .018), .05) + .006 * sin(x * 75 + y * 6);
};
const hairCrown = (x, y, z) => min(wall(x, y, z, 0, -.16, .4, .49 + .05 * max(cos(atan2(x, z + .16)), 0), .128, .142, .014), stick(x, y, z, -.26, .47, -.16, .26, .47, -.16, .0125), ball(abs(x), y, z, .26, .47, -.16, .024));
const browBand = (x, y, z) => slab(abs(headTop(x, y, z, .018)) - .011, abs(y - .245 - .3 * max(z + .02, 0)) - .026, .005);
const bandTails = (x, y, z) => { const t = clamp((.24 - y) / .42, 0, 1), side = min(abs(x + .05 + .1 * t), abs(x - .06 + .02 * t)); return slab(side - .026 - .012 * t, max(abs(z + .465 + .1 * sin(t * 2.6)) - .009, abs(y - .03) - .21), .005); };

const horns = (x, y, z) => {
  x = abs(x);
  let d = join(stick(x, y, z, .15, .32, -.12, .23, .54, -.24, .05, .036), stick(x, y, z, .23, .54, -.24, .34, .68, -.27, .036, .015), .02);
  return join(d, stick(x, y, z, .23, .54, -.24, .15, .68, -.32, .03, .013), .02);
};
const whiskers = (x, y, z) => { x = abs(x); return join(join(stick(x, y, z, .14, -.02, .86, .26, .03, .95, .018, .016), stick(x, y, z, .26, .03, .95, .4, .02, .94, .016, .012), .02), stick(x, y, z, .4, .02, .94, .5, -.08, .88, .012, .006), .02); };
const mane = (x, y, z) => { const tilt = [.42, .25, .05, -.14]; let d = 9; for (const [i, y0] of tilt.entries()) d = join(d, stick(x, y, z, 0, y0 * .85, -.36 + .05 * i * (i > 2 ? 0 : -1), 0, y0 + .1, -.56 - .02 * i, .07, .02), .03); return d; };

const leafHat = (x, y, z) => {
  const a = atan2(x, z + .06), r = hypot(x, z + .06), edge = .47 + .012 * sin(a * 8);
  return slab((abs(y - .495 + .5 * r * r - .03 * sin(a * 8) * ease(.12, .45, r)) - .016) * .75, r - edge, .008);
};
const leafStem = (x, y, z) => stick(x, y, z, 0, .46, -.06, .05, .62, -.1, .018, .014);

const duckHat = (x, y, z) => join(join(egg(x, y, z, 0, .47, -.12, .14, .105, .165), egg(x, y, z, 0, .53, -.28, .05, .05, .05), .06), ball(x, y, z, 0, .635, -.04, .09), .04);
const duckBill = (x, y, z) => egg(x, y, z, 0, .62, .06, .045, .017, .05);
const duckEyes = (x, y, z) => ball(abs(x), y, z, .04, .66, .035, .0145);

const strawBrim = (x, y, z) => { const r = hypot(x, z + .1); return slab(abs(y - .4 - .05 * r * r - .012 * sin(atan2(x, z) * 5)) - .014, r - .52, .008); };
const strawTop = (x, y, z) => cut(egg(x, y, z, 0, .4, -.1, .255, .22, .255), y - .385, .015);

const propeller = (x, y, z) => min(stick(x, y, z, 0, .43, -.1, 0, .52, -.1, .0125), egg(abs(x), y - .3 * (z + .1) * Math.sign(x), z, .13, .52, -.1, .13, .014, .042));

const hood = (x, y, z) => {
  const d = skull(x, y * .97, z + .01) - .045, open = z - .06 - .25 * max(-y, 0);
  return join(max(abs(d) - .02, open), hypot(d, open) - .034, .02) + max(-.3 - y, 0);
};

const peony = (x, y, z) => {
  x = (x - .3) / 1.3; y = (y - .34) / 1.3; z = (z - .02) / 1.3;
  [x, y] = spin(x, y, .75);
  let d = 9;
  for (const [n, r, h, s, turn] of [[6, .1, 0, .062, 0], [5, .06, .035, .05, .4], [4, .03, .06, .036, .2]]) { const [u, v] = around(x, z, n, turn); d = min(d, egg(u, y, v, r, h, 0, s, s * .55, s * .95)); }
  return d;
};
const peonyLeaf = (x, y, z) => { x -= .3; y -= .34; z -= .02; [x, y] = spin(x, y, .75); const [u, v] = around(x, z, 3, .5); return egg(u, y, v, .19, -.02, 0, .08, .013, .045); };

/* Clothes for the body share the mascot's own coordinates and bend with its spine. */
const torso = (x, y, z, grow, low, soft = .035) => {
  x = abs(x);
  let d = egg(x, y, z, 0, .79, .005, .41 + grow, .45 + grow, .365 + grow);
  d = join(d, stick(x, y, z, 0, 1, 0, .25, .97, 0, .17 + grow, .125 + grow), .1);
  if (low < .6) d = join(d, egg(x, y, z, 0, .6, .01, .385 + grow, .36, .345 + grow), .08);
  d = cut(d, y - low, soft);
  return cut(d, 1.17 - y, .03);
};
const jacket = (x, y, z) => torso(x, y, z, .025, .5);
const puffy = (x, y, z) => torso(x, y, z, .045 + .022 * abs(sin(y * 19 + .6)), .5);
const gown = (low, wide) => (x, y, z) => {
  // From the waist down the cloth falls in soft folds.
  const r = hypot(x, z * 1.08), a = atan2(x, z), fall = clamp((.72 - y) / .6, 0, 1);
  const skirt = (r - .37 - wide * fall - .013 * fall * sin(a * 11)) * .94;
  const d = join(torso(x, y, z, .02, .55), max(skirt, y - .74), .05);
  return cut(d, y - low, .025);
};
const collar = (x, y, z) => { const r = hypot(x, z * 1.06 + .01); return max(slab(abs(r - .235 + .15 * (y - 1.1)) - .018, abs(y - 1.135) - .05, .01), .035 - abs(x) - max(-z, 0) * 9); };
const hoodDown = (x, y, z) => {
  const back = ease(.2, -.22, z), r = hypot(x, z + .02);
  let d = hypot(r - .255 - .035 * back, (y - 1.1 + .02 * back) * .8) - .05 - .035 * back;
  return join(d, egg(x, y, z, 0, 1.02, -.33, .2, .15, .1), .08);
};
// Something flat that lies on the chest: a pattern seen from the front, pressed onto the shirt.
const onChest = (shape, lift = .03, half = .012, back = false) => (x, y, z) => slab(shape(x, y), max(abs(shirt(x, y, z) - lift) - half, back ? z : -z), .005);
const pocket = onChest((x, y) => max(box2(x, y - .635, .2, .085, .03), abs(x) * .75 + (y - .72) * .7 - .11), .038, .016);
// Two strings that lie flat on the chest and end in a knot.
const cords = (x, y, z) => { const k = max(shirt(x, y, z), -.05) - .034; x = abs(x) - .115 - .1 * (1.06 - y); return max(min(max(hypot(x, k) - .0105, .93 - y), hypot(x, k, (y - .925) * .6) - .017), -z, y - 1.1); };
const sleeveTo = (end, r, q) => (x, y, z) => cut(stick(x, y, z, 0, .02, 0, 0, -.42, 0, r, q), y - end, .02);
const wideSleeve = (x, y, z) => { const t = clamp(-y / .44, 0, 1), r = mix(.13, .225, t * t); return cut(cut(cut((hypot(x, z * 1.35) - r) * .86, y + .44, .02), .16 - y, .12), max((hypot(x, z * 1.35) - r) * .86 + .046, y + .3), .02); };
const slimSleeve = sleeveTo(-.42, .135, .118);
const puffSleeve = (x, y, z) => cut(stick(x, y, z, 0, .02, 0, 0, -.42, 0, .152, .135) - .014 * abs(sin(y * 21)), y + .42, .02);
const cuff = (x, y, z) => ring(x, y, z, 0, -.415, 0, .088, .032);
const sash = (x, y, z) => { const r = hypot(x, z * 1.08); return slab(abs(r - .425) - .03, abs(y - .665) - .055, .014); };
const sashEnds = (x, y, z) => { const t = clamp((.66 - y) / .36, 0, 1); return min(slab(min(abs(x - .06 - .05 * t), abs(x - .14 - .03 * t)) - .032, max(abs(z - .435 - .05 * t) - .011, abs(y - .49) - .17), .006), egg(x, y, z, .1, .665, .435, .062, .045, .035)); };
const beltPlate = (x, y, z) => { const [r, v] = around(x, z * 1.08, 9, PI / 2); return slab(box2(y - .665, v, .036, .045, .012), abs(r - .45) - .017, .006); };
const coatTails = onChest((x, y) => max(abs(abs(x) - .015 - .02) - .011, abs(y - .8) - .26), .03);

/* Neck. */
const scarfWrap = (x, y, z) => { const a = atan2(x, z); return hypot(hypot(x, z * 1.03) - .262, y - 1.105 - .012 * sin(a * 2 + 1)) - .068 - .006 * sin(a * 5 + y * 30); };
const scarfEnd = (x, y, z) => slab(box2(x - .13 - .05 * (1.1 - y), y - .885, .062, .2, .015), abs(shirt(x, y, z) - .045) - .024, .012);
const bowTie = (x, y, z) => { x = abs(x); return min(cut(egg(x, y, z, .095, 1.045, .345, .095, .068, .034), egg(x, y, z, .225, 1.045, .38, .06, .05, .05), .02), egg(x, y, z, 0, 1.045, .352, .034, .036, .034)); };
const tie = onChest((x, y) => y > 1.0 ? max(abs(x) - .038 - (y - 1) * .18, y - 1.075) : max(abs(x) - .03 - (1 - y) * .115, abs(x) * .62 + (.68 - y) * .8), .03, .014);
const chainLine = (dip, n) => (x, y, z) => {
  // Links along a curve that hangs over the chest.
  const a = atan2(x, 1.12 - y + .001), R = dip * (1 - .12 * cos(a * 2)), r = hypot(x, y - 1.12), k = shirt(x, y, z) - .028;
  const link = abs(sin(a * n));
  return max(hypot(r - R, k) - .012 - .009 * link, -z, y - 1.12);
};
const disc = (cy, r, lift = .04, half = .014) => onChest((x, y) => hypot(x, y - cy) - r, lift, half);
const donut = (cy, r, q) => onChest((x, y) => abs(hypot(x, y - cy) - (r + q) / 2) - (r - q) / 2, .042, .02);
const cordLine = (low, wide) => (x, y, z) => { const t = clamp((1.12 - y) / (1.12 - low), 0, 1); return max(hypot(abs(x) - wide * sqrt(1 - t * t * .999), shirt(x, y, z) - .026) - .0105, -z, low - y, y - 1.13); };
const ribbonV = (low) => onChest((x, y) => max(abs(abs(x) - (y - low) * .5) - .028, low - .02 - y, y - 1.12), .024, .009);
const kerchief = (x, y, z) => min(ring(x, y, z, 0, 1.1, 0, .25, .045), onChest((x, y) => max(abs(abs(x) - .02 - (1.06 - y) * .42) - .045 * ease(.8, 1, y) - .012, abs(y - .94) - .13), .035, .014)(x, y, z), egg(x, y, z, 0, 1.045, .345, .045, .04, .035), slab(max(abs(x) - (y - .82) * 1.1, y - 1.1, .82 - y), abs(z + .3 + (y - 1.1) * -.22) - .012));
const leiSpots = Array.from({ length: 19 }, (_, i) => { const a = i / 19 * 2 * PI, front = max(cos(a), 0); let y = 1.12 - .3 * front * front, z = cos(a) * .3, x = sin(a) * .29; for (let n = 0; n < 30; n++) z += Math.sign(cos(a) || 1) * -(shirt(x, y, z) - .02) * (abs(cos(a)) > .25 ? 1 : 0); return [x, y, z, i % 3]; });
const lei = (kind) => chain(leiSpots.filter((spot) => spot[3] === kind), (x, y, z, [a, b, c]) => { const [u, v] = around(x - a, y - b, 5); return egg(u, v, z - c, .032, 0, 0, .034, .028, .03); });
const badge = onChest((x, y) => box2(x, y - .74, .085, .06, .012), .04, .01);

/* Back. These pieces are stiff and follow the shoulders. */
const cape = (x, y, z) => {
  const t = clamp((1.12 - y) / 1, 0, 1), wide = .27 + .25 * t, bow = -.33 - .16 * t + .3 * x * x + .016 * sin(x * 24) * t;
  return slab(abs(x) - wide, max((abs(z - bow) - .013) * .85, abs(y - .62) - .5), .008);
};
const capeTie = (x, y, z) => min(hypot(hypot(x, z * 1.03) - .262, y - 1.1) - .034, ball(abs(x), y, z, .07, 1.07, .31, .036));
const slung = (x, y) => spin(x, y - .86, .92);
const scabbard = (x, y, z) => { const [u, v] = slung(x, y); return slab(box2(u, v + .13, .05, .44, .03), abs(z + .43) - .024, .02); };
const scabbardGold = (x, y, z) => {
  const [u, v] = slung(x, y);
  return min(slab(box2(u, v + .54, .057, .045, .025), abs(z + .43) - .031, .016), slab(box2(u, v - .33, .115, .02, .015), abs(z + .43) - .034, .014), slab(box2(u, v - .02, .056, .02, .01), abs(z + .43) - .03, .012), egg(u, v, z, 0, .68, -.43, .045, .04, .045));
};
const scabbardGrip = (x, y, z) => { const [u, v] = slung(x, y); return stick(u, v, z, 0, .34, -.43, 0, .65, -.43, .029); };
const tasselBack = (x, y, z) => { const [u, v] = slung(x, y); return min(stick(u, v, z, 0, .7, -.43, .1, .66, -.42, .01), stick(u, v, z, .1, .66, -.42, .27, .45, -.42, .024, .036)); };
const strap = (x, y, z) => { const d = shirt(x, y, z), [u] = slung(x, y); return slab(abs(u) - .032, max(abs(d - .034) - .013, .72 - y, y - 1.13), .006); };

const pack = (x, y, z) => join(block(x, y, z, 0, .78, -.5, .19, .23, .085, .055), block(x, y, z, 0, .68, -.63, .13, .09, .03, .04), .015);
const packTrim = (x, y, z) => min(max(hypot(hypot(x, y - 1.06) - .055, z + .5) - .018, 1.05 - y), slab(abs(y - .87) - .012, max(abs(pack(x, y, z)) - .012, z + .47), .005), ball(x, y, z, 0, .735, -.68, .022));
const packStraps = (x, y, z) => slab(abs(abs(x) - .2) - .035, max(abs(shirt(x, y, z) - .036) - .014, .7 - y), .006);

// Wings hang from hinges beside the spine: x runs outwards, z back.
const feathers = [[.72, 32, .1], [.74, 12, .1], [.68, -8, .095], [.58, -28, .09], [.45, -50, .08]];
const angelWing = (x, y, z) => {
  let d = stick(x, y, z, 0, 0, 0, .3, .2, -.05, .06, .07);
  for (const [l, a, r] of feathers) { const [u, v] = spin(x, y - .05, -a * PI / 180); d = join(d, egg(u, v, z, l * .52, 0, -.05 - .05 * u, l * .5, r, .032), .02); }
  return d;
};
const flutterWing = (x, y, z) => {
  const [u, v] = spin(x, y, -.75), [a, b] = spin(x, y, .45);
  let d = join(hypot((u - .38) * .72, v) - .23, hypot(u - .1, v) - .06, .08);
  d = join(d, join(hypot((a - .25) * .85, b) - .18, hypot(a - .08, b) - .05, .06), .02);
  return slab(d, abs(z) - .012, .008);
};
const dragonWing = (x, y, z) => {
  const [u, v] = spin(x, y, -.5), sag = -.2 - .13 * abs(sin(u * 7.2)) - .26 * ease(0, .5, .62 - u);
  return slab(max(max(v - .05, sag * ease(0, .2, u) - v), u - .72 + abs(v) * .5, -u) * .8, abs(z) - .012, .006);
};
const dragonBones = (x, y, z) => { const [u, v] = spin(x, y, -.5); let d = stick(u, v, z, 0, 0, 0, .72, .05, 0, .034, .02); for (const [a, b] of [[.24, -.42], [.46, -.33], [.66, -.2]]) d = min(d, stick(u, v, z, .06, .02, 0, a, b, 0, .018, .01)); return join(d, stick(u, v, z, .72, .05, 0, .78, .13, 0, .018, .006), .01); };

const jetTanks = (x, y, z) => { x = abs(x); return join(stick(x, y, z, .125, .72, -.5, .125, .98, -.5, .105), stick(x, y, z, .125, .98, -.5, .125, 1.1, -.5, .08, .03), .03); };
const jetTrim = (x, y, z) => { x = abs(x); return min(wall(x, y, z, .125, -.5, .54, .64, .1, .06, .015), block(x, y, z, 0, .88, -.45, .06, .1, .04, .02), ring(x, y, z, .125, .93, -.5, .104, .013)); };
const jetFire = (x, y, z) => { x = abs(x); return stick(x, y, z, .125, .52, -.5, .125, .26, -.5, .065, .012); };

const flagSpots = [[-1.02, .98], [-.62, 1.2], [.62, 1.2], [1.02, .98]];
const flagPole = (x, y, z) => { let d = block(x, y, z, 0, .86, -.42, .13, .06, .03, .02); for (const [a, l] of flagSpots) d = min(d, stick(x, y, z, sin(a) * .1, .86, -.44, sin(a) * l, .86 + cos(a) * l, -.5, .0125), ball(x, y, z, sin(a) * l, .86 + cos(a) * l, -.5, .026)); return d; };
const flags = (x, y, z) => {
  let d = 9;
  for (const [a, l] of flagSpots) { const [u, v] = spin(x, y - .86, a); const s = Math.sign(a), w = u * s; d = min(d, slab(max(max(-w, w - (l - v) * .62), (.36 - v) * .75 + w * .3), abs(z + .5 + .02 * sin(w * 16)) - .009, .005)); }
  return d;
};
const guitar = (x, y, z) => { const [u, v] = slung(x, y); return slab(join(hypot(u, v + .3) - .21, hypot(u, v + .02) - .15, .1), abs(z + .46) - .05, .02); };
const guitarNeck = (x, y, z) => { const [u, v] = slung(x, y); return min(block(u, v, z, 0, .36, -.43, .028, .28, .014, .008), block(u, v, z, 0, .68, -.43, .05, .07, .014, .012), block(u, v, z, 0, -.36, -.52, .06, .015, .01, .006), slab(hypot(u, v + .1) - .06, abs(z + .515) - .006, .003)); };
const turtle = (x, y, z) => cut(egg(x, y, z, 0, .74, -.36, .34, .4, .24), -.34 - z, .03);
const kite = (x, y, z) => {
  // A swallow kite: round head, swept wings and a forked tail.
  x /= 1.4; y = (y - .98) / 1.4; const u = abs(x);
  let d = join(hypot(u, y - .22) - .1, box2(u, y, .06, .22, .05), .05);
  d = join(d, max(abs(y - .1 - .16 * u) - .085 + .05 * u, u - .72), .05);
  d = join(d, stickFlat(u, y, .03, -.15, .22, -.52, .06), .03);
  return slab(d * 1.4, abs(z + .46) - .012, .006);
};
function stickFlat(x, y, ax, ay, bx, by, r) { bx -= ax; by -= ay; x -= ax; y -= ay; const t = clamp((x * bx + y * by) / (bx * bx + by * by), 0, 1); return hypot(x - bx * t, y - by * t) - r; }

/* Closed hands. Fingers and thumb follow an arc around whatever is held, r thick, so they always touch it. Coordinates are those of the arm. */
const gripAt = (r) => [-.535, .056 + r];
const knuckles = [[-.07, .036], [0, .038], [.066, .036]];
function digits(r) {
  const [cy, cz] = gripAt(r), R = r + .033, steps = 5;
  const on = (a, far = R) => [cy - far * sin(a), cz - far * cos(a)];
  const from = .95, to = min(from + .2 / R, 3.55), list = [];
  for (const [x, thick] of knuckles) list.push([[x, -.568, .004, thick], ...Array.from({ length: steps + 1 }, (_, i) => [x * (1 + .04 * i), ...on(mix(from, to, i / steps)), thick - .001 * i])]);
  // The thumb comes round the other way, in front of the first finger.
  const wide = r + .036, start = -.75, end = max(start - .15 / wide, -2.5);
  list.push([[.05, -.468, .018, .042], ...Array.from({ length: 4 }, (_, i) => [.088 + .012 * i, ...on(mix(start, end, i / 3), wide), .037 - .002 * i])]);
  return list;
}
const fist = (r) => {
  const list = digits(r);
  return (x, y, z) => {
    let d = wrist(x, y, z);
    if (y > -.4) return max(d, y + .37);
    for (const [n, dots] of list.entries()) {
      let f = 9;
      for (let i = 1; i < dots.length; i++) { const [ax, ay, az, p] = dots[i - 1], [bx, by, bz, q] = dots[i]; f = join(f, stick(x, y, z, ax, ay, az, bx, by, bz, p, q), .006); }
      d = join(d, f, n === 3 ? .02 : .014);
    }
    return d;
  };
};
const fistNails = (r) => {
  const claws = digits(r).map((dots) => { const [a, b, c] = dots.at(-2), [e, f, g, thick] = dots.at(-1), l = hypot(e - a, f - b, g - c), v = [(e - a) / l, (f - b) / l, (g - c) / l]; return [e + v[0] * thick * .55, f + v[1] * thick * .55, g + v[2] * thick * .55, e + v[0] * (thick + .02), f + v[1] * (thick + .02), g + v[2] * (thick + .02)]; });
  return chain(claws, (x, y, z, at) => stick(x, y, z, ...at, .0235, .0125));
};
// How the hand holds an item: its shape, where the item goes in the hand, and what the arm does. Every matrix is written column by column.
const around1 = (r) => { const [cy, cz] = gripAt(r); return [0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, cy + .56, cz, 1]; };
const gripSizes = { thin: .02, mid: .04, cup: .092 };
export const grips = {
  ...Object.fromEntries(Object.entries(gripSizes).map(([name, r]) => [name, { meshes: ["fist " + name, "claws " + name], frame: around1(r) }])),
  // Resting on an open palm that faces up.
  palm: { frame: [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, .02, .055, 1], pose: { palmL: -.1, curlL: 1.36, gripL: .5, outL: .3, frontL: .1, bendL: -.05, wristL: 0 } },
  // The hand is inside, with the forearm up.
  glove: { meshes: [], frame: [-1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, .1, 0, 1], pose: { palmL: 0, curlL: .3, outL: 1.95, frontL: .3, bendL: .12, wristL: 0 } },
};

/* Things to hold: y points up out of the fist, x points forward, and the hand is at the origin. */
const blade = (x, y, z) => max(slab((abs(x) - .05 + .02 * ease(.75, 1.02, y)), abs(z) - .017 + abs(x) * .22, .003), .13 - y, (y + abs(x) * 1.2 - 1.04) * .7);
const hiltGold = (x, y, z) => min(slab(box2(x, y - .125, .1, .024, .018), abs(z) - .03, .014), egg(x, y, z, 0, -.14, 0, .038, .036, .038));
const swordTassel = (x, y, z) => min(stick(x, y, z, 0, -.16, 0, -.03, -.24, 0, .009), stick(x, y, z, -.03, -.24, 0, -.05, -.42, 0, .022, .034));

const fanFace = (x, y, z) => { const a = atan2(x, y), r = hypot(x, y), fold = .012 * sin(a * 24); return slab(max(abs(r - .3) - .155, (abs(a) - 1.15) * r), abs(z - fold) - .008, .004); };
const fanRibs = (x, y, z) => { const a = atan2(x, y), r = hypot(x, y), step = 2.3 / 8, i = clamp(Math.round(a / step), -4, 4) * step; return max(hypot(r * sin(a - i), z) - (abs(i) > 1.1 ? .019 : .011), r - .46, -y - .06); };

const stickUp = (low, high, r) => (x, y, z) => stick(x, y, z, 0, low, 0, 0, high, 0, r);
const lanternPole = (x, y, z) => min(stick(x, y, z, 0, -.14, 0, .06, .4, 0, .0145), stick(x, y, z, .06, .4, 0, .3, .5, 0, .0125, .01), stick(x, y, z, .3, .5, 0, .3, .4, 0, .006));
const lantern = (x, y, z) => { const [r, v] = around(x - .3, z, 12); return egg(x, y, z, .3, .2, 0, .17, .145, .17) + .006 * (1 - cos(atan2(v, r) * 12)) ; };
const lanternGold = (x, y, z) => min(drum(x, y, z, .3, .35, 0, .068, .022), drum(x, y, z, .3, .055, 0, .068, .02), stick(x, y, z, .3, .03, 0, .3, -.13, 0, .014, .03));

const cup = (x, y, z) => slab(hypot(x, z) - mix(.078, .118, clamp((y + .2) / .48, 0, 1)), abs(y - .04) - .24, .012);
const cupLid = (x, y, z) => join(drum(x, y, z, 0, .288, 0, .125, .014), cut(egg(x, y, z, 0, .29, 0, .114, .08, .114), y - .29, .01), .01);
const straw = (x, y, z) => stick(x, y, z, 0, .24, 0, .06, .56, .02, .02);

const micHead = (x, y, z) => ball(x, y, z, 0, .27, 0, .08);
const micBody = (x, y, z) => min(stick(x, y, z, 0, .2, 0, 0, -.2, 0, .046, .034), ring(x, y, z, 0, .222, 0, .062, .014));

const berries = (x, y, z) => { const i = clamp(Math.round((y - .16) / .105), 0, 4); return hypot(x, y - .16 - i * .105, z) - .062; };
const envelope = (x, y, z) => slab(box2(x - .04, y - .15, .13, .21, .02), abs(z) - .014, .006);
const envelopeUp = (shape) => (x, y, z) => shape(x + .04, y - .17, z);
const envelopeGold = (x, y, z) => min(slab(abs(hypot(x - .04, y - .17) - .06) - .0095, abs(z) - .02, .003), slab(max(box2(x - .04, y - .15, .13, .21, .02), abs(y - .275 - .3 * abs(x - .04)) - .0095), abs(z) - .019, .003), slab(box2(x - .04, y - .17, .021, .021, .002), abs(z) - .02, .003));
const trophyCup = (x, y, z) => {
  const r = hypot(x, z), cupD = max(abs(egg(x, y, z, 0, .42, 0, .155, .22, .155)) - .015, y - .45), arms = hypot(hypot(abs(x) - .16, y - .36) - .062, z) - .016;
  return min(join(cupD, stick(x, y, z, 0, -.17, 0, 0, .22, 0, .036, .036), .04), max(arms, .135 - abs(x)), drum(x, y, z, 0, -.17, 0, .08, .018));
};
const trophyBase = (x, y, z) => drum(x, y, z, 0, -.235, 0, .11, .05);
const umbrellaTop = (x, y, z) => { const r = hypot(x, z), a = atan2(x, z); return slab((abs(y - 1.68 + .44 * r + .05 * r * r * (1 - cos(a * 14)) * .5) - .015) * .85, r - .6, .006); };
const umbrellaPole = (x, y, z) => min(stick(x, y, z, 0, -.16, 0, 0, 1.73, 0, .0165), ball(x, y, z, 0, 1.73, 0, .028));
const balloon = (x, y, z) => join(egg(x, y, z, 0, 1.4, 0, .2, .235, .2), egg(x, y, z, 0, 1.155, 0, .03, .02, .03), .03);
const pennant = (x, y, z) => slab(max(abs(y - .42) - .15 + (x - .02) * .3, -.0 - x, x - .5), abs(z - .02 * sin(x * 14)) - .009, .004);
const brush = (x, y, z) => min(stick(x, y, z, 0, -.2, 0, 0, .42, 0, .019), ball(x, y, z, 0, -.21, 0, .024));
const brushTip = (x, y, z) => join(egg(x, y, z, 0, .46, 0, .045, .06, .045), stick(x, y, z, 0, .48, 0, 0, .6, 0, .03, .004), .02);
const wandStar = (x, y, z) => slab(star2(x, y - .42, .14, 5, .5), abs(z) - .025, .014);
const foam = (x, y, z) => {
  // A folded fist with one finger up and the thumb across; two grooves show where the other fingers are.
  let d = join(box2(x, y - .2, .165, .16, .07), box2(x, y - .03, .12, .1, .04), .05);
  d = join(d, box2(x + .085, y - .5, .066, .24, .064), .035);
  d = join(d, box2(x - .185, y - .17, .05, .1, .048), .05);
  const groove = min(hypot(x - .03, max(abs(y - .3) - .05, 0)), hypot(x - .1, max(abs(y - .3) - .05, 0)));
  return slab(d, abs(z) - .09, .035) + .02 * max(1 - groove / .016, 0) * ease(.02, .06, abs(z));
};
const bouquetWrap = (x, y, z) => { const a = atan2(x, z); return slab(abs(hypot(x, z) - mix(.036, .185, ease(-.1, .5, y))) - .012, max(-.02 - y, y - .36 - .03 * sin(a * 7)), .008); };
const bouquetStems = (x, y, z) => { const [r, v] = around(x, z, 6); return min(stick(r, y, v, .022, -.29, 0, .014, .1, 0, .012), chainLeaves(x, y, z)); };
const chainLeaves = (x, y, z) => { const [r, v] = around(x, z, 7, .4), [u, w] = spin(r - .15, y - .38, -.75); return egg(u, w, v, .02, 0, 0, .09, .014, .042); };
const bouquetTie = (x, y, z) => { const u = abs(x); return min(drum(x, y, z, 0, .115, 0, .072, .02), egg(u, y, z, .05, .125, .085, .05, .032, .018), stick(u, y, z, .012, .11, .085, .05, .0, .095, .014, .018)); };
// Each rose is a bud inside petals that spiral outwards.
const roses = (kind) => chain([[0, 0], [.12, 0], [-.12, 0], [.06, .104], [-.06, .104], [.06, -.104], [-.06, -.104]].map(([a, b], i) => [a, .42 + (i ? 0 : .055), b, i % 2]).filter((r) => r[3] === kind), (x, y, z, [a, b, c]) => { x -= a; y -= b; z -= c; const r = hypot(x, z), t = atan2(x, z); return egg(x, y, z, 0, 0, 0, .076, .066, .076) + .013 * abs(sin(t * 1.5 + r * 62)) * ease(-.03, .03, y); });
const chopsticks = (x, y, z) => { x = abs(x); return stick(x, y, z, .012, -.16, 0, .045, .42, 0, .013, .009); };
const dumpling = (x, y, z) => { y -= .45; return join(cut(egg(x, y, z, 0, 0, 0, .14, .1, .085), y + .04, .03), slab(abs(hypot(x, y + .03) - .115) - .016, max(abs(z) - .012 - .008 * sin(x * 60), -y), .008), .025); };
const lacrosse = (x, y, z) => ball(x, y, z, 0, .185, 0, .19);
// An open book that stands on the palm, covers outwards.
const openBook = (x, y, z, wide, half, thick, lift = 0) => { const [u, w] = spin(abs(x), z - .06, .42); return slab(box2(u - wide / 2 - lift, y - .2, wide / 2, half, .012), abs(w + (lift ? thick + .008 : 0)) - thick, .004); };
const bookBoard = (x, y, z) => openBook(x, y, z, .24, .185, .015);
const bookPages = (x, y, z) => openBook(x, y, z, .215, .168, .018, .006);

/* The costume rail: whole outfits with pieces of their own. */
// Hair is a soft cap that ends in a fringe above the eyes, longer at the sides and back.
const hairCap = (long, fringe) => (x, y, z) => {
  const a = atan2(x, z + .1), front = ease(-.06, .12, z), edge = mix(-long, .315 + fringe * abs(sin(x * 19 + .6)), front) + .02 * sin(a * 16) * (1 - front);
  return cut(headTop(x, y, z, .045 + .007 * sin(a * 26 + y * 7)) , (y - edge) * .8, .02);
};
const locks = [[-.12, .44, .02, -.3, .36, .17], [-.06, .46, .04, -.14, .395, .235], [.02, .47, .04, .03, .4, .25], [.08, .46, .03, .19, .385, .22], [.13, .44, 0, .33, .33, .14], [-.1, .45, -.1, -.24, .53, -.06], [.03, .46, -.12, .1, .56, -.08], [.1, .44, -.2, .26, .5, -.22], [-.1, .42, -.25, -.22, .47, -.34]];
const idolHair = (x, y, z) => { let d = hairCap(.02, .02)(x, y, z); for (const l of locks) d = join(d, stick(x, y, z, ...l, .085, .012), .05); return d + .004 * sin(x * 90 + z * 40); };
const twinHair = (x, y, z) => {
  let d = hairCap(.1, .012)(x, y, z);
  x = abs(x);
  d = join(d, stick(x, y, z, .36, .36, -.14, .56, .3, -.2, .09, .115), .05);
  d = join(d, stick(x, y, z, .56, .3, -.2, .63, .0, -.2, .115, .1), .05);
  d = join(d, stick(x, y, z, .63, 0, -.2, .54, -.26, -.16, .1, .06), .05);
  return join(d, stick(x, y, z, .54, -.26, -.16, .61, -.4, -.12, .06, .012), .05) + .006 * sin(x * 60 - y * 26);
};
const bunHair = (x, y, z) => { const d = hairCap(.04, .008)(x, y, z); x = abs(x) - .25; y -= .45; z += .1; return join(d, ball(x, y, z, 0, 0, 0, .12) + .008 * sin(atan2(y, x) * 2 + hypot(x, y) * 80), .02); };
// A ribbon bow, s wide, facing +z.
const bowAt = (x, y, z, s, tails = 1) => {
  x = abs(x) / s; y /= s; z /= s;
  let d = cut(egg(x, y, z, .52, .1, 0, .5, .33, .2), egg(x, y, z, .62, .1, .12, .26, .15, .2), .08);
  d = join(d, egg(x, y, z, 0, .04, .03, .17, .19, .19), .05);
  if (tails) { const t = clamp(-y, 0, 1); d = join(d, slab(abs(x - .1 - .42 * t) - .1 - .08 * t, max(abs(z + .02 - .05 * sin(t * 6)) - .035, abs(y + .42) - .44 + .25 * abs(x - .1 - .42 * t)), .02), .04); }
  return d * s;
};
const hairBow = (x, y, z) => { [x, y] = spin(x - .22, y - .45, .5); return bowAt(x, y, z - .02, .24, 0); };
const twinBows = (x, y, z) => bowAt(abs(x) - .4, y - .4, z + .06, .15);
const bunRibbons = (x, y, z) => { x = abs(x) - .25; return min(hypot(hypot(x, z + .1) - .105, y - .37) - .024, bowAt(x + .02, y - .36, z - .02, .1)); };
const sweatband = (x, y, z) => slab(abs(headTop(x, y, z, .022)) - .018, abs(y - .325 - .16 * z) - .042, .012);
const tiara = (x, y, z) => {
  const w = z + .1, a = atan2(x, w), front = max(cos(a), 0), r = hypot(x, w), peak = abs(cos(a * 5)), top = .385 + front * front * (.05 + .13 * peak ** 3);
  return max(join(slab(abs(r - .27 + .1 * (y - .36)) - .012, max((y - top) * .6, .345 - y), .005), min(ball(x, y, w, 0, .575, .25, .028), ball(abs(x), y, w, .155, .53, .2, .02)), .01), -w - .05);
};
const catEars = (x, y, z) => { x = abs(x); const [u, v] = spin(x - .24, y - .42, .35); return cut(max(abs(u) + v * .62 - .115, -v - .02, abs(z + .1) - .035) * .8 - .01, max(abs(u) + v * .62 - .07, .02 - v, .085 + -z - .1), .01); };
const catLights = (x, y, z) => { x = abs(x); const [u, v] = spin(x - .24, y - .42, .35); return min(max(abs(abs(u) + v * .62 - .1) - .012, -v, abs(z + .1) - .06) * .8, hypot(abs(hypot(y - .06, z + .1) - .062), x - .508) - .012); };
const topBrim = (x, y, z) => slab(abs(y - .4 + .35 * x * x) - .015, hypot(x, z + .1) - .4, .01);
const topCrown = (x, y, z) => wall(x, y, z, 0, -.1, .36, .8, .12, .135, .125);
const visor = (x, y, z) => { const e = hypot(x / .43, z / .395); return max(abs(e - 1) * .39 - .014, abs(y - .255) - .075 + .05 * abs(x), .02 - z) - .006; };
const visorArms = (x, y, z) => { x = abs(x); return min(stick(x, y, z, .42, .255, .06, .42, .23, -.1, .03), slab(hypot(y - .2, z + .1) - .06, abs(x - .425) - .03, .012)); };
const lashes = (x, y, z) => { x = abs(x) - .185; y -= .258; z -= .214; let d = 9; for (const a of [.35, .75, 1.15]) d = min(d, stick(x, y, z, cos(a) * .118, sin(a) * .118, .045, cos(a) * .172 + .012, sin(a) * .168, .07, .013, .003)); return d; };

const hips = (x, y, z, grow) => { x = abs(x); return join(egg(x, y, z, 0, .6, .01, .37 + grow, .37 + grow, .33 + grow), stick(x, y, z, .19, .4, 0, .215, .15, .01, .175 + grow, .13 + grow * 1.4), .07); };
const shorts = (x, y, z) => cut(cut(hips(x, y, z, .035), y - .27, .02), .64 - y, .02);
const flare = (low, wide, n, amp, curve = 1) => (x, y, z) => {
  const r = hypot(x, z * 1.05), a = atan2(x, z), t = clamp((.76 - y) / (.76 - low), 0, 1);
  return cut(max((r - .4 - wide * t ** curve - amp * t * sin(a * n)) * .8, y - .77), y - low, .02);
};
const bodice = (x, y, z) => torso(x, y, z, .024, .64);
const dressed = (skirt) => (x, y, z) => join(bodice(x, y, z), skirt(x, y, z), .03);
const tutu = (x, y, z) => { const r = hypot(x, z), a = atan2(x, z); let d = 9; for (let i = 0; i < 2; i++) d = min(d, slab(r - .74 + i * .09, (abs(y - .7 + i * .07 + .22 * max(r - .34, 0) ** 1.5 - .026 * sin(a * 17 + i * 2) * ease(.36, .7, r)) - .015) * .8, .009)); return d; };
const waistBand = (x, y, z) => slab(abs(hypot(x, z * 1.05) - .425) - .02, abs(y - .74) - .028, .01);
const shortSleeve = (x, y, z) => cut(stick(x, y, z, 0, .02, 0, 0, -.25, 0, .135, .175), y + .2, .02);
const puffShort = (x, y, z) => { const a = atan2(x, z); return cut(join(egg(x, y, z, 0, -.04, 0, .18, .15, .18) - .008 * sin(a * 12), stick(x, y, z, 0, .02, 0, 0, -.2, 0, .13), .04), y + .19, .02); };
const epaulettes = (x, y, z) => { const a = atan2(x - .02, z), [r, v] = around(x - .02, z, 18), h = hypot(x - .02, z); return min(egg(x, y, z, .02, .13, 0, .15, .032, .125), max(stick(r, y, v, .14, .115, 0, .165, .02, 0, .013), .02 - x - .6 * h)); };
const sailorCollar = (x, y, z) => { const u = abs(x), k = abs(shirt(x, y, z) - .036) - .013, front = max(abs(u - (y - .8) * .62 - .055) - .085, .82 - y), back = max(u - .27, .84 - y); return slab(z > .02 ? front : z < -.1 ? back : mix(back, front, clamp((z + .1) / .12, 0, 1)), max(k, y - 1.16), .006); };
const pearls = (x, y, z) => { const a = atan2(x, z), n = Math.round(a / .175), t = n * .175, r = .29 + .035 * max(cos(t), 0), front = max(cos(t), 0); return ball(x, y, z, sin(t) * r, 1.105 - .075 * front * front, cos(t) * r + .03 * front, .0245); };
const royalFur = (x, y, z) => { const a = atan2(x, z); return max(hypot((hypot(x, z * 1.03) - .3) * .85, y - 1.09 + .05 * max(cos(a), 0)) - .085 - .006 * sin(a * 21) * sin(y * 90), -9); };
const backBow = (x, y, z) => bowAt(x, y - .72, -z - .47, .34);
const surfboard = (x, y, z) => { const [u, v] = spin(x, y - .92, .3), t = clamp(abs(v) / .92, 0, 1); return slab(abs(u) - .2 * sqrt(max(1 - t ** 2.4, 0)) - .004, max(abs(z + .47 + .05 * v * v) - .022, abs(v) - .92), .014) * .8; };
const surfFin = (x, y, z) => { const [u, v] = spin(x, y - .92, .3); return max(abs(u) - .014, hypot(v + .72, z + .55) - .1, z + .5); };
const swimRing = (x, y, z) => hypot(hypot(x, z) - .53, y - .62) - .115;
const swimHead = (x, y, z) => join(stick(x, y, z, 0, .7, .58, 0, .88, .62, .075, .06), ball(x, y, z, 0, .95, .64, .098), .05);
const swimBill = (x, y, z) => egg(x, y, z, 0, .93, .755, .05, .02, .055);
const swimEyes = (x, y, z) => ball(abs(x), y, z, .045, .985, .717, .016);
// The panda suit covers everything down to the ankles.
const onesie = (x, y, z) => { const d = hips(x, y, z, .035), top = torso(x, y, z, .035, .3); return cut(join(max(d, y - .9), top, .05), y - .17, .02); };
const onesieTail = (x, y, z) => ball(x, y, z, 0, .42, -.4, .09);
const pandaTop = (x, y, z) => { x = abs(x); return ball(x, y, z, .31, .42, -.08, .125); };

const laser = stickUp(.17, .98, .026);
const laserHilt = (x, y, z) => min(stick(x, y, z, 0, -.22, 0, 0, .16, 0, .034), drum(x, y, z, 0, .15, 0, .052, .02), drum(x, y, z, 0, -.21, 0, .044, .02));
const glowBall = (x, y, z) => ball(x, y, z, 0, .37, 0, .145);
const glowHandle = (x, y, z) => min(stick(x, y, z, 0, -.2, 0, 0, .2, 0, .038), drum(x, y, z, 0, .23, 0, .085, .028));
const glowStar = (x, y, z) => slab(star2(x, y - .37, .115, 5, .5), abs(z) - .035, .01);
const coconut = (x, y, z) => max(egg(x, y, z, 0, .165, 0, .18, .175, .18), y - .27);
const coconutIn = (x, y, z) => drum(x, y, z, 0, .268, 0, .115, .012);
const drinkStraw = (x, y, z) => min(stick(x, y, z, .04, .2, 0, .09, .44, .03, .016), stick(x, y, z, .09, .44, .03, .17, .49, .03, .016));
const drinkParasol = (x, y, z) => { const [u, v] = spin(x + .06, y - .27, -.3), [r] = [hypot(u, z)]; return min(slab((abs(v - .21 + .5 * r) - .008) * .85, r - .12, .004), stick(u, v, z, 0, -.05, 0, 0, .22, 0, .007)); };
const racketRim = (x, y, z) => min(hypot(abs(hypot(x / .155, (y - .56) / .2) - 1) * .165, z) - .018, stick(x, y, z, 0, .14, 0, .07, .39, 0, .015), stick(x, y, z, 0, .14, 0, -.07, .39, 0, .015));
const racketNet = (x, y, z) => slab((hypot(x / .155, (y - .56) / .2) - 1) * .16, abs(z) - .005, .002);
const racketGrip = stickUp(-.22, .16, .027);
const bills = [-.72, -.36, 0, .36, .72];
const cash = (x, y, z) => { let d = 9; for (const [i, a] of bills.entries()) { const [u, v] = spin(x, y, a); d = min(d, slab(box2(u, v - .3, .085, .2, .008), abs(z - (i - 2) * .012) - .005, .002)); } return d; };
const scepterGold = (x, y, z) => min(stick(x, y, z, 0, -.32, 0, 0, .5, 0, .019), ball(x, y, z, 0, -.33, 0, .034), drum(x, y, z, 0, .46, 0, .05, .016), max(abs(hypot(abs(x) - .0, y - .59) - .115) - .012, abs(z) - .012), max(abs(hypot(z, y - .59) - .115) - .012, abs(x) - .012), slab(min(box2(x, y - .77, .014, .06, .003), box2(x, y - .775, .042, .014, .003)), abs(z) - .012, .004));
const scepterGem = (x, y, z) => ball(x, y, z, 0, .59, 0, .09);
const lolly = (x, y, z) => slab(hypot(x, y - .4) - .165, abs(z) - .035, .03);
const lollyBow = (x, y, z) => bowAt(x, y - .2, z - .02, .085);
const bagBody = (x, y, z) => slab(join(box2(x, y + .4, .19, .13, .05), box2(x, y + .47, .21, .06, .05), .03), abs(z) - .07, .03);
const bagStrap = (x, y, z) => { const u = hypot(x / .12, (y + .12) / .18); return hypot((u - 1) * .13, z) - .014 + max(-.3 - y, 0); };
const bagLock = (x, y, z) => min(slab(hypot(x, y + .38) - .036, abs(z - .082) - .012, .006), ball(abs(x), y, z, .11, -.27, 0, .022));
const bambooStalk = (x, y, z) => min(stick(x, y, z, 0, -.26, 0, 0, .56, 0, .03), ring(x, y, z, 0, -.12, 0, .027, .01), ring(x, y, z, 0, .16, 0, .027, .01), ring(x, y, z, 0, .4, 0, .027, .01));
const bambooLeaves = chain([[.17, .9, 1], [.41, .7, -1], [.42, 1.15, 1], [.56, .25, -1], [.56, .5, 1]], (x, y, z, [h, a, way]) => { const [u, v] = spin(x, y - h, way * a); return min(egg(u, v, z, 0, .15, 0, .032, .14, .01), stick(u, v, z, 0, 0, 0, 0, .06, 0, .007)); });
const iceCone = (x, y, z) => stick(x, y, z, 0, -.2, 0, 0, .2, 0, .02, .092);
const scoops = (kind) => (x, y, z) => kind ? join(ball(x, y, z, 0, .45, 0, .095), ball(x, y, z, 0, .56, 0, .03), .01) : join(ball(x, y, z, 0, .29, 0, .118), hypot(hypot(x, z) - .095, y - .225) - .026 - .01 * sin(atan2(x, z) * 7), .03);

/* The majors: work clothes and the tools of each trade. */
const hardShell = (x, y, z) => cut(egg(x, y, z, 0, .33, -.1, .32, .25, .35), y - .375, .01);
const hardBrim = (x, y, z) => slab((abs(y - .385 + .12 * max(z, 0)) - .015) * .95, hypot(x / .9, z + .07) - .42, .01);
const hardRidge = (x, y, z) => max(egg(x, y, z, 0, .33, -.1, .342, .272, .372), min(abs(x) - .032, abs(abs(x) - .115) - .016), .4 - y);
const pilotTop = (x, y, z) => { const v = y - .515 - .16 * (z + .1); return join(egg(x, v, z, 0, 0, -.08, .345, .062, .33), drum(x, y, z, 0, .43, -.1, .225, .06, .02), .05); };
const pilotBill = (x, y, z) => max(slab(abs(y - .4 + .3 * (z - .1) + .5 * x * x) - .013, hypot(x, z - .02) - .275, .008), .085 - z);
const wings2 = (x, y) => { x = abs(x); return min(hypot(x, y) - .032, max(abs(y - .012 - x * .12) - .026 + .16 * x, x - .125)); };
const pilotGold = (x, y, z) => min(slab(wings2(x, y - .475), abs(hypot(x, z + .1) - .262) - .026, .005) + (z < 0 ? 1 : 0), max(ring(x, y, z, 0, .408, -.1, .234, .017), -z));
const nurseCap = (x, y, z) => { const r = hypot(x, z + .1); return slab(abs(r - .2 - .22 * (y - .36)) - .013, max(.34 - y, y - .53 + 1.4 * x * x, -.06 - z), .006); };
const crossMark = (x, y, size) => min(box2(x, y, size, size * .34, .002), box2(x, y, size * .34, size, .002));
const nurseCross = (x, y, z) => slab(crossMark(x, y - .445, .052), abs(z - .125) - .022, .004);
const beret = (x, y, z) => { const v = y - .42 + .3 * (x - .05); return join(egg(x, v, z, .05, 0, -.1, .36, .095, .35), ring(x, y, z, 0, .36, -.1, .25, .026), .05); };
const beretStem = (x, y, z) => stick(x, y, z, .05, .5, -.1, .07, .565, -.1, .014, .018);
const tufts = [[.4, .28, -.12, .13], [.47, .14, -.16, .13], [.42, -.0, -.2, .12], [.27, .4, -.2, .13], [.12, .47, -.22, .12], [.3, .1, -.4, .14]];
const wildHair = (x, y, z) => { const u = abs(x); let d = hairCap(.12, .06)(x, y, z); for (const [a, b, c, r] of tufts) d = join(d, ball(u, y, z, a, b, c, r), .05); return d + .012 * sin(x * 46 + y * 20) * sin(y * 38 - z * 30); };
const judgeWig = (x, y, z) => { const u = abs(x); let d = hairCap(.16, .0)(x, y, z); for (const v of [.23, .1, -.03, -.16]) d = join(d, stick(u, y, z, .44, v, -.3, .44, v, -.02, .066), .012); return d; };
const goggleShape = (u, v) => box2(u, v, .152, .118, .06);
const goggles = (x, y, z) => min(eyeGlass((u, v) => abs(goggleShape(u, v)) - .022, .036)(x, y, z), slab(abs(headTop(x, y, z, .02)) - .011, max(abs(y - .24) - .034, z - .2), .005), stick(abs(x), y, z, .345, .25, .335, .385, .24, .16, .024));
const tubes = (x, y, z) => min(cordLine(.76, .19)(x, y, z) - .006, max(hypot(hypot(x, z * 1.04) - .23, y - 1.12) - .017, z - .16));
const jabot = onChest((x, y) => max(abs(x) - .045 - max(1.08 - y, 0) * .3, y - 1.1, .8 + .018 * cos(x * 70) - y), .045, .02);
const laptopBase = (x, y, z) => block(x, y, z, 0, .026, 0, .215, .013, .145, .008);
const lidAt = (x, y, z) => { const [v, w] = spin(y - .03, z + .14, .22); return [x, v - .15, w]; };
const laptopLid = (x, y, z) => { const [u, v, w] = lidAt(x, y, z); return slab(box2(u, v, .215, .15, .016), abs(w) - .012, .005); };
const laptopScreen = (x, y, z) => { const [u, v, w] = lidAt(x, y, z); return slab(box2(u, v, .196, .13, .008), abs(w - .012) - .006, .002); };
const cameraBody = (x, y, z) => min(block(x, y, z, 0, .125, 0, .18, .105, .062, .022), block(x, y, z, 0, .245, 0, .065, .035, .05, .014));
const tubeZ = (x, y, z, cx, cy, from, to, r) => slab(hypot(x - cx, y - cy) - r, abs(z - (from + to) / 2) - (to - from) / 2, .008);
const cameraLens = (x, y, z) => min(tubeZ(x, y, z, 0, .125, .05, .175, .082), tubeZ(x, y, z, 0, .125, .05, .115, .093));
const cameraTrim = (x, y, z) => min(max(tubeZ(x, y, z, 0, .125, .16, .185, .086), .064 - hypot(x, y - .125)), drum(x, y, z, .12, .235, 0, .027, .014), block(x, y, z, 0, .19, .045, .176, .006, .022, .004), block(x, y, z, -.12, .235, 0, .026, .01, .02, .004));
const flaskWall = (y) => y < .22 ? mix(.158, .046, clamp(y / .22, 0, 1)) : .046;
const flask = (x, y, z) => { const r = hypot(x, z); return join(slab((r - flaskWall(y)) * .84, abs(y - .19) - .185, .012), ring(x, y, z, 0, .375, 0, .048, .014), .01); };
const potion = (x, y, z) => min(slab((hypot(x, z) - flaskWall(y) + .017) * .84, abs(y - .085) - .07, .01), ball(x, y, z, .02, .2, .01, .02), ball(x, y, z, -.02, .26, 0, .016), ball(x, y, z, .015, .44, 0, .024), ball(x, y, z, -.045, .5, .01, .032), ball(x, y, z, .035, .58, 0, .02));
const wrench = (x, y, z) => { const head = max(hypot(x, y - .5) - .115, -box2(x, y - .585, .044, .1, .02)), eye = abs(hypot(x, y + .27) - .052) - .022; return slab(min(join(box2(x, y - .13, .032, .32, .01), head, .03), eye), abs(z) - .024, .009); };
const gavelHead = (x, y, z) => min(stick(x, y, z, -.13, .46, 0, .13, .46, 0, .082), slab(hypot(y - .46, z) - .095, abs(abs(x) - .185) - .03, .012));
const gavelBands = (x, y, z) => slab(abs(hypot(y - .46, z) - .086) - .012, abs(abs(x) - .115) - .013, .004);
const planeBody = (x, y, z) => join(stick(x, y, z, -.2, .47, 0, .2, .44, 0, .036, .066), egg(x, y, z, .25, .435, 0, .075, .055, .055), .03);
const planeWings = (x, y, z) => {
  const w = abs(z), main = slab(max(abs(x - .06 + .55 * w) - .075 + .1 * w, w - .3), abs(y - .43 - .1 * w) - .011, .006);
  const back = slab(max(abs(x + .2 + .5 * w) - .042, w - .13), abs(y - .475) - .009, .005), fin = slab(max(abs(x + .2 + .45 * (y - .48)) - .055 + .16 * (y - .48), y - .62, .46 - y), w - .01, .005);
  return min(main, back, fin, stick(x, y, w, .06, .395, .13, -.03, .395, .13, .024));
};
const planeGlass = (x, y, z) => min(egg(x, y, z, .262, .462, 0, .042, .03, .044), chain([-.09, -.03, .03, .09, .15], (a, b, c, at) => ball(a, b, abs(c), at, .47, .052, .0145))(x, y, z));
const clipBoard = (x, y, z) => slab(box2(x, y - .33, .172, .225, .02), abs(z) - .011, .004);
const clipPaper = (x, y, z) => slab(box2(x, y - .315, .145, .188, .004), abs(z) - .02, .003);
const clipMetal = (x, y, z) => min(block(x, y, z, 0, .535, 0, .07, .024, .03, .008), max(hypot(x, y - .56) - .03, abs(z) - .012, .012 - hypot(x, y - .565)));
const plansRoll = (x, y, z) => min(stick(x, y, z, 0, -.26, 0, 0, .56, 0, .045), ring(x, y, z, 0, .575, 0, .03, .014));
const plansSheet = (x, y, z) => slab(box2(x - .2, y - .35, .19, .21, .004), abs(z - .025 * sin(x * 9)) - .009, .003);
const palette = (x, y, z) => { let d = join(hypot((x + .03) / 1.25, y - .32) - .165, hypot(x - .14, y - .42) - .09, .06); d = max(join(d, box2(x, y - .13, .05, .1, .03), .05), .034 - hypot(x + .02, y - .2)); return slab(d, abs(z) - .014, .006); };
const paletteBrush = (x, y, z) => stick(x, y, z, -.04, .02, -.035, .2, .62, -.035, .0115);
const paletteTip = (x, y, z) => stick(x, y, z, .2, .62, -.035, .232, .7, -.035, .022, .006);
const vinyl = (x, y, z) => slab(max(hypot(x, y - .33) - .25, .012 - hypot(x, y - .33)), abs(z) - .009, .004);
const caseBody = (x, y, z) => block(x, y, z, 0, -.37, 0, .225, .145, .062, .02);
const caseTrim = (x, y, z) => min(slab(box2(abs(x) - .13, y + .3, .03, .034, .008), abs(z) - .098, .004), slab(box2(x, y + .315, .25, .007, .003), abs(z) - .09, .003));
const kitCross = (x, y, z) => slab(crossMark(x, y + .38, .085), abs(z) - .094, .004);
const flowerStem = (x, y, z) => min(stick(x, y, z, 0, -.3, 0, .0, .42, -.02, .017), egg(...spin(x - .09, y - .2, -.6), z, 0, 0, 0, .1, .042, .012), egg(...spin(x + .08, y - .15, .6), z, 0, 0, 0, .09, .038, .012));
const sunPetals = (x, y, z) => { const [r, v] = around(x, y - .42, 15), [q, w] = around(x, y - .42, 15, .21); return min(egg(r, v, z, .14, 0, .0, .075, .029, .013), egg(q, w, z, .13, 0, -.022, .07, .029, .013)); };
const sunHeart = (x, y, z) => egg(x, y, z, 0, .42, .008, .095, .095, .04);

// Out west and out in the country.
const lasso = (x, y, z) => { let d = min(stick(x, y, z, 0, -.18, 0, 0, .16, 0, .03, .026), stick(x, y, z, .02, -.17, 0, .1, -.4, .03, .016)); for (const [r, h, w] of [[.2, .36, -.028], [.18, .345, 0], [.205, .37, .028]]) d = min(d, hypot(hypot(x, (y - h) * .94) - r, z - w) - .0165); return d; };
const plainBrim = (x, y, z) => slab(abs(y - .4 - .03 * hypot(x, z + .1)) - .013, hypot(x, z + .1) - .5, .008);
const plainCrown = (x, y, z) => drum(x, y, z, 0, .455, -.1, .245, .085, .045);
const basket = (x, y, z) => { const r = hypot(x, z), a = atan2(x, z); return min(join(slab(abs(r - mix(.13, .185, clamp(y / .17, 0, 1)) - .004 * sin(a * 16) * sin(y * 90)) - .012, abs(y - .09) - .08, .006), drum(x, y, z, 0, .018, 0, .135, .012), .01), ring(x, y, z, 0, .172, 0, .187, .018), max(hypot(hypot(x, y - .17) - .185, z) - .015, .17 - y)); };
const apples = chain([[0, .2, .02], [.1, .18, .03], [-.1, .18, .02], [.045, .185, -.09], [-.05, .185, -.09], [.04, .18, .11], [-.055, .18, .1]], (x, y, z, [a, b, c]) => ball(x, y, z, a, b, c, .06));

// name: [shape, lowest corner, highest corner, cell size]
const b = (r, low, high, back = r, front = r) => [[-r, low, -back], [r, high, front]];
export const wear = {
  ...Object.fromEntries(Object.entries(gripSizes).flatMap(([name, r]) => [["fist " + name, [fist(r), [-.2, -.72, -.13], [.2, -.32, .16 + 2.2 * r], .0145]], ["claws " + name, [fistNails(r), [-.17, -.74, -.05], [.2, -.33, .17 + 2.2 * r], .0105]]])),
  crown: [crown, ...b(.34, .22, .63, .47, .2), .0145], gems: [gems, ...b(.3, .32, .41, .41, .16), .01],
  coneHat: [coneHat, ...b(.68, .28, .74, .74, .62), .0195], hatCord: [hatCord, ...b(.54, -.4, .42, .1, .16), .0135],
  board: [board, ...b(.27, .48, .65, .48, .44), .0165], beads: [beads, ...b(.24, .34, .54, .45, .42), .0098], emperorCap: [emperorCap, ...b(.34, .24, .56, .34, .1), .015],
  gradBoard: [gradBoard, ...b(.47, .4, .51, .56, .36), .0135], gradCap: [gradCap, ...b(.31, .17, .47, .41, .21), .0175], tassel: [tassel, [-.06, .14, -.16], [.43, .51, .08], .0105],
  dome: [dome(.03), ...b(.42, .16, .48, .5, .28), .0215], capBill: [capBill, ...b(.31, .12, .27, .7, -.3), .0125], capButton: [capButton, ...b(.05, .42, .48, .16, -.04), .012],
  partyHat: [partyHat, [-.24, .24, -.32], [.24, .84, .12], .018], partyPom: [partyPom, [-.09, .7, -.19], [.18, .9, -.01], .014],
  santa: [santa, [-.42, .2, -.5], [.44, .8, .26], .022], fluffRim: [rim(.225, .042), ...b(.46, .14, .4, .54, .3), .018], santaPom: [santaPom, [.29, .44, -.38], [.48, .62, -.2], .016],
  tigerEars: [tigerEars, ...b(.4, .27, .56, .2, -.03), .0145], tigerPoms: [tigerPoms, ...b(.52, .09, .6, .18, .01), .0145],
  chefTop: [chefTop, ...b(.36, .42, .77, .45, .25), .021], chefBand: [chefBand, ...b(.28, .25, .48, .38, .18), .0145],
  blossomA: [blossoms(0), ...b(.44, .24, .47, .48, .24), .0135], blossomB: [blossoms(1), ...b(.44, .24, .47, .48, .24), .0135], blossomC: [blossoms(2), ...b(.44, .24, .47, .48, .24), .0135], blossomHearts: [blossomHearts, ...b(.4, .3, .48, .46, .24), .0115], vine: [vine, ...b(.36, .26, .43, .42, .17), .0145],
  headband: [headband, ...b(.49, .03, .47, .14, -.06), .0145], earCups: [earCups, ...b(.52, -.07, .19, .23, .03), .0175], earPads: [earPads, ...b(.46, -.07, .19, .23, .03), .0165],
  beanie: [dome(.035, .22), ...b(.42, .18, .49, .5, .28), .0215], beanieRim: [rim(.21, .046), ...b(.47, .13, .4, .55, .31), .018], beaniePom: [beaniePom, ...b(.11, .42, .64, .23, -.01), .016],
  wizardBrim: [wizardBrim, ...b(.53, .24, .42, .65, .41), .0165], wizardCone: [wizardCone, [-.26, .26, -.4], [.26, .92, .14], .0205], wizardBand: [hatBand(.24, .425), ...b(.28, .39, .52, .4, .16), .014],
  cowboyBrim: [cowboyBrim, ...b(.55, .33, .62, .59, .39), .0175], cowboyCrown: [cowboyCrown, ...b(.28, .3, .72, .4, .2), .02], cowboyBand: [hatBand(.236, .39), ...b(.27, .36, .48, .39, .15), .014],
  bunny: [bunny, ...b(.36, .3, .92, .18, -.05), .0165], bunnyIn: [bunnyIn, ...b(.34, .36, .85, .13, -.06), .0145], pandaEars: [pandaEars, ...b(.4, .27, .53, .19, -.01), .0165], thinBand: [thinBand, ...b(.43, .08, .45, .13, -.07), .0125],
  halo: [halo, ...b(.28, .54, .7, .36, .2), .0145],
  topknot: [topknot, ...b(.41, .2, .66, .47, .27), .0205], ponytail: [ponytail, [-.12, -.44, -.64], [.24, .58, -.12], .0205], hairCrown: [hairCrown, ...b(.3, .37, .57, .32, .0), .0118], browBand: [browBand, ...b(.42, .19, .4, .49, .3), .012], bandTails: [bandTails, [-.22, -.2, -.62], [.14, .26, -.43], .0115],
  horns: [horns, ...b(.38, .27, .72, .36, -.05), .0135], whiskers: [whiskers, ...b(.53, -.1, .1, -.82, .99), .0098], mane: [mane, ...b(.12, -.2, .56, .68, -.24), .017],
  leafHat: [leafHat, ...b(.52, .3, .56, .57, .45), .0145], leafStem: [leafStem, [-.03, .43, -.13], [.08, .65, -.03], .0115],
  duckHat: [duckHat, ...b(.17, .34, .74, .36, .08), .0165], duckBill: [duckBill, ...b(.06, .59, .65, .0, .13), .0095], duckEyes: [duckEyes, ...b(.07, .63, .69, .0, .07), .0075],
  strawBrim: [strawBrim, ...b(.55, .31, .4, .65, .45), .0155], strawTop: [strawTop, ...b(.28, .32, .6, .38, .18), .0185], strawBand: [hatBand(.254, .405), ...b(.29, .37, .5, .41, .17), .014],
  propeller: [propeller, ...b(.28, .41, .56, .16, -.04), .0105],
  hood: [hood, ...b(.53, -.34, .47, .5, .22), .0205],
  peony: [peony, [.06, .12, -.23], [.56, .57, .27], .0145], peonyLeaf: [peonyLeaf, [.04, .1, -.28], [.56, .56, .32], .0105],
  shades: [frameOf(lens.wayfarer, .015), ...lensBox, .0118], shadesLens: [eyeGlass(lens.wayfarer, .0085), ...lensBox, .0122],
  round: [frameOf(lens.round, .008), ...lensBox, .0105], roundLens: [eyeGlass(lens.round, .0085), ...lensBox, .0122],
  heart: [frameOf(lens.heart, .013), ...lensBox, .0112], heartLens: [eyeGlass(lens.heart, .0085), ...lensBox, .0122],
  star: [frameOf(lens.star, .013), ...lensBox, .0112], starLens: [eyeGlass(lens.star, .0085), ...lensBox, .0122],
  aviator: [frameOf(lens.aviator, .007), ...lensBox, .0098], aviatorLens: [eyeGlass(lens.aviator, .0085), ...lensBox, .0122],
  pixel: [pixel, [-.42, .14, .0], [.42, .36, .4], .0118],
  patch: [(x, y, z) => eyeGlass((u, v) => hypot(u, v) - .125, .014, .345)(max(x, .02), y, z), [.02, .1, .26], [.36, .4, .42], .0135], patchBand: [(x, y, z) => { const r = headTop(x, y, z, .02), y0 = .3 - .42 * (x - .19) * (x > .19 ? .5 : .16); return z > .1 ? min(stick(x, y, z, .19, .3, .345, -.3, .34, .16, .0125), stick(x, y, z, .29, .27, .33, .41, .2, .06, .0125)) : hypot(r, y - .23) - .0135; }, ...b(.44, .16, .4, .5, .37), .0112],
  jacket: [jacket, ...b(.52, .44, 1.22, .46, .47), .027], puffy: [puffy, ...b(.56, .44, 1.23, .5, .52), .026], slimSleeve: [slimSleeve, ...b(.17, -.46, .18), .0255], puffSleeve: [puffSleeve, ...b(.2, -.46, .2), .0255], cuff: [cuff, ...b(.14, -.47, -.36), .017],
  hoodDown: [hoodDown, ...b(.4, .82, 1.24, .5, .36), .0255], pocket: [pocket, ...b(.26, .52, .74, -.24, .48), .016], cords: [cords, ...b(.18, .89, 1.1, -.1, .48), .0098],
  longGown: [gown(.16, .1), ...b(.54, .1, 1.22, .52, .52), .0285], coat: [gown(.34, .07), ...b(.53, .28, 1.22, .5, .5), .0275], wideSleeve: [wideSleeve, ...b(.25, -.48, .2, .21, .21), .0235],
  collar: [collar, ...b(.27, 1.07, 1.2, .27, .27), .0135], sash: [sash, ...b(.44, .59, .74, .41, .41), .0175], sashEnds: [sashEnds, [-.02, .3, .32], [.26, .73, .47], .0128], beltPlate: [beltPlate, ...b(.44, .61, .72, .41, .41), .0128],
  scarfWrap: [scarfWrap, ...b(.36, 1.0, 1.21, .35, .35), .0195], scarfEnd: [scarfEnd, [.02, .66, .22], [.3, 1.1, .46], .0165], bowTie: [bowTie, ...b(.21, .96, 1.13, -.29, .41), .0118], tie: [tie, ...b(.12, .63, 1.09, -.2, .44), .0128],
  chainGold: [chainLine(.27, 15), ...b(.32, .8, 1.14, .02, .42), .0112], coin: [disc(.79, .075), ...b(.1, .7, .88, -.3, .44), .0125],
  jadeCord: [cordLine(.86, .16), ...b(.2, .83, 1.14, -.1, .41), .0098], jadeRing: [donut(.8, .07, .025), ...b(.09, .71, .89, -.3, .45), .0125],
  medalRibbon: [ribbonV(.82), ...b(.2, .78, 1.13, -.1, .41), .0105], medal: [disc(.75, .082, .036, .016), ...b(.1, .65, .85, -.3, .45), .0125],
  kerchief: [kerchief, ...b(.32, .78, 1.17, .37, .41), .0135], leiA: [lei(0), ...b(.38, .74, 1.2, .4, .43), .0128], leiB: [lei(1), ...b(.38, .74, 1.2, .4, .43), .0128], leiC: [lei(2), ...b(.38, .74, 1.2, .4, .43), .0128],
  lanyard: [cordLine(.79, .15), ...b(.2, .77, 1.14, -.1, .42), .0098], badge: [badge, ...b(.11, .66, .82, -.3, .44), .0115],
  cape: [cape, ...b(.57, .08, 1.15, .56, -.18), .0195], capeTie: [capeTie, ...b(.32, 1.02, 1.16, .31, .36), .0155],
  scabbard: [scabbard, ...b(.62, .4, 1.2, .48, -.37), .0145], scabbardGold: [scabbardGold, ...b(.68, .38, 1.4, .5, -.36), .0135], scabbardGrip: [scabbardGrip, [.2, 1.0, -.48], [.6, 1.32, -.38], .0128], tasselBack: [tasselBack, [.45, .8, -.48], [.75, 1.4, -.36], .0125], strap: [strap, ...b(.42, .68, 1.16, .44, .44), .0145],
  pack: [pack, ...b(.27, .46, 1.09, .74, -.34), .021], packTrim: [packTrim, ...b(.26, .67, 1.16, .74, -.42), .0118], packStraps: [packStraps, ...b(.27, .66, 1.16, .42, .44), .0155],
  angelWing: [angelWing, [-.1, -.5, -.2], [.82, .56, .1], .0195], flutterWing: [flutterWing, [-.06, -.52, -.04], [.76, .72, .04], .0135], dragonWing: [dragonWing, [-.05, -.4, -.04], [.9, .55, .04], .0135], dragonBones: [dragonBones, [-.06, -.4, -.05], [.92, .56, .05], .0135],
  jetTanks: [jetTanks, ...b(.26, .56, 1.17, .63, -.36), .0205], jetTrim: [jetTrim, ...b(.26, .51, 1.02, .63, -.36), .0135], jetFire: [jetFire, ...b(.21, .22, .6, .58, -.42), .0155],
  flagPole: [flagPole, ...b(.88, .76, 1.9, .55, -.36), .0118], flags: [flags, ...b(1.12, .8, 1.9, .54, -.46), .0125],
  guitar: [guitar, ...b(.56, .4, 1.1, .55, -.37), .0175], guitarNeck: [guitarNeck, ...b(.7, .5, 1.45, .55, -.39), .0115],
  turtle: [turtle, ...b(.38, .3, 1.18, .64, -.3), .0225], kite: [kite, ...b(1.05, .16, 1.46, .49, -.43), .0128],
  blade: [blade, ...b(.06, .11, 1.07, .025, .025), .0118], hilt: [stickUp(-.11, .1, .023), ...b(.04, -.15, .14), .0125], hiltGold: [hiltGold, ...b(.12, -.19, .17, .05, .05), .0118], swordTassel: [swordTassel, [-.1, -.47, -.05], [.03, -.13, .05], .0125],
  fanFace: [fanFace, ...b(.46, .04, .48, .04, .04), .0098], fanRibs: [fanRibs, ...b(.46, -.09, .48, .03, .03), .0098],
  lanternPole: [lanternPole, [-.04, -.18, -.03], [.34, .54, .03], .0112], lantern: [lantern, [.1, .03, -.2], [.5, .37, .2], .0165], lanternGold: [lanternGold, [.21, -.18, -.09], [.39, .39, .09], .0118],
  cup: [cup, ...b(.13, -.22, .3), .0158], cupLid: [cupLid, ...b(.14, .26, .39), .0135], straw: [straw, [-.03, .22, -.03], [.09, .59, .05], .0125],
  micHead: [micHead, ...b(.09, .18, .36), .014], micBody: [micBody, ...b(.09, -.25, .26), .0135],
  berries: [berries, ...b(.08, .08, .66), .0148], berryStick: [stickUp(-.16, .7, .0125), ...b(.03, -.19, .73), .0108],
  envelope: [envelopeUp(envelope), [-.14, .1, -.03], [.14, .54, .03], .0135], envelopeGold: [envelopeUp(envelopeGold), [-.14, .26, -.03], [.14, .54, .03], .0092],
  trophyCup: [trophyCup, ...b(.25, -.2, .48, .18, .18), .0142], trophyBase: [trophyBase, ...b(.13, -.3, -.17), .0145],
  umbrellaTop: [umbrellaTop, ...b(.64, 1.32, 1.74), .0178], umbrellaPole: [umbrellaPole, ...b(.05, -.2, 1.78), .0125],
  balloon: [balloon, ...b(.23, 1.1, 1.66), .0205], balloonString: [stickUp(-.1, 1.15, .0065), ...b(.02, -.13, 1.18), .0085],
  pennant: [pennant, [-.02, .24, -.04], [.53, .6, .04], .0112], pennantPole: [stickUp(-.16, .62, .0165), ...b(.04, -.2, .66), .0125],
  brush: [brush, ...b(.05, -.25, .46), .0125], brushTip: [brushTip, ...b(.06, .38, .63), .0128],
  wandStar: [wandStar, [-.18, .24, -.05], [.18, .6, .05], .0135], wandStick: [stickUp(-.16, .32, .0155), ...b(.04, -.2, .36), .0118],
  foam: [foam, [-.18, -.08, -.1], [.25, .76, .1], .0165],
  bouquetWrap: [bouquetWrap, ...b(.21, -.27, .41), .0155], bouquetStems: [bouquetStems, ...b(.27, -.31, .49), .0122], bouquetTie: [bouquetTie, ...b(.12, -.03, .17, .08, .12), .0112], rosesA: [roses(0), ...b(.21, .34, .56), .0122], rosesB: [roses(1), ...b(.21, .34, .56), .0122],
  chopsticks: [chopsticks, ...b(.07, -.19, .45, .03, .03), .0095], dumpling: [dumpling, ...b(.17, .38, .6, .11, .11), .0135],
  basketball: [lacrosse, ...b(.2, -.02, .39), .021], bookBoard: [bookBoard, ...b(.3, 0, .42, .2, .1), .0108], bookPages: [bookPages, ...b(.28, .02, .4, .2, .09), .0118],
  idolHair: [idolHair, ...b(.48, -.08, .64, .52, .32), .0185], twinHair: [twinHair, ...b(.76, -.46, .5, .52, .3), .0215], bunHair: [bunHair, ...b(.47, -.1, .6, .52, .3), .0195],
  hairBow: [hairBow, [-.06, .24, -.08], [.5, .68, .12], .0125], twinBows: [twinBows, ...b(.58, .22, .5, .12, .02), .0095], bunRibbons: [bunRibbons, ...b(.4, .24, .43, .26, .06), .0088], sweatband: [sweatband, ...b(.42, .2, .42, .49, .28), .0135], tiara: [tiara, ...b(.3, .32, .62, .18, .2), .0098],
  catEars: [catEars, ...b(.42, .36, .66, .16, -.04), .0105], catLights: [catLights, ...b(.54, -.03, .66, .19, .0), .0085], topBrim: [topBrim, ...b(.42, .32, .42, .52, .32), .0145], topCrown: [topCrown, ...b(.28, .35, .82, .38, .18), .0195], topBand: [hatBand(.252, .415), ...b(.29, .38, .5, .41, .17), .014],
  visor: [visor, ...b(.45, .16, .35, 0, .43), .0115], visorArms: [visorArms, ...b(.47, .12, .3, .18, .1), .0125], lashes: [lashes, ...b(.38, .27, .45, -.24, .3), .0068],
  shorts: [shorts, ...b(.46, .23, .67, .4, .42), .0235], bodice: [bodice, ...b(.47, .6, 1.22, .43, .43), .026], tutu: [tutu, ...b(.78, .46, .76), .0155], waistBand: [waistBand, ...b(.46, .7, .78), .0165],
  shortSleeve: [shortSleeve, ...b(.2, -.23, .18), .0235], puffShort: [puffShort, ...b(.21, -.22, .17), .0215], epaulettes: [epaulettes, ...b(.21, -.01, .18, .18, .18), .0112],
  ballGown: [dressed(flare(.05, .36, 10, .022, .62)), ...b(.82, .03, 1.22), .031], partyDress: [dressed(flare(.33, .27, 12, .035)), ...b(.75, .3, 1.22, .72, .72), .0275], pleats: [dressed(flare(.42, .2, 18, .022)), ...b(.67, .39, 1.22, .65, .65), .0235], slimGown: [dressed(flare(.2, .03, 6, .004)), ...b(.5, .17, 1.22, .48, .48), .0275],
  sailorCollar: [sailorCollar, ...b(.36, .78, 1.2, .42, .42), .0125], pearls: [pearls, ...b(.35, .98, 1.16, .35, .4), .0095], royalFur: [royalFur, ...b(.42, .94, 1.2, .42, .42), .0195], backBow: [backBow, ...b(.38, .4, .88, .58, -.38), .0165],
  surfboard: [surfboard, ...b(.5, 0, 1.84, .56, -.4), .0195], surfFin: [surfFin, [-.35, .06, -.68], [-.1, .38, -.48], .0125], swimRing: [swimRing, ...b(.66, .49, .75), .0235], swimHead: [swimHead, ...b(.12, .62, 1.07, -.48, .76), .0165], swimBill: [swimBill, ...b(.06, .9, .96, -.69, .82), .0095], swimEyes: [swimEyes, ...b(.07, .96, 1.01, -.69, .74), .0072],
  onesie: [onesie, ...b(.48, .13, 1.23, .44, .45), .0275], onesieTail: [onesieTail, ...b(.1, .32, .52, .5, -.3), .0165], pandaTop: [pandaTop, ...b(.45, .28, .56, .22, .06), .0165],
  laser: [laser, ...b(.04, .13, 1.02), .0115], laserHilt: [laserHilt, ...b(.06, -.27, .2), .0118], glowBall: [glowBall, ...b(.16, .21, .53), .0165], glowStar: [glowStar, ...b(.17, .2, .54), .0118], glowHandle: [glowHandle, ...b(.1, -.25, .27), .0135],
  coconut: [coconut, ...b(.19, -.02, .29), .0175], coconutIn: [coconutIn, ...b(.13, .25, .29), .0125], drinkStraw: [drinkStraw, [0, .17, -.03], [.2, .52, .06], .0098], drinkParasol: [drinkParasol, [-.24, .18, -.14], [.14, .54, .14], .0098],
  racketRim: [racketRim, ...b(.2, .11, .8, .03, .03), .0112], racketNet: [racketNet, ...b(.17, .35, .77, .01, .01), .0085], racketGrip: [racketGrip, ...b(.04, -.26, .2), .0118],
  cash: [cash, ...b(.46, .06, .53, .035, .035), .0098], scepterGold: [scepterGold, ...b(.14, -.37, .85), .0112], scepterGem: [scepterGem, ...b(.1, .49, .69), .0135],
  lolly: [lolly, ...b(.18, .22, .58, .05, .05), .0135], lollyStick: [stickUp(-.22, .26, .0145), ...b(.03, -.25, .29), .0108], lollyBow: [lollyBow, ...b(.09, .1, .26, .02, .05), .0078],
  bagBody: [bagBody, ...b(.23, -.56, -.25, .09, .09), .0155], bagStrap: [bagStrap, ...b(.16, -.32, .1, .03, .03), .0112], bagLock: [bagLock, ...b(.14, -.44, -.24, .03, .1), .0095],
  bambooStalk: [bambooStalk, ...b(.05, -.3, .6), .0125], bambooLeaves: [bambooLeaves, ...b(.32, .14, .9, .03, .03), .0085], iceCone: [iceCone, ...b(.1, -.23, .3), .0145], scoopA: [scoops(0), ...b(.14, .16, .42), .0145], scoopB: [scoops(1), ...b(.11, .35, .6), .0135],
  lasso: [lasso, [-.23, -.43, -.05], [.23, .6, .06], .0112], plainBrim: [plainBrim, ...b(.51, .38, .44, .61, .41), .0145], plainCrown: [plainCrown, ...b(.25, .36, .55, .35, .15), .0165], plainBand: [hatBand(.255, .405), ...b(.29, .37, .5, .41, .17), .014],
  basket: [basket, ...b(.21, 0, .38), .0115], apples: [apples, ...b(.17, .11, .27), .0135],
  hardShell: [hardShell, ...b(.34, .36, .59, .46, .26), .0195], hardBrim: [hardBrim, ...b(.4, .31, .41, .5, .36), .0145], hardRidge: [hardRidge, ...b(.15, .39, .61, .48, .28), .0125],
  pilotTop: [pilotTop, ...b(.36, .36, .64, .42, .26), .0185], pilotBill: [pilotBill, ...b(.29, .27, .43, -.08, .3), .0125], pilotGold: [pilotGold, ...b(.26, .38, .53, .1, .2), .0088],
  nurseCap: [nurseCap, ...b(.26, .33, .54, .08, .16), .0128], nurseCross: [nurseCross, ...b(.06, .38, .51, -.1, .15), .0085], beret: [beret, ...b(.44, .28, .62, .47, .27), .0195], beretStem: [beretStem, [.02, .47, -.13], [.1, .6, -.07], .0095],
  wildHair: [wildHair, ...b(.63, -.15, .62, .56, .32), .0215], judgeWig: [judgeWig, ...b(.53, -.25, .52, .52, .32), .0195], goggles: [goggles, ...b(.47, .1, .39, .5, .44), .0135], gogglesLens: [eyeGlass(goggleShape, .0085), ...lensBox, .0122],
  tubes: [tubes, ...b(.27, .74, 1.15, .26, .42), .0118], chestPiece: [disc(.735, .058, .045, .02), ...b(.07, .66, .81, -.3, .45), .0115], jabot: [jabot, ...b(.14, .77, 1.11, -.2, .45), .0115],
  laptopBase: [laptopBase, ...b(.22, .01, .045, .15, .15), .0125], laptopLid: [laptopLid, ...b(.22, .02, .34, .24, -.11), .0128], laptopScreen: [laptopScreen, ...b(.2, .03, .33, .23, -.1), .0125],
  cameraBody: [cameraBody, ...b(.185, .01, .285, .07, .07), .0135], cameraLens: [cameraLens, ...b(.095, .03, .22, -.04, .18), .0115], cameraTrim: [cameraTrim, ...b(.18, .03, .26, .03, .19), .0088],
  flask: [flask, ...b(.16, 0, .39), .0125], potion: [potion, ...b(.145, .01, .61), .0118], wrench: [wrench, ...b(.12, -.35, .62, .025, .025), .0112],
  gavelHead: [gavelHead, ...b(.22, .35, .57, .1, .1), .0135], gavelBands: [gavelBands, ...b(.13, .35, .57, .1, .1), .0098], gavelGrip: [stickUp(-.26, .4, .0225), ...b(.04, -.3, .44), .0118],
  planeBody: [planeBody, [-.24, .37, -.07], [.33, .52, .07], .0128], planeWings: [planeWings, [-.32, .36, -.31], [.16, .63, .31], .0108], planeGlass: [planeGlass, [-.11, .42, -.07], [.31, .5, .07], .0082], planePole: [stickUp(-.18, .42, .0155), ...b(.03, -.21, .44), .0112],
  clipBoard: [clipBoard, ...b(.175, .1, .56, .015, .015), .0115], clipPaper: [clipPaper, ...b(.15, .12, .51, .022, .022), .0115], clipMetal: [clipMetal, ...b(.07, .5, .6, .03, .03), .0085],
  plansRoll: [plansRoll, ...b(.05, -.31, .61), .0125], plansSheet: [plansSheet, [0, .13, -.04], [.4, .57, .04], .0118],
  palette: [palette, ...b(.26, .02, .53, .015, .015), .0112], paletteBrush: [paletteBrush, [-.06, 0, -.05], [.22, .64, -.02], .0095], paletteTip: [paletteTip, [.17, .6, -.06], [.25, .71, -.01], .0085], vinyl: [vinyl, ...b(.25, .08, .58, .01, .01), .0112],
  caseBody: [caseBody, ...b(.23, -.52, -.22, .065, .065), .0145], caseTrim: [caseTrim, ...b(.25, -.34, -.26, .1, .1), .0105], kitCross: [kitCross, ...b(.09, -.47, -.29, .096, .096), .0098],
  flowerStem: [flowerStem, ...b(.19, -.32, .58, .04, .02), .0105], sunPetals: [sunPetals, ...b(.23, .19, .65, .04, .02), .0095], sunHeart: [sunHeart, ...b(.1, .32, .52, .04, .05), .0118],
};

// A little room around every piece, so none is cut off at its box.
for (const piece of Object.values(wear)) {
  piece[1] = piece[1].map((v) => v - 3 * piece[3]);
  piece[2] = piece[2].map((v) => v + 3 * piece[3]);
}

/* What each piece is made of: see the wardrobe shader in gator-paint.js. */
const cloth = 20, metal = 21, lensed = 22, bamboo = 23, glossy = 24, glow = 25, knit = 26, wood = 27, fur = 28;
const hoodieCloth = 30, wuxia = 31, tang = 32, varsity = 33, labCoat = 34, stole = 35, suit = 36, dragonRobe = 38, tracksuit = 39, hanfu = 40, plain = 41, sleeved = 50, sideStripe = 53;
const fanPaint = 60, umbrellaPaint = 61, tigerPaint = 62, stripes = 63, stars = 64, butterfly = 65, scutesPaint = 66, panels = 67, ball3 = 68, milkTea = 69, kitePaint = 70, pennantPaint = 71, flagPaint = 72, cardPaint = 73, foamPaint = 82, bookPaint = 83;
const neon = 29, glitter = 37, techPaint = 42, stagePaint = 43, tropical = 44, jersey = 45, goldTrim = 46, brocade = 48, berryPaint = 49, tulle = 47, sailorPaint = 54, qipaoPaint = 55, techSleeve = 56, sidePaint = 57, hairPaint = 58, cashPaint = 74, netPaint = 75, swirl = 76, quilt = 77, royalPaint = 78, ermine = 79, surfPaint = 80, ringPaint = 81, pandaPaint = 84, waffle = 85;

const uniform = 86, goldRings = 87, hiVis = 88, scrubPaint = 89, tweed = 90, elbowPatch = 91, overalls = 92, plaid = 93, apron = 94, breton = 95, pocketVest = 96, record = 97, screen = 98, notes = 100, plans = 101, paints = 102, ranchVest = 103, suspenders = 104;

const gold = "#f2b52b", ink = "#16181f", snow = "#fbfaf5", red = "#d3222a", jade = "#2fa876", navy = "#12306e", orange = "#fa4616", blue = "#0b4fc4", pink = "#ff8fb8", leaf = "#3f9b45", sky = "#a4d4f4", brown = "#7a4a26";

/* The rail. Each item: name, colour choices as [main, second], and layers as [mesh, where it sits, finish, colour].
   A layer colour of 0 or 1 takes the visitor's main or second colour. */
export const slots = [
  ["skin", ["Scales", "肤色"]], ["face", ["Face paint", "面妆"]], ["hat", ["Headwear", "头饰"]], ["eyes", ["Glasses", "眼镜"]], ["top", ["Clothes", "服装"]],
  ["neck", ["Neck", "颈饰"]], ["back", ["Back", "背饰"]], ["hand", ["In hand", "手持"]], ["scene", ["Backdrop", "布景"]],
];
const jacketOf = (finish, sleeve, ...more) => [["jacket", "body", finish, 0], ["slimSleeve", "arms", sleeve, 0], ...more];
const robeOf = (finish, ...more) => [["longGown", "body", finish, 0], ["wideSleeve", "arms", sleeved, 0], ...more];
const glasses = (name, frame, finish = glossy) => [[name, "head", finish, 0], [name + "Lens", "head", lensed, 1]];

export const wardrobe = {
  // Scales: [name, main, darker top, belly]
  skin: {
    classic: { name: ["Gator green", "经典绿"], tones: ["#529339", "#347524", "#f9e4b7"] },
    jade: { name: ["Jade", "翡翠"], tones: ["#39a58c", "#1f7a68", "#e9f6df"] },
    gatorblue: { name: ["UF blue", "佛大蓝"], tones: ["#2b62c9", "#17408f", "#ffd9b8"] },
    gatororange: { name: ["UF orange", "佛大橙"], tones: ["#f2692a", "#c74a13", "#fff0d8"] },
    sakura: { name: ["Sakura pink", "樱花粉"], tones: ["#f29bb8", "#d9718f", "#fff3ea"] },
    gold: { name: ["Lucky gold", "锦鲤金"], tones: ["#e9ae2f", "#c4801a", "#fff4cf"] },
    crimson: { name: ["Crimson", "朱砂红"], tones: ["#cf3a33", "#962022", "#ffe2bd"] },
    grape: { name: ["Grape", "葡萄紫"], tones: ["#8a62c4", "#643f9c", "#f4e6fb"] },
    snow: { name: ["Snow", "雪白"], tones: ["#dbe3e6", "#aebfc8", "#fff8ea"] },
    midnight: { name: ["Midnight", "玄墨"], tones: ["#3d4354", "#252a38", "#d9d3c4"] },
    cocoa: { name: ["Milk tea", "奶茶"], tones: ["#b98a5e", "#8f6540", "#fdf0dc"] },
    mint: { name: ["Mint", "薄荷"], tones: ["#8ad3b2", "#5fb393", "#fbfff0"] },
  },
  face: {
    none: { name: ["None", "无"] },
    blush: { name: ["Hearts", "爱心"], paint: 1 },
    gameday: { name: ["Game day", "比赛日"], paint: 2 },
    opera: { name: ["Opera mask", "京剧脸谱"], paint: 3 },
    bridal: { name: ["Flower mark", "花钿"], paint: 4 },
    hero: { name: ["Hero mask", "蒙面侠"], paint: 5 },
    kitty: { name: ["Whiskers", "小花猫"], paint: 6 },
    panda: { name: ["Panda eyes", "熊猫眼"], paint: 7 },
  },
  hat: {
    none: { name: ["None", "无"] },
    crown: { name: ["Crown", "王冠"], colours: [[gold, red], ["#dfe5ee", blue], ["#e9a08d", jade]], layers: [["crown", "head", metal, 0], ["gems", "head", glossy, 1]] },
    bamboo: { name: ["Bamboo hat", "斗笠"], colours: [["#d9b36c", red], ["#8b6a3c", ink], ["#3a3d45", red]], tall: 1, layers: [["coneHat", "head", bamboo, 0], ["hatCord", "head", cloth, 1]] },
    topknot: { name: ["Swordsman topknot", "侠客发冠"], colours: [[red, gold], [blue, "#dfe5ee"], [snow, jade], [ink, gold]], layers: [["topknot", "head", fur, "#17151a"], ["ponytail", "head", fur, "#17151a"], ["hairCrown", "head", metal, 1], ["browBand", "head", cloth, 0], ["bandTails", "head", cloth, 0]] },
    emperor: { name: ["Emperor’s crown", "冕旒"], colours: [["#1b1a20", gold], [red, gold]], layers: [["board", "head", cloth, 0], ["emperorCap", "head", metal, 1], ["beads", "head", glossy, 1]] },
    grad: { name: ["Graduation cap", "学士帽"], colours: [["#1a1b22", gold], [navy, orange], [orange, blue]], layers: [["gradBoard", "head", cloth, 0], ["gradCap", "head", cloth, 0], ["tassel", "head", cloth, 1]] },
    cap: { name: ["Backwards cap", "反戴棒球帽"], colours: [[blue, orange], [orange, blue], [ink, snow], [red, gold], [pink, snow], [snow, navy]], layers: [["dome", "head", panels, 0], ["capBill", "head", cloth, 1], ["capButton", "head", cloth, 1]] },
    beanie: { name: ["Beanie", "毛线帽"], colours: [[orange, snow], [navy, orange], [jade, snow], ["#f3d9a4", brown], ["#8a62c4", pink]], layers: [["beanie", "head", knit, 0], ["beanieRim", "head", knit, 1], ["beaniePom", "head", fur, 1]] },
    hood: { name: ["Hood up", "兜帽"], colours: [["#8d99a8", snow], [navy, orange], [orange, blue], [ink, snow], [pink, snow], ["#8fc7a5", snow], [sky, snow]], layers: [["hood", "head", cloth, 0]] },
    tiger: { name: ["Tiger hat", "虎头帽"], colours: [["#f59a1b", snow], [red, gold]], layers: [["dome", "head", tigerPaint, 0], ["tigerEars", "head", cloth, 0], ["fluffRim", "head", fur, 1], ["tigerPoms", "head", fur, red]] },
    dragon: { name: ["Dragon horns", "龙角"], colours: [[gold, red], ["#dfe5ee", blue], ["#3fb8a0", orange]], layers: [["horns", "head", metal, 0], ["whiskers", "head", metal, 0], ["mane", "head", fur, 1]] },
    party: { name: ["Party hat", "派对帽"], colours: [[orange, blue], [pink, gold], [jade, snow]], tall: 1, layers: [["partyHat", "head", stripes, 0], ["partyPom", "head", fur, 1]] },
    wizard: { name: ["Wizard hat", "巫师帽"], colours: [["#3b2a7a", gold], [ink, orange], ["#1f6f64", gold]], tall: 1, layers: [["wizardBrim", "head", cloth, 0], ["wizardCone", "head", stars, 0], ["wizardBand", "head", cloth, 1]] },
    cowboy: { name: ["Cowboy hat", "牛仔帽"], colours: [[brown, gold], ["#d8b98a", brown], [ink, red], [pink, snow]], layers: [["cowboyBrim", "head", cloth, 0], ["cowboyCrown", "head", cloth, 0], ["cowboyBand", "head", cloth, 1]] },
    plainhat: { name: ["Amish hat", "阿米什宽檐帽"], colours: [["#e3c587", ink], [ink, "#3a3d48"]], layers: [["plainBrim", "head", cloth, 0], ["plainCrown", "head", cloth, 0], ["plainBand", "head", cloth, 1]] },
    straw: { name: ["Straw hat", "草帽"], colours: [["#ecca7c", red], ["#ecca7c", navy], ["#ecca7c", leaf]], layers: [["strawBrim", "head", bamboo, 0], ["strawTop", "head", bamboo, 0], ["strawBand", "head", cloth, 1]] },
    chef: { name: ["Chef’s hat", "厨师帽"], colours: [[snow, "#ece8dd"], ["#ffd7e2", snow]], tall: 1, layers: [["chefTop", "head", cloth, 0], ["chefBand", "head", cloth, 1]] },
    santa: { name: ["Holiday hat", "圣诞帽"], colours: [[red, snow], [leaf, snow], [blue, snow]], layers: [["santa", "head", cloth, 0], ["fluffRim", "head", fur, 1], ["santaPom", "head", fur, 1]] },
    flowers: { name: ["Flower crown", "花环"], colours: [[pink, "#fff0b8"], [red, gold], [snow, "#b69be8"]], layers: [["vine", "head", cloth, leaf], ["blossomA", "head", cloth, 0], ["blossomB", "head", cloth, 1], ["blossomC", "head", cloth, 0], ["blossomHearts", "head", cloth, gold]] },
    peony: { name: ["Peony", "牡丹"], colours: [["#e8315f", leaf], ["#ffb7cf", leaf], ["#ffd34f", leaf], [snow, leaf]], layers: [["peony", "head", cloth, 0], ["peonyLeaf", "head", cloth, 1]] },
    headphones: { name: ["Headphones", "耳机"], colours: [[ink, orange], [snow, pink], [orange, blue], ["#8a62c4", "#2fe0c8"]], layers: [["headband", "head", glossy, 0], ["earCups", "head", glossy, 1], ["earPads", "head", cloth, 0]] },
    bunny: { name: ["Bunny ears", "兔耳"], colours: [[snow, pink], ["#8b8f99", pink], ["#f7c9d8", "#ffffff"]], tall: 1, layers: [["thinBand", "head", glossy, 1], ["bunny", "head", fur, 0], ["bunnyIn", "head", cloth, 1]] },
    tiara: { name: ["Tiara", "公主冠"], colours: [["#c9d2e2", pink], [gold, snow], ["#f0b8a4", snow]], layers: [["tiara", "head", metal, 0]] },
    hairbow: { name: ["Ribbon bow", "蝴蝶结"], colours: [[pink, pink], [red, red], [snow, snow], [ink, ink], ["#b69be8", "#b69be8"]], layers: [["hairBow", "head", cloth, 0]] },
    twintails: { name: ["Twin tails", "双马尾"], colours: [["#f7d774", pink], ["#3a2530", red], ["#ff9fc4", snow], ["#9fd6ff", "#b69be8"], ["#c79bf0", gold]], layers: [["twinHair", "head", hairPaint, 0], ["twinBows", "head", cloth, 1]] },
    buns: { name: ["Double buns", "丸子头"], colours: [["#2a1d22", red], ["#7a4a2c", pink], ["#ff9fc4", snow]], layers: [["bunHair", "head", hairPaint, 0], ["bunRibbons", "head", cloth, 1]] },
    idolhair: { name: ["Idol hair", "爱豆发型"], colours: [["#c9b6ea", snow], ["#f3dc9a", snow], ["#23202a", snow], ["#ff8fb8", snow], ["#7cc7f2", snow]], layers: [["idolHair", "head", hairPaint, 0]] },
    neonears: { name: ["Neon cat headset", "霓虹猫耳机"], colours: [[ink, "#27e6ff"], [ink, "#ff3fb4"], [snow, "#9d6bff"]], layers: [["headband", "head", glossy, 0], ["earCups", "head", glossy, 0], ["earPads", "head", cloth, 0], ["catEars", "head", glossy, 0], ["catLights", "head", neon, 1]] },
    tophat: { name: ["Top hat", "高礼帽"], colours: [[ink, gold], [snow, ink], ["#1f6b3a", gold]], tall: 1, layers: [["topBrim", "head", cloth, 0], ["topCrown", "head", cloth, 0], ["topBand", "head", cloth, 1]] },
    sweatband: { name: ["Sweatband", "运动发带"], colours: [[orange, snow], [snow, red], [blue, snow]], layers: [["sweatband", "head", knit, 0]] },
    hardhat: { name: ["Hard hat", "安全帽"], colours: [["#ffc21a", "#ffc21a"], ["#ffffff", "#ffffff"], [orange, orange], [blue, blue]], layers: [["hardShell", "head", glossy, 0], ["hardBrim", "head", glossy, 0], ["hardRidge", "head", glossy, 1]] },
    pilotcap: { name: ["Pilot cap", "机长帽"], colours: [["#1b2747", gold], ["#ffffff", gold], [ink, "#dfe5ee"]], layers: [["pilotTop", "head", cloth, 0], ["pilotBill", "head", glossy, ink], ["pilotGold", "head", metal, 1]] },
    nursecap: { name: ["Nurse cap", "护士帽"], colours: [["#ffffff", red], ["#ffd9e4", "#d9577d"]], layers: [["nurseCap", "head", cloth, 0], ["nurseCross", "head", glossy, 1]] },
    scrubcap: { name: ["Surgical cap", "手术帽"], colours: [["#3fa7a0", "#2c7f7a"], ["#5b8fd6", "#3a69ad"], [pink, "#d9577d"]], layers: [["dome", "head", cloth, 0], ["browBand", "head", cloth, 1], ["bandTails", "head", cloth, 1]] },
    beret: { name: ["Beret", "贝雷帽"], colours: [["#b3262e", "#b3262e"], [ink, ink], ["#d9a94e", "#d9a94e"], ["#2f6a62", "#2f6a62"]], layers: [["beret", "head", fur, 0], ["beretStem", "head", cloth, 1]] },
    wildhair: { name: ["Genius hair", "爱因斯坦头"], colours: [["#eceae4", snow], ["#6b4a34", snow], ["#e08a3c", snow]], layers: [["wildHair", "head", fur, 0]] },
    judgewig: { name: ["Judge’s wig", "法官假发"], colours: [["#f1ecdf", snow], ["#c9ccd4", snow]], layers: [["judgeWig", "head", hairPaint, 0]] },
    pandahood: { name: ["Panda hood", "熊猫连帽"], colours: [["#f8f7f2", "#1a1b21"], ["#f6dfc0", "#6b3f22"], ["#ffdbe6", "#d9577d"]], layers: [["hood", "head", fur, 0], ["pandaTop", "head", fur, 1]] },
    panda: { name: ["Panda ears", "熊猫耳"], colours: [["#17181d", "#17181d"], [brown, brown]], layers: [["thinBand", "head", glossy, 1], ["pandaEars", "head", fur, 0]] },
    lotus: { name: ["Lotus leaf", "荷叶"], colours: [["#4aa552", "#79b84a"], ["#8fbf4d", "#6c9a3a"]], layers: [["leafHat", "head", cloth, 0], ["leafStem", "head", cloth, 1]] },
    duck: { name: ["Rubber duck", "头顶小鸭"], colours: [["#ffd12e", orange], [snow, orange], [pink, orange]], layers: [["duckHat", "head", glossy, 0], ["duckBill", "head", glossy, 1], ["duckEyes", "head", glossy, ink]] },
    propeller: { name: ["Propeller cap", "竹蜻蜓"], colours: [[red, gold], [blue, orange], [jade, pink]], layers: [["dome", "head", panels, 0], ["propeller", "propeller", glossy, 1]] },
    halo: { name: ["Halo", "光环"], colours: [["#ffe07a", gold], ["#9fe8ff", blue]], layers: [["halo", "head", glow, 0]] },
  },
  eyes: {
    none: { name: ["None", "无"] },
    shades: { name: ["Sunglasses", "墨镜"], colours: [[ink, "#20242e"], [snow, "#33405c"], [red, "#5a1a20"], [orange, blue]], layers: glasses("shades") },
    aviator: { name: ["Aviators", "飞行员墨镜"], colours: [[gold, "#4a3c22"], ["#dfe5ee", "#2d4a6b"], ["#e9a08d", "#a05a7a"]], layers: glasses("aviator", 0, metal) },
    round: { name: ["Round glasses", "圆框眼镜"], colours: [[gold, "#e8f4ff"], [ink, "#e8f4ff"], [red, "#ffe9d8"]], layers: glasses("round", 0, metal) },
    heart: { name: ["Heart glasses", "爱心眼镜"], colours: [["#f0386b", "#c4164a"], [snow, "#ff9ec0"], [gold, red]], layers: glasses("heart") },
    star: { name: ["Star glasses", "星星眼镜"], colours: [[gold, "#e07c1a"], [blue, "#f05a1e"], ["#b69be8", "#5a3aa8"]], layers: glasses("star") },
    pixel: { name: ["Pixel shades", "像素墨镜"], colours: [[ink, ink], [orange, ink], ["#36e0c0", ink]], layers: [["pixel", "head", glossy, 0]] },
    visor: { name: ["Neon visor", "霓虹目镜"], colours: [["#27e6ff", "#ff3fb4"], ["#ff3fb4", "#ffe14d"], ["#7dff6b", "#27e6ff"]], layers: [["visor", "head", neon, 0], ["visorArms", "head", glossy, ink]] },
    goggles: { name: ["Safety goggles", "护目镜"], colours: [["#2f3a4c", "#bfe6f5"], [orange, "#dff0ff"], ["#7dc8a0", "#eaffef"]], layers: [["goggles", "head", glossy, 0], ["gogglesLens", "head", lensed, 1]] },
    lashes: { name: ["Long lashes", "长睫毛"], layers: [["lashes", "head", glossy, ink]] },
    patch: { name: ["Eye patch", "眼罩"], colours: [[ink, ink], [red, ink]], layers: [["patch", "head", cloth, 0], ["patchBand", "head", cloth, 1]] },
  },
  top: {
    tee: { name: ["UFCSA tee", "学联 T 恤"], colours: [["#f8f8f8", "#122a63"], ["#fff1dc", "#c63c09"], ["#dcecff", blue], ["#ffe3ec", "#b02a5b"], ["#e2f5e4", "#1f6b3a"]], tee: 1 },
    hoodie: { name: ["Hoodie", "连帽卫衣"], colours: [["#8d99a8", snow], [navy, orange], [orange, snow], [ink, snow], [pink, snow], ["#8fc7a5", snow], ["#8a62c4", "#ffe07a"], ["#f1e2c4", brown], [sky, snow]], layers: jacketOf(hoodieCloth, sleeved + 2, ["hoodDown", "body", cloth, 0], ["pocket", "body", cloth, 0], ["cords", "body", cloth, 1], ["cuff", "arms", knit, 0]) },
    wuxia: { name: ["Swordsman robe", "侠客劲装"], colours: [["#f4f1e8", "#2b4a72"], ["#20232c", red], ["#24519c", "#e8ecf4"], ["#a51f2b", "#1b1a20"], ["#2f7a62", "#efe6cb"]], wide: 1, layers: robeOf(wuxia, ["sash", "body", cloth, 1], ["sashEnds", "body", cloth, 1]) },
    tang: { name: ["Tang jacket", "唐装"], colours: [[red, gold], [navy, "#e9c46a"], ["#1d5e4a", gold], ["#2a2530", red], ["#f2dfb5", red]], layers: jacketOf(tang, sleeved, ["collar", "body", cloth, 1], ["cuff", "arms", cloth, snow]) },
    hanfu: { name: ["Hanfu", "汉服"], colours: [["#f7b9c8", "#d9577d"], ["#bfe0ef", "#3d7fb0"], ["#cfe8c9", "#4b9460"], ["#f6e3a8", "#c4552b"]], wide: 1, layers: robeOf(hanfu, ["sashEnds", "body", cloth, 1]) },
    emperor: { name: ["Dragon robe", "龙袍"], colours: [["#f3b81f", red], ["#b01f2a", gold], ["#20232c", gold]], wide: 1, layers: robeOf(dragonRobe, ["sash", "body", cloth, 1], ["beltPlate", "body", metal, gold]) },
    varsity: { name: ["Varsity jacket", "棒球外套"], colours: [[navy, "#f3ead4"], [orange, snow], ["#1f6b3a", "#f3ead4"], ["#8e1f2b", "#f3ead4"], [ink, gold]], layers: jacketOf(varsity, sleeved + 1, ["collar", "body", knit, 0], ["cuff", "arms", knit, 0]) },
    suit: { name: ["Suit", "西装"], colours: [["#1d2230", red], ["#23407a", orange], ["#7b7f8c", navy], ["#f2ead9", "#8e1f2b"]], layers: jacketOf(suit, sleeved + 2, ["cuff", "arms", cloth, snow]) },
    labcoat: { name: ["Lab coat", "实验服"], colours: [["#f7f9fb", "#7fb2d9"], ["#dfeefa", navy]], wide: .6, layers: [["coat", "body", labCoat, 0], ["slimSleeve", "arms", plain, 0]] },
    gown: { name: ["Graduation gown", "学士服"], colours: [["#1a1b22", orange], [navy, orange], [blue, gold]], wide: 1, layers: [["longGown", "body", stole, 0], ["wideSleeve", "arms", sleeved, 0]] },
    puffer: { name: ["Puffer jacket", "羽绒服"], colours: [[orange, ink], ["#2fb5c9", navy], [gold, ink], [red, snow], ["#c8ccd6", navy]], wide: .4, layers: [["puffy", "body", glossy, 0], ["puffSleeve", "arms", glossy, 0], ["cuff", "arms", knit, 1], ["collar", "body", glossy, 0]] },
    kungfu: { name: ["Kung fu tracksuit", "功夫服"], colours: [["#f7c81e", ink], [red, snow], [navy, orange], [snow, red]], layers: jacketOf(tracksuit, sideStripe, ["collar", "body", cloth, 0]) },
    cyber: { name: ["Techwear jacket", "机能外套"], colours: [["#171a26", "#27e6ff"], ["#171a26", "#ff3fb4"], ["#e8ecf5", "#8b5cff"], ["#2a1650", "#7dff6b"]], wide: .3, layers: [["jacket", "body", techPaint, 0], ["slimSleeve", "arms", techSleeve, 0], ["shorts", "body", techPaint, 0], ["collar", "body", glossy, 0], ["cuff", "arms", neon, 1]] },
    stage: { name: ["Stage jacket", "打歌服"], colours: [["#f7f5fb", gold], ["#1a1b26", "#dfe5ee"], ["#c9a5f2", snow], ["#d3222a", gold]], layers: jacketOf(stagePaint, sleeved, ["shorts", "body", glitter, 0], ["epaulettes", "arms", metal, 1], ["collar", "body", metal, 1], ["cuff", "arms", metal, 1]) },
    hawaii: { name: ["Beach shirt", "沙滩衬衫"], colours: [["#1fa3c4", "#ff6f91"], ["#ff8a5c", "#fff3c4"], ["#1f6b5a", "#ffd34f"], ["#ffd9e4", "#e8447a"]], layers: [["jacket", "body", tropical, 0], ["shortSleeve", "arms", tropical, 0], ["shorts", "body", tropical, 1]] },
    jersey: { name: ["Basketball kit", "篮球服"], colours: [[orange, "#ffffff"], [blue, orange], [red, gold], [snow, blue]], layers: [["bodice", "body", jersey, 0], ["shorts", "body", sidePaint, 0]] },
    angel: { name: ["Angel robe", "天使长袍"], colours: [["#fdfcf7", gold], ["#dcecff", "#dfe5ee"], ["#ffe3ec", "#e9a08d"]], wide: 1, layers: [["longGown", "body", goldTrim, 0], ["wideSleeve", "arms", sleeved, 0], ["sash", "body", metal, 1]] },
    glitter: { name: ["Glitter suit", "闪耀西装"], colours: [["#d9a520", ink], ["#1f8a4c", gold], ["#23262f", gold], ["#c2274a", "#ffffff"]], layers: [["jacket", "body", suit, 0], ["slimSleeve", "arms", glitter, 0], ["shorts", "body", glitter, 0], ["cuff", "arms", cloth, snow]] },
    queen: { name: ["Royal ball gown", "女王礼服"], colours: [["#a3173a", gold], ["#3d2a86", gold], ["#f6e3ea", "#e9a08d"], ["#12306e", "#dfe5ee"]], wide: 1.9, layers: [["ballGown", "body", brocade, 0], ["puffShort", "arms", brocade, 0], ["waistBand", "body", metal, 1]] },
    ballet: { name: ["Ballet tutu", "芭蕾舞裙"], colours: [["#ffc2d6", snow], ["#fbfaf5", "#dfe5ee"], ["#c9b6ea", snow], ["#23202a", red]], wide: 2.6, layers: [["bodice", "body", tulle, 0], ["tutu", "body", tulle, 0], ["puffShort", "arms", tulle, 0], ["waistBand", "body", cloth, 1]] },
    berry: { name: ["Strawberry dress", "草莓裙"], colours: [["#ffb1c6", "#e0233f"], ["#e0233f", "#fff3d6"], ["#fff1f4", "#e0233f"]], wide: 1.4, layers: [["partyDress", "body", berryPaint, 0], ["puffShort", "arms", berryPaint, 0], ["waistBand", "body", cloth, 1]] },
    sailor: { name: ["Magic sailor dress", "魔法水手服"], colours: [["#3c6ff0", "#ff6fa5"], ["#ff7fb0", "#ffd34f"], ["#8a62c4", "#ffe07a"], ["#12306e", red]], wide: 1.1, layers: [["pleats", "body", sailorPaint, 0], ["puffShort", "arms", cloth, snow], ["sailorCollar", "body", cloth, 0], ["bowTie", "body", cloth, 1], ["waistBand", "body", metal, gold]] },
    qipao: { name: ["Qipao", "旗袍"], colours: [["#c41f35", gold], ["#1f7a6c", "#f4dc9a"], ["#f8d6de", "#c4456f"], ["#23314f", "#dfe5ee"]], wide: .2, layers: [["slimGown", "body", qipaoPaint, 0], ["shortSleeve", "arms", sleeved, 0], ["collar", "body", cloth, 0]] },
    panda: { name: ["Panda suit", "熊猫连体衣"], colours: [["#f8f7f2", "#1a1b21"], ["#f6dfc0", "#6b3f22"], ["#ffdbe6", "#d9577d"]], wide: .4, layers: [["onesie", "body", pandaPaint, 0], ["puffSleeve", "arms", fur, 1], ["cuff", "arms", fur, 1], ["onesieTail", "body", fur, 1]] },
    pilot: { name: ["Pilot uniform", "机长制服"], colours: [["#1b2747", gold], [ink, "#dfe5ee"], ["#5a6b8c", gold]], wide: .3, layers: [["jacket", "body", uniform, 0], ["slimSleeve", "arms", goldRings, 0], ["shorts", "body", cloth, 0], ["epaulettes", "arms", metal, 1], ["cuff", "arms", cloth, "#ffffff"]] },
    hivis: { name: ["Safety vest", "反光背心"], colours: [["#ff6a13", "#e6f23a"], ["#d6ee2e", "#ff6a13"], ["#2f7ad6", "#e6f23a"]], wide: .3, layers: [["jacket", "body", hiVis, 0], ["slimSleeve", "arms", plain, "#5b7fa8"], ["shorts", "body", cloth, "#3b4a63"], ["collar", "body", cloth, "#5b7fa8"], ["cuff", "arms", cloth, "#5b7fa8"]] },
    scrubs: { name: ["Scrubs", "手术服"], colours: [["#3fa7a0", snow], ["#ff9fbf", snow], ["#5b8fd6", snow], ["#4b5a78", snow]], wide: .3, layers: [["jacket", "body", scrubPaint, 0], ["shortSleeve", "arms", sleeved, 0], ["shorts", "body", cloth, 0]] },
    tweed: { name: ["Tweed jacket", "粗花呢西装"], colours: [["#8a6a45", "#4d5b3a"], ["#6d7078", "#7a2f38"], ["#4f6148", "#a87b3f"]], wide: .3, layers: [["jacket", "body", tweed, 0], ["slimSleeve", "arms", elbowPatch, 0], ["cuff", "arms", cloth, "#ffffff"], ["shorts", "body", cloth, "#54442f"]] },
    farm: { name: ["Overalls", "背带裤"], colours: [["#c9302c", "#3f6aa8"], ["#e0a62f", "#33507d"], ["#3f8a4f", "#6b4a2c"]], wide: .3, layers: [["jacket", "body", overalls, 0], ["slimSleeve", "arms", plaid, 0], ["shorts", "body", cloth, 1], ["cuff", "arms", cloth, 0]] },
    artist: { name: ["Painter’s apron", "画家围裙"], colours: [["#23407a", "#d8b98a"], ["#c9302c", "#f1e2c4"], [ink, "#8fb7a6"]], wide: .5, layers: [["coat", "body", apron, 0], ["slimSleeve", "arms", breton, 0]] },
    turtleneck: { name: ["Turtleneck", "高领毛衣"], colours: [["#23252e", ink], ["#f1e8d8", snow], ["#7a2f38", ink], ["#5a6b8c", ink]], layers: [["jacket", "body", knit, 0], ["slimSleeve", "arms", knit, 0], ["scarfWrap", "body", knit, 0], ["cuff", "arms", knit, 0]] },
    photovest: { name: ["Photographer’s vest", "摄影马甲"], colours: [["#a99468", "#ffffff"], ["#4b5340", "#e9e2cf"], ["#3a3d48", orange]], wide: .3, layers: [["jacket", "body", pocketVest, 0], ["shortSleeve", "arms", sleeved, 1], ["shorts", "body", cloth, "#5d5a4e"]] },
    ranch: { name: ["Cowboy vest", "牛仔马甲"], colours: [["#8a5230", "#6f9bc8"], ["#3a2a24", "#c9302c"], ["#c79a5b", "#f1e8d8"]], wide: .3, layers: [["jacket", "body", ranchVest, 0], ["slimSleeve", "arms", plain, 1], ["cuff", "arms", cloth, 1], ["shorts", "body", cloth, "#33507d"]] },
    amish: { name: ["Shirt and suspenders", "衬衫背带裤"], colours: [["#4f78ad", ink], ["#6b4a86", ink], ["#4b7d68", ink], ["#f7f5ee", "#2a2d38"]], wide: .3, layers: [["jacket", "body", suspenders, 0], ["slimSleeve", "arms", plain, 0], ["cuff", "arms", cloth, 0], ["collar", "body", cloth, 0], ["shorts", "body", cloth, 1]] },
    judge: { name: ["Judge’s robe", "法袍"], colours: [["#1d1c24", red], ["#8e1f2b", ink], ["#23314f", gold]], wide: .6, layers: [["longGown", "body", cloth, 0], ["wideSleeve", "arms", sleeved, 0], ["collar", "body", cloth, "#ffffff"], ["jabot", "body", cloth, "#ffffff"]] },
    none: { name: ["No shirt", "不穿上衣"] },
  },
  neck: {
    none: { name: ["None", "无"] },
    scarf: { name: ["Scarf", "围巾"], colours: [[red, gold], [orange, blue], [snow, navy], ["#2f7a62", "#efe6cb"]], layers: [["scarfWrap", "body", knit, 0], ["scarfEnd", "body", knit, 0]] },
    bow: { name: ["Bow tie", "领结"], colours: [[red, red], [navy, navy], [orange, orange], [ink, ink], [pink, pink]], layers: [["bowTie", "body", cloth, 0]] },
    tie: { name: ["Tie", "领带"], colours: [[orange, blue], [navy, orange], [red, gold], ["#2f7a62", gold]], layers: [["tie", "body", stripes, 0]] },
    chain: { name: ["Gold chain", "金项链"], colours: [[gold, gold], ["#dfe5ee", "#dfe5ee"]], layers: [["chainGold", "body", metal, 0], ["coin", "body", metal, 1]] },
    jade: { name: ["Jade pendant", "平安扣"], colours: [[jade, red], ["#e8f3e2", red], ["#b7d9f2", ink]], layers: [["jadeCord", "body", cloth, 1], ["jadeRing", "body", glossy, 0]] },
    medal: { name: ["Medal", "奖牌"], colours: [[gold, blue], ["#dfe5ee", orange], ["#cd8a4b", red]], layers: [["medalRibbon", "body", cloth, 1], ["medal", "body", metal, 0]] },
    lei: { name: ["Flower lei", "花环项链"], colours: [[pink, snow], [orange, gold], ["#b69be8", snow]], layers: [["leiA", "body", cloth, 0], ["leiB", "body", cloth, 1], ["leiC", "body", cloth, gold]] },
    kerchief: { name: ["Neckerchief", "三角巾"], colours: [[red, red], [orange, orange], [blue, blue], ["#f7c81e", "#f7c81e"]], layers: [["kerchief", "body", cloth, 0]] },
    pearls: { name: ["Pearls", "珍珠项链"], colours: [["#fff6ea", snow], ["#ffd3df", snow], ["#3a3d4a", snow]], layers: [["pearls", "body", glossy, 0]] },
    stethoscope: { name: ["Stethoscope", "听诊器"], colours: [["#2a3040", "#dfe5ee"], [red, "#dfe5ee"], ["#3fa7a0", gold]], layers: [["tubes", "body", glossy, 0], ["chestPiece", "body", metal, 1]] },
    lanyard: { name: ["Volunteer badge", "志愿者证"], colours: [[orange, snow], [blue, snow], [jade, snow]], layers: [["lanyard", "body", cloth, 0], ["badge", "body", cardPaint, 1]] },
  },
  back: {
    none: { name: ["None", "无"] },
    cape: { name: ["Cape", "披风"], colours: [[red, gold], [ink, red], [blue, orange], [snow, navy], ["#5a3aa8", gold]], layers: [["cape", "cape", cloth, 0], ["capeTie", "body", cloth, 0]] },
    royal: { name: ["Royal cape", "皇家披风"], colours: [["#a3173a", gold], ["#3d2a86", gold], ["#12306e", "#dfe5ee"]], layers: [["cape", "cape", royalPaint, 0], ["royalFur", "body", ermine, snow]] },
    bow: { name: ["Big bow", "大蝴蝶结"], colours: [[pink, pink], [red, red], ["#8a62c4", "#8a62c4"], [snow, snow], ["#3c6ff0", "#3c6ff0"]], layers: [["backBow", "back", cloth, 0]] },
    surf: { name: ["Surfboard", "冲浪板"], colours: [["#fff3d6", orange], ["#38c6d9", "#ffffff"], [pink, gold]], tall: 1, layers: [["surfboard", "back", surfPaint, 0], ["surfFin", "back", glossy, 1]] },
    ring: { name: ["Duck swim ring", "小鸭泳圈"], colours: [["#ffd12e", orange], ["#ff9fc4", ink], ["#fbfaf5", orange]], wide: 2.8, layers: [["swimRing", "body", ringPaint, 0], ["swimHead", "body", glossy, 0], ["swimBill", "body", glossy, 1], ["swimEyes", "body", glossy, ink]] },
    sword: { name: ["Sword on back", "背剑"], colours: [["#23283a", red], ["#7d1f28", gold], ["#efeadb", blue]], layers: [["scabbard", "back", glossy, 0], ["scabbardGold", "back", metal, gold], ["scabbardGrip", "back", cloth, 0], ["tasselBack", "back", cloth, 1], ["strap", "body", cloth, "#3a2a20"]] },
    pack: { name: ["Backpack", "双肩包"], colours: [[orange, ink], [blue, orange], [jade, brown], [pink, snow], ["#c79a5b", brown]], layers: [["pack", "back", cloth, 0], ["packTrim", "back", cloth, 1], ["packStraps", "body", cloth, 0]] },
    angel: { name: ["Feather wings", "羽翼"], colours: [[snow, snow], ["#2a2b33", ink], ["#ffd0df", pink]], layers: [["angelWing", "wings", fur, 0]] },
    butterfly: { name: ["Butterfly wings", "蝴蝶翅膀"], colours: [["#3c8cf0", ink], ["#f58220", ink], ["#c471ed", "#3b2a7a"], ["#ff8fb8", "#8e1f4b"]], layers: [["flutterWing", "wings", butterfly, 0]] },
    dragon: { name: ["Dragon wings", "龙翼"], colours: [["#b3242c", gold], ["#3a3f52", red], ["#2f7a62", gold]], layers: [["dragonWing", "wings", cloth, 0], ["dragonBones", "wings", glossy, 1]] },
    flags: { name: ["Opera flags", "京剧靠旗"], colours: [[red, gold], ["#f3f0e6", blue], ["#2f7a62", gold], [ink, gold]], tall: 1, layers: [["flagPole", "back", metal, 1], ["flags", "back", flagPaint, 0]] },
    jet: { name: ["Jetpack", "喷气背包"], colours: [["#dfe5ee", orange], [ink, red], [orange, blue]], layers: [["jetTanks", "back", glossy, 0], ["jetTrim", "back", glossy, 1], ["jetFire", "fire", glow, "#ffa63a"]] },
    guitar: { name: ["Guitar", "吉他"], colours: [["#c9803a", ink], [red, ink], [blue, snow]], layers: [["guitar", "back", glossy, 0], ["guitarNeck", "back", wood, 1], ["strap", "body", cloth, 1]] },
    turtle: { name: ["Turtle shell", "龟壳"], colours: [["#6f8f3a", "#caa55a"], ["#a3552a", gold]], layers: [["turtle", "back", scutesPaint, 0], ["packStraps", "body", cloth, brown]] },
    kite: { name: ["Swallow kite", "沙燕风筝"], colours: [[red, ink], [blue, gold], [jade, red]], layers: [["kite", "back", kitePaint, 0]] },
  },
  hand: {
    none: { name: ["Nothing", "空手"] },
    sword: { name: ["Jian sword", "长剑"], colours: [["#dfe5ee", red], ["#bfe6f5", blue], ["#ffe3a3", ink]], tilt: -.42, layers: [["blade", "held", metal, 0], ["hilt", "held", cloth, 1], ["hiltGold", "held", metal, gold], ["swordTassel", "held", cloth, 1]] },
    fan: { name: ["Folding fan", "折扇"], colours: [["#fbf6e6", "#2a2620"], [red, gold], ["#cfe6df", "#2f6a62"]], twist: 1.25, layers: [["fanFace", "held", fanPaint, 0], ["fanRibs", "held", wood, 1]] },
    umbrella: { name: ["Oil-paper umbrella", "油纸伞"], colours: [["#c9302c", gold], ["#3d7fb0", snow], ["#f7b9c8", "#d9577d"], ["#e9d8a6", "#7a4a26"]], tall: 2, lift: .3, tilt: -.2, lean: .34, layers: [["umbrellaTop", "held", umbrellaPaint, 0], ["umbrellaPole", "held", wood, brown]] },
    lantern: { name: ["Lantern", "灯笼"], colours: [["#ff4a2a", gold], ["#ffb347", red], ["#ff9fc0", gold]], layers: [["lanternPole", "held", wood, brown], ["lantern", "held", glow, 0], ["lanternGold", "held", cloth, 1]] },
    boba: { name: ["Bubble tea", "珍珠奶茶"], colours: [["#d8a877", orange], ["#b9d99a", pink], ["#d9b4e8", "#5a3aa8"]], grip: "cup", tilt: -.1, layers: [["straw", "held", glossy, 1], ["cup", "held", milkTea, 0], ["cupLid", "held", lensed, "#eaf4ff"]] },
    tanghulu: { name: ["Tanghulu", "冰糖葫芦"], colours: [["#d3161f", "#d9b36c"], ["#7bbf4a", "#d9b36c"], ["#f28a1b", "#d9b36c"]], layers: [["berryStick", "held", wood, 1], ["berries", "held", glossy, 0]] },
    envelope: { name: ["Red envelope", "红包"], colours: [["#d3161f", gold], ["#ff5b3a", gold]], twist: 1.2, layers: [["envelope", "held", cloth, 0], ["envelopeGold", "held", metal, 1]] },
    dumpling: { name: ["Dumpling", "饺子"], colours: [["#fbf1da", "#8e2a1c"], ["#cfe6b8", "#2a2620"]], twist: 1.1, layers: [["chopsticks", "held", wood, 1], ["dumpling", "held", cloth, 0]] },
    mic: { name: ["Microphone", "麦克风"], colours: [["#c9ced8", ink], [gold, red], ["#ff8fb8", snow]], grip: "mid", layers: [["micHead", "held", knit, 0], ["micBody", "held", glossy, 1]] },
    trophy: { name: ["Trophy", "奖杯"], colours: [[gold, brown], ["#dfe5ee", ink]], grip: "mid", twist: 1.2, layers: [["trophyCup", "held", metal, 0], ["trophyBase", "held", wood, 1]] },
    foam: { name: ["Foam finger", "应援手指"], colours: [[orange, blue], [blue, orange]], grip: "glove", layers: [["foam", "held", foamPaint, 0]] },
    pennant: { name: ["Pennant", "三角旗"], colours: [[orange, snow], [blue, orange], [red, gold]], twist: 1, layers: [["pennant", "held", pennantPaint, 0], ["pennantPole", "held", wood, brown]] },
    balloon: { name: ["Balloon", "气球"], colours: [[red, snow], [orange, snow], [blue, snow], [pink, snow], [gold, snow]], tall: 2, lift: .2, tilt: -.36, lean: .12, layers: [["balloonString", "held", cloth, "#8b8f99"], ["balloon", "held", glossy, 0]] },
    bouquet: { name: ["Bouquet", "花束"], colours: [["#e8315f", "#ffd0df"], [gold, snow], ["#b69be8", snow]], grip: "mid", layers: [["bouquetWrap", "held", cloth, "#f1e2c4"], ["bouquetStems", "held", cloth, leaf], ["bouquetTie", "held", cloth, 0], ["rosesA", "held", cloth, 0], ["rosesB", "held", cloth, 1]] },
    brush: { name: ["Calligraphy brush", "毛笔"], colours: [["#a9743c", ink], ["#2f6a62", ink]], layers: [["brush", "held", wood, 0], ["brushTip", "held", fur, 1]] },
    wand: { name: ["Star wand", "魔法棒"], colours: [[gold, pink], ["#9fe8ff", "#8a62c4"]], twist: 1.2, layers: [["wandStick", "held", glossy, 1], ["wandStar", "held", glow, 0]] },
    laser: { name: ["Neon blade", "霓虹光剑"], colours: [["#27e6ff", "#27e6ff"], ["#ff3fb4", "#ff3fb4"], ["#7dff6b", "#7dff6b"]], grip: "mid", tilt: -.42, layers: [["laserHilt", "held", metal, "#aab3c4"], ["laser", "held", neon, 0]] },
    lightstick: { name: ["Light stick", "应援棒"], colours: [["#ffb3dc", gold], ["#9fe8ff", snow], ["#ffe07a", orange]], grip: "mid", twist: 1.2, layers: [["glowHandle", "held", glossy, snow], ["glowStar", "held", neon, 1], ["glowBall", "held", lensed, 0]] },
    coconut: { name: ["Coconut drink", "椰子水"], colours: [["#8a5a34", "#ff5f7e"], ["#79b84a", orange]], grip: "palm", layers: [["coconut", "held", wood, 0], ["coconutIn", "held", glossy, snow], ["drinkStraw", "held", glossy, 1], ["drinkParasol", "held", stripes, 1]] },
    icecream: { name: ["Ice cream", "冰淇淋"], colours: [["#ffb1c6", "#fff3d6"], ["#a8e0c4", "#7a4a26"], ["#c9b6ea", "#ffb1c6"]], grip: "mid", layers: [["iceCone", "held", waffle, "#dda35a"], ["scoopA", "held", glossy, 0], ["scoopB", "held", glossy, 1]] },
    racket: { name: ["Tennis racket", "网球拍"], colours: [[orange, snow], [blue, snow], [ink, "#c8f04a"]], twist: 1.2, layers: [["racketGrip", "held", cloth, ink], ["racketRim", "held", glossy, 0], ["racketNet", "held", netPaint, 1]] },
    cash: { name: ["Fan of cash", "一把钞票"], colours: [["#5da06c", "#e9f3dc"], ["#d8434b", "#ffe9df"], ["#e0b13a", "#fff6d8"]], twist: 1.25, layers: [["cash", "held", cashPaint, 0]] },
    scepter: { name: ["Royal scepter", "权杖"], colours: [[gold, "#c4164a"], ["#dfe5ee", "#3c6ff0"], [gold, "#2fa876"]], twist: 1.2, layers: [["scepterGold", "held", metal, 0], ["scepterGem", "held", glossy, 1]] },
    lollipop: { name: ["Lollipop", "棒棒糖"], colours: [["#ff6f9f", snow], ["#8fd6ff", "#ffe07a"], ["#b69be8", snow]], twist: 1.2, layers: [["lollyStick", "held", glossy, snow], ["lolly", "held", swirl, 0], ["lollyBow", "held", cloth, 0]] },
    handbag: { name: ["Handbag", "小手袋"], colours: [[pink, gold], [ink, gold], [snow, gold], ["#a3173a", gold]], twist: 1.2, layers: [["bagBody", "held", quilt, 0], ["bagStrap", "held", metal, 1], ["bagLock", "held", metal, 1]] },
    bamboo: { name: ["Bamboo", "竹子"], colours: [["#7fb84a", "#3f9b45"], ["#d9c36c", "#6c9a3a"]], twist: 1.2, layers: [["bambooStalk", "held", glossy, 0], ["bambooLeaves", "held", cloth, 1]] },
    basketball: { name: ["Basketball", "篮球"], colours: [["#e0702a", ink], [blue, orange]], grip: "palm", layers: [["basketball", "held", ball3, 0]] },
    lasso: { name: ["Lasso", "套索"], colours: [["#d9b36c", "#d9b36c"], ["#f1e8d8", "#f1e8d8"]], twist: 1.2, layers: [["lasso", "held", knit, 0]] },
    apples: { name: ["Apple basket", "苹果篮"], colours: [["#b98146", "#d3222a"], ["#8a5a34", "#8fbf3f"]], grip: "palm", layers: [["basket", "held", knit, 0], ["apples", "held", glossy, 1]] },
    laptop: { name: ["Laptop", "笔记本电脑"], colours: [["#c3c9d4", "#7dffb0"], ["#2a2d38", "#5fd4ff"], ["#f3c6d3", "#ffd873"]], grip: "palm", twist: -.75, layers: [["laptopBase", "held", glossy, 0], ["laptopLid", "held", glossy, 0], ["laptopScreen", "held", screen, 1]] },
    camera: { name: ["Camera", "相机"], colours: [["#23262f", "#dfe5ee"], ["#8a5a36", "#dfe5ee"], ["#ffffff", orange]], grip: "palm", layers: [["cameraBody", "held", glossy, 0], ["cameraLens", "held", glossy, ink], ["cameraTrim", "held", metal, 1]] },
    flask: { name: ["Flask", "锥形瓶"], colours: [["#38e08a", "#e6f6ff"], ["#c06bff", "#e6f6ff"], ["#ff9a3c", "#e6f6ff"]], grip: "palm", layers: [["potion", "held", neon, 0], ["flask", "held", lensed, 1]] },
    wrench: { name: ["Wrench", "扳手"], colours: [["#c9d0dc", ink], [gold, ink]], twist: 1.2, layers: [["wrench", "held", metal, 0]] },
    gavel: { name: ["Gavel", "法槌"], colours: [["#7a4526", gold], ["#3a2a24", "#dfe5ee"]], twist: 1.2, layers: [["gavelGrip", "held", wood, 0], ["gavelHead", "held", wood, 0], ["gavelBands", "held", metal, 1]] },
    plane: { name: ["Model plane", "飞机模型"], colours: [["#ffffff", blue], ["#ffffff", orange], [gold, red]], twist: 1.2, layers: [["planePole", "held", metal, "#aab3c4"], ["planeBody", "held", glossy, 0], ["planeWings", "held", glossy, 1], ["planeGlass", "held", glossy, "#1d2a44"]] },
    clipboard: { name: ["Clipboard", "病历夹"], colours: [["#a9743c", "#3fa7a0"], ["#5b8fd6", "#e0457b"]], twist: 1.2, layers: [["clipBoard", "held", wood, 0], ["clipPaper", "held", notes, 1], ["clipMetal", "held", metal, "#dfe5ee"]] },
    plans: { name: ["Blueprints", "建筑图纸"], colours: [["#1f5fb8", "#ffffff"], ["#fbfaf5", "#23407a"]], grip: "mid", twist: 1.2, layers: [["plansRoll", "held", cloth, 0], ["plansSheet", "held", plans, 0]] },
    palette: { name: ["Paint palette", "调色盘"], colours: [["#c9965a", red], ["#f4efe4", blue]], twist: 1.2, layers: [["palette", "held", paints, 0], ["paletteBrush", "held", wood, brown], ["paletteTip", "held", cloth, 1]] },
    vinyl: { name: ["Vinyl record", "黑胶唱片"], colours: [["#17181f", orange], ["#17181f", "#27e6ff"], ["#8e1f2b", gold]], twist: 1.2, layers: [["vinyl", "held", record, 0]] },
    briefcase: { name: ["Briefcase", "公文包"], colours: [["#7a4526", gold], [ink, "#dfe5ee"], [navy, gold]], twist: 1.2, layers: [["caseBody", "held", glossy, 0], ["bagStrap", "held", cloth, 0], ["caseTrim", "held", metal, 1]] },
    firstaid: { name: ["First-aid kit", "急救箱"], colours: [["#ffffff", red], [red, "#ffffff"]], twist: 1.2, layers: [["caseBody", "held", glossy, 0], ["bagStrap", "held", glossy, 1], ["kitCross", "held", glossy, 1]] },
    sunflower: { name: ["Sunflower", "向日葵"], colours: [["#ffc21a", "#5a3418"], ["#ff8a3c", "#4a2412"]], twist: 1.2, layers: [["flowerStem", "held", cloth, leaf], ["sunPetals", "held", cloth, 0], ["sunHeart", "held", fur, 1]] },
    book: { name: ["Textbook", "课本"], colours: [[blue, snow], [red, snow], ["#2f7a62", snow]], grip: "palm", layers: [["bookBoard", "held", bookPaint, 0], ["bookPages", "held", cloth, 1]] },
  },
  // Backdrops are drawn by hub.css.
  scene: {
    moon: { name: ["Campus sun", "校园日出"] }, opera: { name: ["Opera house", "戏台"] }, bamboo: { name: ["Bamboo forest", "竹林"] }, lanterns: { name: ["Lantern night", "灯会"] }, swamp: { name: ["The Swamp", "沼泽"] },
    beach: { name: ["Beach day", "海边"] }, snowy: { name: ["Snow", "雪景"] }, disco: { name: ["Dance floor", "舞池"] }, space: { name: ["Space", "太空"] },
    teashop: { name: ["Tea shop", "奶茶店"] }, neon: { name: ["Neon city", "霓虹都市"] }, concert: { name: ["Arena show", "万人演唱会"] }, island: { name: ["Island sunset", "海岛日落"] }, court: { name: ["Basketball arena", "篮球馆"] }, heaven: { name: ["Above the clouds", "云端天堂"] },
    vault: { name: ["Gold vault", "金库"] }, palace: { name: ["Palace hall", "宫殿"] }, theatre: { name: ["Ballet theatre", "芭蕾剧院"] }, candy: { name: ["Candy land", "糖果乐园"] }, magic: { name: ["Starry castle", "星空城堡"] }, garden: { name: ["Moon gate garden", "月门花园"] }, grove: { name: ["Panda valley", "熊猫谷"] },
    west: { name: ["Wild West", "西部小镇"] }, country: { name: ["Amish country", "阿米什乡村"] },
    code: { name: ["Server room", "机房"] }, exchange: { name: ["Stock exchange", "交易大厅"] }, clinic: { name: ["Clinic", "诊室"] }, ward: { name: ["Hospital ward", "病房"] }, site: { name: ["Building site", "工地"] }, drafting: { name: ["Design studio", "设计工作室"] }, chemlab: { name: ["Chemistry lab", "化学实验室"] },
    courtroom: { name: ["Courtroom", "法庭"] }, runway: { name: ["Runway", "停机坪"] }, classroom: { name: ["Classroom", "教室"] }, atelier: { name: ["Art studio", "画室"] }, farm: { name: ["Farm", "农场"] }, booth: { name: ["DJ booth", "DJ 台"] }, photostudio: { name: ["Photo studio", "摄影棚"] },
  },
};

// Whole looks in one tap. Anything left out goes back to its default.
export const looks = {
  classic: { name: ["Classic", "经典"], wear: {} },
  wuxia: { name: ["Wuxia hero", "江湖侠客"], wear: { hat: "topknot", top: "wuxia", back: "sword", hand: "fan", scene: "bamboo" } },
  wanderer: { name: ["Wanderer", "独行剑客"], wear: { hat: "bamboo.1", top: "wuxia.1", back: "cape.1", hand: "sword", scene: "bamboo" } },
  emperor: { name: ["Emperor", "皇上驾到"], wear: { hat: "emperor", top: "emperor", neck: "jade", hand: "envelope", scene: "moon" } },
  opera: { name: ["Opera star", "京剧名角"], wear: { hat: "peony", face: "opera", top: "wuxia.3", back: "flags", hand: "pennant.2", scene: "opera" } },
  newyear: { name: ["Lunar New Year", "新春快乐"], wear: { hat: "tiger.1", top: "tang", neck: "scarf", hand: "lantern", scene: "lanterns" } },
  scholar: { name: ["Graduate", "毕业快乐"], wear: { hat: "grad", eyes: "round", top: "gown", neck: "medal", hand: "bouquet", scene: "swamp" } },
  gameday: { name: ["Game day", "比赛日"], wear: { hat: "cap", face: "gameday", top: "varsity", neck: "lanyard", hand: "foam", scene: "swamp" } },
  idol: { name: ["Headliner", "顶流"], wear: { hat: "headphones", eyes: "star", top: "hoodie.6", neck: "chain", hand: "mic", scene: "disco" } },
  boba: { name: ["Boba run", "奶茶续命"], wear: { hat: "hood.6", eyes: "round.1", top: "hoodie.8", hand: "boba", scene: "teashop" } },
  spring: { name: ["Spring outing", "春日汉服"], wear: { skin: "sakura", hat: "flowers", face: "bridal", top: "hanfu", hand: "umbrella.2", scene: "bamboo" } },
  pirate: { name: ["Captain", "船长"], wear: { hat: "straw", eyes: "patch", top: "kungfu.3", back: "cape", hand: "trophy", scene: "beach" } },
  wizard: { name: ["Wizard", "大法师"], wear: { hat: "wizard", eyes: "round", top: "gown.1", hand: "wand", scene: "space" } },
  cyber: { name: ["Cyberpunk", "赛博朋克"], wear: { hat: "neonears", eyes: "visor", top: "cyber", hand: "laser.1", scene: "neon" } },
  superidol: { name: ["Super idol", "超级偶像"], wear: { hat: "idolhair", face: "blush", top: "stage", neck: "pearls", hand: "mic.2", scene: "concert" } },
  beach: { name: ["Beach day", "海边度假"], wear: { hat: "straw.1", eyes: "shades", top: "hawaii", back: "surf", hand: "coconut", scene: "island" } },
  swim: { name: ["Pool party", "泳池派对"], wear: { hat: "sweatband.2", eyes: "heart", top: "none", back: "ring", hand: "icecream", scene: "beach" } },
  sport: { name: ["MVP", "球场 MVP"], wear: { hat: "sweatband.1", top: "jersey", hand: "basketball", scene: "court" } },
  angel: { name: ["Angel", "天使"], wear: { hat: "halo", eyes: "lashes", top: "angel", back: "angel", hand: "wand", scene: "heaven" } },
  money: { name: ["Big money", "暴富"], wear: { hat: "tophat", eyes: "shades", top: "glitter", neck: "chain", hand: "cash", scene: "vault" } },
  queen: { name: ["Queen", "女王驾到"], wear: { hat: "crown", eyes: "lashes", top: "queen", neck: "pearls", back: "royal", hand: "scepter", scene: "palace" } },
  ballet: { name: ["Ballerina", "芭蕾公主"], wear: { hat: "tiara", eyes: "lashes", face: "blush", top: "ballet", hand: "bouquet", scene: "theatre" } },
  sweet: { name: ["Strawberry sweet", "草莓甜心"], wear: { hat: "twintails", eyes: "lashes", face: "blush", top: "berry", back: "bow", hand: "lollipop", scene: "candy" } },
  magical: { name: ["Magical girl", "魔法少女"], wear: { hat: "twintails.2", eyes: "lashes", top: "sailor", back: "bow.4", hand: "wand", scene: "magic" } },
  qipao: { name: ["Qipao belle", "旗袍佳人"], wear: { hat: "buns", eyes: "lashes", top: "qipao", neck: "pearls", hand: "fan.1", scene: "garden" } },
  panda: { name: ["Panda", "熊猫"], wear: { hat: "pandahood", face: "panda", top: "panda", hand: "bamboo", scene: "grove" } },
  cowboy: { name: ["Cowboy", "西部牛仔"], wear: { hat: "cowboy", top: "ranch", neck: "kerchief", hand: "lasso", scene: "west" } },
  amish: { name: ["Amish", "阿米什"], wear: { hat: "plainhat", top: "amish", hand: "apples", scene: "country" } },
  chef: { name: ["Dumpling chef", "饺子大厨"], wear: { hat: "chef", top: "labcoat", neck: "kerchief", hand: "dumpling", scene: "moon" } },
};

// Outfits for what people study and do, in a tab of their own.
export const majors = {
  cs: { name: ["Computer science", "计算机"], wear: { hat: "headphones", eyes: "round.1", top: "hoodie.3", hand: "laptop", scene: "code" } },
  econ: { name: ["Economics", "经济"], wear: { eyes: "round", top: "suit", hand: "briefcase", scene: "exchange" } },
  doctor: { name: ["Doctor", "医生"], wear: { hat: "scrubcap", top: "labcoat", neck: "stethoscope", hand: "clipboard", scene: "clinic" } },
  nurse: { name: ["Nursing", "护理"], wear: { hat: "nursecap", eyes: "lashes", top: "scrubs.1", neck: "stethoscope.1", hand: "firstaid", scene: "ward" } },
  engineer: { name: ["Engineering", "工程"], wear: { hat: "hardhat", top: "hivis", hand: "wrench", scene: "site" } },
  architect: { name: ["Architecture", "建筑"], wear: { eyes: "round.1", top: "turtleneck", hand: "plans", scene: "drafting" } },
  chemist: { name: ["Chemistry", "化学"], wear: { eyes: "goggles", top: "labcoat.1", hand: "flask", scene: "chemlab" } },
  law: { name: ["Law", "法律"], wear: { hat: "judgewig", top: "judge", hand: "gavel", scene: "courtroom" } },
  pilot: { name: ["Pilot", "飞行员"], wear: { hat: "pilotcap", eyes: "aviator", top: "pilot", hand: "plane", scene: "runway" } },
  professor: { name: ["Professor", "教授"], wear: { hat: "wildhair", eyes: "round", top: "tweed", neck: "bow", hand: "book.2", scene: "classroom" } },
  art: { name: ["Fine art", "美术"], wear: { hat: "beret", top: "artist", hand: "palette", scene: "atelier" } },
  agriculture: { name: ["Agriculture", "农学"], wear: { hat: "straw", top: "farm", hand: "sunflower", scene: "farm" } },
  dj: { name: ["DJ", "DJ"], wear: { hat: "headphones.3", eyes: "star", top: "varsity.4", neck: "chain", hand: "vinyl.1", scene: "booth" } },
  photo: { name: ["Photographer", "摄影师"], wear: { hat: "cap.2", top: "photovest", hand: "camera", scene: "photostudio" } },
};
// The tabs that hold whole outfits.
export const sets = { looks, majors };

const defaults = { skin: "classic", top: "tee", scene: "moon" };
export const plainLook = () => Object.fromEntries(slots.map(([slot]) => [slot, defaults[slot] || "none"]));
// "crown.2" is the crown in its third colour. Anything unknown falls back to the default.
export const choice = (slot, value) => {
  const [key, colour] = String(value || "").split("."), known = Object.hasOwn(wardrobe[slot], key) ? key : defaults[slot] || "none", item = wardrobe[slot][known];
  return { key: known, item, colour: item.colours ? clamp(floor(Number(colour)) || 0, 0, item.colours.length - 1) : 0 };
};
export function tidyLook(look) {
  const out = plainLook();
  for (const slot in out) { const { key, colour } = choice(slot, look?.[slot]); out[slot] = colour ? key + "." + colour : key; }
  return out;
}

// Where each item is in gator-wardrobe.webp, which scripts/gator-pictures.mjs draws in this order.
export const pictureColumns = 12;
export const pictures = () => [...Object.entries(sets).flatMap(([set, all]) => Object.keys(all).map((key) => set + " " + key)),
  ...slots.filter(([slot]) => slot !== "scene").flatMap(([slot]) => Object.keys(wardrobe[slot]).filter((key) => key !== "none").map((key) => slot + " " + key))];
