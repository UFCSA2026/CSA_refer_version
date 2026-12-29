// Draws the hand-drawn chalk comic on the Resources page's sliding board: node tools/board-art.js <folder> writes PNGs (needs Playwright).
const { chromium } = require("playwright");
const out = process.argv[2];
let seed = 23, clips = 0;
const rnd = (a = 1) => ((seed = (seed * 16807) % 2147483647) / 2147483647 - .5) * 2 * a;
const white = "#f6f7ee", board = "#305f4c", green = "#8fce84", blue = "#8cc3e0", pink = "#f0909c", red = "#e8705f", yellow = "#f4dc7c", orange = "#e8a468";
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
  for (const [name, box, size, body] of [["picture", [0, 0, 1920, 670], [1920, 670], picture()], ["logo", [168, 170, 420, 466], [560, 621], logo()], ["bubble", [0, 0, 500, 190], [500, 190], bubble()]]) {
    const tab = await browser.newPage({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 1.5 });
    await tab.setContent(page(box, body, size));
    await tab.evaluate(byHand);
    await tab.screenshot({ path: `${out}/${name}.png`, omitBackground: true });
  }
  await browser.close();
})();
