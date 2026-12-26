// The campus behind the Student Hub, painted like a blue-and-green Chinese landscape scroll: UF orange sun, blue peaks, Lake Alice.
// One unit here is one --u in hub.css. The middle is at 720, and the picture runs on far enough to both sides for wide screens.
// Every colour that changes at night is a variable in hub.css.
const gold = "#f0b64c", orange = "#fa4616", blue = "#1d49b8", deep = "#0b2a78", cream = "#fff3dc";
const sheet = (name, content, defs = "") => `<svg class="hub-${name}" viewBox="-480 0 2400 760" aria-hidden="true"><defs>${defs}</defs>${content}</svg>`;
const fade = (id, ...stops) => `<linearGradient id="${id}" x2="0" y2="1">${stops.map(([at, colour]) => `<stop offset="${at}" style="stop-color:var(--${colour})"/>`).join("")}</linearGradient>`;

// A peak with folds inside it, drawn with gold lines as in the old scrolls.
function peak([x, base, w, h, lean = 0], paint) {
  const line = (s) => {
    const half = w / 2 * s, top = base - h * s, tip = x + lean * s;
    return `M${x - half} ${base}C${x - half * .7} ${base - h * s * .16} ${tip - half * .5} ${top + h * s * .06} ${tip} ${top}C${tip + half * .42} ${top - h * s * .02} ${x + half * .62} ${base - h * s * .3} ${x + half} ${base}`;
  };
  return `<path d="${line(1)}Z" fill="url(#${paint})"/><path d="${line(.78)}${line(.5)}" fill="none" stroke="${gold}" stroke-width="1.6" opacity=".4"/><path d="${line(1)}" fill="none" stroke="var(--edge)" stroke-width="2.5"/>`;
}
// Everything that moves is a small picture of its own, so the browser never repaints the whole scroll. x and y place its origin.
const sprite = (name, x, y, [left, top, width, height], drawing, more = "") => `<svg class="hub-sprite hub-${name}" viewBox="${left} ${top} ${width} ${height}" style="--x:${x + left};--y:${y + top};--w:${width};${more}" aria-hidden="true">${drawing}</svg>`;
const beat = (time, delay) => `animation-duration:${time}s;animation-delay:${delay}s;`;
const cloud = (x, y, s, time, delay) => sprite("drift", x, y, [0, 0, 240 * s, 90 * s], `<g transform="scale(${s})"><path d="M8 54h196a15 15 0 0 0 0-30h-26a30 30 0 0 0-56-12 25 25 0 0 0-42 12H8a15 15 0 0 0 0 30Zm64 9h152a10 10 0 0 1 0 20H72a10 10 0 0 1 0-20Z" fill="var(--cloud)"/><path d="M148 38a13 13 0 1 0-13-13M98 40a10 10 0 1 0-10-10M30 40h42" fill="none" stroke="${gold}" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>`, beat(time, delay));
// Sandhill cranes live on Paynes Prairie, and cranes mean a long life.
const crane = (y, s, delay) => sprite("crane", -560, y, [-84 * s, -66 * s, 160 * s, 86 * s], `<g transform="scale(${s})"><path d="M-46 4q-20 2-34 8 18 2 36-2Z" fill="${deep}"/><path d="M-48 6Q-20-10 14 0q22 2 40-14l16-3-15 9Q36 14 8 14-24 16-48 6Z" fill="#fff"/><path d="M52-15q6-6 12-3l-4 5Z" fill="${orange}"/><g class="hub-wing"><path d="M-22 2Q-34-40-8-62q2 34 26 62Z" fill="#fff"/><path d="M-20-30q0-18 12-32 0 14 4 24Z" fill="${deep}"/></g></g>`, `animation-delay:${delay}s;`);
const swallow = `<path d="M0 26Q20 90-30 190" stroke="var(--edge)" stroke-width="1.2" fill="none"/><path d="M0 0Q-26-26-52-16-34-4-22 14-12 10 0 26 12 10 22 14 34-4 52-16 26-26 0 0Z" fill="${orange}"/><path d="M0 26l-14 34 14-12 14 12Z" fill="${blue}"/><circle cy="4" r="6" fill="${gold}"/><path d="M-34-12q10 4 14 14M34-12q-10 4-14 14" stroke="${gold}" stroke-width="3" fill="none"/>`;
const palm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5 0Q4-60-3-118h9Q14-60 8 0Z" fill="#9a6a43"/><path d="M-3-20h11M-1-42h10M0-64h9M0-86h8" stroke="#c4935f" stroke-width="3"/><g><g fill="var(--leaf)"><path d="M2-118Q-34-150-62-112-28-124 2-118Z"/><path d="M2-118Q38-150 66-112 32-124 2-118Z"/><path d="M2-118Q-34-126-48-78-26-108 2-118Z"/><path d="M2-118Q38-126 52-78 30-108 2-118Z"/><path d="M2-118Q-20-168-46-160-14-146 2-118Z"/><path d="M2-118Q24-168 50-160 18-146 2-118Z"/></g><circle cx="-3" cy="-114" r="5" fill="${orange}"/><circle cx="8" cy="-113" r="5" fill="${gold}"/></g></g>`;
const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0V-30h6V0Z" fill="#7a4a30"/><circle cy="-44" r="24" fill="var(--leaf)"/><path d="M-14-42a14 14 0 0 1 27-5M-6-39a6 6 0 0 1 11-2" stroke="#a8dcc4" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`;
const walker = (from, to, y, time, delay, coat, bag, hair) => sprite("walk", 0, y, [-14, -54, 28, 56], `<g class="hub-step"><path d="M-4-14-6 0M4-14 6 0" stroke="var(--leg)" stroke-width="5" stroke-linecap="round"/><path d="M-9-12q0-24 9-24t9 24Z" fill="${coat}"/><rect x="${to > from ? -13 : 6}" y="-32" width="7" height="15" rx="3" fill="${bag}"/><circle cy="-43" r="8" fill="#f8cfa8"/><path d="M-9-42q-1-11 9-11t9 11q-5-5-9-5t-9 5Z" fill="${hair}"/></g>`, `--from:${from};--to:${to};${beat(time, delay)}`);
const ripple = (x, y, w, delay) => sprite("ripple", x, y, [0, -8, w, 16], `<path d="M2 0q${w / 8}-7 ${w / 4} 0t${w / 4} 0 ${w / 4} 0 ${w / 4 - 4} 0" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`, `animation-delay:${delay}s;`);
const lotus = (x, y, s, bloom) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0-28-5Q-30 9 0 11 30 9 28-5Z" fill="${bloom ? "#2a8f78" : "#3aa488"}"/><path d="M0 1-16-1M0 1 16-1M0 1v8" stroke="#a8dcc4" stroke-width="1.6"/>${bloom ? `<path d="M0-2Q-20-6-18-20-8-18-6-12-8-24 0-30 8-24 6-12 8-18 18-20 20-6 0-2Z" fill="#ff9d86"/><path d="M0-3Q-8-12 0-24 8-12 0-3Z" fill="#ffd0c2"/>` : ""}</g>`;
const koi = (x, y, delay, colour) => sprite("koi", x, y, [-46, -16, 78, 32], `<path d="M-26 0Q-10-13 12-9 24-6 28 0 24 6 12 9-10 13-26 0ZM-24 0-44-13q3 13 0 26Z" fill="${colour}"/><path d="M-8-9Q0 0-8 9 4 10 10 9 4 0 10-9 0-11-8-9Z" fill="#fff"/><circle cx="20" cy="-3" r="2" fill="#141b33"/>`, `animation-delay:${delay}s;`) + sprite("splash", x, y, [-76, -22, 152, 30], `<path d="M-70 4q-6-14-14-16M-60 2q0-14 4-22M58 4q6-14 14-16M48 2q0-14-4-22" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`, `animation-delay:${delay}s;`);
const lamp = (x, y, delay) => sprite("art-sway", x, y, [-36, 0, 72, 52], `<ellipse class="hub-glow" cy="18" rx="34" ry="30" fill="#ffb347"/><path d="M0 0v6" stroke="${gold}" stroke-width="2"/><rect x="-6" y="4" width="12" height="4" fill="${gold}"/><ellipse cy="18" rx="14" ry="11" fill="${orange}"/><path d="M-5 8q-5 10 0 20M5 8q5 10 0 20" stroke="#ffb18c" stroke-width="1.6" fill="none"/><rect x="-6" y="28" width="12" height="4" fill="${gold}"/><path d="M0 32v10" stroke="${gold}" stroke-width="3"/>`, `animation-delay:${delay}s;`);
const wish = (x, delay) => sprite("wish", x, 520, [-20, -40, 40, 48], `<path d="M-11 0l-5-26q16-13 32 0l-5 26Z" fill="#ffb347"/><path d="M-11 0h22" stroke="${orange}" stroke-width="4"/>`, `animation-delay:${delay}s;`);

