// Everything the mascot can wear on the Student Hub stage. Like the mascot itself, each piece is a
// distance function that the visitor's browser turns into a mesh, only when somebody puts it on.
import { ball, block, clamp, cut, ease, egg, join, mix, shirt, skull, stick } from "./gator-model.js";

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
const cords = (x, y, z) => { const k = shirt(x, y, z) - .045; x = abs(x) - .1; return min(max(hypot(x, k) - .0125, abs(y - 1.03) - .05), hypot(x, k, y - .975) - .02); };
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

const cup = (x, y, z) => { const r = hypot(x - .05, z); return slab(r - mix(.075, .1, clamp((y + .1) / .3, 0, 1)), abs(y - .04) - .15, .012); };
const cupLid = (x, y, z) => join(drum(x, y, z, .05, .195, 0, .107, .013), cut(egg(x, y, z, .05, .2, 0, .098, .07, .098), y - .2, .01), .01);
const straw = (x, y, z) => stick(x, y, z, .05, .18, 0, .1, .44, .02, .018);

const micHead = (x, y, z) => ball(x, y, z, 0, .2, 0, .07);
const micBody = (x, y, z) => min(stick(x, y, z, 0, .14, 0, 0, -.16, 0, .042, .03), ring(x, y, z, 0, .16, 0, .055, .013));

const berries = (x, y, z) => { const i = clamp(Math.round((y - .16) / .105), 0, 4); return hypot(x, y - .16 - i * .105, z) - .062; };
const envelope = (x, y, z) => slab(box2(x - .04, y - .15, .13, .21, .02), abs(z) - .014, .006);
const envelopeGold = (x, y, z) => min(slab(abs(hypot(x - .04, y - .17) - .06) - .0095, abs(z) - .02, .003), slab(max(box2(x - .04, y - .15, .13, .21, .02), abs(y - .275 - .3 * abs(x - .04)) - .0095), abs(z) - .019, .003), slab(box2(x - .04, y - .17, .021, .021, .002), abs(z) - .02, .003));
const trophyCup = (x, y, z) => {
  const r = hypot(x, z), cupD = max(abs(egg(x, y, z, 0, .38, 0, .135, .19, .135)) - .014, y - .4), arms = hypot(hypot(abs(x) - .14, y - .32) - .055, z) - .015;
  return min(join(cupD, stick(x, y, z, 0, .06, 0, 0, .2, 0, .026, .035), .04), max(arms, .12 - abs(x)), drum(x, y, z, 0, .04, 0, .075, .02));
};
const trophyBase = (x, y, z) => drum(x, y, z, 0, -.03, 0, .095, .05);
const umbrellaTop = (x, y, z) => { const r = hypot(x, z), a = atan2(x, z); return slab((abs(y - 1.68 + .44 * r + .05 * r * r * (1 - cos(a * 14)) * .5) - .015) * .85, r - .6, .006); };
const umbrellaPole = (x, y, z) => min(stick(x, y, z, 0, -.16, 0, 0, 1.73, 0, .0165), ball(x, y, z, 0, 1.73, 0, .028));
const balloon = (x, y, z) => join(egg(x, y, z, 0, 1.4, 0, .2, .235, .2), egg(x, y, z, 0, 1.155, 0, .03, .02, .03), .03);
const pennant = (x, y, z) => slab(max(abs(y - .42) - .15 + (x - .02) * .3, -.0 - x, x - .5), abs(z - .02 * sin(x * 14)) - .009, .004);
const brush = (x, y, z) => min(stick(x, y, z, 0, -.2, 0, 0, .42, 0, .019), ball(x, y, z, 0, -.21, 0, .024));
const brushTip = (x, y, z) => join(egg(x, y, z, 0, .46, 0, .045, .06, .045), stick(x, y, z, 0, .48, 0, 0, .6, 0, .03, .004), .02);
const wandStar = (x, y, z) => slab(star2(x, y - .42, .14, 5, .5), abs(z) - .025, .014);
const foam = (x, y, z) => slab(join(join(box2(x, y - .2, .14, .14, .06), box2(x + .055, y - .43, .05, .2, .05), .03), box2(x - .15, y - .2, .06, .05, .05), .05), abs(z) - .045, .02);
const bouquetWrap = (x, y, z) => wall(x, y, z, 0, 0, -.14, .2, .035, .15, .014);
const roses = (kind) => chain([[0, 0], [.1, 0], [-.1, 0], [.05, .087], [-.05, .087], [.05, -.087], [-.05, -.087]].map(([a, b], i) => [a, .24 + (i ? 0 : .05), b, i % 2]).filter((r) => r[3] === kind), (x, y, z, [a, b, c]) => ball(x, y, z, a, b, c, .062) + .006 * sin(atan2(x - a, z - c) * 3 + (y - b) * 90));
const chopsticks = (x, y, z) => { x = abs(x); return stick(x, y, z, .012, -.16, 0, .045, .42, 0, .013, .009); };
const dumpling = (x, y, z) => { y -= .45; return join(cut(egg(x, y, z, 0, 0, 0, .14, .1, .085), y + .04, .03), slab(abs(hypot(x, y + .03) - .115) - .016, max(abs(z) - .012 - .008 * sin(x * 60), -y), .008), .025); };
const lacrosse = (x, y, z) => ball(x, y, z, .02, .16, .02, .19);
const bookCover = (x, y, z) => slab(box2(x - .05, y - .1, .13, .18, .014), abs(z) - .035, .006);
const bookPages = (x, y, z) => slab(box2(x - .062, y - .1, .124, .168, .004), abs(z) - .025, .003);
const bookBoard = (x, y, z) => max(bookCover(x, y, z), .024 - abs(z) - max(-.06 - x, 0) * 9);

