// One red silk thread runs down the whole Partners page: from hand to hand, under the numbers,
// past every partner, beside the ways to partner, and into a Chinese knot at the end.
import { bindPartnerFields } from "./partner-form.js";

const ink = "#0b2a63";
const red = "#d02a35";
const dark = "#94161f";

// A hand reaching out, with the thread wound around its finger. The second one is the same drawing, mirrored.
const hand = (side, sleeve, cuff) => `<svg class="thread-hand is-${side}" viewBox="0 0 330 190" aria-hidden="true" focusable="false">
  <g fill="#fff" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M104 62C128 57 146 47 168 48c18 1 30 9 48 13 24 5 52 8 76 12 13 2 14 17 1 18-24 2-46 0-68-1 12 5 15 17 5 22 7 6 6 17-4 20 3 8-3 15-13 15-8 5-22 5-36 2-24-5-46-9-73-10Z"/>
    <path d="M225 90c-12-2-21-1-30 3M230 112c-10 1-20 0-29-3M226 132c-9 1-17 0-25-3M213 147c-6 0-11-1-16-3" fill="none"/>
    <path d="M136 84c15-9 33-9 49 0 12 7 25 10 35 17 8 6 4 16-7 15-15-1-28-6-41-7-11-1-21 3-31 8" />
    <path d="M208 100c5 1 9 4 10 8M280 76c6 1 10 3 12 7" fill="none" stroke-width="1.6"/>
    <path d="M168 60c8 1 14 4 20 7M246 71c2 5 2 10 0 15" fill="none" stroke-width="1.5" opacity=".55"/>
    <path d="M-40 40L82 46c8 26 8 66-2 98L-40 156Z" fill="${sleeve}"/>
    <path d="M82 40l25 6c8 30 7 68-3 98l-25 6c9-34 11-76 3-110Z" fill="${cuff}"/>
    <path d="M10 60c18 22 16 52-2 78M42 52c14 24 13 62-2 88" fill="none" stroke-width="1.6" opacity=".5"/>
  </g>
  <g fill="none" stroke-linecap="round"><path d="M259 69c6 7 6 18 1 25M266 70c6 7 6 18 1 24M273 71c6 6 6 17 1 23" stroke="${dark}" stroke-width="4.4"/><path d="M259 69c6 7 6 18 1 25M266 70c6 7 6 18 1 24M273 71c6 6 6 17 1 23" stroke="${red}" stroke-width="2.8"/></g>
  <circle class="thread-point" cx="270" cy="95" r="1" fill="none"/></svg>`;
export const threadHands = () => hand("left", "#1f4f96", "#f1c04d") + hand("right", "#e2692f", "#fff3d6");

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
  const [from, to] = [...page.querySelectorAll(".thread-point")].map(place);
  if (!from || !to) return "";
  const wrap = place(find(".partner-stats"));
  const edge = Math.max(9, Math.min(46, wrap.left * .55));
  let [x, y] = [to.x, to.y];
  const mid = (from.x + to.x) / 2;
  const button = place(find(".partner-contact"));
  const turn = Math.min(18, width * .028);
  // Between the hands it hangs below the button.
  const dip = Math.max((from.y + to.y) / 2 + Math.min(60, width * .05), button.bottom + turn * 2 + 12);
  let d = `M${from.x} ${from.y}C${from.x + 14} ${dip} ${mid - (mid - from.x) * .5} ${dip} ${mid} ${dip}${curl(turn)}C${mid + (to.x - mid) * .5} ${dip} ${to.x - 14} ${dip} ${to.x} ${to.y}`;
  // Rounds one side of the page and comes back level, `level` from the top.
  const swing = (side, level, hanging) => {
    const out = side < 0 ? edge : width - edge;
    const start = side < 0 ? wrap.left : wrap.right;
    const bend = Math.min(70, (level - y) / 2);
    d += hanging ? `C${x} ${y + (level - y) * .4} ${out} ${y + (level - y) * .3} ${out} ${level - bend}` : `C${out} ${y} ${out} ${y + bend * .3} ${out} ${y + bend}V${level - bend}`;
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
  // The thread is drawn as far down as the reader has come.
  const reveal = () => {
    if (!total) return;
    const limit = innerHeight * .82 - page.getBoundingClientRect().top;
    let length = shown;
    for (const [at, depth] of depths) { if (depth > limit) break; length = Math.max(length, at); }
    if (length === shown && drawing.classList.contains("is-ready")) return;
    shown = length;
    for (const path of paths) path.style.strokeDashoffset = calm ? 0 : total - shown;
  };
  const draw = () => {
    if (!page.isConnected || !arrived) return;
    const d = route(page);
    if (d === drawn) return;
    drawn = d;
    const share = total ? shown / total : 0;
    for (const path of paths) path.setAttribute("d", d);
    total = d ? paths[0].getTotalLength() : 0;
    const steps = Math.max(1, Math.round(total / 60));
    depths = Array.from({ length: steps + 1 }, (_, i) => { const at = total * i / steps; return [at, paths[0].getPointAtLength(at).y]; });
    shown = share * total;
    for (const path of paths) path.style.strokeDasharray = `${total} ${total}`;
    reveal();
    requestAnimationFrame(() => drawing.classList.add("is-ready"));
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
  // The thread is tied on once the hands have come in.
  const hands = [...page.querySelectorAll(".thread-hand")].flatMap((hand) => hand.getAnimations());
  Promise.allSettled(hands.map((move) => move.finished)).then(() => { arrived = true; draw(); });

  // Chosen ways are written above the message.
  const form = page.querySelector(".partner-fields");
  form.onsubmit = (event) => event.preventDefault();
  form.elements.message.maxLength -= 400; // Room for those lines.
  if (!preview) bindPartnerFields(form, { lang, email, data, extra: () => {
    const chosen = [...page.querySelectorAll(".way-pick:checked")].map((box) => box.getAttribute("aria-label"));
    return chosen.length ? (lang === "zh" ? "感兴趣的合作方式：" : "Interested in: ") + chosen.join(lang === "zh" ? "、" : ", ") : "";
  } });
}
