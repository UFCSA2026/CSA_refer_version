// The top of the About page: an endless wall of prints from the media library's Board folder. Its rows drift
// in turn left and right. Prints are hung just before they come into view and taken down after they leave.
const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const wrap = (value, size) => ((value % size) + size) % size;
// Each row's height against the others, and its pace in pixels a second.
const rows = [{ height: .92, pace: -24 }, { height: 1.14, pace: 18 }, { height: .94, pace: -30 }];
const firstPrints = 9, hangAhead = 500, takeDownAfter = 1100;

// The pictures of one row. A small folder fills every row, starting at a different picture.
function rowPhotos(count, row) {
  const all = Array.from({ length: count }, (_, i) => i);
  if (count >= rows.length * 4) return all.filter((i) => i % rows.length === row);
  const from = Math.ceil(count / rows.length) * row % count;
  return [...all.slice(from), ...all.slice(0, from)];
}
const print = (photo, at, place, zh) => `<a href="${esc(photo.src)}" data-photo="${at}" tabindex="-1" draggable="false" aria-label="${zh ? "查看照片" : "View photo"} ${at + 1}" style="--tilt:${[-1.4, 1, -.5, 1.6, -.9, .6][wrap(place, 6)]}deg"><img src="${esc(photo.src)}" alt="" draggable="false" decoding="async"></a>`;

// `photos` is [{ src }].
export function boardWallHtml(photos, lang, title) {
  const zh = lang === "zh";
  return `<section class="board-wall" data-builder-section="page">
    <div class="wall-rows" tabindex="0" role="group" aria-label="${zh ? "理事会照片墙，可拖动或用方向键移动" : "Board picture wall. Drag it or use the arrow keys to move it."}">
      ${rows.map(({ height }, row) => {
        const own = rowPhotos(photos.length, row);
        return `<div class="wall-row" style="--row:${height}">${Array.from({ length: firstPrints }, (_, i) => print(photos[own[i % own.length]], own[i % own.length], i, zh)).join("")}</div>`;
      }).join("")}</div>
    <h1>${title}</h1></section>`;
}