/* A friend beside the mascot, standing on the floor and facing +z. */
const pandaWhite = (x, y, z) => { x = abs(x); return min(egg(x, y, z, 0, .2, -.02, .19, .2, .17), join(egg(x, y, z, 0, .48, .01, .215, .18, .185), egg(x, y, z, 0, .435, .15, .085, .06, .06), .04)); };
const pandaBlack = (x, y, z) => { x = abs(x); return min(egg(x, y, z, .15, .64, -.02, .07, .07, .045), stick(x, y, z, .15, .3, .02, .21, .16, .12, .065, .058), stick(x, y, z, .12, .07, .06, .16, .065, .2, .075, .07), egg(x, y, z, .088, .495, .16, .05, .062, .035), egg(x, y, z, 0, .462, .208, .024, .016, .014), egg(x, y, z, 0, .29, -.03, .195, .055, .165)); };
const pandaEyes = (x, y, z) => ball(abs(x), y, z, .082, .51, .188, .0155);
const duckBody = (x, y, z) => join(join(egg(x, y, z, 0, .17, -.02, .17, .145, .21), egg(x, y, z, 0, .26, -.22, .06, .07, .07), .07), join(ball(x, y, z, 0, .42, .08, .125), egg(abs(x), y, z, .165, .19, -.04, .035, .085, .13), .02), .05);
const duckFeet = (x, y, z) => { x = abs(x); return min(egg(x, y, z, 0, .405, .215, .062, .022, .06), egg(x, y, z, .075, .02, .06, .06, .02, .085)); };
const duckBeads = (x, y, z) => ball(abs(x), y, z, .055, .46, .185, .0175);
const catBody = (x, y, z) => {
  const u = abs(x);
  let d = join(egg(x, y, z, 0, .2, -.02, .185, .21, .16), egg(x, y, z, 0, .47, .01, .19, .16, .16), .06);
  d = join(d, stick(u, y, z, .11, .58, 0, .135, .66, 0, .055, .018), .03);
  d = join(d, egg(u, y, z, .11, .045, .12, .065, .045, .075), .03);
  return join(d, stick(x, y, z, .16, .26, .06, .13, .14, .15, .05, .045), .03);
};
const catPaw = (x, y, z) => join(stick(x, y, z, 0, 0, 0, 0, .28, .02, .052, .058), ball(x, y, z, 0, .3, .03, .066), .03);
const catRed = (x, y, z) => min(ring(x, y, z, 0, .335, 0, .148, .024), egg(abs(x), y, z, .112, .6, .035, .03, .035, .02), egg(x, y, z, 0, .455, .172, .018, .013, .013));
const catGold = (x, y, z) => min(ball(x, y, z, 0, .31, .165, .034), slab(box2(x + .02, y - .17, .055, .085, .05), abs(z - .185) - .014, .008));
const catFace = (x, y, z) => { x = abs(x); return min(slab(max(abs(hypot(x - .075, y - .48) - .03) - .008, .48 - y), abs(z - .158) - .014, .003), slab(max(abs(hypot(x - .022, y - .432) - .02) - .006, y - .432), abs(z - .172) - .012, .003)); };
const lionBody = (x, y, z) => { x = abs(x); return min(join(egg(x, y, z, 0, .22, -.08, .16, .15, .21), join(egg(x, y, z, 0, .42, .1, .2, .17, .17), egg(x, y, z, 0, .36, .25, .12, .075, .07), .05), .05), stick(x, y, z, .1, .14, .06, .11, .05, .07, .055, .06), stick(x, y, z, .1, .14, -.2, .11, .05, -.2, .055, .06)); };
const lionFur = (x, y, z) => { const a = atan2(x, y - .42); let d = hypot(hypot(x, y - .42) - .21, z - .03) - .045 - .014 * sin(a * 12); d = min(d, ring(abs(x), y, z, .11, .07, .07, .045, .024), ring(abs(x), y, z, .11, .07, -.2, .045, .024), ball(x, y, z, 0, .32, -.32, .07) - .01 * sin(x * 60) * sin(y * 60)); return d; };
const lionGold = (x, y, z) => { const u = abs(x); return min(hypot(hypot(u - .085, y - .5) - .042, z - .235) - .015, stick(x, y, z, 0, .6, .1, 0, .7, .06, .03, .012), egg(x, y, z, 0, .41, .315, .035, .024, .02), slab(abs(hypot(u, y - .375) - .085) - .01, max(abs(z - .29) - .03, y - .345), .005)); };
const lionEyes = (x, y, z) => ball(abs(x), y, z, .085, .5, .232, .034);

