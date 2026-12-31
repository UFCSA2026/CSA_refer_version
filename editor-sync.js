import { syncVideo } from "./editor-video.js";
import { Buffer } from "node:buffer";
import { eraseMember, seal } from "./privacy.js";
import { profileData } from "./public/member-fields.js";

// The CMS is authoritative. Always commit the work item in the same transaction
// as the edit. Only published documents are immutable snapshots. Everything
// private is read afresh, so delayed work cannot recreate a deleted profile.
const schema = [
  "CREATE TABLE IF NOT EXISTS ufcsa_library (entry TEXT PRIMARY KEY, data TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS ufcsa_media_urls (slug TEXT PRIMARY KEY, media_id TEXT NOT NULL, is_current INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS ufcsa_publications (id TEXT PRIMARY KEY, version INTEGER NOT NULL, content TEXT NOT NULL, backup_key TEXT NOT NULL, captured_at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS ufcsa_media (id TEXT PRIMARY KEY, storage TEXT NOT NULL, object_key TEXT NOT NULL, content_type TEXT NOT NULL, size_bytes INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS ufcsa_profiles (user_id TEXT PRIMARY KEY, email TEXT, membership TEXT, role TEXT, access_level TEXT, title TEXT, profile TEXT, disabled INTEGER, muted INTEGER, avatar_key TEXT, banner_key TEXT)",
  "CREATE TABLE IF NOT EXISTS ufcsa_drafts (user_id TEXT PRIMARY KEY, version INTEGER NOT NULL, content TEXT NOT NULL, saved_at INTEGER NOT NULL)",
];

export async function queueSync(tx, kind, value) {
  const now = Date.now();
  const id = now + "-" + crypto.randomUUID();
  await tx.put("sync:" + id, { kind, value, id, at: now });
  await tx.put("sync-state", "pending");
  const alarm = await tx.getAlarm();
  if (alarm === null || alarm > now + 1000) await tx.setAlarm(now + 500);
}

export async function initializeSync(tx, site) {
  if (await tx.get("sync-initialized")) return;
  await tx.put("sync-initialized", true);
  await queueSync(tx, "site", site);
  await queueSync(tx, "scan", { index: 0 });
}

async function scan(db, { index, after }) {
  const prefixes = ["media:", "account:", "member:", "owner:", "draft:"];
  const prefix = prefixes[index];
  const rows = await db.list({ prefix, limit: 4, ...(after ? { startAfter: after } : {}) });
  await db.transaction(async (tx) => {
    for (const key of rows.keys()) {
      const kind = index === 0 ? "media" : index === 4 ? "draft" : "profile";
      await queueSync(tx, kind, key.slice(prefix.length));
    }
    if (rows.size === 4) await queueSync(tx, "scan", { index, after: [...rows.keys()].at(-1) });
    else if (index + 1 < prefixes.length) await queueSync(tx, "scan", { index: index + 1 });
  });
}

async function syncURL(env, id, info) {
  if (!info?.slug) return;
  // Rebuild all aliases from the authoritative record, even if two renames
  // were queued before the first sync ran.
  const { slug, names = [slug] } = info;
  await env.DB.prepare(
    "INSERT OR REPLACE INTO ufcsa_media_urls (slug,media_id,is_current) SELECT value, ?, value = ? FROM json_each(?)",
  )
    .bind(id, slug, JSON.stringify(names))
    .run();
  if (info.published)
    await env.BACKUPS.put("urls/" + id + ".json", JSON.stringify({ id, slug, names }), {
      httpMetadata: { contentType: "application/json" },
    });
}

