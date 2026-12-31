import { Buffer } from "node:buffer";
import { forumSections } from "./public/forum-sections.js";
import { forumFiles, forumFilesDaily, forumImageLimit, forumImages, forumVideos, videoFits, videoInfo } from "./public/forum-fields.js";
import { checkSession, forumAlias, forumMember, initializeBylines, reply, sessionCredentials } from "./editor-auth.js";
import { logActivity } from "./editor-activity.js";
import { imageType } from "./editor-media.js";
import { improper } from "./forum-words.js";

const pageSize = 20;
const branchSize = 50;
// Replies shown under a comment before someone asks for the rest.
const branchPreview = 3;
const sectionValid = (key) => forumSections.some(([id]) => id === key);
const validId = (id) => Number.isSafeInteger(id) && id > 0;
const text = (s, max) => typeof s === "string" && s.length <= max && !s.includes("\0") && s.trim();
const fileId = (id) => typeof id === "string" && /^[a-f0-9]{32}$/.test(id);
const fileKey = (id) => "forum/" + id;
const invalid = () => reply({ error: "invalid" }, 400);
const missing = () => reply({ error: "missing" }, 404);

// D1 holds live discussions independently of CMS drafts and site restores. Pictures and videos are in
// the private bucket under forum/. In ufcsa_forum, `parent` is the thread. A reply to a comment also has
// `branch`, the comment it is shown under, and `target` when it answers another reply there.
export async function prepareForum(db, storage) {
  await initializeBylines(storage);
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS ufcsa_forum (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      parent INTEGER REFERENCES ufcsa_forum(id) ON DELETE CASCADE,
      section TEXT NOT NULL, author TEXT NOT NULL, created INTEGER NOT NULL,
      title TEXT NOT NULL, body TEXT NOT NULL
    )`),
    db.prepare("CREATE INDEX IF NOT EXISTS forum_sections ON ufcsa_forum(section, parent, id)"),
    db.prepare("CREATE INDEX IF NOT EXISTS forum_replies ON ufcsa_forum(parent, id)"),
  ]);
  const { results } = await db.prepare("SELECT name FROM pragma_table_info('ufcsa_forum')").all();
  const added = [["branch", "CASCADE"], ["target", "SET NULL"]].filter(([name]) => !results.some((column) => column.name === name));
  await db.batch([
    ...added.map(([name, rule]) => `ALTER TABLE ufcsa_forum ADD COLUMN ${name} INTEGER REFERENCES ufcsa_forum(id) ON DELETE ${rule}`),
    "CREATE INDEX IF NOT EXISTS forum_branches ON ufcsa_forum(branch, id)",
    "CREATE INDEX IF NOT EXISTS forum_targets ON ufcsa_forum(target)",
    `CREATE TABLE IF NOT EXISTS ufcsa_forum_hearts (post INTEGER NOT NULL REFERENCES ufcsa_forum(id) ON DELETE CASCADE,
      member TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (post, member))`,
    // A file has no place until its post is published. One that loses its post is cleared away.
    `CREATE TABLE IF NOT EXISTS ufcsa_forum_files (id TEXT PRIMARY KEY, post INTEGER REFERENCES ufcsa_forum(id) ON DELETE SET NULL,
      place INTEGER, author TEXT NOT NULL, created INTEGER NOT NULL, type TEXT NOT NULL, size INTEGER NOT NULL,
      width INTEGER NOT NULL, height INTEGER NOT NULL)`,
    "CREATE INDEX IF NOT EXISTS forum_files_post ON ufcsa_forum_files(post, place)",
    "CREATE INDEX IF NOT EXISTS forum_files_author ON ufcsa_forum_files(author, created)",
  ].map((sql) => db.prepare(sql)));
}

// Files whose post is gone, and uploads never posted within a day.
async function clearFiles({ DB, PRIVATE_STORAGE }) {
  try {
    const { results } = await DB.prepare("SELECT id FROM ufcsa_forum_files WHERE post IS NULL AND (place IS NOT NULL OR created<?) LIMIT 200")
      .bind(Date.now() - 864e5).all();
    if (!results.length) return;
    const ids = results.map((row) => row.id);
    await PRIVATE_STORAGE.delete(ids.map(fileKey));
    await DB.prepare("DELETE FROM ufcsa_forum_files WHERE post IS NULL AND id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ids)).run();
  } catch (error) {
    // They stay listed, so the next deletion or upload tries again.
    console.error("Forum files could not be cleared", error.message);
  }
}

// A picture or video in a post. Its address is random and only given to signed-in members.
export async function forumFile(request, env, id) {
  if (request.method !== "GET" && request.method !== "HEAD") return reply(null, 405);
  if (!fileId(id)) return reply(null, 404);
  const info = await env.PRIVATE_STORAGE.head(fileKey(id));
  if (!info) return reply(null, 404);
  const headers = {
    "Content-Type": info.httpMetadata?.contentType || "application/octet-stream", "Content-Length": String(info.size),
    "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex", "Accept-Ranges": "bytes",
  };
  const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("Range") || "");
  let options = {}, status = 200;
  if (match && (match[1] || match[2])) {
    const start = match[1] ? Number(match[1]) : Math.max(0, info.size - Number(match[2]));
    const end = match[1] && match[2] ? Math.min(info.size - 1, Number(match[2])) : info.size - 1;
    if (!Number.isSafeInteger(start) || start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + info.size } });
    options = { range: { offset: start, length: end - start + 1 } };
    status = 206;
    headers["Content-Range"] = `bytes ${start}-${end}/${info.size}`;
    headers["Content-Length"] = String(end - start + 1);
  }
  if (request.method === "HEAD") return new Response(null, { status, headers });
  const object = await env.PRIVATE_STORAGE.get(fileKey(id), options);
  return object ? new Response(object.body, { status, headers }) : reply(null, 404);
}

async function upload(request, env, member) {
  const { DB: db, PRIVATE_STORAGE: bucket } = env;
  const params = new URL(request.url).searchParams;
  const side = (name) => { const value = Number(params.get(name)); return Number.isInteger(value) && value > 0 && value <= 16384 ? value : 0; };
  let type = request.headers.get("content-type")?.split(";")[0].trim();
  const picture = forumImages.includes(type);
  if (!picture && !forumVideos.includes(type)) return reply({ error: "format" }, 415);
  const { count } = await db.prepare("SELECT COUNT(*) AS count FROM ufcsa_forum_files WHERE author=? AND created>?").bind(member.id, Date.now() - 864e5).first();
  if (count >= forumFilesDaily) return reply({ error: "daily" }, 429);
  const id = crypto.randomUUID().replaceAll("-", ""), key = fileKey(id);
  let size = Number(request.headers.get("content-length")), kept = false;
  try {
    if (picture) {
      const bytes = await request.arrayBuffer().catch(() => null);
      if (!bytes || bytes.byteLength > forumImageLimit) return reply({ error: "size" }, 413);
      if (imageType(new Uint8Array(bytes)) !== type) return reply({ error: "format" }, 415);
      size = bytes.byteLength;
      await bucket.put(key, bytes, { httpMetadata: { contentType: type } });
    } else {
      if (!request.body || !(size > 16)) return reply({ error: "format" }, 415);
      // iPhone clips are MOV files. Browsers play them when they are sent as MP4.
      if (type === "video/quicktime") type = "video/mp4";
      const stored = await bucket.put(key, request.body, { httpMetadata: { contentType: type } });
      size = stored.size;
      const info = await videoInfo(async (offset, length) =>
        new Uint8Array(await (await bucket.get(key, { range: { offset, length } })).arrayBuffer()), size).catch(() => null);
      if (info?.type !== type) return reply({ error: "format" }, 415);
      if (!(info.seconds > 0)) return reply({ error: "length" }, 400);
      if (!videoFits(info.seconds)) return reply({ error: "long" }, 400);
    }
    await db.prepare("INSERT INTO ufcsa_forum_files (id,author,created,type,size,width,height) VALUES (?,?,?,?,?,?,?)")
      .bind(id, member.id, Date.now(), type, size, side("w"), side("h")).run();
    kept = true;
  } finally {
    if (!kept) await bucket.delete(key);
  }
  await clearFiles(env);
  return reply({ id }, 201);
}

// The forum is anonymous. A writer has one nickname through a discussion, so people can follow who answers whom, and another in the
// next one. It is made from the whole random author ID, which never leaves the server, so nobody can work out who it is.
async function nickname(author, topic, zh) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`forum:${topic}:${author}`)));
  return (zh ? "匿名鳄鱼 " : "Anonymous Gator ") + [...hash.slice(0, 2)].map((byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
}

// Turns rows into what a reader may see: nicknames instead of author IDs, with files and hearts.
// The writer's class, such as "27 undergrad", is the one thing shown about them. `names` adds the Student Hub name, for those who manage members, so they can find the account to mute.
async function present(rows, { db, storage, names: named, me, zh }) {
  if (!rows.length) return [];
  const ids = JSON.stringify(rows.map((row) => row.id));
  const [files, hearts] = await db.batch([
    db.prepare("SELECT post, id, type, width, height FROM ufcsa_forum_files WHERE post IN (SELECT value FROM json_each(?)) ORDER BY post, place").bind(ids),
    db.prepare("SELECT post, COUNT(*) AS total, MAX(member=?) AS mine FROM ufcsa_forum_hearts WHERE post IN (SELECT value FROM json_each(?)) GROUP BY post").bind(me || "", ids),
  ]);
  const authors = [...new Set(rows.map((row) => row.author))].map((id) => "byline:" + id), names = new Map();
  for (let i = 0; i < authors.length; i += 128) for (const [key, lines] of await storage.get(authors.slice(i, i + 128))) names.set(key.slice(7), lines[+zh]);
  const liked = new Map(hearts.results.map((row) => [row.post, row]));
  return Promise.all(rows.map(async ({ id, parent, branch, section, created, title, body, replies = 0, author, answered }) => ({
    id, parent, branch, section, created, title, body, replies,
    author: await nickname(author, parent ?? id, zh), mine: me === author, classLabel: names.get(author)?.classLabel || "",
    ...(named && { member: names.get(author)?.author || forumAlias(author) }),
    ...(answered && { answers: await nickname(answered, parent ?? id, zh) }),
    hearts: liked.get(id)?.total || 0, hearted: Boolean(liked.get(id)?.mine),
    files: files.results.filter((file) => file.post === id).map(({ post, ...file }) => file),
  })));
}

// For the dashboard: the latest posts and comments of every board, and removing one.
async function moderate(request, storage, env, credentials, initialize, body) {
  const access = credentials && await checkSession(storage, credentials);
  if (!access) return reply(null, 401);
  if (!access.edit) return reply(null, 403);
  await initialize();
  if (!body) {
    const params = new URL(request.url).searchParams, before = Number(params.get("before") ?? Number.MAX_SAFE_INTEGER);
    if (!validId(before)) return invalid();
    const { results } = await env.DB.prepare("SELECT * FROM ufcsa_forum WHERE id<? ORDER BY id DESC LIMIT 21").bind(before).all();
    const items = await present(results.slice(0, 20), { db: env.DB, storage, names: access.students, me: "", zh: params.get("lang") === "zh" });
    return reply({ items, before: results.length > 20 ? items.at(-1).id : null });
  }
  if (!access.publish) return reply({ error: "publish" }, 403);
  if (!validId(body.id)) return invalid();
  const { meta } = await env.DB.prepare("DELETE FROM ufcsa_forum WHERE id=?").bind(body.id).run();
  if (!meta.changes) return missing();
  await clearFiles(env);
  await storage.transaction((tx) => logActivity(tx, credentials.user, "Removed from Student Hub", "Forum post"));
  return reply({ deleted: true });
}

export async function forum(request, storage, env, initialize) {
  const { DB: db } = env;
  const read = request.method === "GET";
  if (!read && request.method !== "POST") return reply(null, 405);
  const url = new URL(request.url), params = url.searchParams, uploading = url.pathname === "/api/forum-media";
  if (uploading && read) return reply(null, 405);
  const credentials = await sessionCredentials(request);
  const body = read || uploading ? null : await request.json().catch(() => null);
  if (read && params.get("view") === "moderate") return moderate(request, storage, env, credentials, initialize);
  if (body?.action === "moderate") return moderate(request, storage, env, credentials, initialize, body);
  const member = credentials?.portal === "student" && await forumMember(storage, credentials, !read);
  if (!member) return reply({ error: "login" }, 401);
  if (!member.ready) return reply({ error: "profile" }, 403);
  const zh = params.get("lang") === "zh";
  if (read) {
    const section = params.get("section");
    const thread = Number(params.get("thread")), branch = Number(params.get("branch"));
    const before = Number(params.get("before") ?? Number.MAX_SAFE_INTEGER), after = Number(params.get("after") ?? 0);
    if (!sectionValid(section) || !validId(before) || (params.has("thread") && !validId(thread)) ||
        (params.has("branch") && (!validId(branch) || !thread)) || !Number.isSafeInteger(after) || after < 0) return invalid();
    await initialize();
    const shown = (rows) => present(rows, { db, storage, me: member.id, zh });
    // Everything under one comment, oldest first.
    if (branch) {
      const { results } = await db.prepare(`SELECT p.*, t.author AS answered FROM ufcsa_forum p LEFT JOIN ufcsa_forum t ON t.id=p.target
        WHERE p.branch=? AND p.parent=? AND p.section=? AND p.id>? ORDER BY p.id LIMIT ?`).bind(branch, thread, section, after, branchSize + 1).all();
      const items = await shown(results.slice(0, branchSize));
      return reply({ items, after: results.length > branchSize ? items.at(-1).id : null });
    }
    let topic;
    if (thread) {
      topic = await db.prepare("SELECT * FROM ufcsa_forum WHERE id=? AND section=? AND parent IS NULL")
        .bind(thread, section).first();
      if (!topic) return missing();
    }
    const { results } = await db.prepare(`SELECT p.*,
      (SELECT COUNT(*) FROM ufcsa_forum r WHERE r.${thread ? "branch" : "parent"}=p.id) AS replies
      FROM ufcsa_forum p WHERE section=? AND parent IS ? AND branch IS NULL AND id<? ORDER BY id DESC LIMIT ?`)
      .bind(section, thread || null, before, pageSize + 1).all();
    const rows = results.slice(0, pageSize);
    const nested = thread && rows.some((row) => row.replies) ? (await db.prepare(`SELECT * FROM (
      SELECT p.*, t.author AS answered, ROW_NUMBER() OVER (PARTITION BY p.branch ORDER BY p.id) AS place
      FROM ufcsa_forum p LEFT JOIN ufcsa_forum t ON t.id=p.target WHERE p.branch IN (SELECT value FROM json_each(?))
      ) WHERE place<=? ORDER BY id`).bind(JSON.stringify(rows.map((row) => row.id)), branchPreview).all()).results : [];
    const all = await shown([...(topic ? [topic] : []), ...rows, ...nested]);
    const first = topic ? all.shift() : undefined, items = all.slice(0, rows.length), under = all.slice(rows.length);
    if (thread) for (const item of items) item.under = under.filter((entry) => entry.branch === item.id);
    return reply({ topic: first, items, before: results.length > pageSize ? items.at(-1).id : null });
  }
  if (!uploading && (!body || typeof body !== "object")) return invalid();
  if (!member.id) return reply({ error: "muted" }, 403);
  if (body?.action === "delete" && validId(body.id)) {
    await initialize();
    const result = await db.prepare("DELETE FROM ufcsa_forum WHERE id=? AND author=?")
      .bind(body.id, member.id).run();
    if (!result.meta.changes) return missing();
    await clearFiles(env);
    return reply({ deleted: true });
  }
  if (member.muted) return reply({ error: "muted" }, 403);
  if (uploading) {
    await initialize();
    return upload(request, env, member);
  }
  if (body.action === "heart") {
    if (!validId(body.id) || typeof body.on !== "boolean") return invalid();
    await initialize();
    const change = body.on
      ? db.prepare("INSERT OR IGNORE INTO ufcsa_forum_hearts (post,member,created) SELECT id,?,? FROM ufcsa_forum WHERE id=?").bind(member.id, Date.now(), body.id)
      : db.prepare("DELETE FROM ufcsa_forum_hearts WHERE member=? AND post=?").bind(member.id, body.id);
    const [, { results }] = await db.batch([change, db.prepare("SELECT (SELECT COUNT(*) FROM ufcsa_forum_hearts WHERE post=p.id) AS hearts FROM ufcsa_forum p WHERE id=?").bind(body.id)]);
    return results.length ? reply({ hearts: results[0].hearts, hearted: body.on }) : missing();
  }
  const { section, parent = null, to = null, files = [] } = body;
  if (!["post", "check"].includes(body.action) || !Array.isArray(files) || files.length > forumFiles || !files.every(fileId) || new Set(files).size !== files.length) return invalid();
  const title = parent === null ? text(body.title, 120) : "";
  // A picture can speak for itself, so only a post without files needs a message.
  const content = text(body.body, 3000) || (files.length && typeof body.body === "string" && !body.body.trim() ? "" : false);
  const checking = body.action === "check";
  if (!sectionValid(section) || (content === false && !(checking && body.body === "")) || (parent === null ? !title || to !== null : !validId(parent)) || (to !== null && !validId(to))) return invalid();
  const words = improper(title, content || "");
  if (words.length) return reply({ error: "language", words }, 422);
  if (checking) return reply({ ok: true });
  await initialize();
  let branch = null, target = null;
  if (to !== null) {
    const answered = await db.prepare("SELECT id, branch FROM ufcsa_forum WHERE id=? AND parent=? AND section=?").bind(to, parent, section).first();
    if (!answered) return missing();
    branch = answered.branch ?? answered.id;
    if (answered.branch) target = answered.id;
  }
  const list = JSON.stringify(files), unused = "id IN (SELECT value FROM json_each(?)) AND author=? AND post IS NULL AND place IS NULL";
  if (files.length) {
    const { results } = await db.prepare("SELECT type FROM ufcsa_forum_files WHERE " + unused).bind(list, member.id).all();
    if (results.length !== files.length || results.filter((file) => file.type.startsWith("video/")).length > 1) return reply({ error: "files" }, 400);
  }
  // Validate the thread and files, insert and attach in one step. Comments cannot cross threads or boards.
  const created = Date.now();
  try {
    const [{ results }] = await db.batch([
      db.prepare(`INSERT INTO ufcsa_forum (parent,section,author,created,title,body,branch,target)
        SELECT ?,?,?,?,?,?,?,? WHERE (? IS NULL OR EXISTS (
          SELECT 1 FROM ufcsa_forum WHERE id=? AND section=? AND parent IS NULL
        )) AND (SELECT COUNT(*) FROM ufcsa_forum_files WHERE ${unused})=? RETURNING id`)
        .bind(parent, section, member.id, created, title, content, branch, target, parent, parent, section, list, member.id, files.length),
      db.prepare(`UPDATE ufcsa_forum_files SET post=(SELECT MAX(id) FROM ufcsa_forum WHERE author=? AND created=?),
        place=(SELECT key FROM json_each(?) WHERE value=ufcsa_forum_files.id)
        WHERE ${unused} AND EXISTS (SELECT 1 FROM ufcsa_forum WHERE author=? AND created=?)`)
        .bind(member.id, created, list, list, member.id, member.id, created),
    ]);
    return results.length ? reply(results[0], 201) : missing();
  } catch (error) {
    // The comment being answered was deleted a moment ago.
    if (/FOREIGN KEY/i.test(error.message)) return missing();
    throw error;
  }
}
