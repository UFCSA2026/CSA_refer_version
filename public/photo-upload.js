import { mediaSizeLimit } from "./layout.js";
import { nextZoom } from "./crop-gestures.js";
const translate = (en, zh) => document.documentElement.lang.startsWith("zh") ? zh : en;

export async function reviewImage(file, { aspect = null, t = translate } = {}) {
  if (!["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"].includes(file.type) ||
      file.size > 25_000_000) throw new Error(t("Choose an image under 25 MB.", "请选择小于 25 MB 的图片。"));
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error(t("This image could not be opened.", "无法打开此图片。"));
  const dialog = document.createElement("dialog");
  dialog.className = "photo-review";
  dialog.setAttribute("aria-label", t("Preview and crop photo", "预览与裁剪图片"));
  dialog.innerHTML = `<div class="photo-review-heading"><h2>${t("Preview and crop photo", "预览与裁剪图片")}</h2>
    <button type="button" data-cancel aria-label="${t("Cancel", "取消")}">×</button></div>
    <p>${t("Drag to move. Pinch or scroll over the photo to zoom.", "拖动图片调整位置，双指捏合或滚动鼠标滚轮缩放。")}</p>
    <div class="photo-review-frame"><canvas tabindex="0" role="img" aria-label="${t("Crop preview. Arrow keys move the photo. Plus and minus zoom.", "裁剪预览。方向键移动图片，加减键缩放。")}"></canvas><div class="photo-review-grid" aria-hidden="true"></div></div>
    <div class="photo-review-zoom"><button type="button" data-zoom-out aria-label="${t("Zoom out", "缩小")}">−</button>
      <output data-zoom-level>100%</output><button type="button" data-zoom-in aria-label="${t("Zoom in", "放大")}">+</button></div>
    <div class="photo-review-controls">
      <label>${t("Crop shape", "裁剪比例")}<select data-aspect>
        <option value="original">${t("Original ratio", "原图比例")}</option>
        <option value="1">1:1</option><option value="1.3333333333333333">4:3</option>
        <option value="1.7777777777777777">16:9</option><option value="0.75">3:4</option>
      </select></label>
    </div>
    <p>${t("Your original file stays on your computer. The edited copy will be uploaded.", "电脑中的原文件会保留，上传的是编辑后的副本。")}</p>
    ${file.type === "image/gif" ? `<p>${t("Cropping a GIF saves a still image. Choose Use original to keep the animation.", "裁剪 GIF 会保存为静态图片。选择使用原图可保留动画。")}</p>` : ""}
    <div class="photo-review-actions"><button type="button" data-reset>${t("Reset", "重置")}</button>
      <button type="button" data-original>${t("Use original", "使用原图")}</button>
      <button type="button" data-cancel>${t("Cancel", "取消")}</button>
      <button type="button" class="btn" data-apply>${t("Use this crop", "使用此裁剪")}</button></div>
    <p role="status"></p>`;
  const canvas = dialog.querySelector("canvas");
  const frame = dialog.querySelector(".photo-review-frame");
  const shape = dialog.querySelector("[data-aspect]");
  const view = { x: bitmap.width / 2, y: bitmap.height / 2, zoom: 1 };
  const zoomOut = dialog.querySelector("[data-zoom-out]");
  const zoomIn = dialog.querySelector("[data-zoom-in]");
  const zoomLevel = dialog.querySelector("[data-zoom-level]");
  if (aspect) {
    shape.innerHTML = `<option value="${aspect}">${t("Fit this image area", "适合当前图片区域")}</option>`;
    shape.disabled = true;
  }
  let rectangle;
  function draw() {
    const ratio = shape.value === "original" ? bitmap.width / bitmap.height : Number(shape.value);
    let width = bitmap.width, height = width / ratio;
    if (height > bitmap.height) { height = bitmap.height; width = height * ratio; }
    const scale = Math.min(1, 1000 / width, 650 / height);
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    width /= view.zoom;
    height /= view.zoom;
    rectangle = [view.x - width / 2, view.y - height / 2, width, height];
    frame.style.aspectRatio = ratio;
    canvas.getContext("2d").drawImage(bitmap, ...rectangle, 0, 0, canvas.width, canvas.height);
    zoomLevel.textContent = view.zoom >= 10000 || view.zoom < .001 ?
      view.zoom.toExponential(2) + "×" : Number((view.zoom * 100).toPrecision(4)) + "%";
  }
  const pointers = new Map();
  let gesture;
  function pointerGeometry() {
    const points = [...pointers.values()].slice(0, 2);
    const first = points[0], second = points[1] || first;
    return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2,
      distance: Math.hypot(second.x - first.x, second.y - first.y) };
  }
  function beginGesture() {
    gesture = pointers.size ? { ...pointerGeometry(), rectangle: [...rectangle],
      zoom: view.zoom, bounds: canvas.getBoundingClientRect() } : null;
    frame.classList.toggle("is-adjusting", pointers.size > 0);
  }
  function zoomAt(factor, clientX, clientY) {
    const bounds = canvas.getBoundingClientRect();
    const x = clientX === undefined ? .5 : (clientX - bounds.left) / bounds.width;
    const y = clientY === undefined ? .5 : (clientY - bounds.top) / bounds.height;
    const previous = view.zoom;
    const zoom = nextZoom(previous, factor);
    if (!Number.isFinite(Math.max(bitmap.width, bitmap.height) / zoom)) return;
    view.zoom = zoom;
    const scale = previous / view.zoom;
    view.x += (x - .5) * rectangle[2] * (1 - scale);
    view.y += (y - .5) * rectangle[3] * (1 - scale);
    draw();
    beginGesture();
  }
  shape.oninput = () => { draw(); beginGesture(); };
  canvas.onpointerdown = event => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    canvas.focus({ preventScroll: true });
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture(event.pointerId);
    beginGesture();
  };
  canvas.onpointermove = event => {
    if (!pointers.has(event.pointerId) || !gesture) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const current = pointerGeometry();
    const zoom = gesture.distance > 0 ? nextZoom(gesture.zoom, current.distance / gesture.distance) : gesture.zoom;
    if (!Number.isFinite(Math.max(bitmap.width, bitmap.height) / zoom)) return;
    view.zoom = zoom;
    const [left, top, width, height] = gesture.rectangle;
    const anchorX = left + (gesture.x - gesture.bounds.left) / gesture.bounds.width * width;
    const anchorY = top + (gesture.y - gesture.bounds.top) / gesture.bounds.height * height;
    const scale = gesture.zoom / view.zoom;
    view.x = anchorX + (.5 - (current.x - gesture.bounds.left) / gesture.bounds.width) * width * scale;
    view.y = anchorY + (.5 - (current.y - gesture.bounds.top) / gesture.bounds.height) * height * scale;
    draw();
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = event => {
    pointers.delete(event.pointerId);
    beginGesture();
  };
  canvas.addEventListener("wheel", event => {
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1);
    zoomAt(Math.exp(-Math.max(-200, Math.min(200, delta)) * .003), event.clientX, event.clientY);
  }, { passive: false });
  canvas.onkeydown = event => {
    const moves = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    if (moves[event.key]) {
      event.preventDefault();
      view.x += moves[event.key][0] * rectangle[2] * .04;
      view.y += moves[event.key][1] * rectangle[3] * .04;
      draw();
    } else if (["+", "=", "-"].includes(event.key)) {
      event.preventDefault();
      zoomAt(event.key === "-" ? 1 / 1.15 : 1.15);
    }
  };
  zoomOut.onclick = () => zoomAt(1 / 1.15);
  zoomIn.onclick = () => zoomAt(1.15);
  document.body.append(dialog);
  draw();
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = result => {
      if (settled) return;
      settled = true;
      bitmap.close();
      dialog.close();
      dialog.remove();
      if (result) resolve(result);
      else reject(new DOMException(t("Photo editing cancelled.", "已取消图片编辑。"), "AbortError"));
    };
    dialog.oncancel = event => { event.preventDefault(); finish(null); };
    dialog.onclose = () => finish(null);
    dialog.querySelectorAll("[data-cancel]").forEach(button => button.onclick = () => finish(null));
    dialog.querySelector("[data-original]").onclick = () => finish(file);
    dialog.querySelector("[data-reset]").onclick = () => {
      Object.assign(view, { x: bitmap.width / 2, y: bitmap.height / 2, zoom: 1 });
      if (!aspect) shape.value = "original";
      draw();
      beginGesture();
    };
    dialog.querySelector("[data-apply]").onclick = async event => {
      event.currentTarget.disabled = true;
      const output = document.createElement("canvas");
      const scale = Math.min(1, 1920 / Math.max(rectangle[2], rectangle[3]));
      output.width = Math.max(1, Math.round(rectangle[2] * scale));
      output.height = Math.max(1, Math.round(rectangle[3] * scale));
      output.getContext("2d").drawImage(bitmap, ...rectangle, 0, 0, output.width, output.height);
      const blob = await new Promise(done => output.toBlob(done, "image/webp", .92));
      if (settled) return;
      if (blob) finish(blob);
      else {
        dialog.querySelector("[role=status]").textContent = t("Could not create the crop. Please try again.", "无法生成裁剪图片，请重试。");
        dialog.querySelector("[data-apply]").disabled = false;
      }
    };
    dialog.showModal();
  });
}

export async function optimizeImage(file, { review = true, ...options } = {}) {
  if (review) file = await reviewImage(file, options);
  if (file.type === "image/gif") {
    if (file.size <= mediaSizeLimit) return file;
    throw new Error("This GIF is too large. Choose a crop to upload a still image.");
  }
  if (
    !["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"].includes(
      file.type,
    ) ||
    file.size > 25_000_000
  )
    throw new Error("Choose a JPEG, PNG, WebP, AVIF or GIF image under 25 MB.");
  const image = await createImageBitmap(file).catch(() => null);
  if (!image)
    throw new Error("This photo couldn’t be opened. Try another file.");
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    const longSide = Math.max(image.width, image.height);
    for (const [size, quality] of [
      [1920, 0.86],
      [1440, 0.76],
      [1000, 0.7],
    ]) {
      const scale = Math.min(1, size / longSide);
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/webp", quality),
      );
      if (blob && blob.size <= mediaSizeLimit) return blob;
    }
  } finally {
    image.close();
  }
  throw new Error("This photo is too large. Try a smaller image.");
}
