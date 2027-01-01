import { eventPictures, namedEvent } from "./public/event-calendar.js";
import { stageVideo, serveVideo } from "./editor-video.js";
import { queueSync } from "./editor-sync.js";
import { logActivity } from "./editor-activity.js";
import { mediaId, mediaOrderLimit, mediaReferences, mediaShelves, mediaSorter, mediaSizeLimit, upgradeSponsors } from "./public/layout.js";
import { reply, checkSession } from "./editor-auth.js";

export function imageType(bytes) {
  const starts = (signature, offset = 0) => signature.every((byte, i) => bytes[offset + i] === byte);
  if (starts([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (starts([137, 80, 78, 71, 13, 10, 26, 10]) && starts([73, 72, 68, 82], 12)) return "image/png";
  if (starts([82, 73, 70, 70]) && starts([87, 69, 66, 80], 8)) return "image/webp";
  if (starts([71, 73, 70, 56]) && (starts([55, 97], 4) || starts([57, 97], 4))) return "image/gif";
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
  if (validAlias(name)) return db.get("media-url:" + name);
}

const validAlias = name => typeof name === "string" && name.length <= 240 && name.split("/").every(validSlug);

// Previous aliases stay reserved for the original file, including after a rename.
async function setSlug(tx, id, info, slug) {
  if (!validAlias(slug)) return reply({ error: "invalid" }, 400);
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
];
const isShelf = (id) => mediaShelves.some(([shelf]) => shelf === id);
// The saved folders, plus the ones that every library has.
async function folders(db) {
  const list = (await db.get("library-folders")) ?? starterFolders;
  return [
    ...list.map((folder) => isShelf(folder.id) ? { ...folder, category: folder.id } : folder),
    ...mediaShelves.filter(([id]) => !list.some((folder) => folder.id === id))
      .map(([id, [name]]) => ({ id, name, category: id })),
  ];
}
async function validFolder(db, id) {
  return id === "" || (await folders(db)).some((f) => f.id === id);
}

// Folder id → the ids of its files in the order they were dragged to.
async function mediaOrders(db) {
  const saved = await db.list({ prefix: "media-order:" });
  return new Map([...saved].map(([key, ids]) => [key.slice("media-order:".length), ids]));
}

export async function mediaLibrary(db, request, credentials, env) {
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
      folders: after ? undefined : await datedLibraryFolders(db),
      orders: after ? undefined : Object.fromEntries(await mediaOrders(db)),
      after: records.size === 100 ? [...records.keys()].at(-1).slice(6) : null,
    });
  }
  if (request.method !== "POST") return reply(null, 405);
  const body = await request.json().catch(() => null);
  if (["add-folder", "add-category"].includes(body?.action)) {
    const isCategory = body.action === "add-category";
    const clean = (value) => typeof value === "string" ? value.trim().normalize("NFC") : "";
    // A category can have a Chinese name too.
    const nameZh = isCategory ? clean(body.nameZh) : "";
    const name = clean(body.name) || nameZh;
    if (!name || [name, nameZh].some((text) => text.length > 60 || /[\\/\x00-\x1f]/.test(text))) return reply({ error: "invalid" }, 400);
    return db.transaction(async (tx) => {
      if (!(await checkSession(tx, credentials))?.upload) return reply(null, 403);
      const list = await folders(tx);
      const reserved = ["all files", "unfiled", "others", "全部文件", "未归档", "活动", "理事会", "其他", ...mediaShelves.flatMap(([, names]) => names.map((label) => label.toLowerCase()))];
      const used = new Set([...reserved, ...list.flatMap((f) => [f.name, f.nameZh || ""]).map((text) => text.toLowerCase())]);
      if (used.has(name.toLowerCase()) || (nameZh && used.has(nameZh.toLowerCase()))) return reply({ error: "taken" }, 409);
      const category = body.category || "general";
      if (!isCategory && !["general", "events", "board"].includes(category) && !isShelf(category) &&
          !list.some(item => item.id === category && item.isCategory)) return reply(null, 400);
      const folder = { id: crypto.randomUUID(), name, ...(isCategory ? { ...(nameZh && { nameZh }), isCategory } : { category }) };
      if (isCategory) folder.segment = categorySegment(list, name, folder.id);
      if (!isCategory && category === "events") folder.segment = uniqueSegment(list, folderSegment(name, folder.id));
      await tx.put("library-folders", [...list, folder]);
      await queueSync(tx, "folders", null);
      await logActivity(tx, user, isCategory ? "Created media category" : "Created media folder", name);
      return reply(folder, 201);
    });
  }
  if (body?.action === "delete-folder") {
    return db.transaction(async tx => {
      if (!(await checkSession(tx, credentials))?.upload) return reply(null, 403);
      if (isShelf(body.id)) return reply(null, 400);
      const list = await folders(tx);
      const folder = list.find(item => item.id === body.id);
      if (!folder) return reply(null, 404);
      const site = await tx.get("site");
      if (eventItems(site?.data || {}).some(event => event.mediaFolder === folder.id))
        return reply({ error: "folder-linked" }, 409);
      for (const draft of (await tx.list({ prefix: "draft:" })).values()) {
        if (draft.version === (site?.version || 0) && eventItems(draft.data).some(event =>
          event.mediaFolder === folder.id || (!event.mediaFolder && event.eventKey === folder.id)))
          return reply({ error: "folder-linked" }, 409);
      }
      let startAfter;
      for (;;) {
        const records = await tx.list({ prefix: "media:", limit: 100, ...(startAfter && { startAfter }) });
        for (const [key, info] of records) {
          if (info.folder !== folder.id) continue;
          await tx.put(key, { ...info, folder: "" });
          await queueSync(tx, "placement", key.slice(6));
        }
        if (records.size < 100) break;
        startAfter = [...records.keys()].at(-1);
      }
      // The folders of a deleted category move to Others.
      await tx.put("library-folders", list.filter(item => item.id !== folder.id)
        .map(item => folder.isCategory && item.category === folder.id ? { ...item, category: "general" } : item));
      await tx.put("deleted-folder:" + folder.id, folder);
      await tx.delete("media-order:" + folder.id);
      await queueSync(tx, "folders", null);
      await logActivity(tx, user, folder.isCategory ? "Deleted media category" : "Deleted media folder", folder.name);
      return reply({ id: folder.id });
    });
  }
  if (body?.action === "order") {
    const ids = body.ids;
    if (!Array.isArray(ids) || !ids.length || ids.length > mediaOrderLimit || !ids.every(isId) || new Set(ids).size !== ids.length)
      return reply(null, 400);
    return db.transaction(async (tx) => {
      if (!(await checkSession(tx, credentials))?.upload) return reply(null, 403);
      const place = body.folder === "" ? { name: "Unfiled" } : (await folders(tx)).find((f) => f.id === body.folder);
      if (!place) return reply(null, 400);
      await tx.put("media-order:" + body.folder, ids);
      await queueSync(tx, "media-order", body.folder);
      await logActivity(tx, user, "Reordered media", place.name);
      return reply({ folder: body.folder, ids });
    });
  }
  if (body?.action === "move" && Array.isArray(body.ids)) {
    const ids = [...new Set(body.ids)];
    if (!ids.length || ids.length > 100 || !ids.every(isId)) return reply(null, 400);
    return db.transaction(async (tx) => {
      if (!(await checkSession(tx, credentials))?.upload) return reply(null, 403);
      const place = body.folder === "" ? { name: "Unfiled" } : (await folders(tx)).find((f) => f.id === body.folder);
      if (!place) return reply(null, 400);
      // Files removed by someone else in the meantime are left out of the reply.
      const items = [];
      for (const id of ids) {
        const info = await tx.get("media:" + id);
        if (!visible(info, user)) continue;
        info.folder = body.folder;
        await tx.put("media:" + id, info);
        await queueSync(tx, "placement", id);
        items.push(card(id, info));
      }
      if (items.length) await logActivity(tx, user, "Moved media", items.length + (items.length === 1 ? " file · " : " files · ") + place.name);
      return reply({ items });
    });
  }
  if (!isId(body?.id)) return reply(null, 400);
  if (body.action === "delete") return deleteMedia(db, env, body.id, credentials);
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

// Where a file is still used: the live site, a current draft, or a post. A file in an
// event's linked folder is not listed here: removing it just takes it out of the gallery.
const usesName = (text, names) => names.some((name) => new RegExp("/media/" + name.replace(/[/]/g, "\\/") + "(?![a-z0-9/-])").test(text));
// Partner logos are the one use a removed photo is taken out of automatically:
// the partner stays, and its name shows in place of the logo.
function clearPartnerLogos(data, names) {
  const sponsors = data?.sponsors;
  if (!sponsors) return [];
  const uses = (item) => typeof item?.image === "string" && usesName(item.image, names);
  if (![sponsors.partners, sponsors.platinum, sponsors.more].some((list) => Array.isArray(list) && list.some(uses))) return [];
  upgradeSponsors(sponsors);
  const titles = [];
  for (const item of sponsors.partners)
    if (uses(item)) {
      item.image = "";
      titles.push(item.title?.[0] || item.title?.[1] || "");
    }
  return titles;
}

// Where a photo is still used, and the live site and drafts with its partner logos taken out.
async function mediaUses(tx, env, id, info) {
  const names = [id, info.slug, ...(info.names || [])].filter(Boolean);
  const where = [];
  const partners = new Set();
  const updates = [];
  const check = (record, place) => {
    const data = structuredClone(record.data);
    const titles = clearPartnerLogos(data, names);
    for (const title of titles) partners.add(title);
    if (usesName(JSON.stringify(data), names)) {
      if (!where.includes(place)) where.push(place);
    } else if (titles.length) return data;
  };
  const site = await tx.get("site");
  if (site) {
    const data = check(site, "live");
    if (data) updates.push(["site", { ...site, data }]);
  }
  for (const [key, draft] of await tx.list({ prefix: "draft:" }))
    if (draft.version === (site?.version || 0)) {
      const data = check(draft, "draft");
      // A new revision makes an editor still open on the old draft reload before saving over it.
      if (data) updates.push([key, { ...draft, data, revision: crypto.randomUUID(), saved: Date.now() }]);
    }
  if (env?.DB) {
    try {
      const patterns = names.map((name) => "%/media/" + name + "%");
      const sql = "SELECT title, cover, body FROM ufcsa_posts WHERE " +
        patterns.map(() => "cover LIKE ? OR body LIKE ?").join(" OR ") + " LIMIT 50";
      const { results } = await env.DB.prepare(sql).bind(...patterns.flatMap((pattern) => [pattern, pattern])).all();
      // LIKE also matches longer names (pic1 inside pic10), so check each row exactly.
      for (const row of results) if (usesName(row.cover + " " + row.body, names)) where.push("post:" + row.title);
    } catch (error) {
      if (!/no such table/i.test(String(error?.message))) throw error;
    }
    try {
      // Pictures of contestants and prizes in Student Hub votes and raffles.
      const { results } = await env.DB.prepare("SELECT kind, data FROM ufcsa_hub_items WHERE kind IN ('vote','raffle') AND data LIKE ?").bind("%/media/" + id + "%").all();
      for (const row of results) { const { title } = JSON.parse(row.data); where.push(row.kind + ":" + (title[0] || title[1])); }
    } catch (error) {
      if (!/no such table/i.test(String(error?.message))) throw error;
    }
  }
  return { where, partners: [...partners], updates };
}

// Saved drafts and publications never keep a logo whose photo was deleted
// (for example a draft kept in the browser while the photo was removed).
export async function dropDeletedPartnerLogos(tx, data) {
  const sponsors = data?.sponsors;
  if (!sponsors) return;
  const ids = [sponsors.partners, sponsors.platinum, sponsors.more].filter(Array.isArray).flat()
    .map((item) => mediaId(item?.image)).filter(Boolean);
  const gone = [];
  for (const id of new Set(ids)) if (await tx.get("deleted-media:" + id)) gone.push(id);
  if (gone.length) clearPartnerLogos(data, gone);
}

async function deleteMedia(db, env, id, credentials) {
  const user = credentials.user;
  return db.transaction(async (tx) => {
    const live = await checkSession(tx, credentials);
    const key = "media:" + id;
    const info = await tx.get(key);
    if (!live?.edit || !visible(info, user)) return reply(null, 403);
    if (!live.upload || (info.published && !live.publish) || (!info.shared && info.owner !== user && !live.publish))
      return reply(null, 403);
    const { where, partners, updates } = await mediaUses(tx, env, id, info);
    if (where.length) return reply({ error: "media-in-use", where, partners }, 409);
    for (const [key, value] of updates) {
      await tx.put(key, value);
      // The published version number stays, so open drafts and backups keep lining up.
      if (key === "site") await queueSync(tx, "site", value);
      else await queueSync(tx, "draft", key.slice("draft:".length));
    }
    if (partners.length) await logActivity(tx, user, "Removed partner logo", partners.join(", ") + " · " + id);
    await tx.delete(key);
    await tx.delete("media-bytes:" + id);
    // Kept so an administrator can still recover the file from backups.
    await tx.put("deleted-media:" + id, { ...info, deleted: Date.now(), deletedBy: user });
    await queueSync(tx, "media-delete", id);
    await logActivity(tx, user, "Deleted media", id + (info.slug ? " · " + info.slug : ""));
    return reply({ id, partners });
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
      let slug = params.get("slug");
      const destination = (await folders(tx)).find(item => item.id === folder);
      if (shared && !video && destination?.category === "events" && !slug) {
        const segment = destination.segment || folderSegment(destination.name, destination.id);
        const counter = "event-photo-counter:" + segment;
        let index = (await tx.get(counter)) || 0;
        do slug = "event/" + segment + "/pic" + ++index;
        while (await tx.get("media-url:" + slug));
        await tx.put(counter, index);
      }
      if (shared && slug) {
        const error = await setSlug(tx, id, info, slug);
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

const eventItems = data => data.layout?.pages.find(page => page.slug === "events")?.calendar?.items || [];
function folderSegment(name, id) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 56) || "event-" + id;
}

// The address of a category made in the library, and the start of its files' URLs.
function categorySegment(list, name, id) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40).replace(/^-|-$/g, "") || "category-" + id.slice(0, 8);
  const taken = ["events", "event", "board", "general", ...mediaShelves.map(([shelf]) => shelf)].map((segment) => ({ segment }));
  return uniqueSegment([...list, ...taken], isId(base) ? "category-" + id.slice(0, 8) : base);
}

function uniqueSegment(list, base) {
  let segment = base;
  for (let number = 2; list.some(folder => folder.segment === segment); number++)
    segment = base + "-" + number;
  return segment;
}

async function datedLibraryFolders(db) {
  const list = await backfillEventFolders(db);
  const site = await db.get("site");
  const dates = new Map(eventItems(site?.data || {}).filter(event => event.mediaFolder)
    .map(event => [event.mediaFolder, event.day]));
  return list.map(folder => dates.has(folder.id) ? { ...folder, day: dates.get(folder.id) } : folder);
}

async function backfillEventFolders(db) {
  const site = await db.get("site");
  if (!site || !hasMissingFolders(site.data)) return folders(db);
  return db.transaction(async tx => {
    const current = await tx.get("site");
    if (current && hasMissingFolders(current.data) && await ensureEventFolders(tx, current.data)) {
      // Folder IDs are internal metadata. Preserve the published revision and page content.
      await tx.put("site", current);
      await queueSync(tx, "site", current);
    }
    return folders(tx);
  });
}

const hasMissingFolders = data => eventItems(data).some(event => namedEvent(event) && !event.mediaFolder);
const legacyEventKey = event => JSON.stringify([event.day, event.start || "", event.title]);

export async function ensureEventFolders(tx, data, draft = false, restore = false) {
  const list = await folders(tx);
  const used = new Set();
  let changed = false;
  for (const event of eventItems(data)) {
    if (!event.mediaFolder) continue;
    if (restore && !list.some(folder => folder.id === event.mediaFolder)) {
      const deleted = await tx.get("deleted-folder:" + event.mediaFolder);
      if (deleted?.category === "events") {
        list.push(deleted);
        changed = true;
      }
    }
    if (used.has(event.mediaFolder) || !list.some(folder =>
      folder.id === event.mediaFolder && folder.category === "events")) return false;
    used.add(event.mediaFolder);
  }
  for (const event of eventItems(data)) {
    if (event.mediaFolder || !namedEvent(event) || (draft && !event.eventKey)) continue;
    const legacyKey = !event.eventKey ? legacyEventKey(event) : null;
    const previous = legacyKey && list.find(folder => folder.legacyKey === legacyKey && !used.has(folder.id));
    const id = event.eventKey || previous?.id || crypto.randomUUID();
    const existing = list.find(folder => folder.id === id);
    if (existing?.category === "events" && !used.has(id)) {
      event.mediaFolder = id;
      used.add(id);
      continue;
    }
    if (existing || used.has(id)) return false;
    used.add(id);
    const year = event.day.slice(0, 4);
    const name = (event.title[0].trim() || event.title[1].trim()).slice(0, 60);
    const base = folderSegment(year + name, id);
    const segment = uniqueSegment(list, base);
    list.push({ id, name, category: "events", segment, day: event.day, ...(legacyKey && { legacyKey }) });
    event.mediaFolder = id;
    changed = true;
  }
  if (changed) {
    await tx.put("library-folders", list);
    await queueSync(tx, "folders", null);
  }
  return true;
}

// How many pictures of the Board folder the About page shows.
const boardPhotoLimit = 80;

// The published site with the pictures that come straight from library folders.
export async function withEventMedia(db, site) {
  const data = structuredClone(site.data);
  const events = new Map(eventItems(data).filter(event => event.mediaFolder).map(event => [event.mediaFolder, event]));
  // The pictures in the Board folder hang on the About page's wall.
  const boardFolders = new Set((await folders(db)).filter(({ id, category }) => id === "board" || category === "board").map(({ id }) => id));
  const photos = new Map();
  let startAfter;
  for (;;) {
    const records = await db.list({ prefix: "media:", limit: 100, ...(startAfter && { startAfter }) });
    for (const [key, info] of records) {
      if (!(events.has(info.folder) || boardFolders.has(info.folder)) || !info.published || !info.type.startsWith("image/")) continue;
      if (!photos.has(info.folder)) photos.set(info.folder, []);
      photos.get(info.folder).push({ id: key.slice(6), info });
    }
    if (records.size < 100) break;
    startAfter = [...records.keys()].at(-1);
  }
  const orders = await mediaOrders(db);
  for (const [folder, event] of events) {
    const files = photos.get(folder);
    if (!files?.length && !event.folderOnly) continue;
    const { poster } = eventPictures(event);
    event.poster = poster || { image: "", alt: ["", ""], caption: ["", ""] };
    const gallery = (files || []).filter(({ id, info }) =>
      ![id, info.slug, ...(info.names || [])].filter(Boolean).some(name => poster?.image === "/media/" + name));
    // The gallery plays from the first file in the library's folder.
    const sort = mediaSorter(orders.get(folder));
    event.photos = gallery.sort((a, b) => sort({ id: a.id, created: a.info.created }, { id: b.id, created: b.info.created }))
      .map(({ id, info }) => ({ image: "/media/" + (info.slug || id), alt: ["", ""], caption: ["", ""] }));
  }
  data.boardPhotos = [...boardFolders].flatMap((folder) => {
    const sort = mediaSorter(orders.get(folder));
    return (photos.get(folder) || []).sort((a, b) => sort({ id: a.id, created: a.info.created }, { id: b.id, created: b.info.created }));
  }).slice(0, boardPhotoLimit).map(({ id, info }) => "/media/" + (info.slug || id));
  return { ...site, data };
}
