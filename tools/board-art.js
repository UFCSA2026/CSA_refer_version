// Draws the Resources page's chalk art: node tools/board-art.js <folder> writes PNGs (needs Playwright).
const { chromium } = require("playwright");
const out = process.argv[2];
let id = 0;
// Soft shading inside a shape: a blurred blob kept within its outline.
const shaded = (d, fill, blobs = [], line = "#24483b", width = 5) => { const c = "c" + id++; return `<path d="${d}" fill="${fill}"/><clipPath id="${c}"><path d="${d}"/></clipPath><g clip-path="url(#${c})">${blobs.map(([shape, colour, blur = 1]) =>
  `<path d="${shape}" fill="${colour}" filter="url(#b${blur})"/>`).join("")}</g><path d="${d}" fill="none" stroke="${line}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`; };
const ln = (d, c = "#24483b", w = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

function eye(x, y, dark, mid, light, flip) {
  const c = "c" + id++, d = `M${x - 22} ${y + 2}C${x - 22} ${y - 34} ${x + 22} ${y - 34} ${x + 22} ${y + 2}C${x + 22} ${y + 36} ${x - 22} ${y + 36} ${x - 22} ${y + 2}Z`, s = flip ? -1 : 1;
  return `<path d="M${x - 27 * s} ${y + 6}C${x - 28 * s} ${y - 40} ${x + 28 * s} ${y - 38} ${x + 25 * s} ${y + 14}C${x + 18 * s} ${y + 32} ${x - 18 * s} ${y + 34} ${x - 27 * s} ${y + 6}Z" fill="#fffdf6"/><clipPath id="${c}"><path d="${d}"/></clipPath>
  <g clip-path="url(#${c})"><path d="${d}" fill="${mid}"/><path d="M${x - 30} ${y - 40}H${x + 30}V${y - 2}Q${x} ${y + 6} ${x - 30} ${y - 2}Z" fill="${dark}" filter="url(#b0)"/><ellipse cx="${x}" cy="${y + 20}" rx="17" ry="11" fill="${light}" filter="url(#b0)"/><ellipse cx="${x}" cy="${y + 1}" rx="8" ry="12" fill="${dark}"/></g>
  <ellipse cx="${x - 8}" cy="${y - 13}" rx="8" ry="10" fill="#fff"/><circle cx="${x + 10}" cy="${y + 14}" r="4.500" fill="#fff"/>
  ${ln(`M${x - 29 * s} ${y - 2}C${x - 24 * s} ${y - 36} ${x + 22 * s} ${y - 38} ${x + 29 * s} ${y - 6}L${x + 36 * s} ${y - 12}`, "#2b2027", 8)}${ln(`M${x - 13} ${y + 31}Q${x} ${y + 35} ${x + 13} ${y + 31}`, "#7a4b45", 3)}${ln(`M${x - 22 * s} ${y - 52}Q${x + 2 * s} ${y - 62} ${x + 24 * s} ${y - 52}`, "#6b3f33", 4)}`;
}
const face = (mouth) => shaded("M108 190C106 256 146 306 200 318 254 306 294 256 292 190 290 110 250 82 200 82S110 110 108 190Z", "#ffe3cf", [["M90 150C150 190 250 190 310 150V60H90Z", "#eda98f"], ["M150 330Q200 300 260 330V300Q200 290 150 300Z", "#f3b89f"]], "#8a4f40", 4) +
  `<ellipse cx="138" cy="262" rx="21" ry="11" fill="#ff9c93" filter="url(#b1)"/><ellipse cx="262" cy="262" rx="21" ry="11" fill="#ff9c93" filter="url(#b1)"/>${ln("M128 266l5-9M138 267l5-9M254 267l5-9M264 266l5-9", "#e2695f", 2.5)}${ln("M199 252l4 3", "#b96c58", 3)}${mouth}`;
const open = `<path d="M178 272Q200 281 222 272 220 300 200 302 180 300 178 272Z" fill="#b13c43" stroke="#8a3a38" stroke-width="4" stroke-linejoin="round"/><path d="M186 294q14-12 28 0-6 7-14 7t-14-7Z" fill="#ff9b8f"/>`;

function girl() {
  const hair = "#8a5a52", lit = "#d99b7c", deep = "#5b3a43";
  const back = shaded("M96 150C70 240 74 330 40 420 84 408 92 392 104 372 100 412 88 440 76 462 130 448 150 410 158 372H250C262 418 296 452 344 462 326 440 318 420 314 398 338 420 366 426 388 424 330 360 330 250 304 150Z", hair, [["M100 300C150 350 250 350 300 300V200H100Z", deep, 2], ["M50 410 96 330 90 400ZM380 420 322 340 330 400Z", lit, 1]], deep);
  const legs = shaded("M166 516 162 600H190L194 516ZM208 516 212 600H240L236 516Z", "#ffe3cf", [["M150 510H250V536H150Z", "#e8a68d"]], "#8a4f40", 4) + shaded("M160 566H192V606H160ZM210 566H242V606H210Z", "#fff", [["M176 566h20v40h-20Z", "#b9cfe6"]]) + shaded("M150 604Q172 592 194 604V624H150ZM208 604Q230 592 252 604V624H208Z", "#7c4a3a", [["M150 600h100v8H150Z", "#c98a63"]]);
  const skirt = shaded("M150 440 118 530Q200 552 284 530L250 440Z", "#3e6cb5", [["M150 440 136 540H160L172 440ZM194 440 190 550H214L208 440ZM236 440 246 550 268 540Z", "#264680", 0], ["M172 440 164 540H182ZM222 440 226 540H240Z", "#7ba6e4", 0]], "#1f3560") + ln("M172 444 160 538M196 444V544M222 444 236 538", "#1f3560", 3);
  const arm = shaded("M154 352C120 366 96 340 74 296L98 280C116 316 140 322 164 326Z", "#fff", [["M70 300 150 372 160 350 100 310Z", "#b9cfe6"]]) + shaded("M74 298C52 282 44 262 52 252 56 246 62 250 64 256 60 238 66 230 72 234 76 226 84 228 86 236 92 230 100 236 100 246 106 244 112 252 108 264 106 276 102 282 98 284Z", "#ffe3cf", [["M60 290 100 290 96 272Z", "#eda98f"]], "#8a4f40", 4);
  const body = shaded("M150 326Q200 312 250 326L256 446H144Z", "#fff", [["M140 420Q200 400 260 420V450H140ZM232 330h30v110h-30Z", "#b9cfe6", 2]]) +
    shaded("M146 324 200 316 254 324 236 366 202 388 164 366Z", "#3e6cb5", [["M146 324 200 350 254 324V310H146Z", "#264680"]], "#1f3560") + ln("M156 330 170 358 200 378 230 358 244 330", "#fff", 3) + shaded("M178 318H222L202 354Z", "#ffe3cf", [["M170 312H230V332Z", "#e8a68d"]], "#8a4f40", 3) +
    shaded("M200 372C172 360 158 372 162 390 174 394 190 388 200 380 210 388 226 394 238 390 242 372 228 360 200 372ZM194 380 178 420 200 408 222 420 206 380Z", "#ff8a4c", [["M160 384 240 388 210 380Z", "#d9552a"], ["M170 370l20 6-16 6Z", "#ffc491"]], "#a53c1c");
  const book = shaded("M196 402 268 390 280 452 206 466Z", "#f7c95c", [["M200 450 280 436V470H200Z", "#d99a30"]], "#8c5d1a") + ln("M206 406 216 462M224 412l40-7M227 424l28-5", "#8c5d1a", 3);
  const arm2 = shaded("M248 330C282 344 294 392 272 434L240 442 236 418C254 400 250 380 238 360Z", "#fff", [["M262 340 300 400 270 440 260 400Z", "#b9cfe6"]]) + shaded("M242 416C222 414 212 422 214 432 222 444 240 446 252 440Z", "#ffe3cf", [], "#8a4f40", 4);
  const bangs = shaded("M92 214C70 120 120 46 204 46S336 122 308 216C304 194 298 180 290 166 288 184 286 194 280 204 268 178 258 160 252 138 246 162 236 180 222 194 222 174 218 160 212 144 200 168 180 186 156 200 160 184 160 172 160 160 146 184 130 198 116 208 114 194 114 184 116 172 104 186 96 198 92 214Z", hair,
    [["M84 210C90 150 130 128 200 126S310 150 316 210V230H84Z", deep, 2], ["M112 122C140 92 172 84 206 84S268 94 292 124C262 108 236 104 204 104S140 108 112 122Z", "#ffd9b5", 0], ["M130 116l12 24 10-30ZM190 106l8 26 12-26ZM250 112l4 22 16-14Z", lit, 0]], deep);
  const side = shaded("M96 196C80 250 84 300 106 344 108 300 116 262 116 214ZM304 196C322 250 318 300 296 344 294 300 286 262 284 214Z", hair, [["M84 300h40v60H84ZM280 300h40v60h-40Z", deep]], deep);
  const bow = shaded("M296 92C304 58 342 44 354 60 364 80 336 104 312 104 334 116 344 140 330 150 310 152 296 128 296 106Z", "#ff8a4c", [["M296 100 350 90 330 150Z", "#d9552a"]], "#a53c1c") + shaded("M290 90a12 14 20 1 0 20 12 12 14 20 0 0-20-12Z", "#ffb07d", [], "#a53c1c");
  return back + legs + skirt + arm + body + book + arm2 + face(open) + side + eye(154, 222, "#1f4b7a", "#3f86c4", "#a6e4f5", true) + eye(246, 222, "#1f4b7a", "#3f86c4", "#a6e4f5") + bangs + bow + ln("M200 46C190 28 206 16 222 22", deep, 5);
}
function boy() {
  const hair = "#46506f", lit = "#8fa6d6", deep = "#2a3150";
  const legs = shaded("M150 480 146 602H194L200 520 206 602H254L250 480Z", "#5b7288", [["M190 500h24v110h-24ZM146 480h110v20H146Z", "#3b4e63"], ["M156 500h12v90h-14Z", "#93abc2"]], "#26394b") + shaded("M136 604Q166 586 198 602V626H136ZM204 602Q236 586 266 604V626H204Z", "#fff", [["M136 616h130v12H136Z", "#ff8a4c", 0]], "#26394b");
  const body = shaded("M140 334Q200 312 260 334L264 494H136Z", "#3a69b8", [["M130 460h140v40H130ZM230 330h40v170h-30Z", "#254685", 2], ["M146 340l24-8-8 120-18 10Z", "#7da7e6"]], "#1b315e") + shaded("M148 330C160 312 240 312 252 330 240 362 160 362 148 330Z", "#2f5aa3", [["M150 340h100v20H150Z", "#1f3a70"]], "#1b315e") +
    shaded("M160 430H240L250 474H150Z", "#2f5aa3", [], "#1b315e") + ln("M180 352v40M220 352v34", "#ff9a5c", 6) + `<text x="200" y="424" text-anchor="middle" font-family="Georgia" font-weight="bold" font-size="44" fill="#ff9a5c" stroke="#fff3e2" stroke-width="2">UF</text>`;
  const strap = shaded("M146 334 160 328 168 440 152 446ZM254 334 240 328 232 440 248 446Z", "#ff8a4c", [["M146 400h24v50h-24ZM232 400h24v50h-24Z", "#d9552a"]], "#a53c1c", 4);
  const down = shaded("M146 338C112 366 104 420 122 466L148 460C142 420 150 396 162 380Z", "#3a69b8", [["M104 400h30v70h-30Z", "#254685"]], "#1b315e") + shaded("M120 462C112 482 122 496 138 494 152 490 154 474 148 458Z", "#ffe3cf", [], "#8a4f40", 4);
  const up = shaded("M254 338C290 340 312 308 324 272L298 260C288 290 270 306 244 316Z", "#3a69b8", [["M250 350 330 290 320 270 260 330Z", "#254685"]], "#1b315e") + shaded("M298 262C290 240 298 224 312 222 330 220 338 238 324 274Z", "#ffe3cf", [["M296 260l30 12 2-14Z", "#eda98f"]], "#8a4f40", 4) + ln("M306 236q10-4 20 2M304 246q10-3 20 3", "#b96c58", 3);
  const lamp = ln("M290 212 366 186", "#c98a4e", 8) + ln("M364 188V212", "#f7c95c", 4) + shaded("M346 212H382V222H346ZM346 290H382V300H346Z", "#f7c95c", [], "#8c5d1a", 4) + shaded("M348 222C318 236 318 276 348 290H380C410 276 410 236 380 222Z", "#f0604f", [["M330 230 350 290 320 290V230Z", "#b9302f"], ["M352 230h22v52h-22Z", "#ffc38a", 2]], "#8d2323") + ln("M364 222V290M348 224C336 240 336 272 348 288M380 224C392 240 392 272 380 288", "#a52a2a", 3) + ln("M364 300V330M358 302 352 326M370 302 376 326", "#f7c95c", 4);
  const ears = shaded("M108 206C90 196 82 214 92 236 98 250 110 250 114 244ZM292 206C310 196 318 214 308 236 302 250 290 250 286 244Z", "#ffe3cf", [["M100 214h14v26h-14ZM288 214h12v26h-12Z", "#eda98f"]], "#8a4f40", 4);
  const nape = shaded("M98 150C82 210 94 262 112 284H288C306 262 318 210 302 150Z", deep, [], deep);
  const top = shaded("M88 212C62 180 70 150 80 134 66 134 56 128 52 118 70 118 82 108 92 90 84 78 84 66 90 54 104 68 118 66 134 52 138 38 150 28 166 24 164 36 170 42 182 40 204 22 232 24 254 40 264 38 272 32 276 24 288 40 288 56 286 68 306 82 316 98 320 110 330 110 340 106 346 100 346 122 336 138 322 146 332 172 328 196 312 214 310 194 304 180 294 170 292 184 288 194 282 200 272 178 258 160 244 148 244 168 236 184 222 196 218 174 208 158 194 146 186 170 170 188 150 198 152 182 150 170 146 158 134 180 124 192 112 202 112 190 110 180 106 172 96 184 90 196 88 212Z", hair,
    [["M76 214C90 160 130 134 200 132S316 160 324 214V240H76Z", deep, 2], ["M112 112C140 86 172 78 206 78S266 88 292 114C262 98 236 94 204 94S140 98 112 112Z", "#c7d8fb", 0], ["M96 60l20 40 14-44ZM170 28l10 44 20-42ZM270 34l-20 44 34-20Z", lit, 0]], deep);
  const grin = `<path d="M174 270Q200 280 226 270 222 298 200 300 178 298 174 270Z" fill="#b13c43" stroke="#8a3a38" stroke-width="4" stroke-linejoin="round"/><path d="M180 274Q200 281 220 274L217 282Q200 287 183 282Z" fill="#fff"/>`;
  return nape + legs + down + lamp + up + body + strap + ears + face(grin) + eye(154, 222, "#5b3420", "#b0713a", "#ffd58a", true) + eye(246, 222, "#5b3420", "#b0713a", "#ffd58a") + top;
}

// A pile of round clouds, lit from above.
function cloud(x, y, k, puffs, tint) {
  const d = puffs.map(([a, b, r]) => `M${x + (a - r) * k} ${y + b * k}a${r * k} ${r * k} 0 1 1 ${2 * r * k} 0a${r * k} ${r * k} 0 1 1 ${-2 * r * k} 0Z`).join("");
  const c = "c" + id++;
  return `<path d="${d}" fill="${tint[1]}" filter="url(#b0)"/><clipPath id="${c}"><path d="${d}"/></clipPath><g clip-path="url(#${c})">${puffs.map(([a, b, r]) => `<circle cx="${x + (a - r * .22) * k}" cy="${y + (b - r * .3) * k}" r="${r * .74 * k}" fill="${tint[0]}" filter="url(#b2)"/>`).join("")}</g>${puffs.map(([a, b, r]) => ln(`M${x + (a - r * .8) * k} ${y + (b - r * .6) * k}A${r * k} ${r * k} 0 0 1 ${x + (a + r * .62) * k} ${y + (b - r * .78) * k}`, "#ffffffb0", 3)).join("")}`;
}
const blossom = (x, y, r, turn, c = "#ffc2d1") => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${r / 20})">${[0, 72, 144, 216, 288].map((a) => `<path transform="rotate(${a})" d="M0 0C-14-8-12-24-4-24L0-20 4-24C12-24 14-8 0 0Z" fill="${c}" stroke="#e67f9b" stroke-width="1.500"/><path transform="rotate(${a})" d="M0-2V-12" stroke="#e0587f" stroke-width="2"/>`).join("")}<circle r="3.500" fill="#ffe58a"/></g>`;
function branch(flip) {
  let n = 5; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647, spots = [];
  const curve = (p, t) => [0, 1].map((i) => (1 - t) ** 2 * p[0][i] + 2 * (1 - t) * t * p[1][i] + t * t * p[2][i]);
  const limbs = [[[-10, 14], [180, 20], [430, 74]], [[120, 24], [170, 90], [176, 128]], [[250, 36], [310, 100], [390, 128]], [[-10, 60], [40, 110], [60, 210]]];
  for (const limb of limbs) for (let t = .12; t <= 1; t += .085) { const [x, y] = curve(limb, t); spots.push([x + rnd() * 34 - 17, y + rnd() * 30 - 12]); }
  return `<g transform="${flip ? "translate(1920 0) scale(-1 1)" : ""}">${limbs.map((p, i) => ln(`M${p[0]}Q${p[1]} ${p[2]}`, "#a87358", i ? 8 : 14) + ln(`M${p[0]}Q${p[1]} ${p[2]}`, "#d9a682", i ? 2 : 4)).join("")}
    ${spots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="26" fill="#f7a6bd" opacity=".35" filter="url(#b2)"/>`).join("")}${spots.map(([x, y], i) => blossom(x, y, 13 + rnd() * 11, rnd() * 72, i % 3 ? "#ffc2d1" : "#ffe3ea")).join("")}</g>`;
}
const palm = (x, y, h, k) => ln(`M${x} ${y}Q${x + 10 * k} ${y - h / 2} ${x + 4 * k} ${y - h}`, "#c99a72", 13 * k) + ln(`M${x - 3 * k} ${y}Q${x + 7 * k} ${y - h / 2} ${x + 1 * k} ${y - h}`, "#f0cfa4", 4 * k) + [-165, -140, -108, -72, -40, -15].map((a, i) => { const r = 92 * k, cx = x + 4 * k, cy = y - h, ex = cx + Math.cos(a * Math.PI / 180) * r, ey = cy + Math.sin(a * Math.PI / 180) * r * .55 + 38 * k;
  return `<path d="M${cx} ${cy}Q${(cx + ex) / 2} ${cy - (46 - i % 2 * 12) * k} ${ex} ${ey}Q${(cx + ex) / 2} ${cy - 8 * k} ${cx} ${cy}Z" fill="${i % 2 ? "#5fae83" : "#8fd3a0"}" stroke="#2c6a52" stroke-width="3"/>`; }).join("");
