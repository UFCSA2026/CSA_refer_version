// The backdrops of the Student Hub stage. Each is a complete drawing of its own, so that the souvenir photo can use it too.
const many = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join("");
// The same scatter every time, from 0 to 1.
const spot = (i, salt = 1) => { const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return +(x - Math.floor(x)).toFixed(3); };
const sky = (id, ...stops) => `<defs><linearGradient id="${id}" x2="0" y2="1">${stops.map((colour, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${colour}"/>`).join("")}</linearGradient></defs><rect width="600" height="420" fill="url(#${id})"/>`;
const lantern = (x, y, size, colour = "#e2321f") => `<g transform="translate(${x} ${y}) scale(${size})"><g class="hub-sway"><path d="M0-34v14M0 20v10" stroke="#e8b64c" stroke-width="2"/><ellipse rx="22" ry="20" fill="${colour}"/><path d="M-9-19q-9 19 0 38M9-19q9 19 0 38M0-20v40" stroke="#ffd98a" stroke-width="1.4" fill="none" opacity=".7"/><path d="M-10-22h20v5h-20zM-10 17h20v5h-20z" fill="#e8b64c"/><path d="M-4 30v16M0 30v20M4 30v16" stroke="#e8b64c" stroke-width="1.6"/></g></g>`;
const cloud = (x, y, size, colour) => `<path transform="translate(${x} ${y}) scale(${size})" d="M-60 0h120a14 14 0 0 0-6-27 22 22 0 0 0-38-13 28 28 0 0 0-50 6 20 20 0 0 0-28 10 14 14 0 0 0 2 24Z" fill="${colour}"/>`;
const bamboo = (x, width, colour, salt) => `<g fill="${colour}">${many(6, (i) => `<rect x="${x}" y="${i * 72 - 14}" width="${width}" height="69" rx="${width / 4}"/>`)}
  ${many(5, (i) => { const y = 40 + i * 66, way = spot(i, salt) > .5 ? 1 : -1; return `<path d="M${x + width / 2} ${y}q${way * 34} -16 ${way * 66} 8q${-way * 34} 4 ${-way * 66} -8M${x + width / 2} ${y}q${way * 22} 6 ${way * 40} 34q${-way * 28} -8 ${-way * 40} -34"/>`; })}</g>`;
const floor = (colour, line) => `<path d="M0 352h600v68H0z" fill="${colour}"/><path d="M0 353h600" stroke="${line}" stroke-width="3"/>`;

const drawings = {
  moon: () => `${sky("hub-moon", "#a9d8e0", "#d6ebe6", "#fbe9da")}<defs><linearGradient id="hub-disc" x2="0" y2="1"><stop stop-color="#ff6a45"/><stop offset="1" stop-color="#ffb58e"/></linearGradient></defs>
    <circle cx="300" cy="212" r="158" fill="#fff" opacity=".45"/><circle cx="300" cy="212" r="140" fill="url(#hub-disc)"/>
    <path d="M0 296q70-74 134-40t96-12 90 36 104-46 82 20 94-24v190H0Z" fill="#8cc5bf"/><path d="M0 326q92-52 170-16t150-10 140 6 140-22v136H0Z" fill="#4f9f9b"/><path d="M0 352q150-26 300-8t300-10v86H0Z" fill="#1f6f73"/>
    <ellipse cx="300" cy="366" rx="150" ry="19" fill="#155a60"/><ellipse cx="300" cy="359" rx="150" ry="19" fill="#f7f3ea"/>
    <g fill="#fff"><path d="M52 128h92a13 13 0 0 1 0 26H98a11 11 0 0 1 0 22H30a11 11 0 0 1 0-22h22a13 13 0 0 1 0-26Z" opacity=".85"/><path d="M470 84h74a11 11 0 0 1 0 22h-22a10 10 0 0 1 0 20h-76a10 10 0 0 1 0-20h24a11 11 0 0 1 0-22Z" opacity=".85"/></g>
    <g fill="none" stroke="#24506b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M96 206q9-11 18 0 9-11 18 0M136 184q6-8 12 0 6-8 12 0"/></g>`,
  opera: () => `<rect width="600" height="420" fill="#a92418"/>
    ${many(16, (i) => `<path d="M${i * 40} 0h20v420h-20z" fill="#94190f" opacity=".55"/>`)}
    <circle cx="300" cy="196" r="142" fill="#f6dfae"/><circle cx="300" cy="196" r="132" fill="none" stroke="#c98a2b" stroke-width="3"/>
    <path d="M176 246q34-60 62-22t52-46q26-26 50 24t62-4q18 24 24 48-52 84-126 84t-124-84Z" fill="#6fa39b" opacity=".55"/>
    <path d="M206 276q48-44 86-14t92-22q20 14 30 26-46 64-114 64t-94-54Z" fill="#2f6a62" opacity=".55"/><circle cx="366" cy="128" r="22" fill="#e2482f" opacity=".8"/>
    ${[[96, 96], [504, 96], [70, 300], [530, 300]].map(([x, y]) => cloud(x, y, .62, "#e8b64c")).join("")}
    ${lantern(56, 176, .9)}${lantern(544, 176, .9)}${floor("#7a2c17", "#e8b64c")}${many(7, (i) => `<path d="M${i * 100} 352l${(i - 3) * 26} 68" stroke="#5d1e0e" stroke-width="2"/>`)}`,
  bamboo: () => `${sky("hub-bamboo", "#dff0d0", "#b9dcae", "#f1f4d4")}<circle cx="452" cy="86" r="40" fill="#fffbe4"/>
    <path d="M0 300q90-90 170-30t150-50 130 40 150-30v190H0Z" fill="#9cc79a" opacity=".6"/>
    ${[[30, 12, 1], [118, 10, 2], [214, 9, 3], [392, 9, 4], [486, 11, 5], [566, 12, 6]].map(([x, w, s]) => bamboo(x, w, "#7fb27a", s)).join("")}
    ${[[66, 19, 7], [160, 15, 8], [440, 15, 9], [524, 20, 10]].map(([x, w, s]) => bamboo(x, w, s % 2 ? "#3f8a4f" : "#4d9a55", s)).join("")}
    ${floor("#6b9a55", "#4c7d43")}${many(26, (i) => `<path d="M${i * 24} 356q4-16 10-20-2 12 2 20" fill="#4c7d43"/>`)}`,
  lanterns: () => `${sky("hub-lanterns", "#1a1440", "#4a1f5c", "#c2473f")}${many(40, (i) => `<circle cx="${spot(i) * 600}" cy="${spot(i, 2) * 190}" r="${.8 + spot(i, 3)}" fill="#ffe9b8"/>`)}
    <circle cx="470" cy="80" r="36" fill="#ffeec2"/>
    <path d="M0 330V262h30l-16-14q36-4 56-26 20 22 56 26l-16 14h40v-40h20v40h30V210h14l-20-14q50-4 76-34 26 30 76 34l-20 14h14v52h34v-26h22v26h30l-18-14q36-4 58-28 22 24 58 28l-18 14h34v68Z" fill="#1c1030"/>
    ${many(18, (i) => `<rect x="${28 + i * 31}" y="${286 + (i % 3) * 9}" width="8" height="12" fill="#ffc45e" opacity="${.5 + spot(i) * .5}"/>`)}
    ${[[52, 66, .8], [128, 118, .62, "#ff9f2e"], [208, 54, .7], [392, 52, .7, "#ff9f2e"], [474, 156, .66], [552, 92, .84]].map((l) => lantern(...l)).join("")}
    ${many(9, (i) => `<g class="hub-rise" style="animation-delay:${-i * 1.7}s"><path transform="translate(${40 + i * 64} ${300 - spot(i, 5) * 60})" d="M-8-10h16l3 16h-22z" fill="#ffb347"/></g>`)}
    ${floor("#3a1631", "#ff9a4a")}`,
  swamp: () => `${sky("hub-swamp", "#5db4e8", "#a9dbf4", "#fff0cf")}${cloud(120, 90, .9, "#fff")}${cloud(470, 70, 1.1, "#fff")}
    <path d="M0 214q300-56 600 0v150H0Z" fill="#0b3f9c"/><path d="M0 236q300-52 600 0v18q-300-50-600 0ZM0 282q300-48 600 0v18q-300-46-600 0Z" fill="#f58220"/>
    ${many(120, (i) => `<circle cx="${(i % 40) * 15 + 7}" cy="${226 + Math.floor(i / 40) * 38 - Math.sin(((i % 40) + .5) / 40 * Math.PI) * 25}" r="5" fill="${["#ffd9b3", "#fff", "#f58220", "#ffc08a", "#dbe8ff"][Math.floor(spot(i) * 5)]}"/>`)}
    <path d="M86 214V92M80 92h12M514 214V92M508 92h12" stroke="#38507a" stroke-width="5"/>${many(8, (i) => `<rect x="${(i < 4 ? 54 : 482) + (i % 4) * 17}" y="74" width="13" height="16" rx="3" fill="#fff7d6" stroke="#38507a" stroke-width="2"/>`)}
    <path d="M196 130h208v44H196z" fill="#0b2e6b" stroke="#f58220" stroke-width="4"/><text x="300" y="161" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="25" fill="#fff">GO GATORS</text>
    ${floor("#3e9b45", "#fff")}${many(6, (i) => `<path d="M${50 + i * 100} 352l${(i - 2.5) * 34} 68" stroke="#fff" stroke-width="3" opacity=".8"/>`)}`,
  beach: () => `${sky("hub-beach", "#48b8ea", "#a9e4f5", "#fff3d2")}<circle cx="120" cy="86" r="38" fill="#ffd84d"/>${cloud(330, 76, .8, "#fff")}${cloud(520, 120, .7, "#fff")}
    <path d="M0 222h600v120H0z" fill="#1c9fc4"/>${many(5, (i) => `<path d="M0 ${238 + i * 20}q38-10 75 0t75 0 75 0 75 0 75 0 75 0 75 0 75 0" fill="none" stroke="#d5f5fb" stroke-width="3" opacity=".6"/>`)}
    <path d="M430 232h90l-14 18h-62zM474 228v-62l38 56z" fill="#fff"/>
    <g fill="none" stroke="#8a5a2f" stroke-width="13" stroke-linecap="round"><path d="M46 372q20-120 72-196"/></g>
    <g fill="#2f8f4a">${[[-78, -4, -40, 34], [-56, -46, -20, 0], [10, -66, 20, -8], [70, -36, 40, 14], [76, 14, 30, 34]].map(([x, y, a, b]) => `<path d="M118 176q${x * .5 - 6} ${y - 22} ${x} ${y + 14}q${-x * .4} ${-y * .3 - 4} ${-x} ${-y - 14}"/>`).join("")}</g>
    ${floor("#f4d9a0", "#fff6df")}<g transform="translate(528 372)"><circle r="20" fill="#fff"/><path d="M0-20a20 20 0 0 1 17 10L0 0ZM17 10A20 20 0 0 1 0 20V0ZM-17 10a20 20 0 0 1 0-20L0 0Z" fill="#ee4b2b"/></g>`,
  snowy: () => `${sky("hub-snowy", "#9fc3e8", "#dcebf8", "#f7fbff")}<path d="M0 300 110 150l70 90 90-140 100 150 70-80 160 150v120H0Z" fill="#b7cfe8"/><path d="m110 150 30 39-24-6-14 14-18-12ZM270 100l36 54-26-10-16 18-22-20Z" fill="#fff"/>
    ${[[60, 1.1], [150, .8], [452, .8], [540, 1.2]].map(([x, s]) => `<g transform="translate(${x} 352) scale(${s})"><path d="M-6-20H6V4H-6z" fill="#7a4a26"/><path d="m0-150 34 56H18l30 42H-48l30-42h-16Z" fill="#2f6f5b"/><path d="m0-150 18 30q-18 10-36 0ZM-24-94h48q-20 16-48 0ZM-40-60h80q-40 20-80 0Z" fill="#fff"/></g>`).join("")}
    ${floor("#f4f9ff", "#cfe0f2")}${many(46, (i) => `<circle class="hub-fall" style="animation-delay:${-spot(i, 4) * 9}s" cx="${spot(i) * 600}" cy="${spot(i, 2) * 340}" r="${1.6 + spot(i, 3) * 3}" fill="#fff"/>`)}`,
  disco: () => `${sky("hub-disco", "#170b3b", "#3b1270", "#8a1c86")}
    ${[["#ff4fa3", 70, -8], ["#38d6ff", 200, 4], ["#ffe14d", 400, -4], ["#6dff9c", 530, 8]].map(([colour, x, way], i) => `<path class="hub-beam" style="animation-delay:${-i * .9}s;transform-origin:${x}px 0" d="M${x - 8} 0h16l${90 + way * 6} 360h-196z" fill="${colour}" opacity=".26"/>`).join("")}
    <path d="M300 0v34" stroke="#ddd" stroke-width="3"/><circle cx="300" cy="72" r="38" fill="#c9d4f5"/>${many(49, (i) => { const x = (i % 7) - 3, y = Math.floor(i / 7) - 3; return x * x + y * y < 12 ? `<rect class="hub-spark" style="animation-delay:${-spot(i) * 2}s" x="${295 + x * 10.5}" y="${67 + y * 10.5}" width="9" height="9" fill="${["#fff", "#ffb3dc", "#a9e9ff", "#8d9ad6"][Math.floor(spot(i, 2) * 4)]}"/>` : ""; })}
    ${many(24, (i) => `<rect x="${i * 25 + 3}" y="${326 - spot(i, 7) * 90}" width="18" height="120" fill="#ff5fb4" opacity=".5"/>`)}
    ${many(24, (i) => { const row = Math.floor(i / 8), col = i % 8, y = 352 + row * 22; return `<path class="hub-spark" style="animation-delay:${-spot(i, 6) * 2}s" d="M${col * 75 + (col - 4) * row * 14} ${y}h${75 + row * 14}l${(col - 3) * 14} 22h${-(75 + (row + 1) * 14)}z" fill="${["#ff4fa3", "#38d6ff", "#ffe14d", "#7a5cff"][(row + col) % 4]}"/>`; })}`,
  space: () => `${sky("hub-space", "#050a24", "#152358", "#40307c")}${many(70, (i) => `<circle class="${i % 3 ? "" : "hub-spark"}" style="animation-delay:${-spot(i, 4) * 3}s" cx="${spot(i) * 600}" cy="${spot(i, 2) * 350}" r="${.7 + spot(i, 3) * 1.6}" fill="#fff"/>`)}
    <circle cx="468" cy="104" r="48" fill="#f0a35a"/><path d="M424 88q46 16 90-6M422 112q48 18 92-2" stroke="#c9703a" stroke-width="7" fill="none"/><ellipse cx="468" cy="104" rx="84" ry="16" fill="none" stroke="#ffe0a8" stroke-width="6" transform="rotate(-16 468 104)"/>
    <circle cx="106" cy="96" r="34" fill="#f5ecd0"/><circle cx="96" cy="88" r="7" fill="#dccfa6"/><circle cx="116" cy="106" r="9" fill="#dccfa6"/><circle cx="116" cy="82" r="4" fill="#dccfa6"/>
    <g class="hub-rise"><path transform="translate(66 266) rotate(24)" d="M0-34q16 16 12 46h-24q-4-30 12-46Zm-12 34-10 16h10m24-16 10 16H12M-6 16h12L0 34Z" fill="#fff"/></g>
    <path d="M0 362q300-38 600 0v58H0Z" fill="#8f90b8"/><path d="M0 362q300-38 600 0" stroke="#c9cae6" stroke-width="3" fill="none"/>${many(7, (i) => `<ellipse cx="${40 + i * 88}" cy="${384 + spot(i) * 20}" rx="${14 + spot(i, 2) * 16}" ry="6" fill="#74759f"/>`)}`,
};
export const sceneArt = (name) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420" width="600" height="420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${drawings[name]()}</svg>`;

// Behind these the title is white.
export const darkScenes = ["opera", "lanterns", "disco", "space"];
