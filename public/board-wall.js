// The top of the About page: pictures from the media library's Board folder hang on red cords from a blossoming
// branch that never ends, in front of painted mountains. They are hung just before they come into view and
// taken down after they leave.
const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const wrap = (value, size) => ((value % size) + size) % size;
const pace = -26, firstCords = 9, hangAhead = 500, takeDownAfter = 1200;

// How the pictures hang, over and over: the heights of the one or two prints on a cord, its length and the tilt.
const cords = [
  { sizes: [1], drop: 14, tilt: -1.8 }, { sizes: [.52, .5], drop: 8, tilt: 1.3 }, { sizes: [.8], drop: 40, tilt: 2.2 },
  { sizes: [.94], drop: 20, tilt: -1.1 }, { sizes: [.47, .56], drop: 12, tilt: -1.6 }, { sizes: [.74], drop: 52, tilt: 1.5 },
];
const printsPerRound = cords.reduce((sum, { sizes }) => sum + sizes.length, 0);
const mats = ["#fffdf8", "#fdeae4", "#e8f2ec", "#fff3d6"];

/* The painting. Every shape repeats without a seam. */
const f = (value) => value.toFixed(1);
const branchSpan = 840, branchAt = (x) => 30 + 9 * Math.sin(x / branchSpan * 2 * Math.PI) + 5 * Math.sin(x / branchSpan * 4 * Math.PI + 1);
const blossom = (x, y, size, turn = 0, colour = "#f7a8b8") => `<g transform="translate(${f(x)} ${f(y)}) rotate(${turn}) scale(${size})">${[0, 72, 144, 216, 288].map((at) => `<path d="M0 0C-9-5-8-16 0-15 8-16 9-5 0 0Z" fill="${colour}" transform="rotate(${at})"/>`).join("")}<circle r="3.4" fill="#d3425f"/><circle r="1.4" fill="#ffe08a"/></g>`;
const branchEdge = (thick) => Array.from({ length: 43 }, (_, i) => { const x = i * 20; return `${x} ${f(branchAt(x) + thick * (1 + .28 * Math.sin(x / branchSpan * 6 * Math.PI)))}`; });
const twig = (x, dx, dy, bend) => `<path d="M${x} ${f(branchAt(x))}q${dx * .4} ${dy * .9 + bend} ${dx} ${dy}" fill="none" stroke="#6b4433" stroke-width="3.4" stroke-linecap="round"/>`;
const branch = `<symbol id="board-branch" viewBox="0 0 ${branchSpan} 90" overflow="visible">
  ${[[70, 46, 26, 4], [190, 40, -22, -6], [330, 52, 24, 6], [480, 44, -20, -4], [610, 50, 27, 4], [740, 42, -21, -5]].map((at) => twig(...at)).join("")}
  <path d="M${branchEdge(-4.6).join("L")}L${branchEdge(4.6).reverse().join("L")}Z" fill="#6b4433"/><path d="M${branchEdge(-2.4).join("L")}" fill="none" stroke="#a87553" stroke-width="1.8" stroke-dasharray="46 14 22 18"/>
  ${[[116, 64, 1, 10], [96, 40, .7, 40], [60, 26, .62, 0], [230, 12, 1, 20], [212, 30, .66, 50], [288, 34, .55, 15], [382, 50, 1.05, 30], [360, 26, .6, 0], [440, 24, .7, 60], [524, 12, .95, 5], [505, 32, .6, 30], [574, 30, .62, 44], [660, 58, 1, 18], [636, 40, .66, 70], [700, 34, .6, 10], [782, 10, 1, 36], [766, 28, .62, 0], [826, 30, .58, 25]]
    .map(([x, y, size, turn], i) => blossom(x, y, size, turn, ["#f7a8b8", "#fbc9d2", "#f28aa0"][i % 3])).join("")}
  ${[[150, 45], [262, 21], [404, 30], [548, 14], [592, 46], [716, 22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#e8607c"/>`).join("")}</symbol>`;

const landSpan = 1800;
const ridge = (base, waves) => (x) => base - waves.reduce((sum, [height, times, shift]) => sum + height * (.5 + .5 * Math.sin(x / landSpan * times * 2 * Math.PI + shift)) ** 1.7, 0);
const mountains = [ridge(214, [[92, 3, .4], [52, 7, 2]]), ridge(236, [[84, 4, 2.6], [40, 9, .6]]), ridge(262, [[62, 3, 4.2], [34, 8, 1.4]])];
const range = (at, fill) => {
  const line = Array.from({ length: 151 }, (_, i) => `${i * 12} ${f(at(i * 12))}`).join("L");
  return `<path d="M${line}V300H0Z" fill="url(#board-${fill})"/><path d="M${line}" fill="none" stroke="#d6a548" stroke-width="1.6" opacity=".75"/>`;
};
const stand = (x, drawing) => `<g transform="translate(${x} ${f(mountains[2](x) + 5)})">${drawing}</g>`;
const palmTree = `<path d="M-2 2Q3-26 0-54h4Q8-26 5 2Z" fill="#8a5b3c"/><path d="M2-54Q-14-70-28-50-12-58 2-54ZQ18-70 32-50 16-58 2-54ZQ-12-60-22-34-10-50 2-54ZQ16-60 26-34 14-50 2-54ZQ-6-78-20-74-6-68 2-54ZQ12-78 24-74 8-68 2-54Z" fill="#2f7d68"/>`;
const tower = `<path d="M-16 6V-86H16V6Z" fill="#c9714a"/><path d="M8 6V-86h8V6Z" fill="#a9532f" opacity=".55"/><path d="M-18 6h36v-7h-36ZM-20-86h40v-5h-40ZM-17-44h34v3h-34Z" fill="#f3d9b0"/>
  <path d="M-19-91v-7h5v4h5v-4h5v4h8v-4h5v4h5v-4h5v7Z" fill="#a9532f"/><path d="M-17-98l2.5-17 2.5 17ZM12-98l2.5-17 2.5 17ZM-8-94 0-128 8-94Z" fill="#8f4427"/>
  <path d="M-10-51v-20q0-5 3.5-8 3.5 3 3.5 8v20ZM3-51v-20q0-5 3.5-8Q10-76 10-71v20ZM-10-10v-18q0-5 3.5-8 3.5 3 3.5 8v18ZM3-10v-18q0-5 3.5-8Q10-33 10-28v18Z" fill="#fbe6b8"/><path d="M-10-61h7M3-61h7M-10-19h7M3-19h7" stroke="#a9532f" stroke-width="1.3"/>`;
const roof = (y, w, h) => `<path d="M${-w - 9} ${y - 6}Q${-w * .72} ${y - 3} ${-w * .4} ${y - h}H${w * .4}Q${w * .72} ${y - 3} ${w + 9} ${y - 6} ${w * .9} ${y + 3} ${w * .8} ${y + 3}H${-w * .8}Q${-w * .9} ${y + 3} ${-w - 9} ${y - 6}Z" fill="#1d5a8c"/>
  <path d="${[-.6, -.3, 0, .3, .6].map((at) => `M${f(at * w * .62)} ${y - h + 1}Q${f(at * w * .8)} ${f(y - h * .45)} ${f(at * w * 1.15)} ${y + 1}`).join("")}" fill="none" stroke="#124067" stroke-width="1.3"/>
  <path d="M${-w * .42} ${y - h}h${w * .84}M${-w - 9} ${y - 6}Q${-w * .9} ${y + 3} ${-w * .8} ${y + 3}H${w * .8}Q${w * .9} ${y + 3} ${w + 9} ${y - 6}" fill="none" stroke="#e0a83a" stroke-width="2.3" stroke-linecap="round"/>`;
const pavilion = `<path d="M-44 14V5h88v9Z" fill="#cbbfa6"/><path d="M-50 20v-7h100v7Z" fill="#b3a688"/><path d="M-32-28H32V5H-32Z" fill="#fbe6b8" opacity=".75"/>
  <path d="M-36 5v-36h5V5ZM-13 5v-36h5V5ZM8 5v-36h5V5ZM31 5v-36h5V5Z" fill="#b3211a"/><path d="M-31-28h18M-8-28H8M13-28h18" stroke="#1f7a6b" stroke-width="4"/><path d="M-31-5h18M-31 0h18M-26-5v9M-19-5v9M13-5h18M13 0h18M18-5v9M25-5v9" stroke="#b3211a" stroke-width="1.5"/>
  <path d="M0-28v5" stroke="#b3211a" stroke-width="1.3"/><ellipse cx="0" cy="-18.5" rx="4.6" ry="4.8" fill="#d3301c"/><path d="M-2.5-23.5h5v1.5h-5ZM-2.5-14.5h5v1.5h-5Z" fill="#e0a83a"/>
  ${roof(-33, 40, 20)}<path d="M-15-52v-7h30v7Z" fill="#b3211a"/>${roof(-59, 22, 17)}<path d="M0-90q-5 5-2 9h4q3-4-2-9Z" fill="#e0a83a"/><circle cx="0" cy="-79" r="3" fill="#e0a83a"/>`;
const land = `<symbol id="board-land" viewBox="0 0 ${landSpan} 300">
  ${range(mountains[0], "far")}${range(mountains[1], "mid")}${range(mountains[2], "near")}
  ${stand(430, tower)}${stand(478, palmTree)}${stand(388, palmTree)}
  ${stand(1130, pavilion)}${stand(1204, palmTree)}
  <path d="M0 266Q150 260 300 266T600 266 900 266 1200 266 1500 266 1800 266V300H0Z" fill="#cfe6e6"/><path d="M60 278h120M260 288h90M560 280h140M930 288h110M1290 280h130M1580 288h120" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".9"/></symbol>`;
// A gator in a straw hat rowing a sampan, with a lantern at the bow. It faces right.
const rower = `<path d="M-60 22h34M-14 27h62M40 21h36" stroke="#8fc3c8" stroke-width="2" stroke-linecap="round"/>
  <path d="M-6 8C-22 12-36 6-42-6-45-14-52-16-58-14-52-22-40-20-34-10-28-2-18-4-8-8Z" fill="#4f9a4c"/><path d="M-50-17l1-7 5 6ZM-40-14l3-7 4 9ZM-31-5l4-6 3 8Z" fill="#2f7238"/>
  <path d="M-14 12C-18-8-12-20 1-20S19-8 17 12Z" fill="#f2762e"/><path d="M-15-1Q1 5 18-1v5Q1 10-15 4Z" fill="#fff"/><path d="M-15 4Q1 10 18 4v3Q1 13-15 7Z" fill="#1d4f96"/>
  <path d="M-12-32C-13-44-4-50 5-49 13-48 16-44 20-42 29-43 40-42 45-38 50-33 48-25 41-22 30-18 14-16 4-17-6-18-12-23-12-32Z" fill="#5aa854"/>
  <path d="M8-25Q28-20 47-29C48-25 45-22 41-21 30-17 14-16 4-17-2-18-7-20-9-23Q0-21 8-25Z" fill="#cfe3a4"/><path d="M8-25Q28-20 47-29" fill="none" stroke="#2c6433" stroke-width="1.7" stroke-linecap="round"/>
  <path d="M17-23l2.6 4.4 2.6-4ZM26-22.8l2.6 4.4 2.6-4.6ZM35-24l2.6 4 2.4-4.8Z" fill="#fff"/><circle cx="42.5" cy="-37" r="1.5" fill="#2c6433"/><circle cx="37.5" cy="-38" r="1.3" fill="#2c6433"/><ellipse cx="9" cy="-28.5" rx="3.8" ry="2.3" fill="#f3a08c" opacity=".8"/>
  <circle cx="3" cy="-38" r="5.6" fill="#fff"/><circle cx="14" cy="-39" r="5" fill="#fff"/><circle cx="4.6" cy="-37.6" r="3" fill="#1c2b22"/><circle cx="15.3" cy="-38.6" r="2.7" fill="#1c2b22"/><circle cx="5.6" cy="-38.8" r="1" fill="#fff"/><circle cx="16.2" cy="-39.7" r=".9" fill="#fff"/>
  <path d="M-12-31l-6-1 5-4ZM-11-25l-6 1 5-5Z" fill="#2f7238"/>
  <path d="M-22-42Q2-58 8-66 16-57 35-46 8-38-22-42Z" fill="#edc777" stroke="#a9742f" stroke-width="1.3" stroke-linejoin="round"/><path d="M8-65Q0-52-8-41M8-65Q8-52 8-41M8-65Q16-53 23-43" fill="none" stroke="#c08a3e" stroke-width="1"/>
  <path d="M58 10V-22Q58-28 66-27" fill="none" stroke="#6b4433" stroke-width="2.2" stroke-linecap="round"/><path d="M66-27v4M66-9v6" stroke="#b3211a" stroke-width="1.5"/><ellipse cx="66" cy="-16" rx="7" ry="7.5" fill="#d3301c"/><path d="M66-23.5v15M62-22.5q-3 6.5 0 13M70-22.5q3 6.5 0 13" fill="none" stroke="#f6b25a" stroke-width=".9"/><path d="M62-24h8v2h-8ZM62-10h8v2h-8Z" fill="#e0a83a"/>
  <path d="M-64 2Q-44 11 0 11T72-2Q62 20 38 23H-30Q-52 20-64 2Z" fill="#9a5a34"/><path d="M-64 2Q-44 11 0 11T72-2L70 3Q44 15 0 15T-61 7Z" fill="#c98a55"/><path d="M-51 15Q-20 20 4 20T58 13" fill="none" stroke="#7a4225" stroke-width="1.3"/>
  <path d="M12-20 34 29" stroke="#7a4a2a" stroke-width="3" stroke-linecap="round"/><path d="M29 17l5-2 8 16q-1 5-6 3Z" fill="#b97a45"/>
  <path d="M-4-8Q2 6 17-5" fill="none" stroke="#5aa854" stroke-width="7" stroke-linecap="round"/><circle cx="18" cy="-6" r="4.3" fill="#5aa854"/><path d="M-9-10Q-4-13 2-10L1-3Q-5-3-8-5Z" fill="#f2762e"/>`;
const boats = `<symbol id="board-boats" viewBox="0 0 ${landSpan} 300">${[[640, 1], [1420, -1]].map(([x, way]) => `<g transform="translate(${x} 262) scale(${way} 1)">${rower}</g>`).join("")}</symbol>`;
const crane = `<svg viewBox="0 0 110 64"><path d="M70 39 104 34M70 41l32-1" stroke="#3a3f4a" stroke-width="1.6" stroke-linecap="round"/><g class="crane-wing"><path d="M44 33Q48 14 74 4 72 22 60 35Z" fill="#dfe9ee"/><path d="M74 4Q66 7 61 11q4 5 4 16 8-9 9-23Z" fill="#21395f"/></g>
  <path d="M34 33Q46 26 62 33L82 37 64 43Q46 47 34 38Z" fill="#fff"/><path d="M36 38Q28 40 21 34T9 27" fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round"/><path d="M27 37.5Q22 35.5 19 32T11 27.5" fill="none" stroke="#21395f" stroke-width="3" stroke-linecap="round"/><circle cx="9" cy="27" r="3.4" fill="#fff"/><path d="M7 26-2 28l9 1.5Z" fill="#c9963c"/><path d="M6.5 24.8q2.5-2.200 5 0-2.5 1.5-5 0Z" fill="#d3301c"/><circle cx="8" cy="27" r=".8" fill="#21395f"/>
  <g class="crane-wing"><path d="M40 35Q34 14 48 0 62 14 62 36 50 42 40 35Z" fill="#fff" stroke="#cfdbe1" stroke-width=".8"/><path d="M48 0Q42 6 40 13l5-2 3 5 4-4 4 4Q53 5 48 0Z" fill="#21395f"/></g></svg>`;
const painting = `<div class="board-painting" aria-hidden="true"><svg width="0" height="0"><defs>
    <linearGradient id="board-far" x2="0" y2="1"><stop stop-color="#a9cfd8"/><stop offset=".8" stop-color="#f7ecd9"/></linearGradient>
    <linearGradient id="board-mid" x2="0" y2="1"><stop stop-color="#5fa3b5"/><stop offset=".8" stop-color="#dcebdc"/></linearGradient>
    <linearGradient id="board-near" x2="0" y2="1"><stop stop-color="#2f8a7c"/><stop offset=".75" stop-color="#bfe0cb"/></linearGradient></defs>${land}${boats}${branch}</svg>
  <i class="board-sun"></i>
  <div class="board-land">${`<svg viewBox="0 0 ${landSpan} 300"><use href="#board-land"/></svg>`.repeat(4)}</div>
  <div class="board-land board-boats">${`<svg viewBox="0 0 ${landSpan} 300"><use href="#board-boats"/></svg>`.repeat(4)}</div>
  ${[[0, 16, 1], [9, 24, .72], [22, 9, .6]].map(([delay, top, size]) => `<i class="board-crane" style="top:${top}%;--size:${size};animation-delay:-${delay}s">${crane}</i>`).join("")}
  ${Array.from({ length: 11 }, (_, i) => `<i class="board-petal" style="left:${(i * 37 + 4) % 100}%;animation-delay:-${(i * 2.7).toFixed(1)}s;animation-duration:${11 + i % 4 * 2}s"></i>`).join("")}</div>`;

// Small drawings pinned to the corners of some prints.
const stickers = [
  blossom(20, 20, 1.15, 8),
  `<path d="M20 36 3 14A25 25 0 0 1 37 14Z" fill="#fff3d6" stroke="#b3211a" stroke-width="2.4" stroke-linejoin="round"/><path d="M20 36 11 9M20 36V6M20 36 29 9" stroke="#b3211a" stroke-width="1.3"/><circle cx="20" cy="17" r="4" fill="#f28aa0"/>`,
  `<path d="M4 29q-2-9 7-9 2-10 12-9 9 1 9 9 7 0 6 9Z" fill="#fff" stroke="#1d5a8c" stroke-width="2.2" stroke-linejoin="round"/><path d="M13 24q0-5 5-5t4 5" fill="none" stroke="#1d5a8c" stroke-width="2.2" stroke-linecap="round"/>`,
  `<circle cx="20" cy="22" r="13" fill="#f58a2c"/><path d="M20 10q-1-6 5-7 1 5-5 7ZM20 10q8-6 13-1-6 5-13 1Z" fill="#3f8f4f"/><path d="M12 19q2-5 6-5" fill="none" stroke="#ffc88a" stroke-width="2.4" stroke-linecap="round"/>`,
];

// One cord and its prints, by its place in the endless row.
function cordHtml(photos, place, zh) {
  const turn = wrap(place, cords.length), { sizes, drop, tilt } = cords[turn];
  const from = Math.floor(place / cords.length) * printsPerRound + cords.slice(0, turn).reduce((sum, cord) => sum + cord.sizes.length, 0);
  return `<div class="board-cord" style="--drop:${drop};--tilt:${tilt}deg;--beat:${5.5 + turn * .6}s">${sizes.map((size, j) => {
    const number = from + j, at = wrap(number, photos.length), sticker = number % 2 ? "" : stickers[wrap(number / 2, stickers.length)];
    return `<a href="${esc(photos[at].src)}" data-photo="${at}" tabindex="-1" draggable="false" aria-label="${zh ? "查看照片" : "View photo"} ${at + 1}" style="--size:${size};--mat:${mats[wrap(number, mats.length)]}"><img src="${esc(photos[at].src)}" alt="" draggable="false" decoding="async">${sticker && `<svg viewBox="0 0 40 40" aria-hidden="true">${sticker}</svg>`}</a>`;
  }).join("")}</div>`;
}

// `photos` is [{ src }].
export function boardWallHtml(photos, lang, title) {
  const zh = lang === "zh";
  return `<section class="board-wall" data-builder-section="page">${painting}
    <div class="board-branch" aria-hidden="true">${`<svg viewBox="0 0 ${branchSpan} 90"><use href="#board-branch"/></svg>`.repeat(8)}</div>
    <div class="wall-view" tabindex="0" role="group" aria-label="${zh ? "理事会照片，可拖动或用方向键移动" : "Board pictures. Drag them or use the arrow keys to move along."}">
      <div class="wall-row">${Array.from({ length: firstCords }, (_, i) => cordHtml(photos, i, zh)).join("")}</div></div>
    <h1 class="only-read">${title}</h1></section>`;
}

// `open` shows the pictures large, starting with the given one.
export function bindBoardWall(root, photos, lang, open) {
  const section = root.querySelector(".board-wall"), view = section?.querySelector(".wall-view");
  if (!view) return;
  const zh = lang === "zh", still = matchMedia("(prefers-reduced-motion: reduce)");
  const strip = view.firstElementChild, branches = section.querySelector(".board-branch"), lands = section.querySelectorAll(".board-land");
  // `x` is the left edge of the first cord; `first` is its place in the endless row; `walked` moves the branch along.
  let x = -60, first = 0, walked = 0, speed = still.matches ? 0 : pace, settled = false;
  let drag, moved = false, hover = false, seen = true, frame = 0, last = 0, width = 0, gap = 0, span = 1, landWidth = 1;
  const row = [...strip.children].map((node) => ({ node, width: 0 })), cordOf = new Map(row.map((item) => [item.node, item]));

  // A print takes the shape of its picture when that loads. What is in view stays where it is.
  const sizes = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const item = cordOf.get(target);
      if (!item || item.width === target.offsetWidth) continue;
      const before = row.slice(0, row.indexOf(item)).reduce((sum, other) => sum + other.width + gap, x);
      if (settled && before + item.width / 2 < width / 2) x -= target.offsetWidth - item.width;
      item.width = target.offsetWidth;
    }
    place();
    wake();
  });
  function shape(node) {
    for (const image of node.querySelectorAll("img")) {
      const print = image.parentElement;
      const fit = () => {
        if (image.naturalHeight) print.style.setProperty("--ratio", Math.max(.5, Math.min(2.8, image.naturalWidth / image.naturalHeight)).toFixed(3));
        print.classList.remove("is-loading");
      };
      if (image.complete) { fit(); continue; }
      print.classList.add("is-loading");
      image.onload = image.onerror = fit;
    }
  }
  function hang(atStart) {
    strip.insertAdjacentHTML(atStart ? "afterbegin" : "beforeend", cordHtml(photos, atStart ? first - 1 : first + row.length, zh));
    const node = atStart ? strip.firstElementChild : strip.lastElementChild;
    shape(node);
    const item = { node, width: node.offsetWidth };
    cordOf.set(node, item);
    sizes.observe(node);
    if (atStart) { row.unshift(item); first--; x -= item.width + gap; } else row.push(item);
    return item.width + gap;
  }
  function takeDown({ node }) {
    node.remove();
    sizes.unobserve(node);
    cordOf.delete(node);
  }
  function place() {
    let end = row.reduce((sum, item) => sum + item.width + gap, x);
    while (x > -hangAhead) hang(true);
    while (end < width + hangAhead) end += hang(false);
    while (x + row[0].width < -takeDownAfter) {
      const item = row.shift();
      first++;
      x += item.width + gap;
      takeDown(item);
    }
    while (end - row.at(-1).width - gap > width + takeDownAfter) {
      const item = row.pop();
      end -= item.width + gap;
      takeDown(item);
    }
    // Every cord is tied to the branch, wherever the pictures' widths put it.
    let edge = x;
    for (const item of row) {
      const tie = branchAt((edge + item.width / 2 - walked) / span * branchSpan) * span / branchSpan;
      if (!(Math.abs(tie - item.tie) < .4)) item.node.style.setProperty("--tie", (item.tie = tie).toFixed(1) + "px");
      edge += item.width + gap;
    }
    strip.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
    branches.style.transform = `translate3d(${(wrap(walked, span) - span).toFixed(2)}px, 0, 0)`;
    // The mountains are far away.
    for (const land of lands) land.style.transform = `translate3d(${(wrap(walked * .18, landWidth) - landWidth).toFixed(2)}px, 0, 0)`;
  }
  function move(by) { x += by; walked += by; place(); }

  function run(now) {
    frame = 0;
    if (!section.isConnected) return sizes.disconnect();
    const time = Math.min(60, now - last) / 1000;
    last = now;
    if (drag) return;
    // Pictures that were thrown slow down to their own pace.
    const own = still.matches || hover ? 0 : pace;
    speed += (own - speed) * Math.min(1, time * 2.4);
    if (Math.abs(speed - own) < .3) speed = own;
    if (!speed) return;
    move(speed * time);
    wake();
  }
  function wake() {
    if (frame || !seen || document.hidden || !section.isConnected) return;
    if (performance.now() - last > 100) last = performance.now();
    frame = requestAnimationFrame(run);
  }

  view.onpointerenter = (event) => { if (event.pointerType === "mouse") hover = true; };
  view.onpointerleave = () => { hover = false; wake(); };
  view.onpointerdown = (event) => {
    moved = false;
    if (!event.button) drag = { id: event.pointerId, from: event.clientX, last: event.clientX, time: event.timeStamp };
  };
  view.onpointermove = (event) => {
    if (drag?.id !== event.pointerId) return;
    if (!moved && Math.abs(event.clientX - drag.from) < 6) return;
    if (!moved) { moved = true; view.setPointerCapture(event.pointerId); view.classList.add("is-dragging"); }
    const by = event.clientX - drag.last;
    speed = Math.max(-2600, Math.min(2600, by / Math.max(1, event.timeStamp - drag.time) * 1000));
    move(by);
    Object.assign(drag, { last: event.clientX, time: event.timeStamp });
  };
  view.onpointerup = view.onpointercancel = (event) => {
    if (drag?.id !== event.pointerId) return;
    if (moved && (still.matches || event.timeStamp - drag.time > 90)) speed = 0;
    drag = undefined;
    view.classList.remove("is-dragging");
    wake();
  };
  view.ondragstart = (event) => event.preventDefault();
  view.onkeydown = (event) => {
    const by = { ArrowLeft: 1, ArrowRight: -1 }[event.key];
    if (by) {
      event.preventDefault();
      if (still.matches) move(by * 240);
      else { speed = by * 620; wake(); }
    } else if (["Enter", " "].includes(event.key) && event.target === view) {
      event.preventDefault();
      // The picture in the middle.
      let edge = x;
      open(Number(row.find((item) => (edge += item.width + gap) > width / 2).node.querySelector("a").dataset.photo));
    }
  };
  view.onclick = (event) => {
    const print = event.target.closest("a");
    if (!print || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (!moved || !event.detail) open(Number(print.dataset.photo));
  };

  const measure = () => {
    width = view.offsetWidth;
    gap = parseFloat(getComputedStyle(strip).columnGap) || 0;
    span = branches.firstElementChild.getBoundingClientRect().width || 1;
    landWidth = lands[0].firstElementChild.getBoundingClientRect().width || 1;
  };
  measure();
  for (const { node } of row) { shape(node); sizes.observe(node); }
  for (const item of row) item.width = item.node.offsetWidth;
  place();
  settled = true;
  new ResizeObserver(() => { measure(); place(); }).observe(view);
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; section.classList.toggle("is-seen", seen); wake(); }).observe(section);
  document.addEventListener("visibilitychange", function check() { if (section.isConnected) wake(); else document.removeEventListener("visibilitychange", check); });
  wake();
}
