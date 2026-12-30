// Draws the Resources page's chalk pictures: the sliding board, and in crayon the ones for the sections below it and for clubs without a photo.
// node tools/board-art.js <folder> writes PNGs (needs Playwright); a second word draws only the pictures whose names start with it.
const { chromium } = require("playwright");
const out = process.argv[2];
let seed = 23, clips = 0;
const rnd = (a = 1) => ((seed = (seed * 16807) % 2147483647) / 2147483647 - .5) * 2 * a;
const chalk = { white: "#f6f7ee", board: "#305f4c", green: "#8fce84", blue: "#8cc3e0", pink: "#f0909c", red: "#e8705f", yellow: "#f4dc7c", orange: "#e8a468" };
const crayon = { white: "#15306b", board: "#ffffff", green: "#4f9a4a", blue: "#3f86c6", pink: "#e0637a", red: "#d2402f", yellow: "#efb52c", orange: "#de7a2c" };
let { white, board, green, blue, pink, red, yellow, orange } = chalk;
const use = (set) => { ({ white, board, green, blue, pink, red, yellow, orange } = set); };
// A line drawn by hand (see byHand): it wavers, swells and thins, and is partly gone over a second time.
const line = (d, c = white, w = 5, again = 1) => `<path data-w="${w}" data-again="${again}" d="${d}" fill="${c}"/>`;
// Colour scribbled with the side of the chalk: one zigzag that is uneven and misses the outline a little.
function scribble(d, c, [x, y, w, h], angle = -55, gap = 11, thick = 7, o = .8) {
  const id = "k" + clips++, r = Math.hypot(w, h) / 2 + 12; let z = `M${-r} ${-r}`, a = -r;
  for (let side = 1; a < r; side = -side) { a += gap * (.55 + Math.abs(rnd(.9))); z += `Q${(a + rnd(6)).toFixed(1)} ${rnd(20).toFixed(1)} ${(a + rnd(4)).toFixed(1)} ${(side * r).toFixed(1)}`; }
  return `<clipPath id="${id}"><path d="${d}" transform="translate(${rnd(5).toFixed(1)} ${rnd(4).toFixed(1)})"/></clipPath><g clip-path="url(#${id})" opacity="${o}"><path d="${d}" fill="${c}" opacity=".2"/><path d="${z}" transform="translate(${x + w / 2} ${y + h / 2}) rotate(${angle + 90})" fill="none" stroke="${c}" stroke-width="${thick}" stroke-linejoin="round"/></g>`;
}
// Wipes the board where a shape stands in front of others.
const wipe = (d) => `<path d="${d}" fill="${board}"/>`;