function hall(x, y, w, h) {
  const wide = Math.floor(w / 46), gap = w / wide;
  return shaded(`M${x} ${y}V${y - h}H${x + w}V${y}Z`, "#d9806a", [[`M${x} ${y}V${y - h * .4}H${x + w}V${y}Z`, "#a85a5c", 2], [`M${x + w * .7} ${y}V${y - h}H${x + w}V${y}Z`, "#b8655f", 2]], "#6b3a40", 4) + shaded(`M${x - 14} ${y - h}L${x + 18} ${y - h - 52}H${x + w - 18}L${x + w + 14} ${y - h}Z`, "#8c7fa6", [[`M${x} ${y - h}h${w}v-16h${-w}Z`, "#62597f"]], "#463d5e", 4) +
    Array.from({ length: wide * 2 }, (_, i) => `<path d="M${x + (i % wide + .5) * gap - 11} ${y - h + 58 + Math.floor(i / wide) * 62}v-28q11-14 22 0v28Z" fill="${i % 3 ? "#ffe9a8" : "#fff6da"}" stroke="#6b3a40" stroke-width="3"/>`).join("");
}
function tower(x, y) {
  return shaded(`M${x} ${y}V${y - 330}H${x + 88}V${y}Z`, "#dc866c", [[`M${x + 50} ${y}V${y - 330}h40V${y}Z`, "#a85a5c", 2], [`M${x} ${y}v-90h88v90Z`, "#a85a5c", 2]], "#6b3a40", 4) + shaded(`M${x - 8} ${y - 330}V${y - 366}l12-40 12 34 14-6 14-44 14 44 14 6 12-34 12 40V${y - 330}Z`, "#f2b494", [[`M${x + 44} ${y - 420}h60v100h-60Z`, "#c87b68", 2]], "#6b3a40", 4) +
    [0, 1, 2].map((r) => [14, 50].map((a) => `<path d="M${x + a} ${y - 236 + r * 82}v-46q12-20 24 0v46Z" fill="#ffe9a8" stroke="#6b3a40" stroke-width="3"/>`).join("")).join("") + shaded(`M${x + 28} ${y - 298}a16 16 0 1 0 32 0a16 16 0 1 0-32 0Z`, "#fffaf0", [], "#6b3a40", 4) + ln(`M${x + 44} ${y - 308}v10l7 5`, "#6b3a40", 3);
}
function scene() {
  const pink = ["#fff3ee", "#e7a9b8"], blue = ["#f4fbff", "#8fb9d9"], peach = ["#fff6e2", "#eab38f"];
  let n = 9; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const grass = Array.from({ length: 150 }, () => { const x = rnd() * 1920, y = 640 + rnd() * 24, h = 14 + rnd() * 18; return ln(`M${x} ${y}q${rnd() * 8 - 4}-${h * .6} ${rnd() * 16 - 8}-${h}`, rnd() > .5 ? "#a9e0a4" : "#5fae83", 3.5); }).join("");
  const flowers = Array.from({ length: 34 }, () => blossom(rnd() * 1920, 634 + rnd() * 22, 6 + rnd() * 5, rnd() * 72, ["#fff6da", "#ffc2d1", "#ffd79a"][Math.floor(rnd() * 3)])).join("");
  const petals = Array.from({ length: 26 }, () => { const x = rnd() * 1920, y = 90 + rnd() * 470; return `<path transform="translate(${x} ${y}) rotate(${rnd() * 360}) scale(${.7 + rnd() * .7})" d="M0 0C-9-6-8-17-2-17L0-14 2-17C8-17 9-6 0 0Z" fill="#ffc2d1"/>`; }).join("");
  const rays = Array.from({ length: 18 }, (_, i) => { const a = i * 20 * Math.PI / 180, b = a + .13; return `<path d="M960 330L${960 + Math.cos(a) * 760} ${330 + Math.sin(a) * 760}L${960 + Math.cos(b) * 760} ${330 + Math.sin(b) * 760}Z" fill="#ffe9a8"/>`; }).join("");
  return `<radialGradient id="sun"><stop offset="0" stop-color="#fff1b8" stop-opacity=".62"/><stop offset=".5" stop-color="#ffd9a8" stop-opacity=".18"/><stop offset="1" stop-color="#ffb0a8" stop-opacity="0"/></radialGradient>
  <radialGradient id="fade"><stop offset=".2" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient><mask id="m"><circle cx="960" cy="330" r="620" fill="url(#fade)"/></mask>
  <path d="M0 260C400 200 700 330 960 260S1600 180 1920 270V670H0Z" fill="#6fb3cf" opacity=".4" filter="url(#b3)"/><path d="M0 420C400 380 700 470 960 420S1600 380 1920 430V670H0Z" fill="#f7b9b2" opacity=".2" filter="url(#b3)"/>
  <circle cx="960" cy="330" r="560" fill="url(#sun)"/><g mask="url(#m)" opacity=".09">${rays}</g>
  ${cloud(150, 520, 1.5, [[-110, 30, 46], [-70, -6, 52], [-26, -44, 56], [20, -92, 48], [64, -120, 40], [92, -66, 50], [130, -14, 54], [184, 20, 44], [30, 0, 84], [90, 40, 70]], blue)}${cloud(1740, 510, 1.55, [[116, 26, 46], [76, -16, 52], [30, -58, 54], [-14, -104, 46], [-56, -132, 38], [-84, -76, 50], [-128, -20, 52], [-182, 22, 42], [-20, 0, 84], [-90, 40, 70]], pink)}
  ${cloud(560, 560, 1, [[-80, 10, 46], [-20, -24, 58], [54, -6, 60], [110, 20, 40]], peach)}${cloud(1330, 556, 1, [[-90, 14, 44], [-30, -14, 56], [40, -30, 60], [100, 12, 44]], blue)}
  <path d="M0 610C300 560 620 600 960 584S1640 560 1920 604V670H0Z" fill="#5fae83"/><path d="M0 630C300 600 620 630 960 616S1640 600 1920 632V670H0Z" fill="#8fd3a0" filter="url(#b1)"/>
  ${hall(40, 618, 300, 130)}${palm(372, 624, 190, .9)}${tower(452, 622)}${palm(590, 626, 150, .75)}${palm(20, 628, 150, .8)}
  ${hall(1500, 616, 330, 138)}${palm(1450, 624, 200, .95)}${palm(1868, 626, 220, 1)}${palm(1376, 628, 140, .7)}
  ${grass}${flowers}${branch()}${branch(true)}${petals}`;
}
function logo() {
  const csa = require("fs").readFileSync(__dirname + "/../public/csa.svg", "utf8");
  const parts = [...csa.matchAll(/<g fill="(#\w+)">([\s\S]*?)<\/g>/g)].map(([, fill, body]) => [fill, [...body.matchAll(/d="([^"]+)"/g)].map((m) => m[1])]);
  const look = { "#284582": ["#5f97e0", "#2f5fae", "#c3e0ff"], "#d9212b": ["#ff7568", "#c93540", "#ffd0b8"], "#35282e": ["#5b4668", "#3c2d49", "#a98fc0"] };
  const all = parts.flatMap(([, d]) => d);
  // A white edge around everything, then each band with a shadow below and a shine above.
  return `${all.map((d) => `<path d="${d}" fill="#fffdf2" stroke="#fffdf2" stroke-width="22" stroke-linejoin="round"/>`).join("")}${parts.map(([fill, paths]) => paths.map((d) => { const c = "c" + id++, [a, dark, shine] = look[fill];
    return `<clipPath id="${c}"><path d="${d}"/></clipPath><path d="${d}" fill="${a}"/><g clip-path="url(#${c})"><path d="${d}" fill="none" stroke="${dark}" stroke-width="22" transform="translate(-5 -9)" filter="url(#b1)" opacity=".85"/><path d="${d}" fill="none" stroke="${shine}" stroke-width="7" transform="translate(6 9)" filter="url(#b0)"/></g><path d="${d}" fill="none" stroke="#233b52" stroke-width="5" stroke-linejoin="round"/>`; }).join("")).join("")}
    ${[[206, 226, 26], [556, 246, 20], [584, 580, 24], [180, 574, 16]].map(([x, y, r]) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="#ffe58a" stroke="#ffe58a" stroke-width="3"/>`).join("")}`;
}
// Chalk: a shaky edge, strokes running one way, and grit that lets the board through.
const page = (box, body, [w, h], { edge, cover = 1 }) => `<body style="margin:0;background:none"><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}"><defs>${[3, 8, 16, 46].map((s, i) => `<filter id="b${i}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${s}"/></filter>`).join("")}
  <filter id="chalk" filterUnits="userSpaceOnUse" x="${box.split(" ")[0]}" y="${box.split(" ")[1]}" width="${box.split(" ")[2]}" height="${box.split(" ")[3]}" color-interpolation-filters="sRGB">
  ${edge ? `<feMorphology in="SourceAlpha" operator="dilate" radius="${edge}" result="fat"/><feFlood flood-color="#fffdf2"/><feComposite in2="fat" operator="in" result="rim"/><feMerge result="art"><feMergeNode in="rim"/><feMergeNode in="SourceGraphic"/></feMerge>` : `<feOffset in="SourceGraphic" result="art"/>`}
  <feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="3" seed="3" result="grit"/><feDisplacementMap in="art" in2="grit" scale="5" xChannelSelector="R" yChannelSelector="G" result="rough"/>
  <feColorMatrix in="grit" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 4.500 0 ${-1.35 * cover}" result="holes"/>
  <feTurbulence type="fractalNoise" baseFrequency=".03 .1" numOctaves="3" seed="8" result="streak"/><feColorMatrix in="streak" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2.600 0 0 -.25" result="side"/>
  <feComposite in="rough" in2="holes" operator="in" result="a"/><feComposite in="a" in2="side" operator="in" result="b"/><feComponentTransfer in="rough" result="c"><feFuncA type="linear" slope=".55"/></feComponentTransfer><feMerge><feMergeNode in="c"/><feMergeNode in="b"/></feMerge></filter></defs><g filter="url(#chalk)">${body}</g></svg></body>`;
(async () => {
  const browser = await chromium.launch();
  for (const [name, box, size, body, how] of [["scene", "0 0 1920 670", [1920, 670], scene(), {}], ["girl", "0 0 420 650", [420, 650], girl(), { edge: 6 }], ["boy", "20 0 420 650", [420, 650], boy(), { edge: 6 }], ["logo", "164 166 432 474", [605, 664], logo(), {}]]) {
    const page1 = await browser.newPage({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: name === "scene" ? 1.25 : 1.4 });
    await page1.setContent(page(box, body, size, how));
    await page1.screenshot({ path: `${out}/${name}.png`, omitBackground: true });
  }
  await browser.close();
})();
