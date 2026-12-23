import { mediaSizeLimit } from "./layout.js";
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
    <p>${t("Drag to position the photo, then adjust the crop and zoom.", "拖动图片调整位置，选择裁剪比例并调整缩放。")}</p>
    <div class="photo-review-frame"><canvas></canvas></div>
    <div class="photo-review-controls">
      <label>${t("Crop shape", "裁剪比例")}<select data-aspect>
        <option value="original">${t("Original ratio", "原图比例")}</option>
        <option value="1">1:1</option><option value="1.3333333333333333">4:3</option>
        <option value="1.7777777777777777">16:9</option><option value="0.75">3:4</option>
      </select></label>
      <label>${t("Horizontal position", "水平位置")}<input data-x type="range" min="0" max="100" value="50"></label>
      <label>${t("Vertical position", "垂直位置")}<input data-y type="range" min="0" max="100" value="50"></label>
      <label>${t("Zoom", "缩放")}<input data-zoom type="range" min="100" max="300" value="100"></label>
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
  const x = dialog.querySelector("[data-x]");
  const y = dialog.querySelector("[data-y]");
  const zoom = dialog.querySelector("[data-zoom]");
  if (aspect) {
    shape.innerHTML = `<option value="${aspect}">${t("Fit this image area", "适合当前图片区域")}</option>`;
    shape.disabled = true;
  }
  let rectangle;
  function draw() {
    const ratio = shape.value === "original" ? bitmap.width / bitmap.height : Number(shape.value);
    let width = bitmap.width, height = width / ratio;
    if (height > bitmap.height) { height = bitmap.height; width = height * ratio; }
    width /= Number(zoom.value) / 100;
    height /= Number(zoom.value) / 100;
    rectangle = [(bitmap.width - width) * Number(x.value) / 100,
      (bitmap.height - height) * Number(y.value) / 100, width, height];
    const scale = Math.min(1, 1000 / width, 650 / height);
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    frame.style.aspectRatio = ratio;
    canvas.getContext("2d").drawImage(bitmap, ...rectangle, 0, 0, canvas.width, canvas.height);
  }
  for (const control of [shape, x, y, zoom]) control.oninput = draw;
  let pointer;
  canvas.onpointerdown = event => {
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, originalX: Number(x.value), originalY: Number(y.value) };
    canvas.setPointerCapture(event.pointerId);
  };
  canvas.onpointermove = event => {
    if (pointer?.id !== event.pointerId) return;
    const horizontalRoom = bitmap.width - rectangle[2], verticalRoom = bitmap.height - rectangle[3];
    if (horizontalRoom > 0) x.value = Math.max(0, Math.min(100, pointer.originalX -
      (event.clientX - pointer.x) * rectangle[2] / canvas.clientWidth / horizontalRoom * 100));
    if (verticalRoom > 0) y.value = Math.max(0, Math.min(100, pointer.originalY -
      (event.clientY - pointer.y) * rectangle[3] / canvas.clientHeight / verticalRoom * 100));
    draw();
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = () => { pointer = null; };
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
      x.value = y.value = 50; zoom.value = 100;
      if (!aspect) shape.value = "original";
      draw();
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
