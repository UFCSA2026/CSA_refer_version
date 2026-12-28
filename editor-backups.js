import { dropDeletedPartnerLogos, ensureEventFolders } from "./editor-media.js";
import { initializeSync, queueSync } from "./editor-sync.js";
import { logActivity, sectionsChanged } from "./editor-activity.js";
import { reply, checkSession } from "./editor-auth.js";
import { valid } from "./public/schema.js";
import { mediaReferences } from "./public/layout.js";

export const validSnapshotId = (id) => typeof id === "string" && /^\d{13}-[0-9a-f-]{36}$/.test(id);

// The activity and archive keys both start with a timestamp and UUID.
// Fetch enough from each store for a single chronological page.
const pageSize = 80;
export async function historyPage(db, prefix, before) {
  const items = await db.list({
    prefix,
    reverse: true,
    limit: pageSize + 1,
    ...(before ? { end: prefix + before } : {}),
  });
  const labels =
    prefix === "index:" && items.size
      ? await db.get([...items.values()].map((item) => "named:" + item.id))
      : null;
  return [...items].map(([key, item]) => ({
    ...(labels?.get("named:" + item.id) ?? item),
    cursor: key.slice(prefix.length),
  }));
}

// Commit the work item with the publication. A retry after a crash uses the same ID.
export async function enqueue(tx, site) {
  const id = Date.now() + "-" + crypto.randomUUID();
  await tx.put("pending:" + id, { ...site, saved: Date.now() });
  if ((await tx.getAlarm()) === null) await tx.setAlarm(Date.now() + 250);
}

// Makes data the live site, as the next version, and records it in the history.
export async function commitSite(tx, previous, data, actor, notes = []) {
  if (!(await tx.get("archive-started"))) {
    await enqueue(tx, previous);
    await tx.put("archive-started", true);
  }
  const site = { version: previous.version + 1, data };
  await initializeSync(tx, previous);
  await queueSync(tx, "site", site);
  await tx.put("site", site);
  const changes = [...notes, ...sectionsChanged(previous.data, data)];
  await enqueue(tx, { ...site, actor, changes });
  await logActivity(tx, actor, "Published v" + site.version, changes.join(", ") || "No changes");
  return site;
}

export async function copyPending(db, archive) {
  const pending = await db.list({ prefix: "pending:", reverse: true, limit: 1 });
  for (const [key, site] of pending) {
    const ids = [...mediaReferences(site.data)];
    // Copy in small batches to bound memory and RPC calls per alarm.
    const offset = site.offset || 0;
    const batch = ids.slice(offset, offset + 8);
    for (const id of await archive.missingPhotos(batch)) {
      const info = await db.get("media:" + id);
      const bytes = await db.get("media-bytes:" + id);
      if (!info && (await db.get("deleted-media:" + id))) continue; // Removed from the media library on purpose.
      if (!info?.published || !bytes) throw Error("Missing published photo");
      await archive.storePhoto(id, info.type, bytes);
    }
    if (offset + batch.length < ids.length) {
      await db.put(key, { ...site, offset: offset + batch.length });
    } else {
      await archive.storeVersion(
        key.slice(8),
        site.version,
        site.saved,
        site.data,
        site.actor ?? null,
        site.changes ?? [],
      );
      await db.transaction(async (tx) => {
        const latest = await tx.get("archived-version");
        if (latest === undefined || site.version > latest) await tx.put("archived-version", site.version);
        await tx.delete(key);
      });
    }
  }
  if ((await db.list({ prefix: "pending:", limit: 1 })).size) await db.setAlarm(Date.now() + 250);
}

export async function backups(request, db, archive, credentials) {
  const access = await checkSession(db, credentials);
  if (!access?.edit) return reply(null, 403);
  const url = new URL(request.url);
  const key = "draft:" + credentials.user;
  if (url.pathname === "/api/draft") {
    if (request.method === "GET") return reply((await db.get(key)) || null);
    if (request.method !== "PUT") return reply(null, 405);
    const body = await request.json().catch(() => null);
    if (!valid(body?.data)) return reply(null, 400);
    return db.transaction(async (tx) => {
      if (!(await checkSession(tx, credentials))?.edit) return reply(null, 403);
      const live = (await tx.get("site"))?.version ?? 0;
      const current = await tx.get(key);
      if (live !== body.version || (current?.revision ?? null) !== body.revision) return reply(null, 409);
      if (!(await ensureEventFolders(tx, body.data, true))) return reply({ error: "event-folder" }, 400);
      await dropDeletedPartnerLogos(tx, body.data);
      await queueSync(tx, "draft", credentials.user);
      const revision = crypto.randomUUID();
      await tx.put(key, { version: live, data: body.data, revision, saved: Date.now() });
      const changes = sectionsChanged(current?.data ?? (await tx.get("site"))?.data, body.data);
      if (changes.length) await logActivity(tx, credentials.user, "Saved draft", changes.join(", "));
      return reply({ revision });
    });
  }
  if (!access.admins) return reply(null, 403);
  if (request.method === "POST" && url.pathname === "/api/backups") {
    const body = await request.json().catch(() => null);
    if (
      typeof body?.id !== "string" ||
      !/^\d{13}-[0-9a-f-]{36}$/.test(body.id) ||
      typeof body.label !== "string" ||
      body.label.length > 80
    )
      return reply(null, 400);
    const label = body.label.trim();
    if (!(await archive.nameVersion(body.id, label))) return reply(null, 404);
    await logActivity(
      db,
      credentials.user,
      label ? "Named checkpoint" : "Removed checkpoint name",
      body.id + " · " + label,
    );
    return reply(true);
  }
  if (request.method !== "GET") return reply(null, 405);
  if (url.pathname === "/api/activity") {
    const rows = await db.list({ prefix: "activity:", reverse: true, limit: 200 });
    return reply([...rows.values()]);
  }
  if (url.searchParams.has("timeline")) {
    const before = url.searchParams.get("before");
    if (before && !validSnapshotId(before)) return reply(null, 400);
    const [versions, events, pending, live] = await Promise.all([
      archive.versionPage(before),
      historyPage(db, "activity:", before),
      db.list({ prefix: "pending:", limit: 1 }),
      db.get("site"),
    ]);
    const sorted = versions.concat(events).sort((a, b) => b.cursor.localeCompare(a.cursor));
    return reply({
      entries: sorted.slice(0, pageSize),
      before: sorted.length > pageSize ? sorted[pageSize - 1].cursor : null,
      pending: !!pending.size,
      version: live?.version ?? 0,
    });
  }
  const id = url.searchParams.get("id");
  if (!id)
    return reply({
      versions: await archive.versions(),
      pending: !!(await db.list({ prefix: "pending:", limit: 1 })).size,
    });
  if (!/^\d{13}-[0-9a-f-]{36}$/.test(id)) return reply(null, 400);
  const data = await archive.versionData(id);
  if (!data) return reply(null, 404);
  const photo = url.searchParams.get("photo");
  if (!photo) return reply(data);
  if (!mediaReferences(data).has(photo)) return reply(null, 404);
  const image = await archive.photo(photo);
  if (!image) return reply(null, 404);
  return new Response(image.bytes, { headers: { "Content-Type": image.type, "Cache-Control": "no-store" } });
}