function palm() {
  let s = ""; const trunk = "M66 612C84 500 112 372 98 214L132 208C152 350 136 500 142 612Z";
  s += wipe(trunk) + scribble(trunk, orange, [66, 208, 80, 404], 12, 15, 8, .65) + line("M66 612C84 500 112 372 99 216", white, 7) + line("M131 210C152 350 134 500 142 610", white, 7);
  for (let i = 0; i < 12; i++) { const y = 246 + i * 30 + rnd(6), l = 104 - Math.max(0, i - 4) * 4 + rnd(3), r = 142 + rnd(3); s += line(`M${l} ${y}Q${(l + r) / 2 + rnd(8)} ${y + 14 + rnd(5)} ${r - (i % 3) * 9} ${y - 3 + rnd(5)}`, white, 4.5, 0); }
  // Fronds: a rib, then leaflets flicked off it one by one.
  for (const [ex, ey, qx, qy, c, n] of [[-70, 220, 40, 100, green, 15], [-40, 340, 40, 190, green, 13], [30, 62, 70, 90, yellow, 9], [226, 70, 170, 74, green, 11], [352, 190, 250, 66, green, 21], [300, 350, 250, 180, green, 18]]) {
    const at = (t) => [(1 - t) ** 2 * 114 + 2 * (1 - t) * t * qx + t * t * ex, (1 - t) ** 2 * 208 + 2 * (1 - t) * t * qy + t * t * ey];
    for (let i = 1; i <= n; i++) { const t = (i + rnd(.25)) / (n + .4), [x, y] = at(t), [nx, ny] = at(t + .02), g = Math.atan2(ny - y, nx - x), l = (44 + rnd(9)) * Math.sin(Math.PI * Math.min(1, t * .8 + .17));
      for (const side of [1, -1]) { const a = g + side * (.85 + rnd(.16)), k = l * (side * Math.cos(g) > 0 ? 1.15 : .75); s += line(`M${x} ${y}Q${x + Math.cos(a) * k * .6} ${y + Math.sin(a) * k * .5} ${x + Math.cos(a) * k} ${y + Math.sin(a) * k + 9}`, c, 7, 0); } }
    s += line(`M114 208Q${qx} ${qy} ${ex} ${ey}`, white, 6);
  }
  return s + ["M92 226c0-26 32-26 32 0s-32 24-32 0Z", "M118 234c2-24 32-22 30 3s-32 22-30-3Z"].map((d) => wipe(d) + scribble(d, orange, [90, 205, 60, 60], 20, 8, 6) + line(d, white, 5)).join("");
}
function sun() {
  const d = "M416 116C414 84 442 64 470 68C502 72 518 98 512 126C506 156 478 170 452 162C430 156 418 140 416 116Z"; let s = scribble(d, pink, [412, 64, 104, 104], -62, 10, 8) + line(d, white, 6);
  [58, 34, 52, 30, 60, 36, 46, 28, 56, 32, 50].forEach((l, i) => { const a = -.3 + i * .571 + rnd(.07), r = 66 + rnd(5); s += line(`M${465 + Math.cos(a) * r} ${116 + Math.sin(a) * r}L${465 + Math.cos(a + rnd(.04)) * (r + l)} ${116 + Math.sin(a + rnd(.04)) * (r + l)}`, yellow, 8, 0); });
  return s;
}
// A Chinese scroll cloud in a couple of strokes.
const cloud = (x, y, k, c = white) => `<g transform="translate(${x} ${y}) scale(${k})">${line("M-58 4C-52-8-74-14-78 0C-82 18-52 24-42 6C-34-30 10-40 22-10C26 8 0 14-2-2", c, 6) + line("M14-24C38-46 78-26 70 2C64 20 42 12 50 0M68-8C96-16 112 8 94 22", c, 6) + line("M-96 28C-40 20 20 34 124 24", c, 6) + line("M-34 44C0 38 40 48 78 41", c, 5, 0)}</g>`;
function bigWave() {
  const body = "M150 624C182 508 250 352 372 338C474 328 530 400 500 474C484 432 430 412 394 446C358 482 382 566 436 624Z";
  let s = wipe(body) + scribble("M150 624C182 508 250 352 372 338C330 410 296 510 300 624Z", blue, [150, 338, 230, 290], -64, 15, 9, .6) + scribble("M394 446C358 482 382 566 436 624H330C318 540 340 450 420 414Z", blue, [320, 414, 130, 210], 80, 12, 8, .5);
  for (const [d, w] of [["M184 616C214 512 272 398 362 366C400 354 440 362 468 390", 5], ["M224 618C246 526 290 432 360 396C392 380 424 380 452 396", 4], ["M262 620C274 548 304 462 366 424", 5], ["M304 618C308 560 326 496 362 456", 4], ["M340 620C340 580 346 544 358 514", 4]]) s += line(d, white, w, .4);
  s += line("M150 622C182 508 250 352 372 338C440 332 490 358 505 404", white, 9) + line("M500 474C484 432 430 412 394 446C358 482 382 566 434 620", white, 8);
  // Foam curls along the lip, each a little different.
  for (const [x, y, a, k] of [[300, 362, -.75, .8], [338, 346, -.45, 1], [380, 336, -.1, 1.1], [424, 340, .2, .95], [464, 358, .55, 1.15], [494, 388, .95, 1], [508, 424, 1.35, 1.2], [502, 466, 1.85, .95]]) s += `<g transform="translate(${x} ${y}) rotate(${a * 57.3}) scale(${k})">${wipe("M-22 4C-24-22 2-40 24-24C36-14 32 4 20 6Z") + line("M-22 6C-26-20 0-42 24-26C40-12 26 8 14-2C10-10 18-14 21-8", white, 7)}</g>`;
  return s + [[348, 292], [400, 276], [462, 300], [530, 340], [552, 392], [544, 452], [566, 430], [430, 306], [318, 318]].map(([x, y], i) => line(`M${x} ${y}q${3 + rnd(3)}-4 6 2`, i % 3 ? white : blue, 7 + rnd(3), 0)).join("");
}
// A lower swell on the other side, still rising.
function swellWave() {
  const body = "M1380 628C1450 590 1500 470 1600 436C1660 418 1702 452 1690 492C1672 470 1636 474 1626 508C1616 552 1660 600 1720 628Z";
  let s = wipe(body) + scribble(body, blue, [1380, 430, 340, 200], -40, 17, 9, .5);
  for (const d of ["M1424 622C1490 580 1530 496 1608 462C1632 452 1654 454 1668 464", "M1478 624C1526 586 1552 528 1606 490", "M1538 624C1566 594 1580 562 1602 534"]) s += line(d, white, 5, .4);
  s += line("M1380 626C1450 590 1500 470 1600 436C1660 418 1702 452 1690 492", white, 8) + line("M1690 492C1672 470 1636 474 1626 508C1616 552 1660 600 1716 624", white, 7);
  for (const [x, y, a, k] of [[1612, 432, -.2, .7], [1650, 430, .15, .8], [1682, 450, .7, .85], [1692, 486, 1.4, .7]]) s += `<g transform="translate(${x} ${y}) rotate(${a * 57.3}) scale(${k})">${wipe("M-22 4C-24-22 2-40 24-24C36-14 32 4 20 6Z") + line("M-22 6C-26-20 0-42 24-26C40-12 26 8 14-2", white, 8)}</g>`;
  return s;
}
// Water: loose rows of strokes, broken off and picked up again.
function water(rows) {
  let s = "";
  for (const [y0, c, w, step] of rows) for (let x = -60 + rnd(50); x < 1960;) {
    let d = `M${x} ${y0 + rnd(4)}`; const n = 2 + Math.round(Math.abs(rnd(3)));
    for (let i = 0; i < n; i++) { const a = step * (1 + rnd(.3)), h = 11 + rnd(5); d += `c${a * .3} ${3 + rnd(2)} ${a * .42} ${-h} ${a * .62} ${-h}s${a * .24} ${h - 1} ${a * .38} ${h + rnd(2)}`; x += a; }
    s += line(d, c, w + rnd(1), .35); x += 16 + Math.abs(rnd(46));
  }
  return s;
}
const seaBase = `<path d="M-20 594C300 584 700 604 1000 592S1700 600 1940 592V700H-20Z" fill="${board}"/>`;
function paperBoat() {
  const hull = "M664 556L712 566L772 562L826 548L796 604L700 608Z", sail = "M712 566L754 494L782 560Z";
  return wipe(hull) + wipe(sail) + scribble("M754 494L782 560L752 564Z", yellow, [710, 494, 72, 72], -70, 9, 7) + scribble("M664 556L712 566L728 606L700 608Z", yellow, [660, 548, 90, 60], -60, 9, 7) + line(sail, white, 6) + line(hull, white, 7) + line("M712 566L742 584L772 562M742 584L748 604", white, 4.5, 0);
}
function gator() {
  // Seen from the side: a long snout, a bump for the eye, a zigzag back and a tail out of the water.
  const body = "M1120 588C1108 566 1118 546 1144 540C1154 530 1170 530 1176 540C1210 540 1232 532 1250 520C1252 488 1296 482 1304 514C1324 520 1340 530 1362 528C1420 512 1480 526 1520 556C1552 576 1586 560 1596 512C1618 552 1606 594 1572 616H1140C1126 608 1122 600 1120 588Z";
  let s = wipe(body) + scribble(body, green, [1110, 484, 500, 134], -58, 13, 9, .85) + line("M1140 616C1122 606 1106 568 1130 546C1138 540 1144 540 1146 539C1156 528 1172 530 1176 540C1210 541 1234 532 1250 520", white, 8) + line("M1248 524C1246 486 1294 478 1304 516C1324 522 1340 532 1362 528", white, 8);
  s += line("M1362 528L1376 506L1390 520L1406 498L1420 516L1438 496L1452 520L1470 504L1482 530L1500 520L1508 548L1524 544L1530 562C1556 574 1586 558 1596 512C1614 548 1606 590 1574 614", white, 7);
  s += line("M1124 584C1160 598 1214 586 1262 566C1276 560 1284 552 1286 542", white, 7) + line("M1150 591L1158 578L1166 592M1186 590L1194 576L1203 588M1222 581L1229 567L1239 577", white, 5, 0);
  return s + line("M1268 512c0-15 19-14 18 0s-18 13-18 0Z", white, 5, 0) + `<path d="M1272 512c1-8 9-7 9 0s-9 7-9 0Z" fill="${white}"/>` + line("M1150 550q5-4 9 1M1292 580C1308 588 1320 582 1330 572", white, 5, 0) + ["M1392 552q8 9 17 0", "M1428 546q8 9 17 1", "M1462 560q8 8 16 0", "M1408 578q9 9 17 0", "M1444 580q9 8 16-1"].map((d) => line(d, white, 4.5, 0)).join("");
}
function tower() {
  const side = "M1724 612L1728 268H1826L1822 612Z", top = "M1716 270L1718 228L1732 186L1744 222L1762 216L1777 156L1793 216L1812 222L1822 184L1838 230L1836 270Z";
  let s = wipe(side) + wipe(top) + scribble(side, orange, [1724, 268, 102, 344], -48, 16, 9, .7) + scribble(top, orange, [1716, 160, 122, 110], -48, 13, 8, .75) + line(side, white, 7) + line(top, white, 7) + wipe("M1754 306c0-28 44-28 44 0s-44 28-44 0Z") + line("M1754 306c0-30 45-29 44 1s-44 28-44-1Z", white, 6) + line("M1776 288V307L1787 314", white, 5, 0);
  for (let r = 0; r < 3; r++) for (const a of [1742, 1786]) { const y = 408 + r * 78 + rnd(3), d = `M${a + rnd(2)} ${y}L${a + 1} ${y - 38}Q${a + 11 + rnd(3)} ${y - 62} ${a + 24} ${y - 38}L${a + 23} ${y + rnd(2)}Z`; s += wipe(d) + scribble(d, yellow, [a, y - 56, 26, 58], -60, 7, 5, .9) + line(d, white, 4.5, 0); }
  return s;
}
function lantern(x, y, k) {
  const d = "M-24 0C-62 10-66 76-22 90L24 88C64 74 60 14 22-1Z";
  return `<g transform="translate(${x} ${y}) scale(${k}) rotate(${rnd(5)})">${line("M2-90L0-14", white, 5, 0) + wipe(d) + scribble(d, red, [-60, 0, 120, 90], -66, 10, 8, .9) + line(d, white, 6) + line("M-9 1C-26 26-24 66-8 88M11 1C26 26 24 64 9 88", white, 4, 0) + line("M-26-1L-25-14L25-15L25-2M-22 91L-21 102L22 101L23 89", yellow, 7) + line("M-10 104L-13 142M1 104L3 150M11 103L15 138", yellow, 5, 0)}</g>`;
}
const bird = (x, y, k) => line(`M${x} ${y}Q${x + 18 * k} ${y - 20 * k} ${x + 28 * k} ${y + 2 * k}Q${x + 42 * k} ${y - 26 * k} ${x + 64 * k} ${y - 9 * k}`, white, 6 * k, 0);
const star = (x, y, r) => line("M" + [0, 2, 4, 1, 3, 5].map((i) => `${x + Math.sin(i * 1.2566) * r + rnd(2)} ${y - Math.cos(i * 1.2566) * r + rnd(2)}`).join("L"), yellow, 5, 0);
const picture = () => cloud(398, 214, .8) + `<g transform="translate(-30 4)">${sun()}</g>` + cloud(1610, 208, .8) + palm() + bird(612, 338, 1) + bird(690, 372, .7) + bird(596, 398, .55) + star(608, 218, 17) + star(1372, 262, 15) + lantern(1476, 74, 1) + lantern(1602, 26, .84) + tower() + bigWave() + swellWave() + seaBase + water([[600, white, 6, 92]]) + paperBoat() + gator() + water([[622, white, 6, 104], [634, blue, 5, 76], [648, white, 6, 118], [662, blue, 5, 84]]);

