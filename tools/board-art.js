// Draws the Resources page's fine-line comic pictures, for the sliding board and the sections below it: node tools/board-art.js <folder> writes PNGs (needs Playwright).
const { chromium } = require("playwright");
const out = process.argv[2];
let seed = 23, clips = 0;
const rnd = (a = 1) => ((seed = (seed * 16807) % 2147483647) / 2147483647 - .5) * 2 * a;
const white = "#fdfef8", board = "#305f4c", night = "#153c2e", green = "#7dbd78", blue = "#7db7d8", pink = "#ee8a98", red = "#dc5f52", yellow = "#f3d671", orange = "#dc9258";
// A pen line (see byHand): fine, swelling in the middle and tapering to its ends.
const line = (d, c = white, w = 5) => `<path data-w="${(w * .62).toFixed(2)}" d="${d}" fill="${c}"/>`;
// Flat colour with a comic shadow along the side away from the light, edged with fine hatching.
function shade(d, c, [x, y, w, h], angle = -55, depth = .13) {
  const id = "k" + clips++, cut = Math.min(w, h) * depth, away = (n) => `translate(${(-cut * n).toFixed(1)} ${(-cut * n * .8).toFixed(1)})`; let hatch = "";
  const r = Math.hypot(w, h) / 2 + 10; for (let a = -r; a < r; a += 6.5) hatch += `M${(a + rnd(.8)).toFixed(1)} ${-r}V${r.toFixed(1)}`;
  const mask = (n, name) => `<mask id="${id + name}" maskUnits="userSpaceOnUse" x="${x - 60}" y="${y - 60}" width="${w + 120}" height="${h + 120}"><path d="${d}" fill="#fff"/><path d="${d}" fill="#000" transform="${away(n)}"/></mask>`;
  return `${mask(1, "a")}${mask(2.1, "b")}<path d="${d}" fill="${c}"/><g mask="url(#${id}b)"><path d="${hatch}" transform="translate(${x + w / 2} ${y + h / 2}) rotate(${angle + 90})" fill="none" stroke="${night}" stroke-width="1.500" opacity=".75"/></g><path d="${d}" fill="${night}" opacity=".62" mask="url(#${id}a)"/>`;
}
// Wipes the board where a shape stands in front of others.
const wipe = (d) => `<path d="${d}" fill="${board}"/>`;

