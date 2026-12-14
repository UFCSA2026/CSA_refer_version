import { queueSync } from "./editor-sync.js";
import { logActivity } from "./editor-activity.js";
import { mediaReferences, mediaSizeLimit } from "./public/layout.js";
import { reply, checkSession } from "./editor-auth.js";

function imageType(bytes) {
  const starts = (signature, offset = 0) => signature.every((byte, i) => bytes[offset + i] === byte);
  if (starts([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (starts([137, 80, 78, 71, 13, 10, 26, 10]) && starts([73, 72, 68, 82], 12)) return "image/png";
  if (starts([82, 73, 70, 70]) && starts([87, 69, 66, 80], 8)) return "image/webp";
  return "";
}

const isId = (name) => typeof name === "string" && /^[a-f0-9]{32}$/.test(name);
const validSlug = (name) =>
  typeof name === "string" && name.length <= 80 && !isId(name) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name);
const visible = (info, user) => info && (info.published || (user && (info.shared || info.owner === user)));
const card = (id, info) => ({
  id,
  slug: info.slug || "",
  published: info.published,
  shared: !!info.shared,
  created: info.created || null,
  size: info.size || null,
  type: info.type,
  path: "/media/" + id,
  url: "/media/" + (info.slug || id),
});

export async function resolveMedia(db, name) {
  if (isId(name)) return name;
  if (validSlug(name)) return db.get("media-url:" + name);
}

// Previous aliases stay reserved for the original file, including after a rename.
async function setSlug(tx, id, info, slug) {
  if (!validSlug(slug)) return reply({ error: "invalid" }, 400);
  const key = "media-url:" + slug;
  const existing = await tx.get(key);
  if (existing && existing !== id) return reply({ error: "taken" }, 409);
  if (!existing) await tx.put(key, id);
  info.names = [...new Set([...(info.names || []), info.slug, slug].filter(Boolean))];
  info.slug = slug;
}

export async function mediaLibrary(db, request, credentials) {
  const user = credentials.user;
  const access = await checkSession(db, credentials);
  if (!access?.edit) return reply(null, 403);
  if (request.method === "GET") {
    const params = new URL(request.url).searchParams;
    if (params.has("name")) {
      const id = await resolveMedia(db, params.get("name"));
      const info = id && (await db.get("media:" + id));
      return visible(info, user) ? reply(card(id, info)) : reply(null, 404);
    }
    const after = params.get("after");
    if (after && !isId(after)) return reply(null, 400);
    const records = await db.list({
      prefix: "media:",
      limit: 100,
      ...(after ? { startAfter: "media:" + after } : {}),
    });
    const items = [];
    for (const [key, info] of records) {
      if (visible(info, user)) items.push(card(key.slice(6), info));
    }
    return reply({ items, after: records.size === 100 ? [...records.keys()].at(-1).slice(6) : null });
  }
  if (request.method !== "POST") return reply(null, 405);
  const body = await request.json().catch(() => null);
  if (!isId(body?.id)) return reply(null, 400);
  return db.transaction(async (tx) => {
    const live = await checkSession(tx, credentials);
    const key = "media:" + body.id;
    const info = await tx.get(key);
    if (!live?.edit || !visible(info, user)) return reply(null, 403);
    if (body.action === "rename") {
      if (!live.upload || (info.published && !live.publish)) return reply(null, 403);
      const error = await setSlug(tx, body.id, info, body.slug);
      if (error) return error;
      await queueSync(tx, "url", body.id);
      await logActivity(tx, user, "Changed media URL", body.id + " · " + info.slug);
    } else if (body.action === "publish") {
      if (!live.publish) return reply(null, 403);
      if (!info.published) {
        info.published = true;
        await queueSync(tx, "media", body.id);
        await logActivity(tx, user, "Published photo", body.id);
      }
    } else return reply(null, 400);
    await tx.put(key, info);
    return reply(card(body.id, info));
  });
}

export async function storeImage(storage, request, credentials) {
  const user = credentials.user;
  const params = new URL(request.url).searchParams;
  const shared = params.get("library") === "1";
  const published = shared && params.get("publish") === "1";
  const bytes = await request.arrayBuffer().catch(() => null);
  if (!bytes || bytes.byteLength > mediaSizeLimit) return reply({ error: "image-size" }, 413);
  const type = imageType(new Uint8Array(bytes));
  if (!type || request.headers.get("content-type") !== type) return reply({ error: "image-format" }, 415);
  const id = crypto.randomUUID().replaceAll("-", "");
  return storage.transaction(async (tx) => {
    const live = await checkSession(tx, credentials);
    if (!live?.upload || (published && !live.publish)) return reply(null, 403);
    const info = { type, owner: user, published, shared, created: Date.now(), size: bytes.byteLength };
    if (shared && params.get("slug")) {
      const error = await setSlug(tx, id, info, params.get("slug"));
      if (error) return error;
    }
    await queueSync(tx, "media", id);
    await logActivity(
      tx,
      user,
      published ? "Uploaded public photo" : "Uploaded photo",
      id + (info.slug ? " · " + info.slug : ""),
    );
    await tx.put({
      ["media:" + id]: info,
      ["media-bytes:" + id]: bytes,
    });
    return reply(card(id, info), 201);
  });
}

export async function serveImage(storage, request, id, user) {
  const info = await storage.get("media:" + id);
  if (!visible(info, user)) return reply(null, 404);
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
    if (!visible(info, user)) return false;
    if (!info.published) publish.push([key, { ...info, published: true }]);
  }
  for (const [key, info] of publish) {
    await tx.put(key, info);
    await queueSync(tx, "media", key.slice(6));
  }
  return true;
}
