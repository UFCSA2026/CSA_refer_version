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
  const line = Array.from({ length: 61 }, (_, i) => `${i * 30} ${f(at(i * 30))}`).join("L");
  return `<path d="M${line}V300H0Z" fill="url(#board-${fill})"/><path d="M${line}" fill="none" stroke="#d6a548" stroke-width="1.6" opacity=".75"/>`;
};
const stand = (x, drawing) => `<g transform="translate(${x} ${f(mountains[2](x) + 5)})">${drawing}</g>`;
const palmTree = `<path d="M-2 2Q3-26 0-54h4Q8-26 5 2Z" fill="#8a5b3c"/><path d="M2-54Q-14-70-28-50-12-58 2-54ZQ18-70 32-50 16-58 2-54ZQ-12-60-22-34-10-50 2-54ZQ16-60 26-34 14-50 2-54ZQ-6-78-20-74-6-68 2-54ZQ12-78 24-74 8-68 2-54Z" fill="#2f7d68"/>`;
const land = `<symbol id="board-land" viewBox="0 0 ${landSpan} 300">
  ${range(mountains[0], "far")}${range(mountains[1], "mid")}${range(mountains[2], "near")}
  ${stand(430, `<path d="M-15 4V-84H15V4Z" fill="#c9714a"/><path d="M-19-84h38v-7h-38ZM-15-91l3-15 3 15ZM9-91l3-15 3 15ZM-8-91 0-122 8-91Z" fill="#a9532f"/><path d="M-7-74h5v28h-5ZM2-74h5v28H2ZM-7-34h5v16h-5ZM2-34h5v16H2Z" fill="#fbe6b8"/>`)}${stand(478, palmTree)}${stand(388, palmTree)}
  ${stand(1130, `<path d="M-30 4V-32h5V4ZM-10 4V-32h5V4ZM6 4V-32h5V4ZM25 4V-32h5V4Z" fill="#b3211a"/><path d="M-46-30q14-3 18-12h56q4 9 18 12v5h-92Z" fill="#1d5a8c"/><path d="M-30-46q10-3 13-11h34q3 8 13 11v4h-60Z" fill="#1d5a8c"/><path d="M-3-57 0-68 3-57Z" fill="#e0a83a"/><path d="M-46-25h92v3h-92Z" fill="#e0a83a"/>`)}${stand(1196, palmTree)}
  <path d="M0 266Q150 260 300 266T600 266 900 266 1200 266 1500 266 1800 266V300H0Z" fill="#cfe6e6"/><path d="M60 278h120M260 288h90M560 280h140M930 288h110M1290 280h130M1580 288h120" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".9"/>
  ${[720, 1480].map((x, i) => `<g transform="translate(${x} 274)${i ? " scale(-1 1)" : ""}"><path d="M-46-10Q0 4 46-10 36 8 0 9T-46-10Z" fill="#8a4a2a"/><path d="M-26-7V-30q0-4 5-4h20q12 0 12 9H30q5 1 4 6l-1 3H12v9Z" fill="#4f9a4c"/><circle cx="-1" cy="-35" r="5" fill="#4f9a4c"/><circle cx="0" cy="-36" r="1.9" fill="#173a20"/><path d="M-26-18h36v11h-36Z" fill="#f2762e"/><path d="M-36 6-50-34" stroke="#6b4433" stroke-width="2.5"/></g>`).join("")}</symbol>`;
const crane = `<svg viewBox="0 0 90 60"><path d="M4 30Q22 22 40 32L88 20Q66 40 46 40 32 42 26 36 14 32 4 30Z" fill="#fff"/><path class="crane-wing" d="M36 33Q40 8 66 2 60 22 50 36Z" fill="#fff" stroke="#c8d6dc"/><path d="M66 2q-5 2-9 5 2 6-1 12 7-8 10-17ZM88 20l-16 4 2 6Z" fill="#21395f"/><path d="M4 30Q10 25 16 27l2 4Z" fill="#21395f"/><circle cx="12" cy="28" r="2.6" fill="#d3301c"/></svg>`;
const painting = `<div class="board-painting" aria-hidden="true"><svg width="0" height="0"><defs>
    <linearGradient id="board-far" x2="0" y2="1"><stop stop-color="#a9cfd8"/><stop offset=".8" stop-color="#f7ecd9"/></linearGradient>
    <linearGradient id="board-mid" x2="0" y2="1"><stop stop-color="#5fa3b5"/><stop offset=".8" stop-color="#dcebdc"/></linearGradient>
    <linearGradient id="board-near" x2="0" y2="1"><stop stop-color="#2f8a7c"/><stop offset=".75" stop-color="#bfe0cb"/></linearGradient></defs>${land}${branch}</svg>
  <i class="board-sun"></i>
  <div class="board-land">${`<svg viewBox="0 0 ${landSpan} 300"><use href="#board-land"/></svg>`.repeat(4)}</div>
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
  const strip = view.firstElementChild, branches = section.querySelector(".board-branch"), lands = section.querySelector(".board-land");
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
    lands.style.transform = `translate3d(${(wrap(walked * .18, landWidth) - landWidth).toFixed(2)}px, 0, 0)`;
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
    landWidth = lands.firstElementChild.getBoundingClientRect().width || 1;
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