// name: [shape, lowest corner, highest corner, cell size]
const b = (r, low, high, back = r, front = r) => [[-r, low, -back], [r, high, front]];
export const wear = {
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
  hoodDown: [hoodDown, ...b(.4, .82, 1.24, .5, .36), .0255], pocket: [pocket, ...b(.26, .52, .74, -.24, .48), .016], cords: [cords, ...b(.14, .93, 1.1, -.22, .48), .0108],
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
  cup: [cup, [-.07, -.13, -.12], [.17, .21, .12], .0148], cupLid: [cupLid, [-.07, .17, -.12], [.17, .29, .12], .0128], straw: [straw, [.01, .14, -.03], [.14, .48, .06], .0118],
  micHead: [micHead, ...b(.09, .11, .29), .014], micBody: [micBody, ...b(.08, -.2, .19), .0135],
  berries: [berries, ...b(.08, .08, .66), .0148], berryStick: [stickUp(-.16, .7, .0125), ...b(.03, -.19, .73), .0108],
  envelope: [envelope, [-.1, -.07, -.03], [.18, .37, .03], .0135], envelopeGold: [envelopeGold, [-.1, .09, -.03], [.18, .37, .03], .0092],
  trophyCup: [trophyCup, ...b(.24, 0, .45, .17, .17), .0135], trophyBase: [trophyBase, ...b(.12, -.1, .04), .0145],
  umbrellaTop: [umbrellaTop, ...b(.64, 1.32, 1.74), .0178], umbrellaPole: [umbrellaPole, ...b(.05, -.2, 1.78), .0125],
  balloon: [balloon, ...b(.23, 1.1, 1.66), .0205], balloonString: [stickUp(-.1, 1.15, .0065), ...b(.02, -.13, 1.18), .0085],
  pennant: [pennant, [-.02, .24, -.04], [.53, .6, .04], .0112], pennantPole: [stickUp(-.16, .62, .0165), ...b(.04, -.2, .66), .0125],
  brush: [brush, ...b(.05, -.25, .46), .0125], brushTip: [brushTip, ...b(.06, .38, .63), .0128],
  wandStar: [wandStar, [-.18, .24, -.05], [.18, .6, .05], .0135], wandStick: [stickUp(-.16, .32, .0155), ...b(.04, -.2, .36), .0118],
  foam: [foam, [-.17, .02, -.07], [.24, .67, .07], .0165],
  bouquetWrap: [bouquetWrap, ...b(.18, -.17, .23), .0145], rosesA: [roses(0), ...b(.19, .14, .38), .0135], rosesB: [roses(1), ...b(.19, .14, .38), .0135],
  chopsticks: [chopsticks, ...b(.07, -.19, .45, .03, .03), .0095], dumpling: [dumpling, ...b(.17, .38, .6, .11, .11), .0135],
  basketball: [lacrosse, [-.2, -.06, -.2], [.24, .38, .24], .021], bookBoard: [bookBoard, [-.1, -.1, -.05], [.2, .3, .05], .0125], bookPages: [bookPages, [-.08, -.09, -.04], [.2, .29, .04], .0148],
  pandaWhite: [pandaWhite, ...b(.25, -.02, .69, .21, .24), .0215], pandaBlack: [pandaBlack, ...b(.3, -.03, .73, .23, .3), .0165], pandaEyes: [pandaEyes, ...b(.11, .48, .54, -.16, .22), .0085],
  duckBody: [duckBody, ...b(.22, 0, .57, .31, .23), .0205], duckFeet: [duckFeet, ...b(.15, -.01, .44, .04, .29), .0125], duckBeads: [duckBeads, ...b(.08, .43, .49, -.15, .22), .0085],
  catBody: [catBody, ...b(.25, -.02, .7, .2, .23), .0205], catPaw: [catPaw, ...b(.09, -.07, .39, .07, .12), .0165], catRed: [catRed, ...b(.19, .29, .66, .19, .2), .0125], catGold: [catGold, ...b(.1, .06, .36, -.1, .22), .0118], catFace: [catFace, ...b(.13, .39, .53, -.12, .2), .0062],
  lionBody: [lionBody, ...b(.23, -.03, .62, .32, .35), .0205], lionFur: [lionFur, ...b(.29, -.01, .71, .43, .15), .0165], lionGold: [lionGold, ...b(.15, .25, .74, -.0, .36), .0115], lionEyes: [lionEyes, ...b(.13, .45, .55, -.18, .28), .0105],
};

