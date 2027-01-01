// What admins write for the website's chatbot, in Dashboard → Chatbot. Kept in D1. There is no public address for it:
// Ask UFCSA reads the entries that are on, and the ones for students only when the visitor is signed in.
import { checkSession, reply, sessionCredentials } from "./editor-auth.js";
import { logActivity } from "./editor-activity.js";
import { block } from "./partner-message.js";
import { botLimits as limits, botLink, botTopics } from "./public/member-fields.js";

export const prepareChatbot = (db) => db.prepare(`CREATE TABLE IF NOT EXISTS ufcsa_chatbot (id TEXT PRIMARY KEY, topic TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL,
  link TEXT NOT NULL, members INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 0, editor TEXT NOT NULL, updated INTEGER NOT NULL)`).run();

// The entries the chatbot may use. Before the first one is saved there is no table, which is the same as none.
export const chatbotNotes = (db) => db.prepare("SELECT title, body, link, members FROM ufcsa_chatbot WHERE active=1 ORDER BY topic, title, id").all()
  .then(({ results }) => results.map((note) => ({ ...note, members: Boolean(note.members) })), () => []);

const row = (item) => ({ ...item, members: Boolean(item.members), active: Boolean(item.active) });

export async function chatbotData(request, storage, db, initialize, now = Date.now()) {
  if (!["GET", "POST"].includes(request.method)) return reply(null, 405);
  const credentials = await sessionCredentials(request), access = credentials && await checkSession(storage, credentials);
  if (!access) return reply({ error: "unauthorized" }, 401);
  if (!access.edit) return reply({ error: "denied" }, 403);
  await initialize();
  const list = async () => (await db.prepare("SELECT * FROM ufcsa_chatbot ORDER BY updated DESC, id").all()).results.map(row);
  if (request.method === "GET") return reply({ items: await list() });

  const input = await request.json().catch(() => null);
  if (!input || typeof input !== "object") return reply({ error: "invalid" }, 400);
  const { action, id } = input;
  const saved = id === undefined ? null : typeof id === "string" && await db.prepare("SELECT * FROM ufcsa_chatbot WHERE id=?").bind(id).first();
  if (id !== undefined && !saved) return reply({ error: "missing" }, 404);
  // Visitors hear what is on, so changing it needs the right to publish.
  if (!access.publish && (saved?.active || input.active || action === "delete")) return reply({ error: "publish" }, 403);
  if (saved && input.updated !== saved.updated) return reply({ error: "stale" }, 409);

  if (action === "delete" && saved) {
    await db.prepare("DELETE FROM ufcsa_chatbot WHERE id=?").bind(id).run();
    await logActivity(storage, credentials.user, "Deleted chatbot data");
    return reply({ items: await list() });
  }
  if (action !== "save") return reply({ error: "invalid" }, 400);
  const title = block(input.title), body = block(input.body), link = block(input.link);
  const field = !botTopics[input.topic] ? "topic" : !title || title.length > limits.title ? "title"
    : !body || body.length > limits.body ? "body" : link && !botLink(link) ? "link" : null;
  if (field) return reply({ error: "invalid", field }, 400);
  // Everything that is on goes to Claude with each question, so there is a limit to it.
  const { entries, size } = await db.prepare("SELECT COUNT(*) AS entries, COALESCE(SUM(CASE WHEN active=1 THEN LENGTH(title)+LENGTH(body) ELSE 0 END),0) AS size FROM ufcsa_chatbot WHERE id<>?").bind(id || "").first();
  if (entries >= limits.entries || (input.active && size + title.length + body.length > limits.total)) return reply({ error: "full" }, 409);
  await db.prepare(`INSERT INTO ufcsa_chatbot (id,topic,title,body,link,members,active,editor,updated) VALUES (?,?,?,?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET topic=excluded.topic, title=excluded.title, body=excluded.body, link=excluded.link, members=excluded.members, active=excluded.active, editor=excluded.editor, updated=excluded.updated`)
    .bind(id || crypto.randomUUID(), input.topic, title, body, link, Number(Boolean(input.members)), Number(Boolean(input.active)), credentials.user, Math.max(now, (saved?.updated || 0) + 1)).run();
  await logActivity(storage, credentials.user, input.active ? "Updated what the chatbot knows" : "Saved chatbot data that is off");
  return reply({ items: await list() });
}