// Azaleas flower all over campus in spring.
const azalea = (x, y, s, flower) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-26 0Q-32-18-14-20-8-34 6-26 24-28 24-12 32-2 26 0Z" fill="var(--leaf)"/>${[[-16, -9], [-5, -17], [6, -9], [15, -17], [-10, -3], [19, -5], [4, -23]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3.6" fill="${flower}"/><circle cx="${a}" cy="${b}" r="1.2" fill="${gold}"/>`).join("")}</g>`;
const firework = (x, y, delay, colour) => sprite("firework", x, y, [-60, -60, 120, 120], `<g stroke="${colour}" stroke-width="4" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30})" d="M0-26V${i % 2 ? -42 : -54}"/>`).join("")}</g><g fill="${gold}">${Array.from({ length: 8 }, (_, i) => `<circle transform="rotate(${i * 45 + 22})" cy="-18" r="3"/>`).join("")}</g>`, `animation-delay:${delay}s;`);

// Sky and far peaks. The disc behind the mascot goes in front of this.
export const farCampus = () => sheet("far", `<rect x="-480" width="2400" height="760" fill="url(#hub-sky)"/>
  <g class="hub-stars" fill="#fff">${Array.from({ length: 70 }, (_, i) => `<circle cx="${(i * 397) % 2400 - 480}" cy="${(i * 173) % 330 + 8}" r="${1 + i % 3 * .7}" style="animation-delay:${-(i % 7) * .5}s"/>`).join("")}</g>
  <g opacity=".62">${[[-380, 500, 420, 260], [-60, 500, 460, 330, 30], [260, 500, 400, 270, -20], [1190, 500, 420, 300, 24], [1500, 500, 460, 340, -30], [1830, 500, 420, 260]].map((shape) => peak(shape, "hub-distant")).join("")}</g>`,
  fade("hub-sky", [0, "sky1"], [.45, "sky2"], [.75, "sky3"]) + fade("hub-distant", [0, "peak2"], [1, "sky3"]));

// In the sky, in front of the disc and behind the near peaks.
export const skyLife = () => cloud(-420, 130, .9, 46, -10) + cloud(300, 226, .7, 60, -30) + cloud(1130, 60, .6, 64, -40) + cloud(1620, 90, .95, 50, -22)
  + sprite("kite", 560, 96, [-60, -30, 120, 222], swallow) + crane(238, .8, 0) + crane(276, .66, 1.1) + crane(212, .6, 2)
  + firework(1110, 226, 0, orange) + firework(1230, 180, -1.4, "#9db8ff");

// Near peaks, both shores, the lake and the bridge.
export const nearCampus = () => sheet("near", `${[[-330, 520, 380, 250, 20], [-90, 520, 330, 190, -20], [40, 520, 320, 250, 24], [285, 520, 330, 205, -18], [470, 520, 280, 130], [960, 520, 280, 135, 10], [1130, 520, 330, 215, 20], [1400, 520, 340, 260, -24], [1590, 520, 320, 200, 10], [1790, 520, 380, 260, -20]].map((shape) => peak(shape, "hub-peak")).join("")}
  <path d="M-480 470Q-200 420 60 440T470 470Q610 486 720 486T980 468Q1200 430 1420 444T1920 452V760H-480Z" fill="url(#hub-land)"/>
  <path d="M-480 474Q-200 424 60 444T470 474M980 472Q1200 434 1420 448T1920 456M-480 522Q-160 486 120 500T470 528M970 524Q1210 488 1440 500T1920 506" fill="none" stroke="${gold}" stroke-width="2" opacity=".65"/>
  ${[[20, 470, .7], [66, 478, .9], [500, 494, .75], [540, 500, .6], [930, 496, .7], [985, 490, .9], [1455, 474, .8], [1500, 480, 1], [1570, 470, .8], [-60, 476, .9], [-160, 478, .8], [-290, 486, 1], [1700, 482, .9], [1820, 482, .8]].map((spot) => tree(...spot)).join("")}
  <path d="M690 484Q640 520 560 560 440 620 410 690 400 730 420 760H1036Q1052 716 1026 676 990 616 890 566 800 522 752 484Z" fill="url(#hub-water)"/>
  <path d="M690 484Q640 520 560 560 440 620 410 690 400 730 420 760M752 484Q800 522 890 566 990 616 1026 676 1052 716 1036 760" fill="none" stroke="${gold}" stroke-width="3"/>
  <path d="M-480 640Q-160 566 120 590T412 676Q384 720 398 760H-480Z" fill="url(#hub-front)"/><path d="M1920 632Q1620 560 1330 584T1026 668Q1056 716 1040 760H1920Z" fill="url(#hub-front)"/>
  <path d="M-480 640Q-160 566 120 590T412 676M1920 632Q1620 560 1330 584T1026 668" fill="none" stroke="${gold}" stroke-width="3"/>
  <path d="M-480 726Q-60 696 200 712T420 640 540 590M1920 720Q1500 690 1240 704T1010 636 900 590" fill="none" stroke="var(--road)" stroke-width="30" stroke-linecap="round"/>
  <path d="M-480 726Q-60 696 200 712T420 640 540 590M1920 720Q1500 690 1240 704T1010 636 900 590" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="14 16" opacity=".75"/>
  ${palm(-30, 640, 1.05)}${palm(12, 654, .8)}${palm(1450, 632, 1.1)}${palm(1492, 650, .8)}${palm(-210, 660, 1.2)}${palm(1700, 652, 1.2)}${palm(-380, 680, 1)}${palm(1850, 670, 1)}
  ${[[-420, 560, 1.1, "#ff9d86"], [-130, 590, 1.2, orange], [212, 590, 1, "#ffd0c2"], [1160, 600, .9, "#ff9d86"], [1396, 590, 1, "#ffd0c2"], [1600, 596, 1.1, orange], [-300, 740, 1.2, "#ffd0c2"]].map((spot) => azalea(...spot)).join("")}
  ${lotus(452, 716, .9, true)}${lotus(500, 742, .8)}${lotus(985, 700, 1, true)}${lotus(945, 738, .8)}${lotus(1008, 740, .75, true)}${lotus(560, 610, .55)}${lotus(884, 612, .55, true)}
  <g><path d="M470 640Q560 566 720 556T970 640V664H930Q900 610 846 610T780 664H756Q750 604 720 604T684 664H660Q650 610 594 610T510 664H470Z" fill="${cream}"/><path d="M470 640Q560 566 720 556T970 640" fill="none" stroke="${orange}" stroke-width="9" stroke-linecap="round"/><path d="M510 664Q540 610 594 610T660 664M684 664Q690 604 720 604T756 664M780 664Q792 610 846 610T930 664" fill="none" stroke="${gold}" stroke-width="4"/>
    <path d="M492 590Q580 528 640 520M948 590Q860 528 800 520" fill="none" stroke="${orange}" stroke-width="5" stroke-linecap="round"/>${[[492, 622, 590], [530, 598, 563], [568, 582, 545], [606, 570, 530], [640, 563, 520], [800, 563, 520], [834, 570, 530], [872, 582, 545], [910, 598, 563], [948, 622, 590]].map(([x, low, high]) => `<path d="M${x} ${low}V${high - 5}" stroke="${orange}" stroke-width="7"/><circle cx="${x}" cy="${high - 9}" r="6" fill="${gold}"/>`).join("")}
    <path d="M492 580V516h18M948 580V516h-18" stroke="var(--leg)" stroke-width="5" fill="none" stroke-linejoin="round"/></g>`,
  fade("hub-peak", [0, "peak1"], [.55, "peak2"], [1, "foot"]) + fade("hub-land", [0, "land1"], [.6, "land2"]) + fade("hub-front", [0, "land3"], [1, "land4"]) + fade("hub-water", [0, "water1"], [1, "water2"]));

// On the ground and in the lake. The sky lanterns only rise at night.
export const groundLife = () => [[640, 540, 90, 0], [500, 682, 90, -2], [860, 678, 100, -.6], [600, 732, 130, -1.6]].map((spot) => ripple(...spot)).join("")
  + sprite("lurk", 560, 676, [-54, -20, 88, 28], `<path d="M-52 6Q-46-8-26-6-22-18-12-16-6-14-4-8 12-10 30-2q-18 10-82 8Z" fill="#3b9440"/><circle cx="-13" cy="-10" r="3.5" fill="#fff"/><circle cx="-13" cy="-10" r="1.8" fill="#141b33"/><path d="M8-6l5-6 5 7 5-3 4 5" fill="#2b7533"/>`)
  + koi(800, 694, 0, orange) + lamp(510, 516, 0) + lamp(930, 516, -1.3)
  + [[430, 0], [610, -5], [840, -9], [1230, -7]].map(([x, delay]) => wish(x, delay)).join("")
  + walker(-60, 330, 690, 38, 0, orange, blue, "#1b2036") + walker(1420, 1080, 684, 34, -12, "#2f9c8a", orange, "#6b341c");

// For the heading of each feature's page.
export const ridge = () => `<svg class="hub-ridge" viewBox="0 0 1200 170" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><defs>${fade("hub-ridge-peak", [0, "peak1"], [.55, "peak2"], [1, "foot"])}</defs><circle cx="1096" cy="84" r="70" fill="${orange}"/>${[[560, 175, 330, 74, 14], [760, 175, 340, 116, -16], [1180, 175, 330, 126, 10], [980, 175, 300, 84]].map((shape) => peak(shape, "hub-ridge-peak")).join("")}<path d="M300 170Q620 138 860 152T1200 146V170Z" fill="var(--land3)"/></svg>`;
// The lake runs on down the page on small screens.
export const stream = () => `<svg class="hub-stream" viewBox="0 0 390 1200" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H390V24C350 60 250 80 226 150 200 230 250 300 224 400 196 500 150 560 176 680 200 790 246 840 222 960 206 1050 180 1100 196 1200H150C130 1100 160 1050 172 960 190 850 146 790 122 690 98 560 150 480 170 390 186 300 140 240 160 150 160 90 40 70 0 24Z" fill="var(--water2)"/><path d="M0 24C40 70 160 90 160 150 140 240 186 300 170 390 150 480 98 560 122 690 146 790 190 850 172 960 160 1050 130 1100 150 1200M390 24C350 60 250 80 226 150 200 230 250 300 224 400 196 500 150 560 176 680 200 790 246 840 222 960 206 1050 180 1100 196 1200" fill="none" stroke="${gold}" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>`;
