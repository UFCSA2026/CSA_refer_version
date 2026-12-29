// The top of the About page: a revolving lantern (走马灯). Pictures from the media library's Board folder
// turn past on its panes for ever, and each pane takes the next picture while it is at the back.
const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const panes = 12, step = 360 / panes;
const secondsPerTurn = 80;
const wrap = (value, size) => ((value % size) + size) % size;

const roof = `<svg class="board-roof" viewBox="0 0 1200 190" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
  <path d="M600 4q-13 12-13 24 0 9 7 13h-14v12h40V41h-14q7-4 7-13 0-12-13-24Z" fill="#e0a83a"/>
  <path d="M452 52h296q26 42 118 62 132 28 262 6 34-8 52-30 8 40-34 62-32 14-90 14H144q-58 0-90-14-42-22-34-62 18 22 52 30 130 22 262-6 92-20 118-62Z" fill="#174887"/>
  <path d="M452 52h296q7 11 18 21H434q11-10 18-21Z" fill="#0c2f63"/>
  <g stroke="#0c2f63" stroke-width="3" fill="none" opacity=".65">${Array.from({ length: 27 }, (_, i) => { const x = i - 13; return `<path d="M${600 + x * 12} 74Q${600 + x * 17} 118 ${600 + x * 34} 162"/>`; }).join("")}</g>
  <path d="M20 90q18 22 52 30 130 22 262-6 92-20 118-62h12q-26 52-122 73-140 30-276 6-32-8-46-41ZM1180 90q-18 22-52 30-130 22-262-6-92-20-118-62h-12q26 52 122 73 140 30 276 6 32-8 46-41Z" fill="#e0a83a"/>
  <path d="M96 164h1008v15H96Z" fill="#e0a83a"/><path d="M96 179h1008v6H96Z" fill="#b3211a"/></svg>`;
const base = `<svg class="board-base" viewBox="0 0 1200 90" preserveAspectRatio="xMidYMin meet" aria-hidden="true">
  <path d="M120 14Q600 62 1080 14V34Q600 84 120 34Z" fill="#b3211a"/><path d="M120 6Q600 54 1080 6V17Q600 65 120 17Z" fill="#e0a83a"/>
  <path d="M170 41Q600 82 1030 41L1000 60Q600 96 200 60Z" fill="#7d1410"/></svg>`;
const cloud = `<svg viewBox="0 0 220 80" aria-hidden="true"><path d="M8 66h204M34 66q-22 0-22-17t20-17q4 0 8 2 4-24 30-24 24 0 28 22 10-8 22-3 13 6 10 20h28q16 0 16 9M40 50q0-8 8-8t8 8M96 48q2-10 12-10t10 11" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>`;
const tassel = `<svg class="board-tassel" viewBox="0 0 40 170" aria-hidden="true"><path d="M20 0v44M20 84v12" stroke="#b3211a" stroke-width="3"/><rect x="6" y="50" width="28" height="28" rx="3" transform="rotate(45 20 64)" fill="none" stroke="#b3211a" stroke-width="5"/><circle cx="20" cy="64" r="5" fill="#e0a83a"/><path d="M12 96h16l4 72H8Z" fill="#d3301c"/><path d="M11 96h18v9H11Z" fill="#e0a83a"/><path d="M16 106v60M20 106v62M24 106v60" stroke="#8f1b12" stroke-width="1.5"/></svg>`;

// `photos` is [{ src, alt }]. The first panes are drawn here so the lantern is complete before it turns.
export function boardLanternHtml(photos, lang, title) {
  const zh = lang === "zh";
  return `<section class="board-lantern" data-builder-section="page" aria-label="${zh ? "理事会照片" : "Board photos"}">
    <i class="board-cloud">${cloud}</i><i class="board-cloud">${cloud}</i><i class="board-cloud">${cloud}</i>
    <div class="board-frame">${roof}<h1>${title}</h1>${tassel}${tassel}
      <div class="board-stage" tabindex="0" role="group" aria-label="${zh ? "走马灯，可拖动或用方向键转动" : "Revolving lantern. Drag it or use the arrow keys to turn it."}">
        <div class="board-ring">${Array.from({ length: panes }, (_, i) => {
          const at = wrap(i <= panes / 2 ? i : i - panes, photos.length), photo = photos[at];
          return `<a href="${esc(photo.src)}" data-photo="${at}" tabindex="-1" draggable="false" aria-label="${zh ? "查看照片" : "View photo"} ${at + 1}" style="--turn:${i * step}deg"><img src="${esc(photo.src)}" alt="" draggable="false" decoding="async"${i < 3 || i > panes - 3 ? "" : ' loading="lazy"'}></a>`;
        }).join("")}</div>
      </div>${base}</div></section>`;
}