function palm() {
  let s = ""; const trunk = "M66 612C84 500 112 372 98 214L132 208C152 350 136 500 142 612Z";
  s += wipe(trunk) + shade(trunk, orange, [66, 208, 80, 404], 12) + line("M66 612C84 500 112 372 99 216", white, 7) + line("M131 210C152 350 134 500 142 610", white, 7);
  for (let i = 0; i < 22; i++) { const y = 240 + i * 16.8 + rnd(3), l = 104 - Math.max(0, i - 7) * 2.3 + rnd(3), r = 142 + rnd(3); s += line(`M${l} ${y}Q${(l + r) / 2 + rnd(8)} ${y + 14 + rnd(5)} ${r - (i % 3) * 11} ${y - 3 + rnd(5)}`, white, 4.5, 0); }
  // Fronds: a rib, then leaflets flicked off it one by one.
  for (const [ex, ey, qx, qy, c, m] of [[-70, 220, 40, 100, green, 15], [-40, 340, 40, 190, green, 13], [30, 62, 70, 90, yellow, 9], [226, 70, 170, 74, green, 11], [352, 190, 250, 66, green, 21], [300, 350, 250, 180, green, 18]]) {
    const at = (t) => [(1 - t) ** 2 * 114 + 2 * (1 - t) * t * qx + t * t * ex, (1 - t) ** 2 * 208 + 2 * (1 - t) * t * qy + t * t * ey];
    const n = m * 2; for (let i = 1; i <= n; i++) { const t = (i + rnd(.2)) / (n + .4), [x, y] = at(t), [nx, ny] = at(t + .02), g = Math.atan2(ny - y, nx - x), l = (44 + rnd(9)) * Math.sin(Math.PI * Math.min(1, t * .8 + .17));
      for (const side of [1, -1]) { const a = g + side * (.85 + rnd(.16)), k = l * (side * Math.cos(g) > 0 ? 1.15 : .75); s += line(`M${x} ${y}Q${x + Math.cos(a) * k * .6} ${y + Math.sin(a) * k * .5} ${x + Math.cos(a) * k} ${y + Math.sin(a) * k + 9}`, c, 7, 0); } }
    s += line(`M114 208Q${qx} ${qy} ${ex} ${ey}`, white, 6);
  }
  return s + ["M92 226c0-26 32-26 32 0s-32 24-32 0Z", "M118 234c2-24 32-22 30 3s-32 22-30-3Z"].map((d) => wipe(d) + shade(d, orange, [90, 205, 60, 60], 20) + line(d, white, 5)).join("");
}
function sun() {
  const d = "M416 116C414 84 442 64 470 68C502 72 518 98 512 126C506 156 478 170 452 162C430 156 418 140 416 116Z"; let s = shade(d, pink, [412, 64, 104, 104], -62) + line(d, white, 6);
  [58, 34, 52, 30, 60, 36, 46, 28, 56, 32, 50].forEach((l, i) => { const a = -.3 + i * .571 + rnd(.07), r = 66 + rnd(5); s += line(`M${465 + Math.cos(a) * r} ${116 + Math.sin(a) * r}L${465 + Math.cos(a + rnd(.04)) * (r + l)} ${116 + Math.sin(a + rnd(.04)) * (r + l)}`, yellow, 8, 0); });
  return s;
}
// A Chinese scroll cloud in a couple of strokes.
const cloud = (x, y, k, c = white) => `<g transform="translate(${x} ${y}) scale(${k})">${line("M-58 4C-52-8-74-14-78 0C-82 18-52 24-42 6C-34-30 10-40 22-10C26 8 0 14-2-2", c, 6) + line("M14-24C38-46 78-26 70 2C64 20 42 12 50 0M68-8C96-16 112 8 94 22", c, 6) + line("M-96 28C-40 20 20 34 124 24", c, 6) + line("M-34 44C0 38 40 48 78 41", c, 5, 0)}</g>`;
function bigWave() {
  const body = "M150 624C182 508 250 352 372 338C474 328 530 400 500 474C484 432 430 412 394 446C358 482 382 566 436 624Z";
  let s = wipe(body) + shade(body, blue, [150, 338, 354, 290], -64, .1);
  // Lines follow the water from the back of the wave, over the top and into the curl.
  for (let i = 1; i < 19; i++) { const t = i / 19, m = (a, b) => (a + (b - a) * t).toFixed(1); s += line(`M${m(150, 436)} 622C${m(182, 382)} ${m(508, 560)} ${m(250, 352)} ${m(352, 480)} ${m(372, 398)} ${m(338, 444)}C${m(430, 424)} ${m(332, 420)} ${m(478, 470)} ${m(352, 424)} ${m(502, 496) - (i % 3) * 7} ${m(396, 462) - (i % 3) * 8}`, i % 4 ? white : night, i % 3 ? 3 : 4.5); }
  s += line("M150 622C182 508 250 352 372 338C440 332 490 358 505 404", white, 9) + line("M500 474C484 432 430 412 394 446C358 482 382 566 434 620", white, 8);
  // Foam curls along the lip, each a little different.
  for (const [x, y, a, k] of [[300, 362, -.75, .8], [338, 346, -.45, 1], [380, 336, -.1, 1.1], [424, 340, .2, .95], [464, 358, .55, 1.15], [494, 388, .95, 1], [508, 424, 1.35, 1.2], [502, 466, 1.85, .95]]) s += `<g transform="translate(${x} ${y}) rotate(${a * 57.3}) scale(${k})">${wipe("M-22 4C-24-22 2-40 24-24C36-14 32 4 20 6Z") + line("M-22 6C-26-20 0-42 24-26C40-12 26 8 14-2C10-10 18-14 21-8", white, 7)}</g>`;
  return s + [[348, 292], [400, 276], [462, 300], [530, 340], [552, 392], [544, 452], [566, 430], [430, 306], [318, 318]].map(([x, y], i) => line(`M${x} ${y}q${3 + rnd(3)}-4 6 2`, i % 3 ? white : blue, 7 + rnd(3), 0)).join("");
}
// A lower swell on the other side, still rising.
function swellWave() {
  const body = "M1380 628C1450 590 1500 470 1600 436C1660 418 1702 452 1690 492C1672 470 1636 474 1626 508C1616 552 1660 600 1720 628Z";
  let s = wipe(body) + shade(body, blue, [1380, 430, 340, 200], -40);
  for (let i = 1; i < 14; i++) { const t = i / 14, m = (a, b) => (a + (b - a) * t).toFixed(1); s += line(`M${m(1380, 1720)} 626C${m(1450, 1650)} ${m(590, 598)} ${m(1500, 1616)} ${m(470, 550)} ${m(1600, 1628)} ${m(436, 506)}C${m(1640, 1640)} ${m(424, 482)} ${m(1672, 1664)} ${m(434, 474)} ${m(1686, 1686)} ${m(462, 488)}`, i % 4 ? white : night, i % 3 ? 3 : 4.5); }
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
  return shade(sail, "#f7f3e2", [712, 494, 70, 72], -60, .16) + shade(hull, "#f7f3e2", [664, 548, 162, 60], -60, .2) + line(sail, white, 6) + line(hull, white, 7) + line("M712 566L742 584L772 562M742 584L748 604M754 498L742 560", night, 4);
}
function gator() {
  // Seen from the side: a long snout, a bump for the eye, a zigzag back and a tail out of the water.
  const body = "M1120 588C1108 566 1118 546 1144 540C1154 530 1170 530 1176 540C1210 540 1232 532 1250 520C1252 488 1296 482 1304 514C1324 520 1340 530 1362 528C1420 512 1480 526 1520 556C1552 576 1586 560 1596 512C1618 552 1606 594 1572 616H1140C1126 608 1122 600 1120 588Z";
  const spikes = "M1362 528L1376 506L1390 520L1406 498L1420 516L1438 496L1452 520L1470 504L1482 530L1500 520L1508 548L1524 544L1530 562L1520 580H1362Z";
  let s = wipe(spikes) + shade(spikes, yellow, [1362, 496, 170, 70], -58, .06) + wipe(body) + shade(body, green, [1110, 484, 500, 134], -58) + line("M1140 616C1122 606 1106 568 1130 546C1138 540 1144 540 1146 539C1156 528 1172 530 1176 540C1210 541 1234 532 1250 520", white, 8) + line("M1248 524C1246 486 1294 478 1304 516C1324 522 1340 532 1362 528", white, 8);
  s += line("M1362 528L1376 506L1390 520L1406 498L1420 516L1438 496L1452 520L1470 504L1482 530L1500 520L1508 548L1524 544L1530 562C1556 574 1586 558 1596 512C1614 548 1606 590 1574 614", white, 7);
  s += line("M1124 584C1160 598 1214 586 1262 566C1276 560 1284 552 1286 542", white, 7) + line("M1150 591L1158 578L1166 592M1186 590L1194 576L1203 588M1222 581L1229 567L1239 577", white, 5, 0);
  return s + line("M1268 512c0-15 19-14 18 0s-18 13-18 0Z", white, 5, 0) + `<path d="M1272 512c1-8 9-7 9 0s-9 7-9 0Z" fill="${white}"/>` + line("M1150 550q5-4 9 1M1292 580C1308 588 1320 582 1330 572", white, 5, 0) + Array.from({ length: 4 }, (_, r) => Array.from({ length: 13 - r }, (_, i) => line(`M${1352 + i * 13.5 + r % 2 * 7} ${546 + r * 13 - Math.sin((i + 1) / 14 * Math.PI) * 8}q6 7 12 0`, night, 3.4)).join("")).join("") + Array.from({ length: 7 }, (_, i) => line(`M${1534 + i * 9} ${572 - i * 5}q7 5 13 ${-1 - i}`, night, 3)).join("") + Array.from({ length: 5 }, (_, i) => line(`M${1166 + i * 17} ${550 - i}q5 4 10 0`, night, 3)).join("");
}
function tower() {
  const side = "M1724 612L1728 268H1826L1822 612Z", top = "M1716 270L1718 228L1732 186L1744 222L1762 216L1777 156L1793 216L1812 222L1822 184L1838 230L1836 270Z";
  let s = wipe(side) + wipe(top) + shade(side, orange, [1724, 268, 102, 344], -48) + shade(top, orange, [1716, 160, 122, 110], -48) + line(side, white, 7) + line(top, white, 7) + wipe("M1754 306c0-28 44-28 44 0s-44 28-44 0Z") + line("M1754 306c0-30 45-29 44 1s-44 28-44-1Z", white, 6) + line("M1776 288V307L1787 314", white, 5, 0);
  for (let r = 0; r < 28; r++) for (let i = 0; i < 4; i++) if (rnd() > -.35) s += line(`M${1732 + i * 24 + r % 2 * 9} ${344 + r * 9.4}h${12 + rnd(4)}`, night, 2.6);
  for (let r = 0; r < 3; r++) for (const a of [1742, 1786]) { const y = 408 + r * 78 + rnd(3), d = `M${a + rnd(2)} ${y}L${a + 1} ${y - 38}Q${a + 11 + rnd(3)} ${y - 62} ${a + 24} ${y - 38}L${a + 23} ${y + rnd(2)}Z`; s += wipe(d) + shade(d, yellow, [a, y - 56, 26, 58], -60) + line(d, white, 4.5, 0); }
  return s;
}
function lantern(x, y, k) {
  const d = "M-24 0C-62 10-66 76-22 90L24 88C64 74 60 14 22-1Z";
  return `<g transform="translate(${x} ${y}) scale(${k}) rotate(${rnd(5)})">${line("M2-90L0-14", white, 5, 0) + wipe(d) + shade(d, red, [-60, 0, 120, 90], -66) + line(d, white, 6) + line("M-9 1C-26 26-24 66-8 88M11 1C26 26 24 64 9 88", white, 4, 0) + line("M-26-1L-25-14L25-15L25-2M-22 91L-21 102L22 101L23 89", yellow, 7) + line("M-10 104L-13 142M1 104L3 150M11 103L15 138", yellow, 5, 0)}</g>`;
}
const bird = (x, y, k) => line(`M${x} ${y}Q${x + 18 * k} ${y - 20 * k} ${x + 28 * k} ${y + 2 * k}Q${x + 42 * k} ${y - 26 * k} ${x + 64 * k} ${y - 9 * k}`, white, 6 * k, 0);
const star = (x, y, r) => line("M" + [0, 2, 4, 1, 3, 5].map((i) => `${x + Math.sin(i * 1.2566) * r + rnd(2)} ${y - Math.cos(i * 1.2566) * r + rnd(2)}`).join("L"), yellow, 5, 0);
const picture = () => cloud(398, 214, .8) + `<g transform="translate(-30 4)">${sun()}</g>` + cloud(1610, 208, .8) + palm() + bird(612, 338, 1) + bird(690, 372, .7) + bird(596, 398, .55) + star(608, 218, 17) + star(1372, 262, 15) + lantern(1476, 74, 1) + lantern(1602, 26, .84) + tower() + bigWave() + swellWave() + seaBase + water([[598, white, 5, 92], [606, blue, 4, 70]]) + paperBoat() + gator() + water([[616, white, 5, 104], [623, blue, 4, 76], [631, white, 4, 130], [639, blue, 4, 90], [647, white, 5, 118], [655, blue, 4, 84], [663, white, 4, 110]]);

