import { stageVideo, serveVideo } from "./editor-video.js";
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
  folder: info.folder || "",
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

const starterFolders = [
  { id: "events", name: "Events" },
  { id: "board", name: "Board" },
  { id: "sponsors", name: "Sponsors" },
];
async function folders(db) {
  return (await db.get("library-folders")) ?? starterFolders;
}
async function validFolder(db, id) {
  return id === "" || (await folders(db)).some((f) => f.id === id);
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
    return reply({
      items,
      folders: after ? undefined : await folders(db),
      after: records.size === 100 ? [...records.keys()].at(-1).slice(6) : null,
    });
  }
  if (request.method !== "POST") return reply(null, 405);
  const body = await request.json().catch(() => null);
  if (body?.action === "add-folder") {
    const name = typeof body.name === "string" ? body.name.trim().normalize("NFC") : "";
    if (!name || name.length > 60 || /[\\/\x00-\x1f]/.test(name)) return reply({ error: "invalid" }, 400);
    return db.transaction(async (tx) => {
      if (!(await checkSession(tx, credentials))?.upload) return reply(null, 403);
      const list = await folders(tx);
      const reserved = ["all files", "unfiled", "全部文件", "未归档", "活动", "理事会", "赞助商"];
      if (reserved.includes(name.toLowerCase()) || list.some((f) => f.name.toLowerCase() === name.toLowerCase()))
        return reply({ error: "taken" }, 409);
      const folder = { id: crypto.randomUUID(), name };
      await tx.put("library-folders", [...list, folder]);
      await queueSync(tx, "folders", null);
      await logActivity(tx, user, "Created media folder", name);
      return reply(folder, 201);
    });
  }
  if (!isId(body?.id)) return reply(null, 400);
  return db.transaction(async (tx) => {
    const live = await checkSession(tx, credentials);
    const key = "media:" + body.id;
    const info = await tx.get(key);
    if (!live?.edit || !visible(info, user)) return reply(null, 403);
    if (body.action === "move") {
      if (!live.upload) return reply(null, 403);
      if (!(await validFolder(tx, body.folder))) return reply(null, 400);
      info.folder = body.folder;
      await queueSync(tx, "placement", body.id);
      await logActivity(
        tx,
        user,
        "Moved media",
        body.id + " · " + ((await folders(tx)).find((f) => f.id === body.folder)?.name || "Unfiled"),
      );
    } else if (body.action === "rename") {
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
        await logActivity(tx, user, "Published media", body.id);
      }
    } else return reply(null, 400);
    await tx.put(key, info);
    return reply(card(body.id, info));
  });
}

export async function storeMedia(storage, env, request, credentials) {
  const user = credentials.user;
  const params = new URL(request.url).searchParams;
  const shared = params.get("library") === "1";
  const published = shared && params.get("publish") === "1";
  const folder = params.get("folder") || "";
  const id = crypto.randomUUID().replaceAll("-", "");
  const type = request.headers.get("content-type") || "";
  const video = type.startsWith("video/");
  const key = "media/" + id;
  let bytes,
    committed = false;
  try {
    if (video) {
      if (!shared || !(await stageVideo(env.PRIVATE_STORAGE, key, request, type)))
        return reply({ error: "video-format" }, 415);
    } else {
      bytes = await request.arrayBuffer().catch(() => null);
      if (!bytes || bytes.byteLength > mediaSizeLimit) return reply({ error: "image-size" }, 413);
      if (!type || imageType(new Uint8Array(bytes)) !== type) return reply({ error: "image-format" }, 415);
    }
    const response = await storage.transaction(async (tx) => {
      const live = await checkSession(tx, credentials);
      if (!live?.upload || (published && !live.publish)) return reply(null, 403);
      if (!(await validFolder(tx, folder))) return reply(null, 400);
      const info = {
        type,
        owner: user,
        published,
        shared,
        folder,
        created: Date.now(),
        size: bytes?.byteLength ?? Number(request.headers.get("content-length")),
      };
      if (shared && params.get("slug")) {
        const error = await setSlug(tx, id, info, params.get("slug"));
        if (error) return error;
      }
      await queueSync(tx, "media", id);
      await logActivity(
        tx,
        user,
        published ? "Uploaded public media" : "Uploaded media",
        id + (info.slug ? " · " + info.slug : ""),
      );
      await tx.put("media:" + id, info);
      if (bytes) await tx.put("media-bytes:" + id, bytes);
      return reply(card(id, info), 201);
    });
    committed = response.ok;
    return response;
  } finally {
    if (video && !committed) await env.PRIVATE_STORAGE.delete(key);
  }
}

export async function serveMedia(storage, env, request, id, user) {
  const info = await storage.get("media:" + id);
  if (!visible(info, user)) return reply(null, 404);
  const headers = {
    "Content-Type": info.type,
    "Cache-Control": info.published && !user ? "public, max-age=31536000, immutable" : "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (info.type.startsWith("video/")) return serveVideo(env, request, id, info, headers);
  const bytes = await storage.get("media-bytes:" + id);
  if (!bytes) return reply(null, 404);
  headers["Content-Length"] = String(bytes.byteLength);
  return new Response(request.method === "HEAD" ? null : bytes, { headers });
}

export async function publishImages(tx, data, user) {
  const publish = [];
  for (const id of mediaReferences(data)) {
    const key = "media:" + id;
    const info = await tx.get(key);
    if (!visible(info, user) || !info.type.startsWith("image/")) return false;
    if (!info.published) publish.push([key, { ...info, published: true }]);
  }
  for (const [key, info] of publish) {
    await tx.put(key, info);
    await queueSync(tx, "media", key.slice(6));
  }
  return true;
}
