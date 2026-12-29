// The campus behind the Student Hub: a blue-and-green Chinese landscape of Lake Alice, ink on silk by day and gold on indigo by night.
// One unit here is one --u in hub.css. The middle is at 720, and the picture runs on far enough to both sides for wide screens.
import { painting } from "./hub-art.js";

// Everything that moves is a small picture of its own, so the browser never repaints the whole scroll. x and y place its origin.
const sprite = (name, x, y, [left, top, width, height], drawing, more = "") => `<svg class="hub-sprite hub-${name}" viewBox="${left} ${top} ${width} ${height}" style="--x:${x + left};--y:${y + top};--w:${width};${more}" aria-hidden="true">${drawing}</svg>`;
const line = (d, width = 1.4) => `<path d="${d}" fill="none" stroke="var(--line-ink)" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const cloud = (x, y, s, time, delay) => sprite("drift", x, y, [0, 0, 260 * s, 80 * s], `<g transform="scale(${s})"><path d="M4 58Q30 48 58 50 60 34 78 34 90 34 95 43 100 20 124 20 146 20 150 42 160 34 172 38 182 42 182 52 220 50 256 58 200 68 128 66 60 68 4 58Z" fill="var(--cloud)"/>${line("M4 58Q30 48 58 50M58 50Q60 34 78 34 90 34 95 43M95 43Q100 20 124 20 146 20 150 42M150 42Q160 34 172 38 182 42 182 52 220 50 256 58M124 30q-13 0-13 12 1 10 11 9 8-1 7-8-2-5-7-3M78 42q-8 0-8 8M168 46q-6-1-7 5")}</g>`, `animation-duration:${time}s;animation-delay:${delay}s;`);
// Sandhill cranes live on Paynes Prairie, and cranes mean a long life.
const crane = (y, s, delay) => sprite("crane", -560, y, [-84 * s, -66 * s, 160 * s, 86 * s], `<g transform="scale(${s})" stroke="var(--line-ink)" stroke-width="1.1" stroke-linejoin="round"><path d="M-44 5Q-60 8-82 9M-44 7Q-60 12-80 13" fill="none"/><path d="M-48 4Q-22-7 10 0 28 1 42-11 50-17 57-15L70-13 57-11Q50-10 44-4 32 9 10 10-20 14-48 4Z" fill="var(--crane)"/><path d="M50-15q5-4 9-1l-4 3Z" fill="#a92f22" stroke="none"/><path d="M-48 4q-8 0-13-4 7 0 9-3-4-1-5-4Q-42-4-34-1Z" fill="var(--line-ink)"/><g class="hub-wing"><path d="M-22 1Q-34-34-14-64-8-34 10 0Z" fill="var(--crane)"/><path d="M-14-64Q-26-46-26-26L-20-32-19-20-13-28-10-16-5-24Q-10-42-14-64Z" fill="var(--line-ink)" stroke="none"/></g></g>`, `animation-delay:${delay}s;`);
const ripple = (x, y, w, delay) => sprite("ripple", x, y, [0, -8, w, 16], line(`M2 0q${w / 8}-5 ${w / 4} 0t${w / 4} 0 ${w / 4} 0 ${w / 4 - 4} 0`), `animation-delay:${delay}s;`);
const wish = (x, delay, s) => sprite("wish", x, 520, [-20 * s, -40 * s, 40 * s, 48 * s], `<defs><radialGradient id="hub-flame" cy=".85"><stop stop-color="#ffedb8"/><stop offset=".55" stop-color="#f5b25c"/><stop offset="1" stop-color="#d9803f"/></radialGradient></defs><g transform="scale(${s})"><path d="M-8 0Q-15-14-12-25-6-31 0-31 6-31 12-25 15-14 8 0Q0 2-8 0Z" fill="url(#hub-flame)"/><path d="M-8 0Q0 2 8 0M-4-30Q-7-14-3 1M4-30Q7-14 3 1" fill="none" stroke="#a9532b" stroke-width=".7" opacity=".7"/></g>`, `animation-delay:${delay}s;`);
const petal = (x, delay) => sprite("petal", x, 250, [-6, -6, 12, 12], `<path d="M-5 1Q-2-5 5-3 3 4-5 1Z" fill="#d98a86"/>`, `animation-delay:${delay}s;`);
const shine = (x, y, delay) => `<i class="hub-sprite hub-shine" style="--x:${x - 46};--y:${y - 46};--w:92;animation-delay:${delay}s"></i>`;
const haze = (x, y, w, time, delay) => `<i class="hub-sprite hub-haze" style="--x:${x};--y:${y};--w:${w};animation-duration:${time}s;animation-delay:${delay}s"></i>`;

// Sky and far peaks. The disc behind the mascot goes in front of this.
export const farCampus = () => `<svg class="hub-stars" viewBox="-480 0 2400 760" aria-hidden="true"><g fill="#f6e3b4">${Array.from({ length: 80 }, (_, i) => `<circle cx="${(i * 397) % 2400 - 480}" cy="${(i * 173) % 330 + 8}" r="${.6 + i % 3 * .45}" style="animation-delay:${-(i % 7) * .6}s"/>`).join("")}</g></svg>` + painting("far", "hub-far");
// In the sky, in front of the disc and behind the near peaks.
export const skyLife = () => cloud(-400, 150, 1, 60, -10) + cloud(236, 262, .7, 74, -30) + cloud(1066, 176, .8, 80, -40) + cloud(1620, 110, 1.05, 66, -22) + crane(222, .62, 0) + crane(254, .5, 1.3) + crane(198, .46, 2.2)
  + [[430, 0, 1], [610, -5, .7], [840, -9, .8], [1230, -7, 1], [240, -11, .6]].map((spot) => wish(...spot)).join("");
// Near peaks, both shores, the lake and the bridge.
export const nearCampus = () => painting("near", "hub-near");
// Over the ground and the lake.
export const groundLife = () => [[640, 536, 70, 0], [470, 694, 80, -2], [830, 690, 90, -.6], [610, 728, 110, -1.6]].map((spot) => ripple(...spot)).join("")
  + shine(496, 572, 0) + shine(944, 572, -1.7) + haze(-420, 470, 620, 38, 0) + haze(900, 476, 640, 46, -14) + haze(240, 500, 460, 52, -30)
  + [[70, 0], [190, -6], [420, -11], [1010, -3], [1290, -8]].map((spot) => petal(...spot)).join("");

// For the heading of each feature's page.
export const ridge = () => painting("ridge", "hub-ridge");
// The lake runs on down the page on small screens.
const banks = ["M0 24C40 70 160 90 160 150 140 240 186 300 170 390 150 480 98 560 122 690 146 790 190 850 172 960 160 1050 130 1100 150 1200", "M390 24C350 60 250 80 226 150 200 230 250 300 224 400 196 500 150 560 176 680 200 790 246 840 222 960 206 1050 180 1100 196 1200"];
export const stream = () => `<svg class="hub-stream" viewBox="0 0 390 1200" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H390V24C350 60 250 80 226 150 200 230 250 300 224 400 196 500 150 560 176 680 200 790 246 840 222 960 206 1050 180 1100 196 1200H150C130 1100 160 1050 172 960 190 850 146 790 122 690 98 560 150 480 170 390 186 300 140 240 160 150 160 90 40 70 0 24Z" fill="var(--water)"/><path d="${banks.join("")}" fill="none" stroke="var(--line-ink)" stroke-width="1.2" opacity=".4" vector-effect="non-scaling-stroke"/></svg>`;