// A little room around every piece, so none is cut off at its box.
for (const piece of Object.values(wear)) {
  piece[1] = piece[1].map((v) => v - 3 * piece[3]);
  piece[2] = piece[2].map((v) => v + 3 * piece[3]);
}

/* What each piece is made of: see the wardrobe shader in gator-paint.js. */
const cloth = 20, metal = 21, lensed = 22, bamboo = 23, glossy = 24, glow = 25, knit = 26, wood = 27, fur = 28;
const hoodieCloth = 30, wuxia = 31, tang = 32, varsity = 33, labCoat = 34, stole = 35, suit = 36, dragonRobe = 38, tracksuit = 39, hanfu = 40, plain = 41, sleeved = 50, sideStripe = 53;
const fanPaint = 60, umbrellaPaint = 61, tigerPaint = 62, stripes = 63, stars = 64, butterfly = 65, scutesPaint = 66, panels = 67, ball3 = 68, milkTea = 69, kitePaint = 70, pennantPaint = 71, flagPaint = 72, cardPaint = 73;

const gold = "#f2b52b", ink = "#16181f", snow = "#fbfaf5", red = "#d3222a", jade = "#2fa876", navy = "#12306e", orange = "#fa4616", blue = "#0b4fc4", pink = "#ff8fb8", leaf = "#3f9b45", brown = "#7a4a26";

/* The rail. Each item: name, colour choices as [main, second], and layers as [mesh, where it sits, finish, colour].
   A layer colour of 0 or 1 takes the visitor's main or second colour. */
