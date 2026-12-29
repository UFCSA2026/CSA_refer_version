import { calendarDefaults } from "./public/event-calendar.js";
import { forumMember, reply, sessionCredentials } from "./editor-auth.js";

// Votes on the Events page's dream events: one per member and idea, up or down.
export const prepareDreams = (db) => db.prepare(`CREATE TABLE IF NOT EXISTS ufcsa_dream_votes (dream TEXT NOT NULL, member TEXT NOT NULL,
  vote INTEGER NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (dream, member))`).run();

export async function dreams(request, storage, db, site, initialize) {
  const read = request.method === "GET";
  if (!read && request.method !== "POST") return reply(null, 405);
  const calendar = site.layout?.pages.find((page) => page.slug === "events")?.calendar;
  const listed = new Set((calendar?.dreams ?? calendarDefaults.dreams).map(({ key }) => key));
  const credentials = await sessionCredentials(request);
  const member = credentials?.portal === "student" ? await forumMember(storage, credentials, !read) : null;
  if (read) {
    await initialize();
    const [counts, own] = await db.batch([
      db.prepare("SELECT dream, SUM(vote>0) AS up, SUM(vote<0) AS down FROM ufcsa_dream_votes GROUP BY dream"),
      db.prepare("SELECT dream, vote FROM ufcsa_dream_votes WHERE member=?").bind(member?.id || ""),
    ]);
    const shown = ({ results }, value) => Object.fromEntries(results.filter((row) => listed.has(row.dream)).map((row) => [row.dream, value(row)]));
    return reply({ votes: shown(counts, ({ up, down }) => [up, down]), mine: shown(own, ({ vote }) => vote) });
  }
  if (!member) return reply({ error: "login" }, 401);
  if (!member.ready) return reply({ error: "profile" }, 403);
  if (!member.id) return reply({ error: "muted" }, 403);
  const { dream, vote } = await request.json().catch(() => null) || {};
  if (![1, 0, -1].includes(vote)) return reply({ error: "invalid", field: "vote" }, 400);
  if (typeof dream !== "string" || !listed.has(dream)) return reply({ error: "missing" }, 404);
  await initialize();
  const [, { results: [row] }] = await db.batch([
    vote ? db.prepare("INSERT INTO ufcsa_dream_votes (dream,member,vote,created) VALUES (?,?,?,?) ON CONFLICT(dream,member) DO UPDATE SET vote=excluded.vote, created=excluded.created").bind(dream, member.id, vote, Date.now())
      : db.prepare("DELETE FROM ufcsa_dream_votes WHERE dream=? AND member=?").bind(dream, member.id),
    db.prepare("SELECT COALESCE(SUM(vote>0),0) AS up, COALESCE(SUM(vote<0),0) AS down FROM ufcsa_dream_votes WHERE dream=?").bind(dream),
  ]);
  return reply({ votes: [row.up, row.down], mine: vote });
}
