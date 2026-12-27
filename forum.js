import { forumSections } from "./public/forum-sections.js";
import { forumAlias, forumMember, initializeBylines, reply, sessionCredentials } from "./editor-auth.js";

const pageSize = 20;
const sectionValid = (key) => forumSections.some(([id]) => id === key);
const validId = (id) => Number.isSafeInteger(id) && id > 0;
const text = (s, max) => typeof s === "string" && s.length <= max && !s.includes("\0") && s.trim();

// D1 holds live discussions independently of CMS drafts and site restores.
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
}

export async function forum(request, storage, db, initialize) {
  const read = request.method === "GET";
  if (!read && request.method !== "POST") return reply(null, 405);
  const credentials = await sessionCredentials(request);
  const member = credentials?.portal === "student" && await forumMember(storage, credentials, !read);
  if (!member) return reply({ error: "login" }, 401);
  if (!member.ready) return reply({ error: "profile" }, 403);
  const invalid = () => reply({ error: "invalid" }, 400);
  const missing = () => reply({ error: "missing" }, 404);
  if (read) {
    const params = new URL(request.url).searchParams;
    const section = params.get("section");
    const thread = Number(params.get("thread"));
    const before = Number(params.get("before") ?? Number.MAX_SAFE_INTEGER);
    if (!sectionValid(section) || !validId(before) || (params.has("thread") && !validId(thread))) return invalid();
    await initialize();
    let topic;
    if (thread) {
      topic = await db.prepare("SELECT * FROM ufcsa_forum WHERE id=? AND section=? AND parent IS NULL")
        .bind(thread, section).first();
      if (!topic) return missing();
    }
    const { results } = await db.prepare(`SELECT p.*,
      (SELECT COUNT(*) FROM ufcsa_forum r WHERE r.parent=p.id) AS replies
      FROM ufcsa_forum p WHERE section=? AND parent IS ? AND id<? ORDER BY id DESC LIMIT ?`)
      .bind(section, thread || null, before, pageSize + 1).all();
    const rows = results.slice(0, pageSize);
    const keys = new Set(rows.map((row) => "byline:" + row.author));
    if (topic) keys.add("byline:" + topic.author);
    const bylines = keys.size ? await storage.get([...keys]) : new Map();
    const language = params.get("lang") === "zh" ? 1 : 0;
    function visible({ author, id, parent, section, created, title, body, replies }) {
      const line = bylines.get("byline:" + author)?.[language];
      return { id, parent, section, created, title, body, replies,
        author: line?.author || forumAlias(author), classLabel: line?.classLabel || "",
        mine: member?.id === author };
    }
    const items = rows.map(visible);
    return reply({ topic: topic && visible(topic), items,
      before: results.length > pageSize ? items.at(-1).id : null });
  }
  const body = await request.json().catch(() => null);
  if (!body) return invalid();
  if (!member.id) return reply({ error: "muted" }, 403);
  if (body.action === "delete" && validId(body.id)) {
    await initialize();
    const result = await db.prepare("DELETE FROM ufcsa_forum WHERE id=? AND author=?")
      .bind(body.id, member.id).run();
    return result.meta.changes ? reply({ deleted: true }) : missing();
  }
  if (member.muted) return reply({ error: "muted" }, 403);
  const { section, parent = null } = body;
  const title = parent === null ? text(body.title, 120) : "";
  const content = text(body.body, 3000);
  if (body.action !== "post" || !sectionValid(section) || !content ||
      (parent === null ? !title : !validId(parent))) return invalid();
  await initialize();
  // Validate the parent and insert atomically. Replies cannot nest or cross sections.
  const result = await db.prepare(`INSERT INTO ufcsa_forum (parent,section,author,created,title,body)
    SELECT ?,?,?,?,?,? WHERE ? IS NULL OR EXISTS (
      SELECT 1 FROM ufcsa_forum WHERE id=? AND section=? AND parent IS NULL
    ) RETURNING id`).bind(parent, section, member.id, Date.now(), title, content, parent, parent, section).first();
  return result ? reply(result, 201) : missing();
}
