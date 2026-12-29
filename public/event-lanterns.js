import { eventText } from "./event-actions.js";

// The Events page's scene, from the day or night sky (day-phase.js) down to the city at the foot of the page,
// and its pictures: a walk under a rope of lights. A lantern marks each event
// and its pictures hang beside it as prints, drifting by like the About page's board pictures.
const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const longDate = ["en-US", "zh-CN"].map((locale) => new Intl.DateTimeFormat(locale, { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" }));

// The rope sags between posts this far apart; styles.css draws the same curve.
const span = 640, ropeTop = 12, ropeSag = 44;
const ropeAt = (x) => { const t = (x % span) / span; return ropeTop + 4 * ropeSag * t * (1 - t); };
const printsPerEvent = 14;
// Pixels a second, to the left.
const pace = -65;
// How long the walk waits at an event whose circle was tapped, in milliseconds. A mouse holds it by itself.
const rest = 4000;

// How the prints hang: the heights of one or two prints on a string, the string's length and the tilt.
const strings = [
  { sizes: [262], drop: 34, tilt: -1.6 }, { sizes: [142, 148], drop: 16, tilt: 1.1 }, { sizes: [206], drop: 86, tilt: 2 },
  { sizes: [286], drop: 20, tilt: -.8 }, { sizes: [176], drop: 118, tilt: -2.2 }, { sizes: [150, 132], drop: 26, tilt: 1.5 }, { sizes: [236], drop: 54, tilt: -1.2 },
];

function hang(prints) {
  const columns = [];
  for (let at = 0, i = 0; at < prints.length; i++) {
    const pattern = strings[i % strings.length];
    // The last two prints hang apart, so a short event still fills its place.
    const count = pattern.sizes.length > 1 && prints.length - at > 2 ? 2 : 1;
    const sizes = count === pattern.sizes.length ? pattern.sizes : [230];
    columns.push(`<div class="lantern-string" style="--drop:${pattern.drop};--tilt:${pattern.tilt}deg;--loose:${.75 + i % 4 * .2};--beat:${5 + i % 5 * .7}s">
      ${prints.slice(at, at + count).map((print, j) => print(sizes[j])).join("")}</div>`);
    at += count;
  }
  return columns.join("");
}

const lantern = (day, i) => `<svg class="lantern-light" viewBox="0 0 120 168" aria-hidden="true">
  <circle class="lantern-glow" cx="60" cy="68" r="58" fill="url(#lantern-glow)"/>
  <path d="M60 0V24M60 114V128" stroke="#f6c86a" stroke-width="2.5"/><rect x="42" y="22" width="36" height="9" rx="3" fill="#f6c86a"/>
  <ellipse cx="60" cy="68" rx="47" ry="39" fill="url(#lantern-${i % 2 ? "orange" : "red"})"/>
  <path d="M60 29V107M60 29C26 40 26 96 60 107M60 29C94 40 94 96 60 107" fill="none" stroke="#ffd98a" stroke-width="1.5" opacity=".6"/>
  <rect x="42" y="105" width="36" height="9" rx="3" fill="#f6c86a"/><path d="M52 128h16l3 36H49Z" fill="#e8481c"/><path d="M50 128h20" stroke="#f6c86a" stroke-width="5"/><path d="M56 134v30M60 134v30M64 134v30" stroke="#a92a0c" stroke-width="1"/>
  <text x="60" y="77" text-anchor="middle" fill="#fff6dd" font-size="25" font-weight="bold">${day}</text></svg>`;

const palm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-4 0Q3-60-2-116h7Q10-60 6 0Z"/><path d="M2-116Q-34-150-62-110-28-124 2-116ZQ38-150 66-110 32-124 2-116ZQ-34-126-48-76-24-108 2-116ZQ38-126 52-76 28-108 2-116ZQ-18-166-46-158-14-146 2-116ZQ24-166 50-158 18-146 2-116Z"/></g>`;
const oak = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-7 0-3-50h8L9 0Z"/><path d="M-78-46a26 26 0 0 1 20-42 34 34 0 0 1 50-24 36 36 0 0 1 56 20 27 27 0 0 1 24 46Q50-30 0-38T-78-46Z"/></g>`;
const hall = (x, y, w, h) => `<path d="M${x} ${y}V${y - h}l${w * .12}-26 ${w * .12} 26h${w * .52}l${w * .12}-26 ${w * .12} 26V${y}Z"/>`;
const windows = (x, y, columns, rows, dx = 20, dy = 24) => Array.from({ length: columns * rows }, (_, i) => (i * 7 + columns) % 5 > 1
  ? `<rect x="${x + i % columns * dx}" y="${y + Math.floor(i / columns) * dy}" width="7" height="11" rx="3"/>` : "").join("");

// Gainesville: Century Tower, brick halls, palms, live oaks, a Chinese gate and a gator with a lantern.
const skyline = `<svg class="lantern-town" viewBox="0 0 2000 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <g class="town-far">${hall(60, 300, 240, 92)}${hall(720, 300, 280, 104)}${hall(1500, 300, 260, 88)}
    <path d="M1130 300q8-96 150-100t170 100Z"/><path d="M470 300V96h6V72h8v24h44V72h8v24h6V300Z"/><path d="M476 72l4-20 4 20ZM528 72l4-20 4 20ZM490 90l16-46 16 46Z"/></g>
  <g class="town-lit" opacity=".85">${windows(92, 226, 9, 2)}${windows(756, 214, 11, 2)}${windows(1534, 230, 10, 2)}<path d="M490 116h9v46h-9ZM513 116h9v46h-9ZM490 184h9v26h-9ZM513 184h9v26h-9Z"/>
    ${Array.from({ length: 13 }, (_, i) => `<circle cx="${1156 + i * 22}" cy="${238 - Math.sin(i / 12 * Math.PI) * 24}" r="3"/>`).join("")}</g>
  <g class="town-near">${oak(20, 300, 1.15)}${oak(360, 300, .95)}${palm(430, 300, 1)}${palm(600, 300, 1.15)}${palm(640, 300, .8)}${oak(1040, 300, 1.1)}${palm(1120, 300, .95)}${oak(1470, 300, 1)}${palm(1790, 300, 1.1)}${palm(1836, 300, .85)}${oak(1950, 300, 1.2)}
    <path d="M826 300V196h12V300ZM900 300V178h12V300ZM976 300V178h12V300ZM1050 300V196h12V300Z" transform="translate(-14)"/>
    <path d="M784 196q20-4 28-18h84v-12q-14 0-24 5 20-12 28-29h58q8 17 28 29-10-5-24-5v12h84q8 14 28 18v10H784Z" transform="translate(4)"/>
    <path d="M0 292Q500 280 1000 290T2000 286V300H0Z"/>
    <path d="M1246 292q22-6 44-20 12-10 34-10h34q8-10 14-2 26 0 44 9 4 5-4 8l-46 3q-6 5-14 5l2 7h-9l-4-6h-30l2 6h-9l-5-8q-26 8-53 8Z"/></g>
  <path d="M1408 270q12-22 20-36" class="town-pole" stroke-width="4" fill="none"/><path d="M1428 234v8" stroke="#f6c86a" stroke-width="2"/><ellipse cx="1428" cy="251" rx="11" ry="9" fill="#ff8a3c"/><circle cx="1428" cy="251" r="26" fill="#ffb347" opacity=".22"/><circle cx="1362" cy="258" r="2" fill="#ffcf7d"/>
</svg>`;

// Fills the whole page behind its sections.
export const sceneHtml = `<div class="lantern-sky" aria-hidden="true">
  <svg class="lantern-stars" width="100%" height="100%"><defs>
    <radialGradient id="lantern-glow"><stop stop-color="#ffb347" stop-opacity=".75"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
    <radialGradient id="lantern-red" cy=".6"><stop stop-color="#ff7a3d"/><stop offset="1" stop-color="#c22312"/></radialGradient>
    <radialGradient id="lantern-orange" cy=".6"><stop stop-color="#ffb54a"/><stop offset="1" stop-color="#ea5414"/></radialGradient>
    <pattern id="lantern-stars" width="1600" height="640" patternUnits="userSpaceOnUse"><g fill="#fff">${Array.from({ length: 120 }, (_, i) => `<circle cx="${(i * 397) % 1600}" cy="${(i * 173) % 637}" r="${.8 + i % 3 * .6}" opacity="${(.3 + i % 4 * .18).toFixed(2)}"/>`).join("")}</g></pattern></defs><rect width="100%" height="100%" fill="url(#lantern-stars)"/></svg>
  <i class="lantern-moon"></i>${[[44, "60px", 1, 60], [74, "190px", .75, 80], [12, "300px", 1.2, 100], [82, "34%", 1, 90], [3, "47%", .9, 70], [66, "61%", 1.15, 110], [20, "74%", .8, 80], [78, "calc(100% - 520px)", 1, 95]]
    .map(([x, y, size, time]) => `<i class="lantern-cloud" style="left:${x}%;top:${y};scale:${size};animation-duration:${time}s"></i>`).join("")}
  ${[[8, 0, 1, 0], [21, 11, .7, 0], [37, 5, .55, 0], [52, 17, .85, 0], [66, 8, .6, 0], [79, 21, 1, 0], [91, 13, .7, 0], [3, 7, .9, 32], [94, 19, .8, 45], [48, 2, .6, 58], [2, 15, .7, 66], [92, 4, .9, 76], [34, 22, .6, 82]]
    .map(([x, delay, size, up]) => `<i class="lantern-wish" style="left:${x}%;bottom:calc(${up}% + 70px);--size:${size};animation-delay:-${delay}s"></i>`).join("")}
  ${skyline}</div>`;

// `events` is [{ item, pictures: [{ src, alt, caption }] }], newest or first chosen first.
export function lanternsHtml(events, lang, title) {
  if (!events.length) return "";
  const zh = lang === "zh";
  const stops = events.map(({ item, pictures }, i) => {
    const name = eventText(item.title, zh), [, month, day] = item.day.split("-").map(Number);
    const stamp = item.day.split("-").map(Number).join(".");
    const shown = pictures.length > printsPerEvent ? pictures.slice(0, printsPerEvent) : pictures, rest = pictures.length - shown.length;
    const prints = shown.map((picture, at) => (height) => {
      const more = rest && at === shown.length - 1 ? `<b class="lantern-more">+${rest}</b>` : "";
      const words = eventText(picture.caption, zh), alt = eventText(picture.alt, zh) || words || name;
      return `<a class="lantern-print" href="${esc(picture.src)}" data-stop="${i}" data-picture="${at}" aria-haspopup="dialog" aria-label="${zh ? "查看图片" : "View photo"} · ${esc(alt)}">
        <img src="${esc(picture.src)}" alt="" loading="lazy" decoding="async" style="--h:${height}">${more}<span>${esc(words) || stamp}</span></a>`;
    });
    return `<section class="lantern-stop" aria-label="${esc(name)}"><div class="lantern-sign lantern-string" style="--drop:0;--tilt:0deg;--loose:.6;--beat:${6 + i % 3}s">${lantern(`${month}.${day}`, i)}
        <h3>${esc(name)}</h3><p>${longDate[+zh].format(Date.parse(item.day))}</p></div>${hang(prints)}</section>`;
  }).join("");
  return `<section class="lantern-walk" aria-labelledby="lantern-title"><h2 class="only-read" id="lantern-title">${title}</h2>
    <div class="lantern-line" tabindex="0" role="group" aria-label="${zh ? "活动照片，可拖动或用方向键移动" : "Event pictures. Drag them or use the arrow keys to move along."}"><div class="lantern-track">${stops}</div></div>
    ${events.length > 1 ? `<div class="lantern-dots" role="group" aria-label="${zh ? "选择活动" : "Choose an event"}">${events.map(({ item }, i) => `<button type="button" data-go="${i}"${i ? "" : ' aria-current="true"'}><span>${esc(eventText(item.title, zh))}</span></button>`).join("")}</div>` : ""}
  </section>`;
}

// The pictures drift by without an end, wait under the mouse and can be dragged. A circle below for each event brings it into view.
// `open` shows one event's pictures, starting with the one that was clicked.
export function bindLanterns(root, open) {
  const walk = root.querySelector(".lantern-walk"), line = walk?.querySelector(".lantern-line");
  if (!line) return () => {};
  const track = line.firstElementChild, stops = [...track.children], still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const listeners = new AbortController(), options = { signal: listeners.signal };
  // `at` is how far the visitor has walked and `round` the length of one round past every event.
  let strings = [], images = [], at = 0, round = 0, speed = still ? 0 : pace, angle = 0, turn = 0, tilt = 0;
  let frame = 0, last = 0, hover = false, seen = false, held, checked = -1e4;
  // The event that was chosen with its circle, until it is in view, and when the walk goes on after that.
  const dots = [...walk.querySelectorAll("[data-go]")];
  let aim, until = 0, current = 0, tapped = false, key = "", tabbed = false, drag, dragged = false;

  // A print takes the shape of its whole picture, in the copies too.
  function fit(image) {
    if (!image.naturalHeight) return;
    const ratio = (image.naturalWidth / image.naturalHeight).toFixed(3), number = images.indexOf(image) % originals;
    for (let i = number; i < images.length; i += originals) images[i].style.setProperty("--ratio", ratio);
  }
  const originals = track.querySelectorAll("img").length;
  function collect() {
    strings = [...track.querySelectorAll(".lantern-string")];
    images = [...track.querySelectorAll("img")];
  }
  // After the last event come copies of the first ones, enough to fill the screen until the walk starts over.
  function repeat() {
    if (still) return;
    const first = stops[0].offsetLeft, before = track.children.length;
    for (let i = before; ; i++) {
      const next = track.children[stops.length], end = track.lastElementChild;
      if (next && end.offsetLeft + end.offsetWidth - next.offsetLeft > line.clientWidth + 400 || i > 200) break;
      const copy = stops[i % stops.length].cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      for (const print of copy.querySelectorAll("a")) print.tabIndex = -1;
      track.append(copy);
    }
    round = track.children[stops.length].offsetLeft - first;
    if (track.children.length === before) return;
    collect();
    for (const image of images.slice(before === stops.length ? originals : 0)) {
      if (image.complete) fit(image); else image.addEventListener("load", () => fit(image), options);
    }
  }
  // Every string starts on the rope, wherever the pictures' widths put it. A whole number of sags fits in one round.
  function tie() {
    repeat();
    const sag = round ? round / Math.max(1, Math.round(round / span)) : span;
    track.style.setProperty("--span", sag.toFixed(2) + "px");
    const places = strings.map((string) => {
      let x = string.offsetWidth / 2;
      for (let node = string; node !== track; node = node.offsetParent) x += node.offsetLeft;
      return [string, ropeAt(x * span / sag), Math.min(1, 210 / string.offsetWidth)];
    });
    for (const [string, y, heavy] of places) {
      string.style.setProperty("--rope", y.toFixed(1));
      string.style.setProperty("--heavy", heavy.toFixed(2));
    }
    // Pictures that load late widen their prints. What is in view stays where it is.
    if (held && at > 0 && !still) at += held.string.offsetLeft - held.left;
    place();
    hold();
  }
  // Where the walk stands when this event's lantern is at the left.
  const placeOf = (stop) => Math.max(0, stop.offsetLeft - Math.max(16, (line.clientWidth - 1180) / 2));
  function mark(next) {
    if (next === current || !dots.length) return;
    dots[current].removeAttribute("aria-current");
    dots[next].setAttribute("aria-current", "true");
    current = next;
  }
  // The event nearest the left third of the screen.
  function look() {
    if (!aim) mark(Math.max(0, [...track.children].findLastIndex((stop) => stop.offsetLeft - at < line.clientWidth * .35)) % stops.length);
  }
  function hold() {
    const string = strings.find((string) => string.offsetLeft + string.offsetWidth > at);
    held = string && { string, left: string.offsetLeft };
  }
  function place() {
    if (still || !round) return;
    const start = stops[0].offsetLeft;
    if (at < 0) at += round;
    if (at >= round + start) at -= round;
    track.style.transform = `translate3d(${(-at).toFixed(2)}px, 0, 0)`;
    if (Math.abs(at - checked) < 150) return;
    checked = at;
    hold();
    look();
    // Pictures load a little before they come into view. On the way to a chosen event, only that event's do.
    const near = aim ? placeOf(aim) : at;
    for (const image of images) if (image.loading === "lazy") {
      const x = image.closest(".lantern-string").offsetLeft - near;
      if (x > -1200 && x < line.clientWidth + 1200) image.loading = "eager";
    }
  }
  function run(now) {
    frame = 0;
    // The first frame's time can lie before the start.
    const time = Math.max(0, Math.min(60, now - last)) / 1000;
    last = now;
    const own = hover || tabbed || now < until ? 0 : pace, was = speed;
    if (drag) {
      // The hand moves the pictures; how fast it went counts when it lets go.
      if (now - drag.time > 80) speed = 0;
    } else if (aim) {
      // The shorter way round.
      const way = ((placeOf(aim) - at) % round + round * 1.5) % round - round / 2, step = way * Math.min(1, time * 5);
      at += step;
      speed = Math.max(-1200, Math.min(1200, time ? -step / time : 0));
      if (Math.abs(way) < 1) { aim = undefined; speed = 0; until = tapped ? now + rest : 0; }
    } else {
      speed += (own - speed) * Math.min(1, time * 2.4);
      if (Math.abs(speed - own) < .3) speed = own;
      at -= speed * time;
    }
    place();
    // The prints lag behind when the pace changes and settle like pendulums.
    turn = (turn + (was - speed) * .006 - angle * .022) * .94;
    angle = Math.max(-9, Math.min(9, angle + turn));
    if (Math.abs(angle) + Math.abs(turn) < .03) angle = turn = 0;
    if (angle !== tilt) track.style.setProperty("--swing", (tilt = angle).toFixed(2) + "deg");
    if (speed || angle || own || aim || drag || now < until) wake();
  }
  function wake() {
    if (frame || still || !seen || document.hidden) return;
    if (performance.now() - last > 100) last = performance.now();
    frame = requestAnimationFrame(run);
  }
  // The walk stands still while the mouse is on the pictures or their circles and goes on as soon as it leaves.
  walk.addEventListener("pointermove", (event) => { if (event.pointerType === "mouse") hover = true; }, options);
  walk.addEventListener("pointerleave", () => { hover = tabbed = false; wake(); }, options);
  document.addEventListener("keydown", (event) => { key = event.key; }, { ...options, capture: true });
  // A mouse or a finger drags the pictures along. Phones still scroll the page up and down.
  line.addEventListener("pointerdown", (event) => {
    dragged = false;
    if (event.button || !event.isPrimary || still) return;
    drag = { id: event.pointerId, from: event.clientX, x: event.clientX, time: performance.now() };
    aim = undefined;
    until = 0;
    wake();
  }, options);
  line.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId || !dragged && Math.abs(event.clientX - drag.from) < 6) return;
    if (!dragged) {
      dragged = true;
      drag.x = event.clientX;
      line.setPointerCapture(event.pointerId);
      line.classList.add("is-dragging");
    }
    const now = performance.now(), by = event.clientX - drag.x;
    speed = speed * .4 + Math.max(-2600, Math.min(2600, by / Math.max(4, now - drag.time) * 1000)) * .6;
    drag.x = event.clientX;
    drag.time = now;
    at -= by;
    place();
  }, options);
  const release = (event) => {
    if (drag?.id !== event.pointerId) return;
    if (performance.now() - drag.time > 80) speed = 0;
    drag = undefined;
    line.classList.remove("is-dragging");
    wake();
  };
  for (const type of ["pointerup", "pointercancel"]) line.addEventListener(type, release, options);
  // A mouse that leaves before it has dragged anything.
  line.addEventListener("pointerleave", (event) => { if (!dragged) release(event); }, options);
  line.addEventListener("dragstart", (event) => event.preventDefault(), options);
  line.addEventListener("keydown", (event) => {
    const by = { ArrowLeft: 1, ArrowRight: -1 }[event.key];
    if (!by || still) return;
    event.preventDefault();
    aim = undefined;
    until = 0;
    speed = by * 900;
    wake();
  }, options);
  // A print that is reached with the Tab key comes into view and the walk waits.
  line.addEventListener("focusin", ({ target }) => {
    if (still || key !== "Tab" || !target.matches(".lantern-print:focus-visible")) return;
    tabbed = true;
    const string = target.closest(".lantern-string"), x = string.offsetLeft - at;
    if (x < 20 || x + string.offsetWidth > line.clientWidth - 20) { at = Math.max(0, string.offsetLeft - line.clientWidth * .2); speed = 0; place(); }
  }, options);
  line.addEventListener("focusout", () => { tabbed = false; wake(); }, options);
  if (still) line.addEventListener("scroll", () => { at = line.scrollLeft; look(); }, { ...options, passive: true });
  walk.addEventListener("click", (event) => {
    const go = event.target.closest("[data-go]")?.dataset.go, print = event.target.closest(".lantern-print");
    if (go) {
      if (still) return line.scrollTo({ left: placeOf(stops[go]) });
      mark(Number(go));
      tapped = event.pointerType !== "mouse";
      aim = stops[go];
      checked = -1e4;
      return wake();
    }
    if (print && dragged && event.detail) return event.preventDefault();
    if (!print || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    open(Number(print.dataset.stop), Number(print.dataset.picture));
  }, options);
  collect();
  for (const image of images) {
    if (image.complete) fit(image);
    image.addEventListener("load", () => fit(image), options);
  }
  const size = new ResizeObserver(tie);
  size.observe(track);
  size.observe(line);
  // Lanterns only move while they are on the screen.
  const sight = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; walk.classList.toggle("is-lit", seen); wake(); });
  sight.observe(walk);
  document.addEventListener("visibilitychange", wake, options);
  tie();
  return () => {
    cancelAnimationFrame(frame);
    frame = -1;
    size.disconnect();
    sight.disconnect();
    listeners.abort();
  };
}
