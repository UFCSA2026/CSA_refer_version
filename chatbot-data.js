// What Web Managers write for the website's chatbot, in Dashboard → Chatbot: one text, kept in D1. It has no public
// address, but Ask UFCSA may tell any visitor what it says.
import { checkSession, reply, sessionCredentials } from "./editor-auth.js";
import { logActivity } from "./editor-activity.js";
import { botLimit } from "./public/member-fields.js";

export const prepareChatbot = (db) => db.prepare("CREATE TABLE IF NOT EXISTS ufcsa_chatbot_text (id INTEGER PRIMARY KEY CHECK (id=1), body TEXT NOT NULL, editor TEXT NOT NULL, updated INTEGER NOT NULL)").run();

// It used to be a list of entries. Until the text is saved for the first time, the public ones that were on stand in for it.
async function saved(db) {
  const text = await db.prepare("SELECT body, editor, updated FROM ufcsa_chatbot_text WHERE id=1").first().catch(() => null);
  if (text) return text;
  const old = await db.prepare("SELECT title, body, link FROM ufcsa_chatbot WHERE active=1 AND members=0 ORDER BY topic, title, id").all().catch(() => null);
  return { body: (old?.results || []).map((entry) => [entry.title, entry.body, entry.link].filter(Boolean).join("\n")).join("\n\n"), editor: "", updated: 0 };
}
export const chatbotText = async (db) => (await saved(db)).body;

export async function chatbotData(request, storage, db, initialize, now = Date.now()) {
  if (!["GET", "POST"].includes(request.method)) return reply(null, 405);
  const credentials = await sessionCredentials(request), access = credentials && await checkSession(storage, credentials);
  if (!access) return reply({ error: "unauthorized" }, 401);
  // Web Managers and the President, like the accounts they manage.
  if (!access.students || (request.method === "POST" && !access.publish)) return reply({ error: "denied" }, 403);
  await initialize();
  if (request.method === "GET") return reply(await saved(db));

  const input = await request.json().catch(() => null), body = typeof input?.body === "string" ? input.body.replace(/\r\n?/g, "\n").trim() : null;
  if (body === null || body.length > botLimit || body.includes("\0")) return reply({ error: "invalid", field: "body" }, 400);
  const { updated } = await saved(db);
  if (input.updated !== updated) return reply({ error: "stale" }, 409);
  const { meta } = await db.prepare(`INSERT INTO ufcsa_chatbot_text (id,body,editor,updated) VALUES (1,?,?,?)
    ON CONFLICT(id) DO UPDATE SET body=excluded.body, editor=excluded.editor, updated=excluded.updated WHERE updated=?`).bind(body, credentials.user, Math.max(now, updated + 1), updated).run();
  if (!meta.changes) return reply({ error: "stale" }, 409);
  await logActivity(storage, credentials.user, "Updated what the chatbot knows");
  return reply(await saved(db));
}
