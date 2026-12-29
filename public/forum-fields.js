// Limits the forum page and the server share.
export const forumFiles = 9;
export const forumFilesDaily = 60;
export const forumImageLimit = 1_500_000;
export const forumVideoLimit = 50_000_000;
export const forumVideoSeconds = 15;
export const forumImages = ["image/jpeg", "image/png", "image/webp"];
export const forumVideos = ["video/mp4", "video/quicktime", "video/webm"];

const ascii = (bytes, at, length) => String.fromCharCode(...bytes.subarray(at, at + length));
const view = (bytes) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

// The boxes of an MP4 or MOV between two offsets of bytes already read.
function* boxes(bytes, at, end) {
  while (at + 8 <= end) {
    let size = view(bytes).getUint32(at), head = 8;
    if (size === 1 && at + 16 <= end) { size = Number(view(bytes).getBigUint64(at + 8)); head = 16; }
    if (size === 0) size = end - at;
    if (size < head || at + size > end) return;
    yield { type: ascii(bytes, at + 4, 4), at, start: at + head, end: at + size };
    at += size;
  }
}
const longest = (bytes, start) => {
  const v = view(bytes), wide = bytes[start] === 1;
  const scale = v.getUint32(start + (wide ? 20 : 12));
  return { scale, length: (wide ? Number(v.getBigUint64(start + 24)) : v.getUint32(start + 16)) };
};

async function movie(read, size) {
  const brand = await read(0, Math.min(16, size));
  if (brand.length < 16 || ascii(brand, 4, 4) !== "ftyp" || !/^(?:iso|mp4|avc|M4V |dash|MSNV|qt  |3gp|hvc|f4v )/.test(ascii(brand, 8, 4))) return null;
  for (let at = 0, i = 0; at + 8 <= size && i < 40; i++) {
    const head = await read(at, Math.min(16, size - at));
    let length = view(head).getUint32(0);
    if (length === 1 && head.length === 16) length = Number(view(head).getBigUint64(8));
    if (length === 0) length = size - at;
    if (length < 8 || at + length > size) return null;
    if (ascii(head, 4, 4) !== "moov") { at += length; continue; }
    if (length > 4_000_000) return null;
    const bytes = await read(at, length), personal = [];
    let seconds = 0, picture = false, scale = 0;
    for (const box of boxes(bytes, 8, length)) {
      if (box.type === "mvhd") {
        const info = longest(bytes, box.start);
        scale = info.scale;
        if (scale && info.length < 0xffffffff) seconds = info.length / scale;
      }
      // A file written in fragments keeps its length here.
      if (box.type === "mvex" && !seconds && scale) for (const part of boxes(bytes, box.start, box.end)) if (part.type === "mehd")
        seconds = (bytes[part.start] === 1 ? Number(view(bytes).getBigUint64(part.start + 4)) : view(bytes).getUint32(part.start + 4)) / scale;
      if (["udta", "meta"].includes(box.type)) personal.push(at + box.at + 4);
      if (box.type === "trak") for (const part of boxes(bytes, box.start, box.end)) {
        if (["udta", "meta"].includes(part.type)) personal.push(at + part.at + 4);
        if (part.type === "mdia") for (const inner of boxes(bytes, part.start, part.end)) if (inner.type === "hdlr" && ascii(bytes, inner.start + 8, 4) === "vide") picture = true;
      }
    }
    return picture ? { type: "video/mp4", seconds, personal } : null;
  }
  return null;
}

async function webm(read, size) {
  const bytes = await read(0, Math.min(65536, size));
  if (bytes.length < 16 || view(bytes).getUint32(0) !== 0x1a45dfa3 || !ascii(bytes, 0, 64).includes("webm")) return null;
  const number = (at, keep) => {
    const width = Math.clz32(bytes[at]) - 23;
    if (width > 8 || at + width > bytes.length) return null;
    let value = keep ? bytes[at] : bytes[at] & (0xff >> width);
    for (let i = 1; i < width; i++) value = value * 256 + bytes[at + i];
    return { value, width };
  };
  let seconds = 0;
  for (let at = 0; at < bytes.length;) {
    const id = number(at, true), length = id && number(at + id.width);
    if (!length) break;
    const start = at + id.width + length.width;
    // Step into Segment and its Info; everything else is skipped.
    if (id.value === 0x18538067) { at = start; continue; }
    if (id.value === 0x1f43b675) break;
    if (id.value === 0x1549a966) {
      let scale = 1e6, duration = 0;
      for (let inner = start; inner < Math.min(start + length.value, bytes.length);) {
        const key = number(inner, true), span = key && number(inner + key.width);
        if (!span) break;
        const from = inner + key.width + span.width;
        if (from + span.value > bytes.length) break;
        if (key.value === 0x2ad7b1) scale = bytes.subarray(from, from + span.value).reduce((sum, byte) => sum * 256 + byte, 0);
        if (key.value === 0x4489) duration = span.value === 8 ? view(bytes).getFloat64(from) : span.value === 4 ? view(bytes).getFloat32(from) : 0;
        inner = from + span.value;
      }
      seconds = duration * scale / 1e9;
      break;
    }
    at = start + length.value;
  }
  return { type: "video/webm", seconds, personal: [] };
}

// What a video file says about itself, read a few parts at a time. `read(offset, length)` gives the bytes.
// `personal` lists where the names of boxes holding the place and phone model are: naming those "free" hides them.
export const videoInfo = async (read, size) => await movie(read, size) || webm(read, size);
// Phones round: a clip trimmed to 15 seconds is often a few frames longer.
export const videoFits = (seconds) => seconds > 0 && seconds < forumVideoSeconds + 0.5;
