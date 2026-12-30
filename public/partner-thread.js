// One red silk thread runs down the whole Partners page: from the poster figure's finger, under the numbers,
// past every partner, beside the ways to partner, and into a Chinese knot at the end.
import { bindPartnerFields } from "./partner-form.js";

const ink = "#0b2a63";
const red = "#d02a35";
const dark = "#94161f";

// The poster figure points at the reader, with the thread tied around his finger.
export const posterFigure = () => `<div class="poster-figure"><img src="/partner-poster.webp" width="807" height="1087" alt="">
  <svg viewBox="0 0 807 1087" aria-hidden="true" focusable="false"><g fill="none" stroke-linecap="round">${[[dark, 11], [red, 7]].map(([color, width]) =>
    `<path d="M243 540C232 580 250 616 288 618 322 618 342 590 334 556M236 560C232 600 256 632 292 631 328 630 348 600 342 572" stroke="${color}" stroke-width="${width}"/>`).join("")}</g>
  <circle class="thread-point" cx="292" cy="630" r="1" fill="none"/></svg></div>`;

// A pan chang (盘长) knot: four cords each way, woven over and under.
export function endKnot() {
  const gap = 17;
  const at = (i) => (i - 1.5) * gap;
  const cord = (d) => `<path d="${d}" stroke="${dark}" stroke-width="11"/><path d="${d}" stroke="${red}" stroke-width="8.4"/><path d="${d}" stroke="#f0777d" stroke-width="1.4" stroke-dasharray="3 4"/>`;
  const end = 1.5 * gap + 13;
  const across = [0, 1, 2, 3].map((i) => cord(`M${-end} ${at(i)}H${end}`)).join("");
  const over = [0, 1, 2, 3].flatMap((i) => [0, 1, 2, 3].filter((j) => (i + j) % 2).map((j) => cord(`M${at(i)} ${at(j) - 8}v16`))).join("");
  const down = [0, 1, 2, 3].map((i) => cord(`M${at(i)} ${-end}V${end}`)).join("");
  const loops = [0, 90, 180, 270].map((turn) => `<g transform="rotate(${turn})">${cord(`M${-end} ${at(1)}C${-end - 25} ${at(1)} ${-end - 25} ${at(2)} ${-end} ${at(2)}`)}</g>`).join("")
    + [0, 90, 180, 270].map((turn) => `<g transform="rotate(${turn})">${cord(`M${-end} ${at(0)}C${-end - 34} ${at(0) - 4} ${at(0) - 4} ${-end - 34} ${at(0)} ${-end}`)}</g>`).join("");
  return `<svg class="end-knot" viewBox="-100 -128 200 372" aria-hidden="true" focusable="false"><g fill="none" stroke-linecap="round">
    ${cord("M0 -126V-62")}<g transform="rotate(45)">${loops}${down}${across}${over}</g>${cord("M0 64V112")}</g>
    <rect x="-13" y="104" width="26" height="15" rx="5" fill="#f1c04d" stroke="${ink}" stroke-width="2"/><g class="knot-tassel"><path d="M-12 119h24l6 112c-10 6-26 6-36 0Z" fill="${red}"/><path d="M-12 137h24" stroke="#f1c04d" stroke-width="4"/>
    <path d="M-8 143l-5 88M-3 143l-2 90M3 143l2 90M8 143l5 88" stroke="${dark}" stroke-width="1.6" fill="none"/></g></svg>`;
}
// Choosing a way to partner ties a bow beside it.
export const wayBow = () => `<svg class="way-bow" viewBox="-32 -24 64 56" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round">${[[dark, 7], [red, 5]].map(([color, width]) =>
  `<path d="M0 0C-10-22-32-20-28-4-25 8-10 6 0 0 10-22 32-20 28-4 25 8 10 6 0 0M-1 2C-5 12-10 18-16 26M1 2c4 10 9 16 15 24" stroke="${color}" stroke-width="${width}"/>`).join("")}</g><circle r="6" fill="${red}" stroke="${dark}" stroke-width="1.6"/></svg>`;

// A small loop in a level stretch of thread, returning to where it started.
const curl = (size) => `c${size * 1.7} 0 ${size * 1.5} ${-size * 2} 0 ${-size * 2}c${-size * 1.5} 0 ${-size * 1.7} ${size * 2} 0 ${size * 2}`;

