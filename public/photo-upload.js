import { mediaSizeLimit } from "./layout.js";
export async function optimizeImage(file) {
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