export const slots = [
  ["skin", ["Scales", "肤色"]], ["face", ["Face paint", "面妆"]], ["hat", ["Headwear", "头饰"]], ["eyes", ["Glasses", "眼镜"]], ["top", ["Clothes", "服装"]],
  ["neck", ["Neck", "颈饰"]], ["back", ["Back", "背饰"]], ["hand", ["In hand", "手持"]], ["friend", ["Friend", "伙伴"]], ["scene", ["Backdrop", "布景"]],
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
    hood: { name: ["Hood up", "兜帽"], colours: [["#8d99a8", snow], [navy, orange], [orange, blue], [ink, snow], [pink, snow], ["#8fc7a5", snow]], layers: [["hood", "head", cloth, 0]] },
    tiger: { name: ["Tiger hat", "虎头帽"], colours: [["#f59a1b", snow], [red, gold]], layers: [["dome", "head", tigerPaint, 0], ["tigerEars", "head", cloth, 0], ["fluffRim", "head", fur, 1], ["tigerPoms", "head", fur, red]] },
    dragon: { name: ["Dragon horns", "龙角"], colours: [[gold, red], ["#dfe5ee", blue], ["#3fb8a0", orange]], layers: [["horns", "head", metal, 0], ["whiskers", "head", metal, 0], ["mane", "head", fur, 1]] },
    party: { name: ["Party hat", "派对帽"], colours: [[orange, blue], [pink, gold], [jade, snow]], tall: 1, layers: [["partyHat", "head", stripes, 0], ["partyPom", "head", fur, 1]] },
    wizard: { name: ["Wizard hat", "巫师帽"], colours: [["#3b2a7a", gold], [ink, orange], ["#1f6f64", gold]], tall: 1, layers: [["wizardBrim", "head", cloth, 0], ["wizardCone", "head", stars, 0], ["wizardBand", "head", cloth, 1]] },
    cowboy: { name: ["Cowboy hat", "牛仔帽"], colours: [[brown, gold], ["#d8b98a", brown], [ink, red], [pink, snow]], layers: [["cowboyBrim", "head", cloth, 0], ["cowboyCrown", "head", cloth, 0], ["cowboyBand", "head", cloth, 1]] },
    straw: { name: ["Straw hat", "草帽"], colours: [["#ecca7c", red], ["#ecca7c", navy], ["#ecca7c", leaf]], layers: [["strawBrim", "head", bamboo, 0], ["strawTop", "head", bamboo, 0], ["strawBand", "head", cloth, 1]] },
    chef: { name: ["Chef’s hat", "厨师帽"], colours: [[snow, "#ece8dd"], ["#ffd7e2", snow]], tall: 1, layers: [["chefTop", "head", cloth, 0], ["chefBand", "head", cloth, 1]] },
    santa: { name: ["Holiday hat", "圣诞帽"], colours: [[red, snow], [leaf, snow], [blue, snow]], layers: [["santa", "head", cloth, 0], ["fluffRim", "head", fur, 1], ["santaPom", "head", fur, 1]] },
    flowers: { name: ["Flower crown", "花环"], colours: [[pink, "#fff0b8"], [red, gold], [snow, "#b69be8"]], layers: [["vine", "head", cloth, leaf], ["blossomA", "head", cloth, 0], ["blossomB", "head", cloth, 1], ["blossomC", "head", cloth, 0], ["blossomHearts", "head", cloth, gold]] },
    peony: { name: ["Peony", "牡丹"], colours: [["#e8315f", leaf], ["#ffb7cf", leaf], ["#ffd34f", leaf], [snow, leaf]], layers: [["peony", "head", cloth, 0], ["peonyLeaf", "head", cloth, 1]] },
    headphones: { name: ["Headphones", "耳机"], colours: [[ink, orange], [snow, pink], [orange, blue], ["#8a62c4", "#2fe0c8"]], layers: [["headband", "head", glossy, 0], ["earCups", "head", glossy, 1], ["earPads", "head", cloth, 0]] },
    bunny: { name: ["Bunny ears", "兔耳"], colours: [[snow, pink], ["#8b8f99", pink], ["#f7c9d8", "#fff"]], tall: 1, layers: [["thinBand", "head", glossy, 1], ["bunny", "head", fur, 0], ["bunnyIn", "head", cloth, 1]] },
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
    patch: { name: ["Eye patch", "眼罩"], colours: [[ink, ink], [red, ink]], layers: [["patch", "head", cloth, 0], ["patchBand", "head", cloth, 1]] },
  },
  top: {
    tee: { name: ["UFCSA tee", "学联 T 恤"], colours: [["#f8f8f8", "#122a63"], ["#fff1dc", "#c63c09"], ["#dcecff", blue], ["#ffe3ec", "#b02a5b"], ["#e2f5e4", "#1f6b3a"]], tee: 1 },
    hoodie: { name: ["Hoodie", "连帽卫衣"], colours: [["#8d99a8", snow], [navy, orange], [orange, snow], [ink, snow], [pink, snow], ["#8fc7a5", snow], ["#8a62c4", "#ffe07a"], ["#f1e2c4", brown]], layers: jacketOf(hoodieCloth, sleeved + 2, ["hoodDown", "body", cloth, 0], ["pocket", "body", cloth, 0], ["cords", "body", cloth, 1], ["cuff", "arms", knit, 0]) },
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
    lanyard: { name: ["Volunteer badge", "志愿者证"], colours: [[orange, snow], [blue, snow], [jade, snow]], layers: [["lanyard", "body", cloth, 0], ["badge", "body", cardPaint, 1]] },
  },
  back: {
    none: { name: ["None", "无"] },
    cape: { name: ["Cape", "披风"], colours: [[red, gold], [ink, red], [blue, orange], [snow, navy], ["#5a3aa8", gold]], layers: [["cape", "cape", cloth, 0], ["capeTie", "body", cloth, 0]] },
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
    boba: { name: ["Bubble tea", "珍珠奶茶"], colours: [["#d8a877", orange], ["#b9d99a", pink], ["#d9b4e8", "#5a3aa8"]], layers: [["straw", "held", glossy, 1], ["cup", "held", milkTea, 0], ["cupLid", "held", lensed, "#eaf4ff"]] },
    tanghulu: { name: ["Tanghulu", "冰糖葫芦"], colours: [["#d3161f", "#d9b36c"], ["#7bbf4a", "#d9b36c"], ["#f28a1b", "#d9b36c"]], layers: [["berryStick", "held", wood, 1], ["berries", "held", glossy, 0]] },
    envelope: { name: ["Red envelope", "红包"], colours: [["#d3161f", gold], ["#ff5b3a", gold]], twist: 1.2, layers: [["envelope", "held", cloth, 0], ["envelopeGold", "held", metal, 1]] },
    dumpling: { name: ["Dumpling", "饺子"], colours: [["#fbf1da", "#8e2a1c"], ["#cfe6b8", "#2a2620"]], twist: 1.1, layers: [["chopsticks", "held", wood, 1], ["dumpling", "held", cloth, 0]] },
    mic: { name: ["Microphone", "麦克风"], colours: [["#c9ced8", ink], [gold, red], ["#ff8fb8", snow]], layers: [["micHead", "held", knit, 0], ["micBody", "held", glossy, 1]] },
    trophy: { name: ["Trophy", "奖杯"], colours: [[gold, brown], ["#dfe5ee", ink]], twist: 1.2, layers: [["trophyCup", "held", metal, 0], ["trophyBase", "held", wood, 1]] },
    foam: { name: ["Foam finger", "应援手指"], colours: [[orange, blue], [blue, orange]], twist: 1.2, layers: [["foam", "held", cloth, 0]] },
    pennant: { name: ["Pennant", "三角旗"], colours: [[orange, snow], [blue, orange], [red, gold]], twist: 1, layers: [["pennant", "held", pennantPaint, 0], ["pennantPole", "held", wood, brown]] },
    balloon: { name: ["Balloon", "气球"], colours: [[red, snow], [orange, snow], [blue, snow], [pink, snow], [gold, snow]], tall: 2, lift: .2, tilt: -.36, lean: .12, layers: [["balloonString", "held", cloth, "#8b8f99"], ["balloon", "held", glossy, 0]] },
    bouquet: { name: ["Bouquet", "花束"], colours: [["#e8315f", "#ffd0df"], [gold, snow], ["#b69be8", snow]], layers: [["bouquetWrap", "held", cloth, "#f1e2c4"], ["rosesA", "held", cloth, 0], ["rosesB", "held", cloth, 1]] },
    brush: { name: ["Calligraphy brush", "毛笔"], colours: [["#a9743c", ink], ["#2f6a62", ink]], layers: [["brush", "held", wood, 0], ["brushTip", "held", fur, 1]] },
    wand: { name: ["Star wand", "魔法棒"], colours: [[gold, pink], ["#9fe8ff", "#8a62c4"]], twist: 1.2, layers: [["wandStick", "held", glossy, 1], ["wandStar", "held", glow, 0]] },
    basketball: { name: ["Basketball", "篮球"], colours: [["#e0702a", ink], [blue, orange]], layers: [["basketball", "held", ball3, 0]] },
    book: { name: ["Textbook", "课本"], colours: [[blue, snow], [red, snow], ["#2f7a62", snow]], twist: -1.95, layers: [["bookBoard", "held", cloth, 0], ["bookPages", "held", cloth, 1]] },
  },
  friend: {
    none: { name: ["None", "无"] },
    panda: { name: ["Panda", "熊猫"], colours: [["#f7f5ef", "#1b1c22"], ["#f3e2c8", "#7a4a26"]], layers: [["pandaWhite", "friend", fur, 0], ["pandaBlack", "friend", fur, 1], ["pandaEyes", "friend", glossy, snow]] },
    lion: { name: ["Lion dance pup", "小醒狮"], colours: [[red, gold], ["#f3b81f", red], [jade, gold], [blue, "#dfe5ee"]], layers: [["lionBody", "friend", cloth, 0], ["lionFur", "friend", fur, snow], ["lionGold", "friend", metal, 1], ["lionEyes", "friend", glossy, ink]] },
    cat: { name: ["Lucky cat", "招财猫"], colours: [["#fbfaf5", red], [gold, red], ["#2a2b33", red]], layers: [["catBody", "friend", glossy, 0], ["catPaw", "paw", glossy, 0], ["catRed", "friend", glossy, 1], ["catGold", "friend", metal, gold], ["catFace", "friend", glossy, "#5a4636"]] },
    duck: { name: ["Duckling", "小鸭子"], colours: [["#ffd12e", orange], [snow, orange]], layers: [["duckBody", "friend", glossy, 0], ["duckFeet", "friend", glossy, 1], ["duckBeads", "friend", glossy, ink]] },
  },
  // Backdrops are drawn by hub.css.
  scene: {
    moon: { name: ["Campus sun", "校园日出"] }, opera: { name: ["Opera house", "戏台"] }, bamboo: { name: ["Bamboo forest", "竹林"] }, lanterns: { name: ["Lantern night", "灯会"] }, swamp: { name: ["The Swamp", "沼泽"] },
    beach: { name: ["Beach day", "海边"] }, snowy: { name: ["Snow", "雪景"] }, disco: { name: ["Dance floor", "舞池"] }, space: { name: ["Space", "太空"] },
  },
};

