import { eventText } from "./event-actions.js";

// The Events page's scene: the city at the foot of the page,
// and its pictures: a walk under a silk cord, past an ink drawing of a festival. A lantern marks each event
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
// They are as big as the About page's board pictures.
const strings = [
  { sizes: [190], drop: 40, tilt: -1.6 }, { sizes: [98, 104], drop: 22, tilt: 1.1 }, { sizes: [163], drop: 84, tilt: 2 },
  { sizes: [190], drop: 26, tilt: -.8 }, { sizes: [150], drop: 104, tilt: -2.2 }, { sizes: [104, 94], drop: 30, tilt: 1.5 }, { sizes: [176], drop: 58, tilt: -1.2 },
];

function hang(prints) {
  const columns = [];
  for (let at = 0, i = 0; at < prints.length; i++) {
    const pattern = strings[i % strings.length];
    // The last two prints hang apart, so a short event still fills its place.
    const count = pattern.sizes.length > 1 && prints.length - at > 2 ? 2 : 1;
    const sizes = count === pattern.sizes.length ? pattern.sizes : [176];
    columns.push(`<div class="lantern-string" style="--drop:${pattern.drop};--tilt:${pattern.tilt}deg;--loose:${.75 + i % 4 * .2};--beat:${5 + i % 5 * .7}s">
      ${prints.slice(at, at + count).map((print, j) => print(sizes[j])).join("")}</div>`);
    at += count;
  }
  return columns.join("");
}

// A painted silk lantern (tools/event-art.py) with the event's date on it.
const lantern = (day, i) => `<svg class="lantern-light" viewBox="0 0 240 400" aria-hidden="true"><image href="/art/lantern-${"abc"[i % 3]}.webp" width="240" height="400"/>
  <text x="120" y="147" text-anchor="middle">${day}</text></svg>`;

// Fills the whole page behind its sections.
export const sceneHtml = `<div class="lantern-sky" aria-hidden="true"><div class="lantern-town"></div></div>`;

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
  // Every string starts on the rope, wherever the pictures' widths put it. A whole number of sags and of decorations fits in one round.
  function tie() {
    repeat();
    const sag = round ? round / Math.max(1, Math.round(round / span)) : span;
    track.style.setProperty("--span", sag.toFixed(2) + "px");
    track.style.setProperty("--decor", (round ? round / Math.max(1, Math.round(round / 1600)) : 1600).toFixed(2) + "px");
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
  const sight = new IntersectionObserver((entries) => { seen = entries.at(-1).isIntersecting; walk.classList.toggle("is-lit", seen); wake(); });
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
