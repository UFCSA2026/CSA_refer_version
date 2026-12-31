// Questions new students send from the first-week guide. Editors answer them in the dashboard, and the answered
// ones they publish join the guide's FAQ. Kept in D1, apart from the draft.
import { checkSession, reply, sessionCredentials, validEmail } from "./editor-auth.js";
import { logActivity } from "./editor-activity.js";
import { improper } from "./forum-words.js";
import { block, sender, withinLimit } from "./partner-message.js";
import { seal, sealColumn, unseal } from "./privacy.js";
import { questionLimits as limits } from "./public/layout.js";

const day = 864e5;
export async function prepareQuestions(db, storage, now = Date.now()) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS ufcsa_questions (id TEXT PRIMARY KEY, lang TEXT NOT NULL, asked TEXT NOT NULL, email TEXT NOT NULL,
  question TEXT NOT NULL, answer TEXT NOT NULL, published INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, answered INTEGER, emailed INTEGER)`).run();
  // Addresses don't stay around: they go 30 days after the answer was emailed, and after a year in any case.
  await db.prepare("UPDATE ufcsa_questions SET email='' WHERE email<>'' AND (emailed<? OR created<?)").bind(now - 30 * day, now - 365 * day).run();
  await sealColumn(db, storage, "ufcsa_questions", "email");
}

const pair = (value, max) => {
  const texts = Array.isArray(value) && value.length === 2 ? value.map(block) : null;
  return texts?.every((text) => text.length <= max) ? texts : null;
};
const row = async (storage, { question, answer, published, email, ...rest }) => ({ ...rest, email: await unseal(storage, email), question: JSON.parse(question), answer: JSON.parse(answer), published: Boolean(published) });

export async function questions(request, storage, env, site, initialize, now = Date.now()) {
  const db = env.DB;
  if (request.method === "GET") {
    await initialize();
    if (!new URL(request.url).searchParams.has("all")) {
      const { results } = await db.prepare("SELECT id, question, answer FROM ufcsa_questions WHERE published=1 ORDER BY answered LIMIT 100").all();
      return reply({ items: results.map((item) => ({ id: item.id, title: JSON.parse(item.question), body: JSON.parse(item.answer) })) });
    }
    const credentials = await sessionCredentials(request), access = credentials && await checkSession(storage, credentials);
    if (!access) return reply({ error: "unauthorized" }, 401);
    if (!access.edit) return reply({ error: "denied" }, 403);
    const { results } = await db.prepare("SELECT * FROM ufcsa_questions ORDER BY answered IS NOT NULL, created DESC LIMIT 500").all();
    return reply({ items: await Promise.all(results.map((item) => row(storage, item))) });
  }
  if (request.method !== "POST") return reply(null, 405);
  const input = await request.json().catch(() => null);
  if (!input || typeof input !== "object") return reply({ error: "invalid" }, 400);
  return input.action ? manage(input) : ask(input);

  async function ask({ question, email = "", lang, website }) {
    // People never see this field. Answer as usual so scripts learn nothing.
    if (website) return reply({ sent: true });
    const asked = block(question), to = typeof email === "string" ? email.trim().toLowerCase() : "?";
    if (asked.length < limits.shortest || asked.length > limits.question) return reply({ error: "invalid", field: "question" }, 400);
    if (to && !validEmail(to)) return reply({ error: "invalid", field: "email" }, 400);
    const words = improper(asked);
    if (words.length) return reply({ error: "language", field: "question", words }, 422);
    if (!await withinLimit(request, storage, "question", now)) return reply({ error: "limit" }, 429);
    await initialize();
    const zh = lang === "zh";
    await db.prepare("INSERT INTO ufcsa_questions (id,lang,asked,email,question,answer,created) VALUES (?,?,?,?,?,?,?)")
      .bind(crypto.randomUUID(), zh ? "zh" : "en", asked, await seal(storage, to), JSON.stringify(zh ? ["", asked] : [asked, ""]), JSON.stringify(["", ""]), now).run();
    return reply({ sent: true });
  }

  async function manage({ action, id, question, answer, publish, email }) {
    const credentials = await sessionCredentials(request), access = credentials && await checkSession(storage, credentials);
    if (!access) return reply({ error: "unauthorized" }, 401);
    if (!access.edit) return reply({ error: "denied" }, 403);
    await initialize();
    const saved = typeof id === "string" && await db.prepare("SELECT * FROM ufcsa_questions WHERE id=?").bind(id).first();
    if (!saved) return reply({ error: "missing" }, 404);
    // Visitors see a published answer, and a sent one can't be taken back, so both need the right to publish.
    if (!access.publish && (saved.published || publish || email || action === "delete")) return reply({ error: "publish" }, 403);
    if (action === "delete") {
      await db.prepare("DELETE FROM ufcsa_questions WHERE id=?").bind(id).run();
      await logActivity(storage, credentials.user, "Deleted a student question");
      return reply({ deleted: true });
    }
    if (action !== "save") return reply({ error: "invalid" }, 400);
    const title = pair(question, limits.question), body = pair(answer, limits.answer);
    if (!title || !body) return reply({ error: "invalid", field: title ? "answer0" : "question0" }, 400);
    if (publish) for (const [name, texts] of [["question", title], ["answer", body]]) {
      const empty = texts.findIndex((text) => !text);
      if (empty >= 0) return reply({ error: "both", field: name + empty }, 400);
    }
    const reached = email && saved.email, own = Number(saved.lang === "zh"), text = body[own] || body[1 - own];
    if (reached && !text) return reply({ error: "both", field: "answer" + own }, 400);
    await db.prepare("UPDATE ufcsa_questions SET question=?, answer=?, published=?, answered=? WHERE id=?")
      .bind(JSON.stringify(title), JSON.stringify(body), Number(Boolean(publish)), body.some(Boolean) ? saved.answered || now : null, id).run();
    if (publish || saved.published) await logActivity(storage, credentials.user, publish ? "Published an answer in the first-week guide" : "Took an answer off the first-week guide");
    if (reached) {
      try {
        await env.ACCOUNT_EMAIL.send({
          from: sender, to: await unseal(storage, saved.email), replyTo: site.email,
          subject: own ? "佛大学联回复了你的提问" : "UFCSA answered your question",
          text: own ? `你问：\n${saved.asked}\n\n我们的回复：\n${text}\n\n—\n佛罗里达大学中国学生会（UFCSA）\n如果还有疑问，直接回复这封邮件即可。`
            : `You asked:\n${saved.asked}\n\nOur answer:\n${text}\n\n—\nUF Chinese Student Association (UFCSA)\nReply to this email if you have another question.`,
        });
        await db.prepare("UPDATE ufcsa_questions SET emailed=? WHERE id=?").bind(now, id).run();
      } catch {
        console.error("UFCSA answer delivery failed.");
        return reply({ error: "delivery" }, 502);
      }
    }
    return reply({ item: await row(storage, await db.prepare("SELECT * FROM ufcsa_questions WHERE id=?").bind(id).first()) });
  }
}
