// Keep zoom continuous. Only reject values the browser cannot represent.
export function nextZoom(current, factor) {
  const zoom = current * factor;
  return Number.isFinite(zoom) && zoom > 0 && Number.isFinite(1 / zoom) ? zoom : current;
}

// A crop is [origin x, origin y, zoom, move x, move y], in percent of the frame.
export function zoomCoverCrop(crop, factor, x = .5, y = .5) {
  const [originX, originY, zoom, offsetX = 0, offsetY = 0] = crop;
  const next = nextZoom(zoom, factor);
  const ratio = next / zoom;
  const dx = offsetX * ratio + (x * 100 - originX) * (1 - ratio);
  const dy = offsetY * ratio + (y * 100 - originY) * (1 - ratio);
  return Number.isFinite(dx) && Number.isFinite(dy) ? [originX, originY, next, dx, dy] : crop;
}

export function moveCoverCrop(crop, x, y) {
  const [originX, originY, zoom, offsetX = 0, offsetY = 0] = crop;
  return [originX, originY, zoom, offsetX + x, offsetY + y];
}

// `frame` is what the percentages are measured by, when it is smaller than the surface people drag on.
export function bindCoverCrop(surface, read, change, frame = surface) {
  const pointers = new Map();
  let gesture;
  function geometry() {
    const [first, second = first] = [...pointers.values()];
    return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2,
      distance: Math.hypot(second.x - first.x, second.y - first.y) };
  }
  function begin() {
    gesture = pointers.size ? { ...geometry(), crop: [...read()], bounds: frame.getBoundingClientRect() } : null;
    surface.classList.toggle("is-dragging", pointers.size > 0);
  }
  function zoom(factor, x = .5, y = .5) {
    change(zoomCoverCrop(read(), factor, x, y));
    begin();
  }
  surface.onpointerdown = event => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    surface.focus({ preventScroll: true });
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    surface.setPointerCapture(event.pointerId);
    begin();
  };
  surface.onpointermove = event => {
    if (!pointers.has(event.pointerId) || !gesture) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const point = geometry(), bounds = gesture.bounds;
    const crop = zoomCoverCrop(gesture.crop, gesture.distance > 0 ? point.distance / gesture.distance : 1,
      (gesture.x - bounds.left) / bounds.width, (gesture.y - bounds.top) / bounds.height);
    change(moveCoverCrop(crop, (point.x - gesture.x) / bounds.width * 100, (point.y - gesture.y) / bounds.height * 100));
  };
  surface.onpointerup = surface.onpointercancel = surface.onlostpointercapture = event => {
    pointers.delete(event.pointerId);
    begin();
  };
  surface.addEventListener("wheel", event => {
    event.preventDefault();
    const bounds = frame.getBoundingClientRect();
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? bounds.height : 1);
    zoom(Math.exp(-Math.max(-200, Math.min(200, delta)) * .003),
      (event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height);
  }, { passive: false });
  surface.onkeydown = event => {
    const moves = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] };
    if (moves[event.key]) {
      event.preventDefault();
      change(moveCoverCrop(read(), ...moves[event.key]));
    } else if (["+", "=", "-"].includes(event.key)) {
      event.preventDefault();
      zoom(event.key === "-" ? 1 / 1.15 : 1.15);
    }
  };
}