// `open` shows the pictures large, starting with the given one.
export function bindBoardWall(root, photos, lang, open) {
  const section = root.querySelector(".board-wall"), wall = section?.querySelector(".wall-rows");
  if (!wall) return;
  const zh = lang === "zh", still = matchMedia("(prefers-reduced-motion: reduce)");
  let drag, moved = false, hover = false, seen = true, frame = 0, last = 0, width = wall.offsetWidth, gap = 0;

  const strips = rows.map(({ pace }, i) => {
    const element = wall.children[i];
    // `x` is the left edge of the first print; `first` is that print's place in the endless row.
    return { element, own: rowPhotos(photos.length, i), pace, speed: still.matches ? 0 : pace, x: -70 - i * 60, first: 0,
      prints: [...element.children].map((node) => ({ node, width: node.offsetWidth })) };
  });
  const strip = new Map(strips.flatMap((row) => row.prints.map((item) => [item.node, [row, item]])));

  // A print takes the shape of its picture when that loads. What is in view stays where it is.
  const sizes = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const [row, item] = strip.get(target) || [];
      if (!item || item.width === target.offsetWidth) continue;
      const before = row.prints.slice(0, row.prints.indexOf(item)).reduce((sum, other) => sum + other.width + gap, row.x);
      if (before + item.width / 2 < width / 2 && row.settled) row.x -= target.offsetWidth - item.width;
      item.width = target.offsetWidth;
    }
    for (const row of strips) place(row);
    wake();
  });
  function shape(node) {
    const image = node.firstElementChild;
    const fit = () => {
      if (image.naturalHeight) node.style.setProperty("--ratio", Math.max(.5, Math.min(2.8, image.naturalWidth / image.naturalHeight)).toFixed(3));
      node.classList.remove("is-loading");
    };
    if (image.complete) return fit();
    node.classList.add("is-loading");
    image.onload = image.onerror = fit;
  }
  function hang(row, atStart) {
    const at = atStart ? row.first - 1 : row.first + row.prints.length, photo = row.own[wrap(at, row.own.length)];
    row.element.insertAdjacentHTML(atStart ? "afterbegin" : "beforeend", print(photos[photo], photo, at, zh));
    const node = atStart ? row.element.firstElementChild : row.element.lastElementChild;
    shape(node);
    const item = { node, width: node.offsetWidth };
    strip.set(node, [row, item]);
    sizes.observe(node);
    if (atStart) { row.prints.unshift(item); row.first--; row.x -= item.width + gap; } else row.prints.push(item);
    return item.width + gap;
  }
  function takeDown(row, item) {
    item.node.remove();
    sizes.unobserve(item.node);
    strip.delete(item.node);
  }
  function place(row) {
    let end = row.prints.reduce((sum, item) => sum + item.width + gap, row.x);
    while (row.x > -hangAhead) hang(row, true);
    while (end < width + hangAhead) end += hang(row, false);
    while (row.x + row.prints[0].width < -takeDownAfter) {
      const item = row.prints.shift();
      row.first++;
      row.x += item.width + gap;
      takeDown(row, item);
    }
    while (end - row.prints.at(-1).width - gap > width + takeDownAfter) {
      const item = row.prints.pop();
      end -= item.width + gap;
      takeDown(row, item);
    }
    row.element.style.transform = `translate3d(${row.x.toFixed(2)}px, 0, 0)`;
  }

  function run(now) {
    frame = 0;
    if (!section.isConnected) return sizes.disconnect();
    const time = Math.min(60, now - last) / 1000;
    last = now;
    let moving = false;
    if (!drag) for (const row of strips) {
      // A thrown row slows down to its own pace.
      const own = still.matches || hover ? 0 : row.pace;
      row.speed += (own - row.speed) * Math.min(1, time * 2.4);
      if (Math.abs(row.speed - own) < .3) row.speed = own;
      if (!row.speed) continue;
      moving = true;
      row.x += row.speed * time;
      place(row);
    }
    if (moving) wake();
  }
  function wake() {
    if (frame || !seen || document.hidden || !section.isConnected) return;
    if (performance.now() - last > 100) last = performance.now();
    frame = requestAnimationFrame(run);
  }
  // The row under the pointer follows it; the others follow a little behind.
  const share = (row) => row === drag.row ? 1 : .72;

  wall.onpointerenter = (event) => { if (event.pointerType === "mouse") hover = true; };
  wall.onpointerleave = () => { hover = false; wake(); };
  wall.onpointerdown = (event) => {
    moved = false;
    if (event.button) return;
    const element = event.target.closest(".wall-row");
    drag = { id: event.pointerId, from: event.clientX, last: event.clientX, time: event.timeStamp, row: strips.find((row) => row.element === element) || strips[1] };
  };
  wall.onpointermove = (event) => {
    if (drag?.id !== event.pointerId) return;
    if (!moved && Math.abs(event.clientX - drag.from) < 6) return;
    if (!moved) { moved = true; wall.setPointerCapture(event.pointerId); wall.classList.add("is-dragging"); }
    const by = event.clientX - drag.last, pace = by / Math.max(1, event.timeStamp - drag.time) * 1000;
    for (const row of strips) {
      row.x += by * share(row);
      row.speed = Math.max(-2600, Math.min(2600, pace * share(row)));
      place(row);
    }
    Object.assign(drag, { last: event.clientX, time: event.timeStamp });
  };
  wall.onpointerup = wall.onpointercancel = (event) => {
    if (drag?.id !== event.pointerId) return;
    if (moved && (still.matches || event.timeStamp - drag.time > 90)) for (const row of strips) row.speed = 0;
    drag = undefined;
    wall.classList.remove("is-dragging");
    wake();
  };
  wall.ondragstart = (event) => event.preventDefault();
  wall.onkeydown = (event) => {
    const by = { ArrowLeft: 1, ArrowRight: -1 }[event.key];
    if (by) {
      event.preventDefault();
      if (still.matches) for (const row of strips) { row.x += by * 240; place(row); }
      else { for (const row of strips) row.speed = by * 620; wake(); }
    } else if (["Enter", " "].includes(event.key) && event.target === wall) {
      event.preventDefault();
      // The picture in the middle of the wall.
      const row = strips[1];
      let edge = row.x;
      open(Number(row.prints.find((item) => (edge += item.width + gap) > width / 2).node.dataset.photo));
    }
  };
  wall.onclick = (event) => {
    const side = event.target.closest("a");
    if (!side || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (!moved || !event.detail) open(Number(side.dataset.photo));
  };

  const measure = () => {
    width = wall.offsetWidth;
    gap = parseFloat(getComputedStyle(wall.firstElementChild).columnGap) || 0;
  };
  measure();
  for (const row of strips) for (const { node } of row.prints) { shape(node); sizes.observe(node); }
  for (const row of strips) { for (const item of row.prints) item.width = item.node.offsetWidth; place(row); row.settled = true; }
  new ResizeObserver(() => { measure(); for (const row of strips) place(row); }).observe(wall);
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wake(); }).observe(section);
  document.addEventListener("visibilitychange", function check() { if (section.isConnected) wake(); else document.removeEventListener("visibilitychange", check); });
  wake();
}