async function mirrorLibrary(env, entry, data) {
  const json = JSON.stringify(data);
  await env.DB.prepare("INSERT OR REPLACE INTO ufcsa_library (entry,data) VALUES (?,?)")
    .bind(entry, json)
    .run();
  await env.BACKUPS.put("library/" + entry + ".json", json, {
    httpMetadata: { contentType: "application/json" },
  });
}
async function media(db, env, id) {
  const info = await db.get("media:" + id);
  const bytes = await db.get("media-bytes:" + id);
  const video = info?.type.startsWith("video/");
  if (!info && (await db.get("deleted-media:" + id))) return;
  if (!info || (!video && !bytes)) throw Error("Media unavailable");
  if (info.folder) await mirrorLibrary(env, id, { folder: info.folder });
  await syncURL(env, id, info);
  const key = "media/" + id;
  const options = { httpMetadata: { contentType: info.type } };
  if (video) await syncVideo(env, key, info);
  else if (info.published) {
    await env.MEDIA.put(key, bytes, options);
    await env.BACKUPS.put(key, bytes, options);
    await env.PRIVATE_STORAGE.delete(key);
  } else {
    await env.PRIVATE_STORAGE.put(key, bytes, options);
  }
  await env.DB.prepare(
    "INSERT OR REPLACE INTO ufcsa_media (id,storage,object_key,content_type,size_bytes) VALUES (?,?,?,?,?)",
  )
    .bind(id, info.published ? "MEDIA" : "PRIVATE_STORAGE", key, info.type, info.size ?? bytes.byteLength)
    .run();
}

async function userId(email) {
  return Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(email))).toString("hex");
}

async function profile(db, env, user) {
  const id = await userId(user);
  const keys = ["owner:", "account:", "member:", "avatar:", "banner:"].map((prefix) => prefix + user);
  const values = await db.get(keys);
  const account = values.get(keys[0]) || values.get(keys[1]) || values.get(keys[2]);
  const paths = [];
  for (const field of ["avatar", "banner"]) {
    const image = account && values.get(field + ":" + user);
    const key = "profiles/" + id + "/" + field + ".jpg";
    if (image)
      await env.PRIVATE_STORAGE.put(key, Buffer.from(image.split(",")[1], "base64"), {
        httpMetadata: { contentType: "image/jpeg" },
      });
    else await env.PRIVATE_STORAGE.delete(key);
    paths.push(image ? key : null);
  }
  if (!account) return env.DB.prepare("DELETE FROM ufcsa_profiles WHERE user_id=?").bind(id).run();
  // Never serialize a complete authentication record into D1.
  await env.DB.prepare(
    "INSERT OR REPLACE INTO ufcsa_profiles (user_id,email,membership,role,access_level,title,profile,disabled,muted,avatar_key,banner_key) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
  )
    .bind(
      id,
      user === "president" ? null : await seal(db, user),
      account.membership || "student",
      account.role || "student",
      user === "president" ? "president" : account.level || null,
      account.title || "",
      await seal(db, JSON.stringify({
        ...profileData(account.profile || {}, false),
        forumSettings: account.forumSettings,
        memberTitle: account.memberTitle || "",
        department: account.department,
        position: account.position,
        pendingAdmin: !!account.pendingAdmin,
      })),
      Number(!!account.disabled),
      Number(!!account.muted),
      ...paths,
    )
    .run();
}

