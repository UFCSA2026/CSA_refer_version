import { eventText } from "./event-actions.js";

// The Events page's scene, from the day or night sky (day-phase.js) down to the city at the foot of the page,
// and its pictures: a walk under a rope of lights. A lantern marks each event
// and its pictures hang beside it as prints that swing as the visitor moves along.
const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const longDate = ["en-US", "zh-CN"].map((locale) => new Intl.DateTimeFormat(locale, { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" }));

// The rope sags between posts this far apart; styles.css draws the same curve.
const span = 640, ropeTop = 12, ropeSag = 44;
const ropeAt = (x) => { const t = (x % span) / span; return ropeTop + 4 * ropeSag * t * (1 - t); };
const printsPerEvent = 14;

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
export function lanternsHtml(events, lang, title, empty) {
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
  return `<section class="lantern-walk" aria-labelledby="lantern-title">
    <div class="wrap lantern-head"><div><h2 id="lantern-title">${title}</h2>
      ${events.length ? `<p>${zh ? "拖动或滑动，沿着灯火走一走。点击照片可放大。" : "Drag or swipe to stroll along. Click a picture to see it larger."}</p>` : ""}</div>
      ${events.length ? `<div class="lantern-steps" hidden><button type="button" data-walk="-1" aria-label="${zh ? "向左" : "Back"}">←</button><button type="button" data-walk="1" aria-label="${zh ? "向右" : "Forward"}">→</button></div>` : ""}</div>
    ${events.length > 1 ? `<div class="wrap lantern-chips" role="group" aria-label="${zh ? "选择活动" : "Choose an event"}">${events.map(({ item }, i) => `<button type="button" data-go="${i}"${i ? "" : ' aria-current="true"'}>${esc(eventText(item.title, zh))}</button>`).join("")}</div>` : ""}
    ${events.length ? `<div class="lantern-line" tabindex="0" role="group" aria-labelledby="lantern-title"><div class="lantern-track">${stops}</div></div>` : `<p class="wrap lantern-empty">${empty}</p>`}
  </section>`;
}

// `open` shows one event's pictures, starting with the one that was clicked.
export function bindLanterns(root, open) {
  const walk = root.querySelector(".lantern-walk"), line = walk?.querySelector(".lantern-line");
  if (!line) return () => {};
  const track = line.firstElementChild, steps = walk.querySelector(".lantern-steps");
  const strings = [...track.querySelectorAll(".lantern-string")];
  const stops = [...track.children], chips = [...walk.querySelectorAll("[data-go]")], still = matchMedia("(prefers-reduced-motion: reduce)");
  const listeners = new AbortController(), options = { signal: listeners.signal };
  let last = line.scrollLeft, angle = 0, speed = 0, push = 0, glide = 0, frame = 0, drag, moved = false, current = 0, aim = null, held;

  const behavior = () => still.matches ? "auto" : "smooth";
  // Every string starts on the rope, wherever the pictures' widths put it.
  function tie() {
    const places = strings.map((string) => {
      let x = string.offsetWidth / 2;
      for (let node = string; node !== track; node = node.offsetParent) x += node.offsetLeft;
      return [string, ropeAt(x), Math.min(1, 210 / string.offsetWidth)];
    });
    for (const [string, y, heavy] of places) {
      string.style.setProperty("--rope", y.toFixed(1));
      string.style.setProperty("--heavy", heavy.toFixed(2));
    }
    // Pictures that load late widen their prints. Stay with the lantern that was asked for, or with what is in view.
    if (aim) goTo(aim);
    else if (held && !drag) {
      const shift = held.string.offsetLeft - held.left;
      if (shift && line.scrollLeft > 0) { last += shift; line.scrollLeft += shift; }
    }
    look();
  }
  function goTo(sign) {
    line.scrollTo({ left: sign.offsetLeft - Math.max(16, (line.clientWidth - 1180) / 2), behavior: behavior() });
  }
  function look() {
    const string = strings.find((string) => string.offsetLeft + string.offsetWidth > line.scrollLeft);
    held = string && { string, left: string.offsetLeft };
    const room = line.scrollWidth - line.clientWidth, at = line.scrollLeft;
    steps.hidden = room < 8;
    steps.children[0].disabled = at < 4;
    steps.children[1].disabled = at > room - 4;
    // The event nearest the left third of the screen; the last one at the end of the rope.
    let next = at > room - 4 && room > 8 ? stops.length - 1 : stops.findLastIndex((stop) => stop.offsetLeft - at < line.clientWidth * .35);
    next = Math.max(0, next);
    if (next === current) return;
    chips[current]?.removeAttribute("aria-current");
    chips[next]?.setAttribute("aria-current", "true");
    current = next;
    const chip = chips[next], bar = chip?.parentElement;
    if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: chip.offsetLeft - bar.offsetLeft - 20, behavior: still.matches ? "auto" : "smooth" });
  }
  // The prints lag behind the walk and settle like pendulums.
  function swing() {
    frame = 0;
    if (glide && !drag) {
      line.scrollLeft -= glide;
      glide = Math.abs(glide) < .4 ? 0 : glide * .94;
    }
    speed = (speed + push * .05 - angle * .022) * .94;
    push = 0;
    angle = Math.max(-9, Math.min(9, angle + speed));
    if (Math.abs(angle) + Math.abs(speed) < .03 && !glide) angle = speed = 0;
    track.style.setProperty("--swing", angle.toFixed(2) + "deg");
    if (angle || speed || glide) wake();
  }
  function wake() { if (!frame && !still.matches) frame = requestAnimationFrame(swing); }
  line.addEventListener("scroll", () => {
    push += Math.max(-40, Math.min(40, line.scrollLeft - last));
    last = line.scrollLeft;
    look();
    wake();
  }, { ...options, passive: true });

  // Touch screens scroll by themselves; a mouse drags the rope.
  line.addEventListener("pointerdown", (event) => {
    glide = 0;
    moved = false;
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, from: line.scrollLeft, last: event.clientX, time: event.timeStamp, pace: 0 };
  }, options);
  line.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    if (!moved && Math.abs(event.clientX - drag.x) < 6) return;
    if (!moved) {
      moved = true;
      line.setPointerCapture(event.pointerId);
      line.classList.add("is-dragging");
    }
    drag.pace = (event.clientX - drag.last) / Math.max(1, event.timeStamp - drag.time) * 16;
    drag.last = event.clientX;
    drag.time = event.timeStamp;
    line.scrollLeft = drag.from - (event.clientX - drag.x);
  }, options);
  const release = (event) => {
    if (drag?.id !== event.pointerId) return;
    if (moved && event.timeStamp - drag.time < 80 && !still.matches) glide = Math.max(-45, Math.min(45, drag.pace));
    drag = undefined;
    line.classList.remove("is-dragging");
    wake();
  };
  for (const type of ["pointerup", "pointercancel"]) line.addEventListener(type, release, options);
  line.addEventListener("pointerleave", (event) => { if (!moved) release(event); }, options);
  line.addEventListener("dragstart", (event) => event.preventDefault(), options);
  // Any other move takes over from the chosen event.
  for (const type of ["pointerdown", "wheel", "keydown"]) walk.addEventListener(type, () => { aim = null; }, { ...options, passive: true, capture: true });
  walk.addEventListener("click", (event) => {
    const button = event.target.closest("[data-walk], [data-go]"), print = event.target.closest(".lantern-print");
    if (button) {
      glide = 0;
      aim = null;
      if (button.dataset.walk) line.scrollBy({ left: button.dataset.walk * line.clientWidth * .75, behavior: behavior() });
      else {
        aim = stops[button.dataset.go].firstElementChild;
        goTo(aim);
      }
      return;
    }
    if (!print) return;
    if (moved && event.detail) return event.preventDefault();
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    open(Number(print.dataset.stop), Number(print.dataset.picture));
  }, options);
  // A print takes the shape of its whole picture.
  for (const image of track.querySelectorAll("img")) {
    const fit = () => { if (image.naturalHeight) image.style.setProperty("--ratio", (image.naturalWidth / image.naturalHeight).toFixed(3)); };
    if (image.complete) fit();
    image.addEventListener("load", fit, options);
  }
  const size = new ResizeObserver(tie);
  size.observe(track);
  size.observe(line);
  // Lanterns only move while they are on the screen.
  const seen = new IntersectionObserver(([entry]) => walk.classList.toggle("is-lit", entry.isIntersecting));
  seen.observe(walk);
  tie();
  return () => {
    cancelAnimationFrame(frame);
    frame = -1;
    size.disconnect();
    seen.disconnect();
    listeners.abort();
  };
}