// Whole looks in one tap. Anything left out goes back to its default.
export const looks = {
  classic: { name: ["Classic", "经典"], wear: {} },
  wuxia: { name: ["Wuxia hero", "江湖侠客"], wear: { hat: "topknot", top: "wuxia", back: "sword", hand: "fan", scene: "bamboo" } },
  wanderer: { name: ["Wanderer", "独行剑客"], wear: { hat: "bamboo.1", top: "wuxia.1", back: "cape.1", hand: "sword", scene: "bamboo" } },
  emperor: { name: ["Emperor", "皇上驾到"], wear: { hat: "emperor", top: "emperor", neck: "jade", hand: "envelope", friend: "lion", scene: "moon" } },
  opera: { name: ["Opera star", "京剧名角"], wear: { hat: "peony", face: "opera", top: "wuxia.3", back: "flags", hand: "pennant.2", scene: "opera" } },
  newyear: { name: ["Lunar New Year", "新春快乐"], wear: { hat: "tiger.1", top: "tang", neck: "scarf", hand: "lantern", friend: "lion", scene: "lanterns" } },
  scholar: { name: ["Graduate", "毕业快乐"], wear: { hat: "grad", eyes: "round", top: "gown", neck: "medal", hand: "bouquet", scene: "swamp" } },
  gameday: { name: ["Game day", "比赛日"], wear: { hat: "cap", face: "gameday", top: "varsity", neck: "lanyard", hand: "foam", scene: "swamp" } },
  idol: { name: ["Headliner", "顶流"], wear: { hat: "headphones", eyes: "star", top: "hoodie.6", neck: "chain", hand: "mic", scene: "disco" } },
  boba: { name: ["Boba run", "奶茶续命"], wear: { hat: "hood", eyes: "round.1", top: "hoodie", hand: "boba", friend: "duck", scene: "beach" } },
  spring: { name: ["Spring outing", "春日汉服"], wear: { skin: "sakura", hat: "flowers", face: "bridal", top: "hanfu", hand: "umbrella.2", friend: "panda", scene: "bamboo" } },
  pirate: { name: ["Captain", "船长"], wear: { hat: "straw", eyes: "patch", top: "kungfu.3", back: "cape", hand: "trophy", friend: "duck", scene: "beach" } },
  wizard: { name: ["Wizard", "大法师"], wear: { hat: "wizard", eyes: "round", top: "gown.1", hand: "wand", friend: "cat.2", scene: "space" } },
  chef: { name: ["Dumpling chef", "饺子大厨"], wear: { hat: "chef", top: "labcoat", neck: "kerchief", hand: "dumpling", friend: "cat", scene: "moon" } },
};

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
export const pictures = () => [...Object.keys(looks).map((key) => "looks " + key),
  ...slots.filter(([slot]) => slot !== "scene").flatMap(([slot]) => Object.keys(wardrobe[slot]).filter((key) => key !== "none").map((key) => slot + " " + key))];