async function syncOne(db, env, { kind, value, id, at }) {
  if (kind === "management") {
    const settings = value;
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS ufcsa_management (revision INTEGER PRIMARY KEY, settings TEXT NOT NULL)").run();
    const json = JSON.stringify(settings);
    await env.DB.prepare("INSERT OR REPLACE INTO ufcsa_management VALUES (?,?)").bind(settings.revision, json).run();
    return env.BACKUPS.put("management/v" + settings.revision + ".json", json, {
      httpMetadata: { contentType: "application/json" },
    });
  }
  if (kind === "folders") return mirrorLibrary(env, "folders", await db.get("library-folders"));
  if (kind === "media-order")
    return mirrorLibrary(env, "order-" + (value || "unfiled"), (await db.get("media-order:" + value)) || []);
  if (kind === "placement") {
    const info = await db.get("media:" + value);
    return info && mirrorLibrary(env, value, { folder: info.folder });
  }
  if (kind === "media-delete") {
    // The public and private copies go; the backup copy stays for recovery.
    const key = "media/" + value;
    await Promise.all([env.MEDIA.delete(key), env.PRIVATE_STORAGE.delete(key)]);
    return env.DB.batch([
      env.DB.prepare("DELETE FROM ufcsa_media WHERE id=?").bind(value),
      env.DB.prepare("DELETE FROM ufcsa_library WHERE entry=?").bind(value),
    ]);
  }
  if (kind === "scan") return scan(db, value);
  if (kind === "url") return syncURL(env, value, await db.get("media:" + value));
  if (kind === "media") return media(db, env, value);
  if (kind === "erase") return eraseMember(env, value);
  if (kind === "profile") return profile(db, env, value);
  if (kind === "draft") {
    const draft = await db.get("draft:" + value);
    const uid = await userId(value);
    if (!draft) return env.DB.prepare("DELETE FROM ufcsa_drafts WHERE user_id=?").bind(uid).run();
    return env.DB.prepare(
      "INSERT OR REPLACE INTO ufcsa_drafts (user_id,version,content,saved_at) VALUES (?,?,?,?)",
    )
      .bind(uid, draft.version, JSON.stringify(draft.data), draft.saved)
      .run();
  }
  if (kind !== "site") throw Error("Unknown job");
  const key = "site/v" + value.version + "-" + id + ".json";
  await env.BACKUPS.put(key, JSON.stringify(value), { httpMetadata: { contentType: "application/json" } });
  await env.DB.prepare(
    "INSERT OR REPLACE INTO ufcsa_publications (id,version,content,backup_key,captured_at) VALUES (?,?,?,?,?)",
  )
    .bind(id, value.version, JSON.stringify(value.data), key, at)
    .run();
}

// One alarm also drives the original version archive. Never postpone its work.
export async function runSync(db, env) {
  const jobs = await db.list({ prefix: "sync:", limit: 3 });
  if (!jobs.size) return;
  if (!(await db.get("sync-schema-v3"))) {
    await env.DB.batch(schema.map((sql) => env.DB.prepare(sql)));
    await Promise.all([env.MEDIA, env.PRIVATE_STORAGE, env.BACKUPS].map((b) => b.head("ufcsa/health")));
    await db.put("sync-schema-v3", true);
  }
  for (const [key, job] of jobs) {
    if (job.retryAt > Date.now()) break;
    try {
      await syncOne(db, env, job);
      await db.delete(key);
    } catch (error) {
      const retryAt = Date.now() + 60000;
      await db.transaction(async (tx) => {
        await tx.put("sync:" + retryAt + "-" + job.id, { ...job, retryAt });
        await tx.delete(key);
        await tx.put("sync-error", { kind: job.kind, at: Date.now() });
      });
      console.error("Storage sync retry", job.kind, error.name);
    }
  }
  await db.transaction(async (tx) => {
    const next = (await tx.list({ prefix: "sync:", limit: 1 })).values().next().value;
    if (next) {
      const time = Math.max(Date.now() + 500, next.retryAt || 0);
      const alarm = await tx.getAlarm();
      if (!alarm || alarm > time) await tx.setAlarm(time);
    } else {
      await tx.delete("sync-error");
      await tx.put({
        "sync-state": "complete",
        "sync-complete": Date.now(),
        "synced-version": (await tx.get("site"))?.version ?? 0,
      });
    }
  });
}

export async function syncStatus(db, env) {
  const error = await db.get("sync-error");
  const last = await db.get("sync-complete");
  const state = await db.get("sync-state");
  const tables = ["publications", "media", "profiles", "drafts"];
  const counts = await env.DB.batch(
    tables.map((table) => env.DB.prepare("SELECT count(*) AS total FROM ufcsa_" + table)),
  );
  return {
    state: error ? "retrying" : state || "pending",
    last,
    counts: Object.fromEntries(tables.map((name, i) => [name, counts[i].results[0].total])),
  };
}