const bands = [...require("fs").readFileSync(__dirname + "/../public/csa.svg", "utf8").matchAll(/<g fill="(#\w+)">([\s\S]*?)<\/g>/g)].map(([, c, body]) => [c, [...body.matchAll(/d="([^"]+)"/g)].map((m) => m[1])]);
const logo = () => bands.slice(0, 2).map(([c, paths]) => paths.map((d) => scribble(d, c === "#284582" ? "#8db9ee" : "#ef7f78", [170, 170, 420, 470], c === "#284582" ? -52 : -68, 12, 8, .9)).join("")).join("") + bands.slice(0, 2).map(([, paths]) => paths.map((d) => line(d, white, 7, 1)).join("")).join("");
// The gator's speech bubble around "Tap to open".
const bubble = () => { const d = "M60 26C150 8 330 10 420 24C484 36 492 124 430 142L436 142C452 160 470 168 494 174C456 184 414 172 388 150C290 160 160 160 74 146C-2 130 0 40 60 26Z"; return `<path d="${d}" fill="#27523f"/>` + line(d, white, 7); };

const at = (x, y, k, body, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -k : k} ${k})">${body}</g>`;
// Pictures for sections below the board, in crayon on paper.
const solid = (d, c) => `<path d="${d}" fill="${c}"/>`;
const box = (x, y, w, h, r = 8) => `M${x + r} ${y}L${x + w - r} ${y + 1}Q${x + w} ${y} ${x + w} ${y + r}L${x + w - 1} ${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}L${x + r} ${y + h - 1}Q${x} ${y + h} ${x} ${y + h - r}L${x + 1} ${y + r}Q${x} ${y} ${x + r} ${y}Z`;
const face = "M150 30C190 6 226 14 246 40C264 64 262 96 246 118C214 138 150 142 96 138C52 134 24 122 20 100C18 78 44 68 84 66C108 62 126 46 150 30Z";
const sections = {
  // Two student cards on their lanyards: a graduate and a freshman, both gators.
  mentor: () => {
    const card = (tint, strap, hat) => {
      const c = box(0, 0, 214, 292, 16), photo = box(36, 62, 142, 122, 5), id = "p" + clips++;
      return solid("M88 -190L104 -192L114 -22L98 -20ZM150 -190L134 -192L104 -22L120 -20Z", strap) + line("M88 -190L98 -20M104 -192L114 -22M150 -190L120 -20M134 -192L104 -22", white, 5, 0) + solid(box(90, -26, 38, 40, 6), "#ffffff") + line(box(90, -26, 38, 40, 6), white, 6)
        + solid(c, "#ffffff") + `<clipPath id="${id}"><path d="${c}"/></clipPath><g clip-path="url(#${id})">${solid("M0 0H214V46H0Z", tint)}</g>` + line("M4 46H210", white, 5) + line(c, white, 8) + solid(photo, "#fbe9b4") + `<clipPath id="${id}b"><path d="${photo}"/></clipPath>`
        + `<g clip-path="url(#${id}b)">${at(46, 100, .5, solid("M176 120C216 116 262 124 290 200H150Z", tint) + solid(face, "#ffffff") + scribble(face, green, [20, 14, 242, 126], -50, 13, 10, 1) + line("M160 128C158 160 154 180 150 200M250 112C272 140 286 170 290 200", white, 11) + line(face, white, 13) + line("M34 108C74 120 130 118 172 102", white, 10, 0) + solid("M150 42a26 28 0 1 0 52 0a26 28 0 1 0-52 0Z", "#ffffff") + line("M150 42a26 28 0 1 0 52 0a26 28 0 1 0-52 0Z", white, 10) + solid("M160 46a9 11 0 1 0 18 0a9 11 0 1 0-18 0Z", white) + solid("M36 84a5 5 0 1 0 10 0a5 5 0 1 0-10 0Z", white) + hat)}</g>` + line(photo, white, 6)
        + line("M52 210C90 206 130 212 162 208", white, 9) + line("M66 236H148", tint, 7) + line("M34 262V276M42 262V276M48 262V276M58 262V276M64 262V276M74 262V276M80 262V276M90 262V276M100 262V276M106 262V276M118 262V276M124 262V276M134 262V276M144 262V276M150 262V276M162 262V276M168 262V276M178 262V276", white, 4, 0);
    };
    const cap = solid("M170 -4L222 -26L280 2L226 26Z", red) + line("M170 -4L222 -26L280 2L226 26Z", white, 10) + line("M276 4L282 50", yellow, 9), sprout = line("M222 14C222 -10 224 -20 226 -30", green, 10) + solid("M226 -26C206 -52 190 -40 196 -26C204 -18 216 -20 226 -26ZM226 -28C240 -58 262 -48 256 -32C248 -20 238 -22 226 -28Z", green) + line("M226 -26C206 -52 190 -40 196 -26C204 -18 216 -20 226 -26ZM226 -28C240 -58 262 -48 256 -32C248 -20 238 -22 226 -28Z", white, 7);
    return `<g transform="translate(372 166) rotate(6)">${card("#f0a05a", "#f0a05a", sprout)}</g><g transform="translate(70 150) rotate(-5)">${card("#7fb2e2", "#7fb2e2", cap)}</g>`; },
  // A Chinese personnel file (档案袋): kraft paper, a string wound around two red buttons, a résumé on its way in.
  career: () => {
    const paper = "M196 26L452 18L460 250L204 256Z", bag = "M146 142L494 138C498 250 497 380 492 466L150 468C145 360 144 250 146 142Z", flap = "M146 142L494 138L468 212C390 220 250 220 172 214Z", button = (y) => { const d = `M303 ${y}c0-22 34-22 34 0s-34 22-34 0Z`; return solid(d, red) + line(d, white, 6) + line(`M316 ${y - 1}h8`, white, 5, 0); };
    let rows = ""; for (let i = 0; i < 3; i++) rows += line(`M206 ${376 + i * 30}C280 ${374 + i * 30} 360 ${378 + i * 30} 434 ${375 + i * 30}`, red, 5, 0);
    return `<g transform="rotate(4 320 140)">${solid(paper, "#ffffff") + line(paper, white, 6) + solid("M222 48h52v62h-52Z", "#cfe2f4") + line("M222 48h52v62h-52Z", white, 5) + line("M238 74c0-14 20-14 20 0s-20 14-20 0ZM228 108c4-22 36-22 42 0", white, 5, 0) + line("M296 58H424", white, 9) + line("M296 82H412M296 102H394M224 130H430", blue, 6, 0)}</g>`
      + solid(bag, "#dfb274") + scribble(bag, "#c88f4b", [146, 138, 350, 330], -62, 15, 7, .5) + line(bag, white, 8) + solid(flap, "#e6bd84") + scribble(flap, "#c88f4b", [146, 138, 350, 82], -40, 13, 7, .5) + line(flap, white, 7)
      + line("M320 186C288 200 290 236 320 254C352 236 352 202 320 186C284 214 284 240 320 262C356 244 356 208 320 186M326 262C352 292 340 310 356 332", "#f8f3e6", 7) + button(186) + button(254) + rows; },
  // Three lockers, one left open.
  sports: () => {
    const door = (x, c) => { const d = box(x, 22, 150, 430, 5); return solid(d, c) + scribble(d, "#2f6fae", [x, 22, 150, 430], -58, 17, 7, .38) + line(d, white, 8) + line(`M${x + 38} 62h74M${x + 38} 82h74M${x + 38} 102h74`, white, 7, 0) + solid(box(x + 58, 126, 36, 22, 3), "#fdf6dd") + line(box(x + 58, 126, 36, 22, 3), white, 5) + solid(box(x + 118, 220, 14, 46, 6), yellow) + line(box(x + 118, 220, 14, 46, 6), white, 5); };
    const inside = box(204, 22, 150, 430, 5), swing = "M354 22L420 2L422 474L354 452Z", ball = "M226 384c0-66 104-66 104 0s-104 66-104 0Z", bat = "M248 172C226 146 240 110 274 106C312 104 328 140 312 168L296 184L306 222L286 228L274 190C264 188 254 182 248 172Z", bottle = "M306 262h26l4 18v38h-34v-38Z";
    return door(50, "#8fbfe8") + door(420, "#8fbfe8") + solid(inside, "#fff3cf") + scribble(inside, "#d9b96a", [204, 22, 150, 430], 0, 24, 8, .3) + solid(ball, "#ffffff") + scribble(ball, orange, [226, 330, 104, 106], -55, 11, 9, 1) + line(ball, white, 7) + line("M278 335C282 360 280 410 277 433M227 384C260 386 300 382 329 384M242 350C264 368 264 402 242 420M314 350C292 368 292 402 314 420", white, 5, 0)
      + solid(bat, "#ffffff") + scribble(bat, red, [236, 104, 84, 90], -55, 10, 9, 1) + line(bat, white, 7) + line("M264 192L304 178", white, 5, 0) + line("M208 232H350M208 320H350", white, 8) + solid(bottle, "#bfe0c0") + line(bottle, white, 6) + line("M310 252h18", green, 10) + line("M222 312c-2-26 4-40 22-42s36 14 34 42Z", white, 6) + scribble("M222 312c-2-26 4-40 22-42s36 14 34 42Z", pink, [220, 268, 60, 46], -40, 9, 8, 1) + line(inside, white, 8)
      + solid(swing, "#79aedd") + scribble(swing, "#2f6fae", [354, 2, 68, 472], -70, 14, 7, .5) + line(swing, white, 8) + solid("M368 120L406 114L406 176L368 178Z", "#ffffff") + scribble("M368 120L406 114L406 176L368 178Z", yellow, [368, 114, 40, 64], -50, 9, 7, 1) + line("M368 120L406 114L406 176L368 178Z", white, 5) + line("M20 462C200 456 420 468 622 460", white, 7); },
};

// Clubs without a photo, on a 120 x 90 sheet: [name, colour, shapes]. The page turns them into hand strokes (see trace).
const clubs = [
  ['band', 'orange', '<path class="fill" d="M44 47c-9-3-19 3-19 13 0 11 11 17 21 13 9-3 10-10 17-14 6-4 5-11 0-15-6-5-12 5-19 3z"/><path d="M58 47 96 14m-34 37 38-33m-9-9 13 13-6 5-12-12zM34 61l9 9"/><circle cx="50" cy="56" r="5"/>'],
  ['dance', 'pink', '<circle class="fill" cx="63" cy="16" r="7"/><path d="M62 24c-3 10-1 15-6 25m6-22c9 4 16 1 24-8M61 29c-9 0-15 5-19 14m14 6c8 5 10 14 7 28m-7-28c-6 7-11 12-24 13"/><path class="fill" d="M86 19c14-8 20 6 11 12s-17 6-10 15 18 4 20-3c-1 13-19 17-26 6s8-16 13-21-1-10-8-9z"/>'],
  ['sing', 'red', '<rect class="fill" x="48" y="10" width="24" height="40" rx="12"/><path d="M40 38c0 28 40 28 40 0M60 59v18m-13 0h26M49 24h22M49 34h22M18 30q8 8 0 20m-8-27q14 16 0 34m92-27q-8 8 0 20m8-27q-14 16 0 34"/>'],
  ['music', 'green', '<path class="fill" d="M60 34c-19 5-25 25-15 38 7 9 23 9 30 0 10-13 4-33-15-38z"/><path d="M55 35V12h10v23M50 16h-6m6 8h-6m32-8h-6m6 8h-6M57 35v34m6-34v34M50 69h20M50 44h20M48 52h24"/>'],
  ['games', 'yellow', '<path class="fill" d="m22 34 24-10 20 14-3 26-25 10-19-15z"/><path d="m22 34 19 14 25-10M41 48l-3 26"/><rect class="fill" x="72" y="26" width="26" height="38" rx="3" transform="rotate(12 85 45)"/><path d="M85 36c-10 9-6 16-1 13l-3 7h8l-2-7c6 4 8-6-2-13z"/><g class="ink"><circle cx="30" cy="51" r="2.4"/><circle cx="34" cy="64" r="2.4"/><circle cx="53" cy="56" r="2.4"/><circle cx="44" cy="35" r="2.4"/></g>'],
  ['basketball', 'orange', '<circle class="fill" cx="60" cy="46" r="30"/><path d="M30 46h60M60 16v60M39 25c14 12 14 30 0 42m42-42c-14 12-14 30 0 42"/>'],
  ['soccer', 'blue', '<circle class="fill" cx="60" cy="46" r="30"/><path class="ink" d="m60 34 11 8-4 13H53l-4-13z"/><path d="M60 34V17m11 25 17-5M67 55l10 14M53 55 43 69m6-27-17-5"/>'],
  ['badminton', 'red', '<path class="fill" d="M46 52 26 18l13-5 10 6 11-9 11 9 10-6 13 5-20 34z"/><path class="fill" d="M46 52h28c2 26-30 26-28 0z"/><path d="m39 13 15 39m-5-33 7 33M60 10v42m11-33-7 33m17-39L66 52M35 32h50"/>'],
  ['esports', 'green', '<path class="fill" d="M36 26h48c14 0 22 40 13 45-8 4-14-11-22-11H45c-8 0-14 15-22 11-9-5-1-45 13-45z"/><path d="M42 36v14m-7-7h14m6-17v-8h10v8"/><circle cx="76" cy="38" r="3.4"/><circle cx="84" cy="46" r="3.4"/>'],
  ['club', 'yellow', '<path class="fill" d="m60 12 10 22 24 3-18 16 5 24-21-12-21 12 5-24-18-16 24-3z"/>'],
];
// In the page: replaces each club's shapes with long lines five times the size, and scribbles colour into the filled ones.
function trace(colour) {
  const svg = document.querySelector("svg"), at = (p) => `${(p.x * 5).toFixed(1)} ${(p.y * 5).toFixed(1)}`, make = (d) => { const node = document.createElementNS("http://www.w3.org/2000/svg", "path"); node.setAttribute("d", d); return node; };
  const cuts = [], found = [];
  for (const shape of svg.querySelectorAll("#club :is(path, circle, rect)")) {
    const turn = shape.getCTM(), base = svg.querySelector("#club").getCTM().inverse().multiply(turn), look = shape.closest(".fill") ? "fill" : shape.closest(".ink") ? "ink" : "";
    // Each move starts a line of its own; a relative one counts from where the last line ended.
    const parts = shape.localName !== "path" ? [shape] : []; let from = { x: 0, y: 0 };
    if (!parts.length) for (const part of shape.getAttribute("d").split(/(?=[Mm])/)) {
      const [, x, y, rest] = /^[Mm]\s*(-?[\d.]+)[\s,]*(-?[\d.]+)([^]*)/.exec(part), start = part[0] === "M" ? { x: +x, y: +y } : { x: from.x + +x, y: from.y + +y };
      const node = make(`M${start.x} ${start.y}${/^\s*[-\d]/.test(rest) ? (part[0] === "M" ? "L" : "l") : ""}${rest}`); parts.push(node);
      from = /z\s*$/i.test(rest) ? start : node.getPointAtLength(node.getTotalLength());
    }
    const lines = parts.map((node) => { const length = node.getTotalLength(), n = Math.max(3, Math.ceil(length)); return "M" + Array.from({ length: n + 1 }, (_, i) => at(new DOMPoint(...(({ x, y }) => [x, y])(node.getPointAtLength(length * i / n))).matrixTransform(base))).join("L"); }).join("");
    found.push([look, lines]);
  }
  svg.querySelector("#club").remove();
  return found;
}
// A crayon stroke to go under a name; the page colours it.
const underline = () => line("M8 16C120 6 260 22 392 10", "#000", 9, 1) + line("M40 25C150 19 260 28 350 21", "#000", 5, 0);

// In the page: draws every line path as hand strokes. Each one drifts off the true path, varies in width and may be retraced.
function byHand() {
  let s = 91; const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const path of document.querySelectorAll("path[data-w]")) {
    const width = +path.dataset.w, shapes = [];
    const trace = (whole, from, to, w, drift) => {
      const length = whole.getTotalLength(), n = Math.max(6, Math.ceil(length * (to - from) / 3)), a = [], b = [], f = [0, 1, 2, 3].map(() => rand() * 6.3), small = Math.min(1, length / 160);
      for (let i = 0; i <= n; i++) {
        const t = i / n, at = length * (from + (to - from) * t), p = whole.getPointAtLength(at), q = whole.getPointAtLength(Math.min(length, at + .8)), o = whole.getPointAtLength(Math.max(0, at - .8)), l = Math.hypot(q.x - o.x, q.y - o.y) || 1, nx = -(q.y - o.y) / l, ny = (q.x - o.x) / l;
        const off = drift * small * (Math.sin(at / 37 + f[0]) + .6 * Math.sin(at / 15 + f[1])), half = w / 2 * (.72 + .22 * Math.sin(at / 52 + f[2]) + .12 * Math.sin(at / 11 + f[3])) * Math.min(1, .35 + Math.sin(Math.PI * t) * 2.4);
        a.push(`${(p.x + nx * (off + half)).toFixed(1)} ${(p.y + ny * (off + half)).toFixed(1)}`); b.push(`${(p.x + nx * (off - half)).toFixed(1)} ${(p.y + ny * (off - half)).toFixed(1)}`);
      }
      shapes.push(`M${a.join("L")}L${b.reverse().join("L")}Z`);
    };
    for (const part of path.getAttribute("d").split(/(?=M)/)) {
      const whole = document.createElementNS("http://www.w3.org/2000/svg", "path"); whole.setAttribute("d", part);
      trace(whole, 0, 1, width, 1.5);
      if (rand() < +path.dataset.again) { const from = rand() * .45; trace(whole, from, Math.min(1, from + .3 + rand() * .4), width * .5, 3); }
    }
    path.removeAttribute("data-w"); path.setAttribute("d", shapes.join(""));
  }
}
// Chalk: crumbly edges, and grain where the board shows through.
const page = ([x, y, w, h], body, [pw, ph]) => `<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}" viewBox="${x} ${y} ${w} ${h}"><filter id="chalk" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="3" result="grit"/><feDisplacementMap in="SourceGraphic" in2="grit" scale="4" xChannelSelector="G" yChannelSelector="R" result="rough"/>
  <feColorMatrix in="grit" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 7 0 -2.750" result="holes"/><feComposite in="rough" in2="holes" operator="in" result="top"/><feComponentTransfer in="rough" result="under"><feFuncA type="linear" slope=".5"/></feComponentTransfer>
  <feMerge><feMergeNode in="under"/><feMergeNode in="top"/></feMerge></filter><g filter="url(#chalk)">${body}</g></svg></body>`;
