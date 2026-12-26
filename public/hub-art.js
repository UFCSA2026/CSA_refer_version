// The Student Hub's drawings: a UF landmark for each feature, and the icons on the buttons.
// UF brick under blue glazed Chinese roofs, in UF orange and blue. --lit is the windows' colour, by day or night.
const brick = "#cb5a3c", dark = "#a5412a", cream = "#fff3dc", blue = "#1d49b8", deep = "#0b2a78", gold = "#f0b64c", orange = "#fa4616", jade = "#2f9c8a";
const roof = (x, y, w, h, fill = blue) => {
  const l = x - w / 2, r = x + w / 2, top = y - h, tiles = [];
  for (let i = -3; i <= 3; i++) tiles.push(`M${x + i * w * .075} ${top}Q${x + i * w * .09} ${y - h * .4} ${x + i * w * .118} ${y + 2}`);
  return `<path d="M${l} ${y - 11}C${x - w * .38} ${y - 5} ${x - w * .33} ${y - h * .45} ${x - w * .27} ${top}H${x + w * .27}C${x + w * .33} ${y - h * .45} ${x + w * .38} ${y - 5} ${r} ${y - 11}Q${x + w * .46} ${y + 5} ${x + w * .4} ${y + 5}H${x - w * .4}Q${x - w * .46} ${y + 5} ${l} ${y - 11}Z" fill="${fill}"/>
    <path d="${tiles.join("")}" stroke="#7fa6f0" stroke-width="1.6" fill="none" opacity=".75"/><path d="M${x - w * .4} ${y + 5}H${x + w * .4}" stroke="${gold}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M${x - w * .32} ${top - 6}Q${x - w * .27} ${top + 1} ${x - w * .2} ${top}H${x + w * .2}Q${x + w * .27} ${top + 1} ${x + w * .32} ${top - 6}" stroke="${deep}" stroke-width="6" stroke-linecap="round" fill="none"/>`;
};
const rect = (x, y, w, h, fill, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const arch = (x, y, w, h, fill = "var(--lit)") => `<path d="M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}Z" fill="${fill}"/>`;
const lantern = (x, y, s = 1, rope = 14) => `<g class="hub-art-sway" style="transform-origin:${x}px ${y - rope}px"><path d="M${x} ${y - rope}V${y}" stroke="${gold}" stroke-width="1.6"/><g transform="translate(${x} ${y}) scale(${s})"><ellipse class="hub-glow" cy="12" rx="23" ry="21" fill="#ffb347"/><rect x="-6" y="-1" width="12" height="4" fill="${gold}"/><ellipse cy="12" rx="13" ry="10.5" fill="${orange}"/><path d="M-5 2.5q-5 9.5 0 19M5 2.5q5 9.5 0 19" stroke="#ffb18c" stroke-width="1.5" fill="none"/><rect x="-6" y="21" width="12" height="3.5" fill="${gold}"/><path d="M0 24v9" stroke="${gold}" stroke-width="2.5"/></g></g>`;
const person = (x, y, coat, hair = "#1b2036", bun = "") => `<path d="M${x - 11} ${y + 32}q0-19 11-19t11 19Z" fill="${coat}"/><circle cx="${x}" cy="${y + 5}" r="8.5" fill="#f8cfa8"/><path d="M${x - 9} ${y + 5}q-1-11 9-11t9 11q-5-5-9-5t-9 5Z" fill="${hair}"/>${bun && `<circle cx="${x}" cy="${y - 7}" r="4" fill="${hair}"/>`}`;
const word = (x, y, size, text, fill = "#fff") => `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" text-anchor="middle" fill="${fill}">${text}</text>`;
const bat = (x, y, s, d) => `<g class="hub-art-fly" style="animation-delay:${d}s"><path transform="translate(${x} ${y}) scale(${s})" d="M0 3Q-5-9-19-8q4 4 3 10 6-3 9 3 4-3 7 4 3-7 7-4 3-6 9-3-1-6 3-10Q5-9 0 3Zm-4-5 1-6 3 3 3-3 1 6Z" fill="var(--bat)"/></g>`;

// width, height, drawing
const landmarks = {
  // Century Tower
  news: [150, 300, `${rect(28, 288, 94, 12, cream, 3)}${rect(43, 76, 64, 214, brick)}${rect(43, 76, 9, 214, dark)}${rect(98, 76, 9, 214, dark)}
    ${[58, 70.5, 83].map((x) => arch(x, 138, 8.5, 122)).join("")}${rect(40, 124, 70, 7, cream)}${rect(40, 268, 70, 7, cream)}${arch(56, 88, 38, 36, deep)}
    <g class="hub-art-sway" style="transform-origin:75px 92px"><path d="M75 92v5M64 117q2-4 2-10a9 9 0 0 1 18 0q0 6 2 10Z" stroke="${gold}" stroke-width="2" fill="${gold}"/><circle cx="75" cy="119" r="3" fill="${orange}"/></g>
    ${roof(75, 74, 112, 30)}${rect(59, 28, 32, 14, brick)}${roof(75, 30, 66, 20)}<path d="M75 6V-6" stroke="${gold}" stroke-width="4" stroke-linecap="round"/><circle cx="75" cy="2" r="4.5" fill="${gold}"/>
    <g class="hub-art-ring" fill="none" stroke="${orange}" stroke-width="4" stroke-linecap="round"><path d="M22 88q-8 12 0 25M10 82q-12 18 0 37M128 88q8 12 0 25M140 82q12 18 0 37"/></g>`],
  // A live oak with Spanish moss and riddle lanterns
  games: [260, 224, `<path d="M112 222q12-46 2-82-18-10-44-14l4-9q28 0 46 9l-6-40 14-2 8 38q16-16 44-20l4 9q-28 8-42 26-6 48 12 85Z" fill="#7a4a30"/><path d="M126 214q8-38 2-74" stroke="#a36a45" stroke-width="4" fill="none"/>
    <g fill="#1f7a68"><circle cx="58" cy="94" r="44"/><circle cx="206" cy="92" r="44"/><circle cx="104" cy="56" r="50"/><circle cx="164" cy="56" r="50"/></g>
    <g fill="${jade}"><circle cx="70" cy="80" r="36"/><circle cx="196" cy="78" r="35"/><circle cx="112" cy="44" r="38"/><circle cx="160" cy="46" r="36"/><circle cx="132" cy="82" r="40"/></g>
    <g fill="none" stroke="#a8dcc4" stroke-width="3" stroke-linecap="round"><path d="M46 78a24 24 0 0 1 46-6M60 82a11 11 0 0 1 20-3M92 42a24 24 0 0 1 46-6M105 46a11 11 0 0 1 20-3M172 72a24 24 0 0 1 46-6M185 77a11 11 0 0 1 20-3M112 86a22 22 0 0 1 42-4"/></g>
    <g stroke="#bfe0c0" stroke-width="3" stroke-linecap="round"><path d="M22 118v20M32 126v26M42 130v16M230 116v24M220 124v18M96 120v14M170 118v18"/></g>
    ${lantern(62, 142, 1.05, 18)}${lantern(100, 128, .8, 14)}${lantern(168, 132, .85, 16)}${lantern(204, 144, 1.0, 18)}${word(62, 160, 13, "谜", "#fff")}${word(204, 162, 13, "谜", "#fff")}`],
  // A boat on Lake Alice
  buddy: [210, 132, `<g class="hub-art-bob">${lantern(24, 44, .72, 12)}<path d="M24 30h16v62" stroke="#7a4a30" stroke-width="4" fill="none" stroke-linejoin="round"/>
    ${person(58, 58, orange)}${person(156, 56, jade, "#6b341c", "bun")}<path d="M76 98V68q0-22 31-22t31 22v30Z" fill="${blue}"/><path d="M84 98V70q0-15 23-15t23 15v28M76 72q31-14 62 0" stroke="#8fb0f2" stroke-width="2.5" fill="none"/>
    <path d="M4 82q22 9 46 9h114q24 0 42-14-6 38-38 40H46Q14 116 4 82Z" fill="#8a4a2b"/><path d="M8 92q20 9 44 9h112q24 0 38-9" stroke="${gold}" stroke-width="3.5" fill="none"/><path d="M176 70l18 50" stroke="#5e341f" stroke-width="4" stroke-linecap="round"/></g>
    <path d="M6 122q12-7 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0" stroke="#fff" stroke-width="3" fill="none" opacity=".8" stroke-linecap="round"/>`],
  // A noodle house on Archer Road
  eats: [226, 246, `<g class="hub-art-steam" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"><path d="M97 14q-6-7 0-13M113 12q-6-7 0-13M129 14q-6-7 0-13"/></g><path d="M132 28 160-6M140 28l28-28" stroke="#7a4a30" stroke-width="4" stroke-linecap="round"/><path d="M76 26h74q0 26-22 32H98Q76 52 76 26Z" fill="${orange}"/><path d="M76 26h74v5H76.5Z" fill="${cream}"/><path d="M84 26q6-9 14-3 6-8 14-2 8-7 16 0 10-4 14 5Z" fill="#ffe0a0"/>
    ${rect(56, 100, 114, 34, brick)}${[66, 88, 124, 146].map((x) => arch(x, 106, 15, 27)).join("")}${rect(107, 104, 13, 30, dark)}${roof(113, 98, 186, 36)}${rect(34, 168, 158, 68, brick)}${rect(34, 168, 8, 68, dark)}${rect(184, 168, 8, 68, dark)}
    ${rect(78, 182, 70, 54, "var(--lit)")}${rect(78, 208, 70, 28, "#8a4a2b")}<path d="M78 182h70v9q-7 6-14 0-7 6-14 0-7 6-14 0-7 6-14 0-7 6-14 0-7 6-14 0Z" fill="${deep}"/>${person(113, 184, "#fff")}${rect(76, 206, 74, 6, gold, 2)}
    ${arch(50, 188, 18, 32)}${arch(158, 188, 18, 32)}${roof(113, 166, 222, 34)}<circle cx="113" cy="142" r="15" fill="${orange}" stroke="${gold}" stroke-width="3"/>${word(113, 149, 19, "食")}${lantern(20, 184, .9, 14)}${lantern(206, 184, .9, 14)}${rect(24, 236, 178, 10, cream, 3)}`],
  // The bus on Museum Road
  carpool: [206, 112, `<g class="hub-art-drive"><path d="M58 22V10h30v12" stroke="${gold}" stroke-width="4" fill="none"/>${rect(48, 14, 50, 14, "#8a4a2b", 4)}${rect(104, 6, 34, 22, orange, 4)}<path d="M113 6v22M129 6v22" stroke="#ffb18c" stroke-width="3"/>
    <path d="M22 26h142q22 0 28 26l6 24v18H10V38q0-12 12-12Z" fill="${blue}"/><path d="M10 70h187l1 10H10Z" fill="${orange}"/><g fill="var(--lit)">${rect(22, 36, 30, 27, "var(--lit)", 5)}${rect(58, 36, 30, 27, "var(--lit)", 5)}${rect(94, 36, 30, 27, "var(--lit)", 5)}<path d="M150 36h13q14 0 19 20l1 7h-33Z"/></g>${rect(130, 36, 14, 52, "#8fb0f2", 3)}
    <g transform="translate(0 6)">${[37, 73, 109].map((x, i) => `<circle cx="${x}" cy="44" r="8" fill="#f8cfa8"/><path d="M${x - 8} 44q0-10 8-10t8 10q-8-5-16 0Z" fill="${["#1b2036", "#6b341c", "#1b2036"][i]}"/><path d="M${x - 9} 57q1-5 9-5t9 5Z" fill="${[orange, jade, gold][i]}"/>`).join("")}</g>
    <g fill="#141b33"><circle cx="50" cy="94" r="14"/><circle cx="158" cy="94" r="14"/></g><g fill="${cream}"><circle cx="50" cy="94" r="6"/><circle cx="158" cy="94" r="6"/></g><path d="M190 74h9v8h-8z" fill="#ffe08a"/></g>`],
  // The Swamp
  vote: [310, 206, `<path d="M18 136Q10 58 155 48q145 10 137 88Z" fill="${deep}"/><path d="M30 134Q30 70 155 62q125 8 125 72Z" fill="${orange}"/><path d="M52 134q4-50 103-56 99 6 103 56Z" fill="${blue}"/><path d="M78 134q8-34 77-40 69 6 77 40Z" fill="${orange}"/><path d="M106 134q10-20 49-24 39 4 49 24Z" fill="#48a868"/>
    <g fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="1 9" stroke-linecap="round" opacity=".85"><path d="M40 122q8-46 115-52 107 6 115 52M64 124q10-34 91-40 81 6 91 40M90 126q14-20 65-25 51 5 65 25"/></g>
    ${[[34, 84], [92, 54], [218, 54], [276, 84]].map(([x, y], i) => `<path d="M${x} ${y}v-34" stroke="#6d7ea8" stroke-width="3"/><path class="hub-art-flag" style="transform-origin:${x}px ${y - 26}px" d="M${x} ${y - 34}q9-5 15 0t13 0v16q-7 4-13 0t-15 0Z" fill="${i % 2 ? orange : blue}"/>`).join("")}
    ${rect(12, 132, 286, 64, brick)}${rect(12, 132, 286, 7, cream)}${[24, 52, 80, 202, 230, 258].map((x) => arch(x, 150, 20, 46)).join("")}${rect(114, 124, 11, 74, orange)}${rect(185, 124, 11, 74, orange)}${arch(130, 146, 50, 52, "var(--lit)")}${roof(155, 124, 128, 32)}
    <path d="M143 62h24v13a12 12 0 0 1-24 0ZM143 65h-8q0 12 11 13M167 65h8q0 12-11 13M155 87v6M146 95h18" fill="${gold}" stroke="${gold}" stroke-width="3.5"/><path d="m155 160 5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1Z" fill="${orange}"/>${rect(4, 196, 302, 10, cream, 3)}`],
  // The UF Bat House. A bat sounds like good fortune in Chinese.
  raffle: [180, 214, `<g stroke="#8a5a3a" stroke-width="8"><path d="M46 122v84M134 122v84M76 122v84M104 122v84"/></g><path d="M46 146l58 44M134 146l-58 44" stroke="#a87650" stroke-width="4"/>${rect(28, 70, 124, 58, "#6b4230")}<path d="M28 84h124M28 98h124M28 112h124" stroke="#8f5d42" stroke-width="4"/>${rect(28, 122, 124, 7, gold)}
    ${roof(90, 70, 166, 40)}<path d="m90 74 27 27-27 27-27-27Z" fill="${orange}" stroke="${gold}" stroke-width="3"/>${word(90, 111, 27, "福")}${bat(26, 32, 1, 0)}${bat(152, 14, .8, -.7)}${bat(160, 150, .7, -1.3)}${rect(26, 204, 128, 10, "#8cc6a4", 5)}`],
  // A tea pavilion on the Plaza of the Americas
  forum: [214, 204, `${rect(14, 186, 186, 16, cream, 4)}${rect(26, 178, 162, 10, "#f3d9ab", 3)}<g fill="${orange}">${[38, 72, 134, 168].map((x) => rect(x, 98, 8, 82, orange)).join("")}</g><path d="M38 106h138" stroke="${gold}" stroke-width="5"/><path d="M46 112q8 12 22 0M80 112q26 16 54 0M142 112q8 12 26 0" stroke="${jade}" stroke-width="4" fill="none"/>
    ${person(66, 146, blue)}${person(148, 146, "#e88a2c", "#6b341c", "bun")}${rect(86, 158, 42, 6, "#7a4a30", 2)}${rect(102, 162, 10, 16, "#7a4a30")}<path d="M99 158q-3-12 8-12t8 12ZM115 150l7-4" fill="#fff" stroke="#fff" stroke-width="2.5"/>
    ${roof(107, 98, 208, 40)}${roof(107, 58, 116, 34)}<circle cx="107" cy="18" r="7" fill="${gold}"/>
    <g class="hub-art-nod"><path d="M160 14h38a9 9 0 0 1 9 9v16a9 9 0 0 1-9 9h-22l-12 10V48h-4a9 9 0 0 1-9-9V23a9 9 0 0 1 9-9Z" fill="#fff"/><g fill="${blue}"><circle cx="168" cy="31" r="3.5"/><circle cx="179" cy="31" r="3.5"/><circle cx="190" cy="31" r="3.5"/></g></g>`],
  // Stalls on Turlington Plaza
  market: [230, 158, `${rect(24, 50, 6, 104, "#8a5a3a")}${rect(150, 50, 6, 104, "#8a5a3a")}${rect(18, 106, 144, 46, brick, 3)}${rect(18, 106, 144, 8, gold, 3)}${person(62, 66, blue)}
    <path d="M100 106V84h22v22Z" fill="${jade}"/><path d="M104 84q0-10 7-10t7 10" stroke="${jade}" stroke-width="3" fill="none"/><path d="M132 106V88M124 88l4-14h10l4 14Z" stroke="${deep}" stroke-width="3" fill="${gold}"/><path d="M82 106V94h14v12ZM80 94v-6h18v6Z" fill="${cream}"/>
    ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${22 + i * 19.5} 22h19.5l${(i - 3) * 1.6 + 1.2} 32a10.5 10.5 0 0 1-21 0Z" fill="${i % 2 ? cream : orange}"/>`).join("")}${rect(20, 16, 142, 8, deep, 4)}
    <path d="M194 74v78" stroke="#8a5a3a" stroke-width="5"/><path d="M156 78q6-34 38-34t38 34q-9-7-19 0-9-7-19 0-9-7-19 0-9-7-19 0Z" fill="${blue}"/><path d="M194 44q-14 12-19 34M194 44q14 12 19 34" stroke="#8fb0f2" stroke-width="2.5" fill="none"/>${rect(172, 120, 46, 32, "#8a4a2b", 3)}<g fill="${orange}"><circle cx="182" cy="117" r="7"/><circle cx="195" cy="115" r="7"/><circle cx="208" cy="117" r="7"/></g>
    ${word(90, 143, 20, "集", cream)}`],
  // Smathers Library
  survey: [236, 200, `${rect(14, 84, 208, 106, brick)}${[28, 52, 166, 190].map((x) => arch(x, 102, 16, 60)).join("")}<path d="M28 132h40M166 132h40" stroke="${dark}" stroke-width="4"/>${rect(14, 172, 208, 7, cream)}${roof(118, 84, 236, 38)}${rect(82, 70, 72, 120, dark)}<path d="M82 72 118 38l36 34Z" fill="${brick}"/><path d="M78 76 118 38l40 38" stroke="${cream}" stroke-width="6" fill="none" stroke-linejoin="round" stroke-linecap="round"/>${arch(101, 138, 34, 52)}<path d="M118 140v50" stroke="${dark}" stroke-width="3"/>
    <g class="hub-art-nod" style="transform-origin:118px 70px">${rect(96, 68, 44, 60, cream)}${rect(92, 64, 52, 7, "#7a4a30", 3)}${rect(92, 126, 52, 7, "#7a4a30", 3)}<path d="m102 82 4 4 7-8M102 98l4 4 7-8M102 114l4 4 7-8" stroke="${orange}" stroke-width="3.5" fill="none"/><path d="M118 83h14M118 99h14M118 115h14" stroke="${blue}" stroke-width="3.5"/></g>${rect(6, 188, 224, 12, cream, 3)}`],
};
export const landmarkSize = (key) => landmarks[key].slice(0, 2);
export const art = (key) => { const [w, h, drawing] = landmarks[key]; return `<svg class="hub-art" viewBox="0 0 ${w} ${h}" aria-hidden="true">${drawing}</svg>`; };

const icons = {
  hanger: "M12 8.5V7.6a2.6 2.6 0 1 0-2.6-2.6M12 8.5 2.8 15.4A1.4 1.4 0 0 0 3.6 18h16.8a1.4 1.4 0 0 0 .8-2.6L12 8.5Z",
  dance: "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm11-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  camera: "M4 7h3.5L9 4.5h6L16.5 7H20a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 7Zm8 9.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  share: "M12 15V3.5m0 0L7.5 8M12 3.5 16.5 8M5 12v7a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7",
  random: "M3 7h3.5c5 0 6 10 11 10H21m0 0-3-3m3 3-3 3M3 17h3.5c1.8 0 3-1.3 4-3M21 7h-3.5c-1.8 0-3 1.3-4 3M21 7l-3-3m3 3-3 3",
  reset: "M4 5v5h5M4.6 10A8 8 0 1 1 4 13.5",
  night: "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z",
  day: "M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19",
  close: "M6 6l12 12M18 6 6 18",
  back: "M14.5 5 7.5 12l7 7",
};
export const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