// `open` shows the pictures large, starting with the given one.
export function bindBoardLantern(root, photos, open) {
  const section = root.querySelector(".board-lantern"), stage = section?.querySelector(".board-stage");
  if (!stage) return;
  const ring = stage.firstElementChild, sides = [...ring.children], still = matchMedia("(prefers-reduced-motion: reduce)");
  let angle = 0, pace = 0, aim = null, drag, moved = false, hover = false, seen = true, frame = 0, last = 0;

  function draw() {
    ring.style.setProperty("--angle", angle.toFixed(3) + "deg");
    sides.forEach((side, i) => {
      const facing = angle + i * step, turn = Math.floor((facing + 180) / 360), at = wrap(i - panes * turn, photos.length);
      if (Number(side.dataset.photo) !== at) {
        side.dataset.photo = at;
        side.href = side.firstElementChild.src = photos[at].src;
        side.setAttribute("aria-label", side.getAttribute("aria-label").replace(/\d+$/, at + 1));
      }
      const front = Math.cos(facing * Math.PI / 180);
      side.style.setProperty("--shade", (Math.max(0, 1 - front) * .35).toFixed(3));
      // Panes turned away are always covered by the ones in front.
      side.classList.toggle("is-behind", front < .2);
    });
  }
  function run(now) {
    frame = 0;
    if (!section.isConnected) return;
    const time = Math.min(60, now - last) / 1000;
    last = now;
    if (!drag) {
      if (aim !== null) {
        angle += (aim - angle) * Math.min(1, time * 6);
        if (Math.abs(aim - angle) < .05) { angle = aim; aim = null; }
      } else {
        // Thrown panes slow down to the lantern's own pace.
        const own = still.matches || hover ? 0 : -360 / secondsPerTurn;
        pace += (own - pace) * Math.min(1, time * 2.2);
        if (Math.abs(pace - own) < .02) pace = own;
        angle += pace * time;
      }
      draw();
    }
    if (drag || aim !== null || pace || (!hover && !still.matches)) wake();
  }
  function wake() {
    if (frame || !seen || document.hidden) return;
    if (performance.now() - last > 100) last = performance.now();
    frame = requestAnimationFrame(run);
  }
  // The panes meet edge to edge, so one pane's width at the front is about one step.
  const perPixel = () => step / ring.offsetWidth;

  stage.onpointerenter = (event) => { if (event.pointerType === "mouse") hover = true; };
  stage.onpointerleave = () => { hover = false; wake(); };
  stage.onpointerdown = (event) => {
    moved = false;
    if (event.button) return;
    aim = null;
    drag = { id: event.pointerId, x: event.clientX, last: event.clientX, time: event.timeStamp };
    pace = 0;
  };
  stage.onpointermove = (event) => {
    if (drag?.id !== event.pointerId) return;
    if (!moved && Math.abs(event.clientX - drag.x) < 6) return;
    if (!moved) { moved = true; stage.setPointerCapture(event.pointerId); stage.classList.add("is-dragging"); }
    const by = (event.clientX - drag.last) * perPixel();
    angle += by;
    pace = Math.max(-160, Math.min(160, by / Math.max(1, event.timeStamp - drag.time) * 1000));
    Object.assign(drag, { last: event.clientX, time: event.timeStamp });
    draw();
  };
  stage.onpointerup = stage.onpointercancel = (event) => {
    if (drag?.id !== event.pointerId) return;
    if (still.matches || event.timeStamp - drag.time > 90) pace = 0;
    drag = undefined;
    stage.classList.remove("is-dragging");
    wake();
  };
  stage.onkeydown = (event) => {
    const by = { ArrowLeft: 1, ArrowRight: -1 }[event.key];
    if (by) {
      event.preventDefault();
      aim = (Math.round((aim ?? angle) / step) + by) * step;
      if (still.matches) { angle = aim; aim = null; draw(); } else wake();
    } else if (["Enter", " "].includes(event.key) && event.target === stage) {
      event.preventDefault();
      open(wrap(-Math.round(angle / step), photos.length));
    }
  };
  stage.onclick = (event) => {
    const side = event.target.closest("a");
    if (!side || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (!moved || !event.detail) open(Number(side.dataset.photo));
  };
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wake(); }).observe(section);
  document.addEventListener("visibilitychange", function check() { if (section.isConnected) wake(); else document.removeEventListener("visibilitychange", check); });
  draw();
  wake();
}