const bands = [...require("fs").readFileSync(__dirname + "/../public/csa.svg", "utf8").matchAll(/<g fill="(#\w+)">([\s\S]*?)<\/g>/g)].map(([, c, body]) => [c, [...body.matchAll(/d="([^"]+)"/g)].map((m) => m[1])]);
const logo = () => bands.slice(0, 2).map(([c, paths]) => paths.map((d) => shade(d, c === "#284582" ? "#8db9ee" : "#ef7f78", [170, 170, 420, 470], c === "#284582" ? -52 : -68, .032)).join("")).join("") + bands.slice(0, 2).map(([, paths]) => paths.map((d) => line(d, white, 7, 1)).join("")).join("");
// The gator's speech bubble around "Tap to open".
const bubble = () => { const d = "M60 26C150 8 330 10 420 24C484 36 492 124 430 142L436 142C452 160 470 168 494 174C456 184 414 172 388 150C290 160 160 160 74 146C-2 130 0 40 60 26Z"; return `<path d="${d}" fill="#27523f"/>` + line(d, white, 7); };

// One drawing for each of the page's sections, 640 by 420.
const at = (x, y, k, body, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -k : k} ${k})">${body}</g>`;
const sections = {
  new: () => { const bag = "M196 172C240 164 400 166 440 172C452 230 450 320 438 372C380 380 250 380 200 372C188 310 186 230 196 172Z", tag = "M448 204L508 188L522 236L462 254Z";
    return shade(bag, red, [186, 166, 266, 212], -58) + line("M276 168C272 120 284 108 318 108C352 108 362 122 360 168", white, 8) + line(bag, white, 8) + line("M196 226C280 234 360 232 446 226M194 318C280 326 360 324 446 318", white, 6) + wipe("M286 214h64v34h-64Z") + shade("M286 214h64v34h-64Z", yellow, [286, 214, 64, 34], -50) + line("M286 214h64v34h-64Z", white, 6) + line("M236 374v18M404 374v18", white, 11, 0)
      + shade(tag, yellow, [448, 188, 74, 66], -40) + line(tag, white, 6) + line("M440 178C450 176 456 184 462 206", white, 5, 0)
      + line("M70 330C60 250 90 150 170 96", white, 5, 0) + line("M196 84L272 40L232 118L216 98L196 84ZM216 98L272 40", white, 6) + shade("M216 98L272 40L232 118Z", blue, [210, 40, 64, 80], -60) + line("M214 186V360M424 186V360M206 240C290 248 350 246 436 240M206 332C290 340 350 338 436 332", night, 4) + line("M300 231h36M464 214l40-11M468 228l40-11", night, 4) + star(544, 118, 18); },
  handbook: () => { const l = "M320 124C270 88 180 84 104 104L112 322C190 302 272 308 322 344Z", r = "M320 124C370 88 458 84 536 104L528 322C452 302 372 308 322 344Z";
    let s = shade("M104 104L86 122L94 346C190 330 270 332 322 362C372 332 452 330 546 346L554 122L536 104L528 322C452 302 372 308 322 344C272 308 190 302 112 322Z", blue, [86, 100, 470, 264], -60, .03) + line("M104 104L86 122L94 346C190 330 270 332 322 362C372 332 452 330 546 346L554 122L536 104", white, 7) + wipe(l) + wipe(r) + line(l, white, 7) + line(r, white, 7);
    for (let i = 0; i < 5; i++) s += line(`M${142 + i} ${148 + i * 32}C190 ${138 + i * 32} 240 ${142 + i * 32} ${286 - (i === 4 ? 60 : 0)} ${162 + i * 32 - (i === 4 ? 16 : 0)}`, white, 5, 0);
    return s + at(392, 128, 1, shade("M10 70L52 20L94 66L92 118H14Z", yellow, [10, 20, 84, 98], -55) + line("M0 78L52 18L104 74M14 66V118H92V66M44 118V88H62V118", white, 6)) + line("M368 282C410 266 460 266 498 274", white, 5, 0) + line("M452 40L566 238L590 262L584 226L472 28Z", white, 6) + shade("M452 40L566 238L584 226L472 28Z", orange, [452, 28, 132, 210], 20) + star(66, 60, 17); },
  groupchat: () => { const a = "M80 88C160 70 320 72 384 86C420 100 420 230 384 244C320 256 240 256 190 250C170 280 146 294 118 300C134 278 138 262 134 246C70 240 48 110 80 88Z", b = "M306 192C380 178 500 180 560 194C592 208 592 322 560 336L548 338C550 356 558 368 574 380C546 378 522 362 508 342C440 350 360 346 306 336C272 322 272 206 306 192Z";
    return shade(a, green, [56, 74, 360, 226], -58) + line(a, white, 8) + wipe(b) + shade(b, blue, [282, 180, 310, 200], -58) + line(b, white, 8) + line("M140 146c0-14 20-14 20 0s-20 14-20 0ZM222 146c0-14 20-14 20 0s-20 14-20 0ZM166 188Q192 212 220 186", white, 7, 0) + line("M344 246C390 240 460 242 520 246M344 288C390 282 430 284 474 286", white, 7, 0) + star(524, 106, 20) + star(90, 356, 14); },
  // A big gator shows a small one the way.
  mentor: () => { const small = at(470, 268, .34, at(-1120, -484, 1, gator())), cap = "M206 128L282 98L358 126L284 156Z", under = "M236 142V176C262 192 306 190 330 174V140L284 156Z"; let sea = "";
    for (let r = 0; r < 7; r++) for (let x = 16 + rnd(30); x < 590;) { const n = 1 + Math.round(Math.abs(rnd(3))); let d = `M${x} ${312 + r * 11}`; for (let i = 0; i < n; i++) { d += "c14 2 18-9 28-9s14 8 24 9"; x += 52; } sea += line(d, r % 2 ? blue : white, r % 2 ? 4 : 5); x += 14 + Math.abs(rnd(40)); }
    return at(24, 206, .84, at(-1120, -484, 1, gator())) + small + `<path d="M0 306C200 300 400 308 640 304V420H0Z" fill="${board}"/>` + sea + at(-70, 82, .84, shade(under, blue, [236, 142, 94, 40]) + line(under, white, 5) + shade(cap, red, [206, 98, 152, 58]) + line(cap, white, 6) + line("M356 128L364 178M364 178l-6 20M364 178l1 22M364 178l8 18", yellow, 5)) + star(420, 116, 15) + star(536, 190, 11); },
  career: () => { const bag = "M130 160C240 150 400 150 510 160C522 220 520 300 508 350C400 360 240 360 132 350C120 290 118 220 130 160Z";
    return shade(bag, orange, [120, 154, 400, 204], -56) + line("M256 154C254 104 262 94 320 94C378 94 388 104 384 154", white, 9) + line(bag, white, 8) + line("M126 238C190 268 250 270 290 268M350 268C400 268 456 264 514 238", white, 7) + wipe("M290 246H350V292H290Z") + shade("M290 246H350V292H290Z", yellow, [290, 246, 60, 46], -50) + line("M290 246H350V292H290Z", white, 7)
      + line("M462 118L556 62M556 62L520 62M556 62L548 98", yellow, 8) + line("M150 176V340M490 176V340M146 256C200 284 250 286 288 284M352 284C400 284 450 280 498 254", night, 4) + line("M312 262a8 8 0 1 0 16 0a8 8 0 1 0-16 0M320 270v12", night, 5) + star(82, 104, 16); },
  sports: () => { const ball = "M88 208C84 120 150 72 222 78C300 84 340 148 330 220C322 292 262 328 196 318C130 308 92 266 88 208Z", bat = "M424 96C480 60 560 84 572 150C580 206 540 244 492 246L470 238L436 306L404 290L440 220C396 190 388 124 424 96Z";
    return shade(ball, orange, [86, 78, 246, 242], -58) + line(ball, white, 8) + line("M206 78C212 160 204 240 200 318M88 200C170 204 250 200 332 206M132 104C182 150 182 236 126 284M290 110C240 154 236 240 286 288", white, 7) + shade("M424 96C480 60 560 84 572 150C580 206 540 244 492 246L440 220C396 190 388 124 424 96Z", red, [396, 74, 180, 172], -58) + line(bat, white, 8) + line("M438 222L494 246", white, 6) + line("M392 334c0-22 34-22 34 0s-34 22-34 0Z", white, 6) + line("M342 372C352 362 364 352 380 346M100 356C160 374 240 374 310 356", white, 5, 0) + star(372, 60, 15); },
  campus: () => at(-1300, -112, .8, tower()) + (() => { const bus = "M318 232C400 224 510 226 574 232C584 270 584 320 578 350H322C314 310 312 266 318 232Z"; let s = shade(bus, blue, [314, 228, 268, 124], -56) + line(bus, white, 8);
      for (const x of [340, 398, 456, 514]) s += wipe(`M${x} 252h44v36h-44Z`) + line(`M${x} 252h44v36h-44Z`, white, 6); for (const x of [376, 524]) s += wipe(`M${x - 24} 350c0-32 48-32 48 0s-48 32-48 0Z`) + line(`M${x - 24} 350c0-32 48-32 48 0s-48 32-48 0ZM${x - 7} 350c0-10 14-10 14 0s-14 10-14 0Z`, white, 7); return s + line("M330 316C410 312 500 312 570 316", yellow, 6) + line("M334 328H560M352 262l16-6M410 262l16-6M468 262l16-6M526 262l16-6", white, 3) + line("M566 330h12M320 330h10", yellow, 9); })() + line("M40 378C200 370 420 384 606 376", white, 7) + cloud(430, 110, .9) + bird(300, 176, .8),
};

// In the page: turns every line path into a pen stroke with a varying width.
function byHand() {
  let s = 91; const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const path of document.querySelectorAll("path[data-w]")) {
    const width = +path.dataset.w, shapes = [];
    for (const part of path.getAttribute("d").split(/(?=M)/)) {
      const whole = document.createElementNS("http://www.w3.org/2000/svg", "path"); whole.setAttribute("d", part);
      const length = whole.getTotalLength(), n = Math.max(8, Math.ceil(length / 2.5)), a = [], b = [], f = [rand() * 6.3, rand() * 6.3], small = Math.min(1, length / 200), closed = /Z\s*$/i.test(part);
      for (let i = 0; i <= n; i++) {
        const t = i / n, d = length * t, p = whole.getPointAtLength(d), q = whole.getPointAtLength(Math.min(length, d + .8)), o = whole.getPointAtLength(Math.max(0, d - .8)), l = Math.hypot(q.x - o.x, q.y - o.y) || 1, nx = -(q.y - o.y) / l, ny = (q.x - o.x) / l;
        const off = .7 * small * Math.sin(d / 60 + f[0]), end = closed ? 1 : .16 + .84 * Math.min(1, Math.sin(Math.PI * t) * 1.5), half = width / 2 * (.82 + .3 * Math.sin(d / 85 + f[1])) * end;
        a.push(`${(p.x + nx * (off + half)).toFixed(2)} ${(p.y + ny * (off + half)).toFixed(2)}`); b.push(`${(p.x + nx * (off - half)).toFixed(2)} ${(p.y + ny * (off - half)).toFixed(2)}`);
      }
      shapes.push(`M${a.join("L")}L${b.reverse().join("L")}Z`);
    }
    path.removeAttribute("data-w"); path.setAttribute("d", shapes.join(""));
  }
}
// The faintest grain, so the picture belongs to the board.
const page = ([x, y, w, h], body, [pw, ph]) => `<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}" viewBox="${x} ${y} ${w} ${h}"><filter id="grain" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="grit"/><feColorMatrix in="grit" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 3 0 -.450" result="holes"/><feComposite in="SourceGraphic" in2="holes" operator="in" result="top"/>
  <feComponentTransfer in="SourceGraphic" result="under"><feFuncA type="linear" slope=".82"/></feComponentTransfer><feMerge><feMergeNode in="under"/><feMergeNode in="top"/></feMerge></filter><g filter="url(#grain)">${body}</g></svg></body>`;
(async () => {
  const browser = await chromium.launch();
  for (const [name, box, size, body] of [["picture", [0, 0, 1920, 670], [1920, 670], picture()], ["logo", [168, 170, 420, 466], [560, 621], logo()], ["bubble", [0, 0, 500, 190], [500, 190], bubble()], ...Object.entries(sections).map(([name, draw]) => ["resource-" + name, [0, 0, 640, 420], [640, 420], draw()])]) {
    const tab = await browser.newPage({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 2 });
    await tab.setContent(page(box, body, size));
    await tab.evaluate(byHand);
    await tab.screenshot({ path: `${out}/${name}.png`, omitBackground: true });
  }
  await browser.close();
})();