(async () => {
  const browser = await chromium.launch();
  const big = [["picture", [0, 0, 1920, 670], [1920, 670], picture], ["logo", [168, 170, 420, 466], [560, 621], logo], ["bubble", [0, 0, 500, 190], [500, 190], bubble]];
  const all = [...big.map((entry) => [...entry, chalk]), ["underline", [0, 0, 400, 32], [400, 32], underline, chalk], ...Object.entries(sections).map(([name, draw]) => ["section-" + name, [0, 0, 640, 480], [640, 480], draw, crayon])];
  use(crayon);
  for (const [name, colour, shapes] of clubs) {
    const tab = await browser.newPage(); await tab.setContent(`<svg width="120" height="90"><g id="club">${shapes}</g></svg>`);
    const found = await tab.evaluate(trace), tint = { orange, pink, red, green, yellow, blue }[colour]; await tab.close();
    all.push(["club-" + name, [0, 0, 600, 450], [600, 450], () => found.map(([look, d]) => (look ? wipe(d) + scribble(d, look === "ink" ? white : tint, [0, 0, 600, 450], -52, look === "ink" ? 5 : 13, 9, .95) : "") + line(d, white, look === "ink" ? 6 : 10, .6)).join(""), crayon]);
  }
  for (const [name, box, size, draw, set] of all) {
    if (process.argv[3] && !name.startsWith(process.argv[3])) continue;
    use(set); const body = draw();
    const tab = await browser.newPage({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 1.5 });
    await tab.setContent(page(box, body, size));
    await tab.evaluate(byHand);
    await tab.screenshot({ path: `${out}/${name}.png`, omitBackground: true });
  }
  await browser.close();
})();
