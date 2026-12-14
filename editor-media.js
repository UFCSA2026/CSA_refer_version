import { queueSync } from "./editor-sync.js";
import { logActivity } from "./editor-activity.js";
import { mediaReferences, mediaSizeLimit } from "./public/layout.js";
import { reply } from "./editor-auth.js";

function imageType(bytes) {
  const starts = (signature, offset = 0) => signature.every((byte, i) => bytes[offset + i] === byte);
  if (starts([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (starts([137, 80, 78, 71, 13, 10, 26, 10]) && starts([73, 72, 68, 82], 12)) return "image/png";
  if (starts([82, 73, 70, 70]) && starts([87, 69, 66, 80], 8)) return "image/webp";
  return "";
}

export async function storeImage(storage, request, user) {
  const bytes = await request.arrayBuffer().catch(() => null);
  if (!bytes || bytes.byteLength > mediaSizeLimit) return reply({ error: "image-size" }, 413);
  const type = imageType(new Uint8Array(bytes));
  if (!type || request.headers.get("content-type") !== type) return reply({ error: "image-format" }, 415);
  const id = crypto.randomUUID().replaceAll("-", "");
  await storage.transaction(async (tx) => {
    await queueSync(tx, "media", id);
    await logActivity(tx, user, "Uploaded photo", id);
    await tx.put({
      ["media:" + id]: { type, owner: user, published: false },
      ["media-bytes:" + id]: bytes,
    });
  });
  return reply({ path: "/media/" + id }, 201);
}

export async function serveImage(storage, request, id, user) {
  const info = await storage.get("media:" + id);
  if (!info || (!info.published && info.owner !== user)) return reply(null, 404);
  const bytes = await storage.get("media-bytes:" + id);
  if (!bytes) return reply(null, 404);
  return new Response(request.method === "HEAD" ? null : bytes, {
    headers: {
      "Content-Type": info.type,
      "Content-Length": String(bytes.byteLength),
      "Cache-Control": info.published && !user ? "public, max-age=31536000, immutable" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function publishImages(tx, data, user) {
  const publish = [];
  for (const id of mediaReferences(data)) {
    const key = "media:" + id;
    const info = await tx.get(key);
    if (!info || (!info.published && info.owner !== user)) return false;
    if (!info.published) publish.push([key, { ...info, published: true }]);
  }
  for (const [key, info] of publish) {
    await tx.put(key, info);
    await queueSync(tx, "media", key.slice(6));
  }
  return true;
}