function route(page) {
  const box = page.getBoundingClientRect();
  const place = (element) => {
    const area = element.getBoundingClientRect();
    return { left: area.left - box.left, right: area.right - box.left, top: area.top - box.top, bottom: area.bottom - box.top, x: (area.left + area.right) / 2 - box.left, y: (area.top + area.bottom) / 2 - box.top };
  };
  const find = (name) => page.querySelector(name);
  const width = box.width;
  const start = page.querySelector(".thread-point");
  if (!start) return "";
  let { x, y } = place(start);
  const wrap = place(find(".partner-stats"));
  const edge = Math.max(9, Math.min(46, wrap.left * .55));
  // It hangs from his finger, makes one loop, and leaves to the right.
  const size = place(find(".poster-figure")).right - place(find(".poster-figure")).left;
  const [across, low] = [size * .2, size * .19];
  let d = `M${x} ${y}C${x - size * .02} ${y + low * .7} ${x + across * .4} ${y + low} ${x + across} ${y + low}${curl(size * .042)}`;
  x += across;
  y += low;
  // Rounds one side of the page and comes back level, `level` from the top.
  const swing = (side, level, hanging) => {
    const out = side < 0 ? edge : width - edge;
    const start = side < 0 ? wrap.left : wrap.right;
    const bend = Math.min(70, (level - y) / 2);
    d += hanging ? `C${x + (out - x) * .55} ${y} ${out} ${y - 10} ${out} ${level - bend}` : `C${out} ${y} ${out} ${y + bend * .3} ${out} ${y + bend}V${level - bend}`;
    d += `C${out} ${level - bend * .3} ${out} ${level} ${start} ${level}`;
    [x, y] = [start, level];
  };
  let side = 1;
  swing(side, wrap.bottom, true);
  d += `H${wrap.left}`;
  x = wrap.left;
  side = -1;
  // Annual partners hang from it, row after row.
  const cards = [...page.querySelectorAll(".annual-logos .partner-box")].map(place);
  for (const level of [...new Set(cards.map((card) => Math.round(card.top)))]) {
    const row = cards.filter((card) => Math.round(card.top) === level).sort((a, b) => side < 0 ? a.x - b.x : b.x - a.x);
    const nail = level - 30;
    swing(side, nail);
    for (const card of row) {
      const span = card.x - x;
      d += `C${x + span * .35} ${nail + 13} ${card.x - span * .35} ${nail + 13} ${card.x} ${nail}`;
      x = card.x;
    }
    const finish = side < 0 ? wrap.right : wrap.left;
    d += `Q${(x + finish) / 2} ${nail + 9} ${finish} ${nail}`;
    x = finish;
    side = -side;
  }
  const beads = find(".partner-window");
  if (beads) {
    swing(side, place(beads).y);
    x = side < 0 ? wrap.right : wrap.left;
    d += `H${x}`;
    side = -side;
  }
  const picks = [...page.querySelectorAll(".way-pick")].map(place);
  const knot = place(find(".end-knot"));
  // Coming from the right, it crosses above the heading first.
  if (side > 0) {
    swing(side, place(find(".sponsor-ways")).top + 6);
    d += `H${wrap.left}`;
    x = wrap.left;
  }
  const clear = place(find(".ways-hint")).bottom;
  const first = picks[0]?.y ?? knot.top;
  const post = knot.x;
  d += `C${edge} ${y} ${edge} ${y + 20} ${edge} ${y + 60}V${Math.max(y + 60, clear - 40)}C${edge} ${first - 30} ${post} ${clear - 10} ${post} ${first - 13}V${knot.top + 4}`;
  return d;
}

export function bindThread(page, { lang, data, email, preview }) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const drawing = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  drawing.setAttribute("class", "page-thread");
  drawing.setAttribute("aria-hidden", "true");
  drawing.innerHTML = `<path stroke="${dark}" stroke-width="4.2"/><path stroke="${red}" stroke-width="2.6"/>`;
  page.prepend(drawing);
  const paths = [...drawing.children];
  let depths = [];
  let total = 0;
  let drawn = "";
  let shown = 0;
  let arrived = false;
  let goal = 0;
  let last = 0;
  let first = true;
  const paint = () => { for (const path of paths) path.style.strokeDashoffset = total - shown; };
  // It runs along its path to the goal: from the finger at an even pace, later faster the further behind it is.
  const run = (time) => {
    if (!page.isConnected) return void (last = 0);
    const step = last ? Math.min(time - last, 50) / 1000 : 0;
    last = time;
    const pace = first ? Math.max(700, goal / 2.2) : 500 + (goal - shown) * 2.5;
    shown = Math.min(goal, shown + pace * step);
    paint();
    if (shown < goal) return void requestAnimationFrame(run);
    first = false;
    last = 0;
  };
  // The thread is drawn as far down as the reader has come.
  const reveal = () => {
    if (!total) return;
    const limit = innerHeight * .82 - page.getBoundingClientRect().top;
    const from = goal;
    for (const [at, depth] of depths) { if (depth > limit) break; goal = Math.max(goal, at); }
    if (calm) { shown = goal = total; return paint(); }
    // Scrolling on while the first stretch is still running hurries it along.
    if (from && goal > from) first = false;
    if (shown < goal && !last) { last = performance.now(); requestAnimationFrame(run); }
  };
  const draw = () => {
    if (!page.isConnected || !arrived) return;
    const d = route(page);
    if (d === drawn) return;
    drawn = d;
    const share = total ? [shown / total, goal / total] : [0, 0];
    for (const path of paths) path.setAttribute("d", d);
    total = d ? paths[0].getTotalLength() : 0;
    const steps = Math.max(1, Math.round(total / 60));
    depths = Array.from({ length: steps + 1 }, (_, i) => { const at = total * i / steps; return [at, paths[0].getPointAtLength(at).y]; });
    [shown, goal] = share.map((part) => part * total);
    for (const path of paths) path.style.strokeDasharray = `${total} ${total}`;
    paint();
    reveal();
  };
  let waiting = false;
  const onScroll = () => {
    if (!page.isConnected) return removeEventListener("scroll", onScroll);
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; reveal(); });
  };
  addEventListener("scroll", onScroll, { passive: true });
  new ResizeObserver(draw).observe(page);
  document.fonts?.ready.then(draw);
  // The thread is tied on once the figure has risen into place.
  const rising = page.querySelector(".poster-figure").getAnimations();
  Promise.allSettled(rising.map((move) => move.finished)).then(() => { arrived = true; draw(); });

  // Chosen ways are written above the message.
  const form = page.querySelector(".partner-fields");
  form.onsubmit = (event) => event.preventDefault();
  form.elements.message.maxLength -= 400; // Room for those lines.
  if (!preview) bindPartnerFields(form, { lang, email, data, extra: () => {
    const chosen = [...page.querySelectorAll(".way-pick:checked")].map((box) => box.getAttribute("aria-label"));
    return chosen.length ? (lang === "zh" ? "感兴趣的合作方式：" : "Interested in: ") + chosen.join(lang === "zh" ? "、" : ", ") : "";
  } });
}
