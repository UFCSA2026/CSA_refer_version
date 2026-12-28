import { boards, catchLimit, cuisines, heartsEachMonth, itemKinds, itemLimits, postLimits, questionTypes, resultPolicies } from "./public/hub-fields.js";
import { ufLocalMinute, validDay, validTime } from "./public/event-calendar.js";
import { mediaId } from "./public/layout.js";
import { checkSession, forumAlias, forumMember, initializeBylines, reply, sessionCredentials } from "./editor-auth.js";
import { logActivity } from "./editor-activity.js";
import { queueSync } from "./editor-sync.js";
import { riddle } from "./hub-riddles.js";

// The Student Hub: member boards, restaurant votes and games, and what the board runs there
// (announcements, raffles, votes, surveys, stamps). Like the forum it lives in D1, apart from site drafts.
export async function prepareHub(db, storage) {
  await initializeBylines(storage);
  await db.batch([
    `CREATE TABLE IF NOT EXISTS ufcsa_hub_posts (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, category TEXT NOT NULL,
      author TEXT NOT NULL, created INTEGER NOT NULL, expires TEXT NOT NULL, closed INTEGER NOT NULL DEFAULT 0,
      title TEXT NOT NULL, body TEXT NOT NULL, contact TEXT NOT NULL, seats INTEGER NOT NULL, data TEXT NOT NULL)`,
    "CREATE INDEX IF NOT EXISTS hub_board ON ufcsa_hub_posts(kind, id)",
    `CREATE TABLE IF NOT EXISTS ufcsa_hub_joins (post INTEGER NOT NULL REFERENCES ufcsa_hub_posts(id) ON DELETE CASCADE,
      member TEXT NOT NULL, created INTEGER NOT NULL, note TEXT NOT NULL, PRIMARY KEY (post, member))`,
    `CREATE TABLE IF NOT EXISTS ufcsa_hub_items (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, status TEXT NOT NULL,
      pinned INTEGER NOT NULL DEFAULT 0, opens TEXT NOT NULL DEFAULT '', closes TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL,
      updated INTEGER NOT NULL, author TEXT NOT NULL, code TEXT UNIQUE, data TEXT NOT NULL, winners TEXT NOT NULL DEFAULT '[]')`,
    `CREATE TABLE IF NOT EXISTS ufcsa_hub_entries (item INTEGER NOT NULL REFERENCES ufcsa_hub_items(id) ON DELETE CASCADE,
      member TEXT NOT NULL, created INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (item, member))`,
    `CREATE TABLE IF NOT EXISTS ufcsa_hub_eats (id INTEGER PRIMARY KEY AUTOINCREMENT, author TEXT NOT NULL, created INTEGER NOT NULL, data TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS ufcsa_hub_hearts (eat INTEGER NOT NULL REFERENCES ufcsa_hub_eats(id) ON DELETE CASCADE,
      member TEXT NOT NULL, month TEXT NOT NULL, PRIMARY KEY (month, member, eat))`,
    "CREATE INDEX IF NOT EXISTS hub_hearts_eat ON ufcsa_hub_hearts(eat, month)",
    `CREATE TABLE IF NOT EXISTS ufcsa_hub_scores (game TEXT NOT NULL, period TEXT NOT NULL, member TEXT NOT NULL, score INTEGER NOT NULL,
      created INTEGER NOT NULL, PRIMARY KEY (game, period, member))`,
  ].map((sql) => db.prepare(sql)));
  await clearOld(db, ufLocalMinute(new Date()).slice(0, 10));
}

// Contact details don't stay around: old posts go a week after their last day.
const clearOld = (db, today) => db.prepare("DELETE FROM ufcsa_hub_posts WHERE expires<?").bind(addDays(today, -7)).run();

const page = 20;
const invalid = (field) => reply({ error: "invalid", field }, 400);
const missing = () => reply({ error: "missing" }, 404);
const validId = (id) => Number.isSafeInteger(id) && id > 0;
const own = (list, key) => typeof key === "string" && Object.hasOwn(list, key);
// Trimmed text within the limit, or null when it can't be used.
const text = (value, max, required = false) => {
  if (value === undefined || value === null) value = "";
  if (typeof value !== "string" || value.length > max || value.includes("\0")) return null;
  value = value.trim();
  return required && !value ? null : value;
};
const pair = (value, max, required = false) => {
  if (value === undefined) value = ["", ""];
  if (!Array.isArray(value) || value.length !== 2) return null;
  const both = value.map((part) => text(part, max));
  return both.includes(null) || (required && !both.some(Boolean)) ? null : both;
};
const whole = (value, low, high) => Number.isInteger(value) && value >= low && value <= high;
const addDays = (day, count) => new Date(Date.parse(day + "T00:00Z") + count * 864e5).toISOString().slice(0, 10);
// Times are kept as UF wall-clock minutes such as 2026-09-01T18:30, so they compare as text.
const validMinute = (value) => value === "" || (typeof value === "string" && value.length === 16 && value[10] === "T" && validDay(value.slice(0, 10)) && validTime(value.slice(11)));
const weekOf = (day) => addDays(day, -((new Date(day + "T00:00Z").getUTCDay() + 6) % 7));
const stateOf = (item, now) => item.status !== "open" || (item.closes && item.closes <= now) ? "closed" : item.opens && item.opens > now ? "soon" : "open";

async function namesFor(storage, ids, zh) {
  const names = new Map(), keys = [...new Set(ids)].map((id) => "byline:" + id);
  for (let i = 0; i < keys.length; i += 128) for (const [key, lines] of await storage.get(keys.slice(i, i + 128))) names.set(key.slice(7), lines[+zh]);
  return (id) => ({ author: names.get(id)?.author || forumAlias(id), classLabel: names.get(id)?.classLabel || "" });
}

export async function hub(request, storage, db, initialize) {
  const read = request.method === "GET";
  if (!read && request.method !== "POST") return reply(null, 405);
  const credentials = await sessionCredentials(request);
  const now = ufLocalMinute(new Date());
  if (read) {
    const params = new URL(request.url).searchParams;
    const zh = params.get("lang") === "zh", view = params.get("view");
    if (["manage", "results", "moderate"].includes(view)) {
      const access = credentials && await checkSession(storage, credentials);
      if (!access) return reply(null, 401);
      if (!access.edit) return reply(null, 403);
      await initialize();
      return managerView(view, params, { storage, db, now, zh });
    }
    const member = credentials?.portal === "student" ? await forumMember(storage, credentials, false) : null;
    // The big screen runs at events without an account. Everything else is for members.
    if (view !== "show") {
      if (!member) return reply({ error: "login" }, 401);
      if (!member.ready) return reply({ error: "profile" }, 403);
    }
    await initialize();
    return memberView(view, params, { storage, db, now, zh, me: member?.id || "" });
  }
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return invalid();
  if (["save", "status", "pin", "draw", "undraw", "discard", "moderate"].includes(body.action)) {
    const access = credentials && await checkSession(storage, credentials);
    if (!access) return reply(null, 401);
    if (!access.edit) return reply(null, 403);
    await initialize();
    return manage(body, { storage, db, now, credentials, access });
  }
  const member = credentials?.portal === "student" && await forumMember(storage, credentials, true);
  if (!member) return reply({ error: "login" }, 401);
  if (!member.ready) return reply({ error: "profile" }, 403);
  if (!member.id) return reply({ error: "muted" }, 403);
  if (!own(actions, body.action)) return invalid("action");
  // A muted account can still take its own things down, and vote; it can't write for others to read.
  if (member.muted && ["post", "join", "eat"].includes(body.action)) return reply({ error: "muted" }, 403);
  await initialize();
  return actions[body.action](body, { storage, db, now, me: member.id });
}

/* What visitors read. */
async function memberView(view, params, { storage, db, now, zh, me }) {
  const today = now.slice(0, 10);
  if (view === "home") {
    const live = "status='open' AND opens<=? AND (closes='' OR closes>?)";
    const [news, items, counts, latestItems, latestPosts, favorite] = await db.batch([
      db.prepare("SELECT * FROM ufcsa_hub_items WHERE kind='news' AND status='open' AND opens<=? AND (closes='' OR closes>?) ORDER BY pinned DESC, created DESC LIMIT 20").bind(now, now),
      db.prepare("SELECT kind, COUNT(*) AS total FROM ufcsa_hub_items WHERE kind<>'news' AND status='open' AND opens<=? AND (closes='' OR closes>?) GROUP BY kind").bind(now, now),
      db.prepare("SELECT kind, COUNT(*) AS total FROM ufcsa_hub_posts WHERE closed=0 AND expires>=? GROUP BY kind").bind(today),
      db.prepare(`SELECT kind, data FROM ufcsa_hub_items WHERE id IN (SELECT MAX(id) FROM ufcsa_hub_items WHERE kind IN ('vote','raffle','survey') AND ${live} GROUP BY kind)`).bind(now, now),
      db.prepare("SELECT kind, title, data FROM ufcsa_hub_posts WHERE id IN (SELECT MAX(id) FROM ufcsa_hub_posts WHERE closed=0 AND expires>=? GROUP BY kind)").bind(today),
      db.prepare("SELECT e.data FROM ufcsa_hub_eats e JOIN ufcsa_hub_hearts h ON h.eat=e.id AND h.month=? GROUP BY e.id ORDER BY COUNT(*) DESC, e.created LIMIT 1").bind(now.slice(0, 7)),
    ]);
    // The forum keeps its own table, which may not exist before its first visit.
    const topic = await db.prepare("SELECT title FROM ufcsa_forum WHERE parent IS NULL ORDER BY id DESC LIMIT 1").first().catch(() => null);
    // One line for each tile on the hub's front page.
    const latest = { games: riddle(today, zh).question, ...(topic && { forum: topic.title }), ...(favorite.results[0] && { eats: JSON.parse(favorite.results[0].data).name }) };
    for (const row of latestItems.results) latest[row.kind] = JSON.parse(row.data).title;
    for (const row of latestPosts.results) { const { from, to, day } = JSON.parse(row.data); latest[row.kind] = from ? { from, to, day } : row.title; }
    return reply({
      now, news: news.results.map((row) => ({ id: row.id, pinned: Boolean(row.pinned), created: row.created, ...JSON.parse(row.data) })),
      counts: Object.fromEntries([...items.results, ...counts.results].map(({ kind, total }) => [kind, total])), latest,
    });
  }
  if (view === "board") {
    const kind = params.get("kind"), before = Number(params.get("before") ?? Number.MAX_SAFE_INTEGER), category = params.get("category") || "";
    if (!own(boards, kind) || !validId(before) || (category && !own(boards[kind].categories, category))) return invalid();
    const { results } = await db.prepare(`SELECT p.*, (SELECT COUNT(*) FROM ufcsa_hub_joins j WHERE j.post=p.id) AS joined
      FROM ufcsa_hub_posts p WHERE kind=? AND id<? AND (?='' OR category=?) AND expires>=? ORDER BY id DESC LIMIT ?`)
      .bind(kind, before, category, category, today, page + 1).all();
    const rows = results.slice(0, page), mine = rows.filter((row) => me && row.author === me).map((row) => row.id);
    const joins = me && rows.length ? (await db.prepare(`SELECT * FROM ufcsa_hub_joins WHERE post IN (${rows.map(() => "?").join()}) AND (member=? OR post IN (SELECT id FROM ufcsa_hub_posts WHERE author=?)) ORDER BY created`)
      .bind(...rows.map((row) => row.id), me, me).all()).results : [];
    const named = await namesFor(storage, [...rows.map((row) => row.author), ...joins.map((join) => join.member)], zh);
    const items = rows.map((row) => {
      const inside = joins.some((join) => join.post === row.id && join.member === me), isMine = mine.includes(row.id);
      return {
        id: row.id, category: row.category, title: row.title, body: row.body, created: row.created, expires: row.expires, closed: Boolean(row.closed),
        seats: row.seats, joined: row.joined, ...JSON.parse(row.data), ...named(row.author), mine: isMine, inside,
        // Contact details are only for the two sides of a match.
        ...((inside || isMine) && { contact: row.contact }),
        ...(isMine && { people: joins.filter((join) => join.post === row.id).map((join) => ({ ...named(join.member), note: join.note })) }),
      };
    });
    return reply({ items, before: results.length > page ? rows.at(-1).id : null });
  }
  if (view === "items" || view === "show") {
    const kind = params.get("kind"), id = Number(params.get("id"));
    if (view === "show" ? !validId(id) : !own(itemKinds, kind) || kind === "news") return invalid();
    const { results } = view === "show"
      ? await db.prepare("SELECT * FROM ufcsa_hub_items WHERE id=? AND status<>'draft' AND kind IN ('raffle','vote')").bind(id).all()
      : await db.prepare("SELECT * FROM ufcsa_hub_items WHERE kind=? AND status<>'draft' ORDER BY status='open' DESC, pinned DESC, created DESC LIMIT 30").bind(kind).all();
    if (view === "show" && !results.length) return missing();
    const items = await itemsFor(results, { storage, db, now, zh, me });
    if (view === "items") return reply({ now, items });
    const [item] = items;
    if (item.kind === "raffle") {
      // The big screen rolls through some of the names in the hat.
      const entrants = (await db.prepare("SELECT member FROM ufcsa_hub_entries WHERE item=? ORDER BY random() LIMIT 100").bind(id).all()).results.map((row) => row.member);
      const named = await namesFor(storage, entrants, zh);
      item.names = entrants.map((entrant) => named(entrant).author);
    }
    return reply({ now, item });
  }
  if (view === "eats") {
    const month = now.slice(0, 7);
    const { results } = await db.prepare(`SELECT e.*, COUNT(h.member) AS total, COALESCE(SUM(h.month=?),0) AS recent, COALESCE(MAX(h.month=? AND h.member=?),0) AS hearted
      FROM ufcsa_hub_eats e LEFT JOIN ufcsa_hub_hearts h ON h.eat=e.id GROUP BY e.id ORDER BY recent DESC, total DESC, e.created LIMIT 200`).bind(month, month, me).all();
    const named = await namesFor(storage, results.map((row) => row.author), zh);
    return reply({
      month, left: heartsEachMonth - results.filter((row) => row.hearted).length,
      items: results.map((row) => ({ id: row.id, ...JSON.parse(row.data), total: row.total, recent: row.recent, hearted: Boolean(row.hearted), mine: Boolean(me) && row.author === me, author: named(row.author).author })),
    });
  }
  if (view === "games") {
    const puzzle = riddle(today, zh), month = today.slice(0, 7), week = weekOf(today);
    const [solved, solvers, catchers, best, stamps, days] = await db.batch([
      db.prepare("SELECT 1 FROM ufcsa_hub_scores WHERE game='riddle' AND period=? AND member=?").bind(today, me),
      db.prepare("SELECT member, COUNT(*) AS score FROM ufcsa_hub_scores WHERE game='riddle' AND period BETWEEN ? AND ? GROUP BY member ORDER BY score DESC, MAX(created) LIMIT 10").bind(month + "-01", month + "-31"),
      db.prepare("SELECT member, score FROM ufcsa_hub_scores WHERE game='catch' AND period=? ORDER BY score DESC, created LIMIT 10").bind(week),
      db.prepare("SELECT MAX(score) AS score FROM ufcsa_hub_scores WHERE game='catch' AND member=?").bind(me),
      db.prepare("SELECT i.id, i.data, i.status, i.opens, i.closes, e.created AS got FROM ufcsa_hub_items i LEFT JOIN ufcsa_hub_entries e ON e.item=i.id AND e.member=? WHERE i.kind='stamp' AND i.status<>'draft' ORDER BY i.created DESC LIMIT 60").bind(me),
      db.prepare("SELECT COUNT(*) AS total FROM ufcsa_hub_scores WHERE game='riddle' AND member=?").bind(me),
    ]);
    const named = await namesFor(storage, [...solvers.results, ...catchers.results].map((row) => row.member), zh);
    const ranked = ({ results }) => results.map((row) => ({ ...named(row.member), score: row.score, me: Boolean(me) && row.member === me }));
    const done = Boolean(solved.results.length);
    return reply({
      riddle: { question: puzzle.question, size: puzzle.size, solved: done, ...(done && { answer: puzzle.answer }), days: days.results[0].total },
      solvers: ranked(solvers), catchers: ranked(catchers), best: best.results[0].score || 0,
      stamps: stamps.results.map((row) => ({ id: row.id, title: JSON.parse(row.data).title, icon: JSON.parse(row.data).icon, got: row.got, state: stateOf(row, now) })),
    });
  }
  return invalid("view");
}

// Public details of raffles, votes, surveys and stamps, with this member's own part in them.
async function itemsFor(rows, { storage, db, now, zh, me }) {
  if (!rows.length) return [];
  const ids = rows.map((row) => row.id), marks = ids.map(() => "?").join();
  const [totals, mine, tallies] = await db.batch([
    db.prepare(`SELECT item, COUNT(*) AS total FROM ufcsa_hub_entries WHERE item IN (${marks}) GROUP BY item`).bind(...ids),
    db.prepare(`SELECT item, data FROM ufcsa_hub_entries WHERE member=? AND item IN (${marks})`).bind(me, ...ids),
    db.prepare(`SELECT e.item, j.value AS pick, COUNT(*) AS total FROM ufcsa_hub_entries e JOIN ufcsa_hub_items i ON i.id=e.item AND i.kind='vote', json_each(e.data) j WHERE e.item IN (${marks}) GROUP BY e.item, j.value`).bind(...ids),
  ]);
  const drawn = (row) => JSON.parse(row.winners).filter((winner) => winner.prize >= 0);
  const winners = rows.flatMap(drawn), named = await namesFor(storage, winners.map((winner) => winner.member), zh);
  return rows.map((row) => {
    const { policy, ...data } = JSON.parse(row.data), entry = me && mine.results.find((item) => item.item === row.id), state = stateOf(row, now);
    const item = { id: row.id, kind: row.kind, state, pinned: Boolean(row.pinned), opens: row.opens, closes: row.closes, ...data, total: totals.results.find((total) => total.item === row.id)?.total || 0, entered: Boolean(entry) };
    if (row.kind === "vote") {
      if (entry) item.picks = JSON.parse(entry.data);
      item.policy = policy;
      if (state === "closed" || policy === "live" || (policy === "voted" && entry)) item.tally = Object.fromEntries(tallies.results.filter((tally) => tally.item === row.id).map((tally) => [tally.pick, tally.total]));
    }
    if (row.kind === "raffle") item.winners = drawn(row).map(({ prize, member, code }) => ({ prize, ...named(member), ...(me && member === me && { me: true, code }) }));
    return item;
  });
}

/* What members do. */
const actions = {
  async post(body, { db, now, me }) {
    const { kind, category } = body, today = now.slice(0, 10);
    if (!own(boards, kind)) return invalid("kind");
    if (!own(boards[kind].categories, category)) return invalid("category");
    const title = text(body.title, postLimits.title, kind !== "carpool"), content = text(body.body, postLimits.body), contact = text(body.contact, postLimits.contact, true);
    if (title === null) return invalid("title");
    if (content === null) return invalid("body");
    if (contact === null) return invalid("contact");
    const data = {}, { day = "", time = "" } = body;
    let seats = 50;
    if (kind !== "market") {
      // Trips and meetups can be planned up to a year ahead.
      if (day ? !validDay(day) || day < today || day > addDays(today, 366) : kind === "carpool") return invalid("day");
      if (time && !validTime(time)) return invalid("time");
      Object.assign(data, { day, time });
    }
    if (kind === "carpool") {
      for (const field of ["from", "to"]) if ((data[field] = text(body[field], postLimits.place, true)) === null) return invalid(field);
      if (!whole(body.seats, 1, 7)) return invalid("seats");
      data.riders = body.seats;
      seats = category === "offer" ? body.seats : 5;
    }
    if (kind === "buddy") {
      if ((data.place = text(body.place, postLimits.place)) === null) return invalid("place");
      if (!whole(body.seats, 1, 30)) return invalid("seats");
      seats = body.seats;
    }
    if (kind !== "buddy" && (data.price = text(body.price, postLimits.price)) === null) return invalid("price");
    await clearOld(db, today);
    const row = await db.prepare(`INSERT INTO ufcsa_hub_posts (kind,category,author,created,expires,title,body,contact,seats,data)
      SELECT ?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM ufcsa_hub_posts WHERE author=? AND kind=? AND closed=0 AND expires>=?)<5 RETURNING id`)
      .bind(kind, category, me, Date.now(), data.day || addDays(today, 30), title, content, contact, seats, JSON.stringify(data), me, kind, today).first();
    return row ? reply(row, 201) : reply({ error: "full" }, 409);
  },
  async delete(body, { db, me }) {
    if (!validId(body.id)) return invalid();
    const { meta } = await db.prepare("DELETE FROM ufcsa_hub_posts WHERE id=? AND author=?").bind(body.id, me).run();
    return meta.changes ? reply({ deleted: true }) : missing();
  },
  async close(body, { db, me }) {
    if (!validId(body.id) || typeof body.closed !== "boolean") return invalid();
    const { meta } = await db.prepare("UPDATE ufcsa_hub_posts SET closed=? WHERE id=? AND author=?").bind(+body.closed, body.id, me).run();
    return meta.changes ? reply({ closed: body.closed }) : missing();
  },
  async join(body, { db, now, me }) {
    const note = text(body.note, postLimits.note, true);
    if (!validId(body.id)) return invalid();
    if (note === null) return invalid("note");
    // The seat count and the new name go in together, so the last seat can't be taken twice.
    const row = await db.prepare(`INSERT INTO ufcsa_hub_joins (post,member,created,note) SELECT id,?,?,? FROM ufcsa_hub_posts p
      WHERE id=? AND author<>? AND closed=0 AND expires>=? AND (SELECT COUNT(*) FROM ufcsa_hub_joins WHERE post=p.id)<p.seats
      ON CONFLICT DO UPDATE SET note=excluded.note RETURNING post`).bind(me, Date.now(), note, body.id, me, now.slice(0, 10)).first();
    return row ? reply({ joined: true }) : reply({ error: "full" }, 409);
  },
  async leave(body, { db, me }) {
    if (!validId(body.id)) return invalid();
    await db.prepare("DELETE FROM ufcsa_hub_joins WHERE post=? AND member=?").bind(body.id, me).run();
    return reply({ joined: false });
  },
  async enter(body, context) {
    const { item, error } = await openItem(body.id, "raffle", context);
    if (error) return error;
    if (typeof body.on !== "boolean") return invalid();
    if (body.on) await enterItem(item, "1", context);
    else await context.db.prepare("DELETE FROM ufcsa_hub_entries WHERE item=? AND member=?").bind(item.id, context.me).run();
    return reply({ entered: body.on });
  },
  async vote(body, context) {
    const { item, error } = await openItem(body.id, "vote", context);
    if (error) return error;
    const { options, max } = item.data, { picks } = body;
    if (!Array.isArray(picks) || !picks.length || picks.length > max || new Set(picks).size !== picks.length ||
        picks.some((pick) => !options.some((option) => option.id === pick))) return invalid("picks");
    await enterItem(item, JSON.stringify(picks), context);
    return reply({ picks });
  },
  async answer(body, context) {
    const { item, error } = await openItem(body.id, "survey", context);
    if (error) return error;
    const { questions } = item.data, { answers } = body;
    if (!Array.isArray(answers) || answers.length !== questions.length) return invalid("answers");
    for (const [i, { type, choices, required }] of questions.entries()) {
      const answer = answers[i], count = choices?.length || 0;
      const empty = answer === null || answer === "" || (Array.isArray(answer) && !answer.length);
      if (empty ? required
        : type === "one" ? !whole(answer, 0, count - 1)
        : type === "many" ? !Array.isArray(answer) || new Set(answer).size !== answer.length || answer.some((pick) => !whole(pick, 0, count - 1))
        : type === "stars" ? !whole(answer, 1, 5) : text(answer, itemLimits.answer) === null) return reply({ error: "invalid", field: "answers", question: i }, 400);
    }
    await enterItem(item, JSON.stringify(answers), context);
    return reply({ answered: true });
  },
  async stamp(body, { db, now, me }) {
    const code = text(body.code, 20, true);
    if (code === null) return invalid("code");
    const row = await db.prepare("SELECT * FROM ufcsa_hub_items WHERE kind='stamp' AND code=?").bind(code.toUpperCase()).first();
    if (!row || stateOf(row, now) !== "open") return missing();
    await db.prepare("INSERT OR IGNORE INTO ufcsa_hub_entries (item,member,created,data) VALUES (?,?,?,'1')").bind(row.id, me, Date.now()).run();
    return reply({ id: row.id, title: JSON.parse(row.data).title });
  },
  async eat(body, { db, me }) {
    const name = pair(body.name, 60, true), dish = text(body.dish, 80), address = text(body.address, 120);
    if (!name) return invalid("name");
    if (!own(cuisines, body.cuisine)) return invalid("cuisine");
    if (!whole(body.price, 1, 4)) return invalid("price");
    if (dish === null) return invalid("dish");
    if (address === null) return invalid("address");
    const { results } = await db.prepare("SELECT author, data FROM ufcsa_hub_eats").all();
    const plain = (value) => value.toLowerCase().replace(/[\s\p{P}]/gu, "");
    if (results.some((row) => JSON.parse(row.data).name.some((old, i) => old && plain(old) === plain(name[i])))) return reply({ error: "taken" }, 409);
    if (results.length >= 200 || results.filter((row) => row.author === me).length >= 5) return reply({ error: "full" }, 409);
    const row = await db.prepare("INSERT INTO ufcsa_hub_eats (author,created,data) VALUES (?,?,?) RETURNING id")
      .bind(me, Date.now(), JSON.stringify({ name, cuisine: body.cuisine, price: body.price, dish, address })).first();
    return reply(row, 201);
  },
  async uneat(body, { db, me }) {
    if (!validId(body.id)) return invalid();
    const { meta } = await db.prepare("DELETE FROM ufcsa_hub_eats WHERE id=? AND author=?").bind(body.id, me).run();
    return meta.changes ? reply({ deleted: true }) : missing();
  },
  async heart(body, { db, now, me }) {
    if (!validId(body.id) || typeof body.on !== "boolean") return invalid();
    const month = now.slice(0, 7);
    if (!body.on) await db.prepare("DELETE FROM ufcsa_hub_hearts WHERE eat=? AND member=? AND month=?").bind(body.id, me, month).run();
    else {
      const { meta } = await db.prepare(`INSERT OR IGNORE INTO ufcsa_hub_hearts (eat,member,month) SELECT id,?,? FROM ufcsa_hub_eats WHERE id=?
        AND (SELECT COUNT(*) FROM ufcsa_hub_hearts WHERE member=? AND month=? AND eat<>?)<?`).bind(me, month, body.id, me, month, body.id, heartsEachMonth).run();
      if (!meta.changes && !(await db.prepare("SELECT 1 FROM ufcsa_hub_hearts WHERE eat=? AND member=? AND month=?").bind(body.id, me, month).first())) return reply({ error: "full" }, 409);
    }
    return reply({ hearted: body.on });
  },
  async riddle(body, { db, now, me }) {
    const today = now.slice(0, 10), puzzle = riddle(today, body.lang === "zh");
    if (!puzzle.solves(body.guess)) return reply({ solved: false });
    await db.prepare("INSERT OR IGNORE INTO ufcsa_hub_scores (game,period,member,score,created) VALUES ('riddle',?,?,1,?)").bind(today, me, Date.now()).run();
    return reply({ solved: true, answer: puzzle.answer });
  },
  async score(body, { db, now, me }) {
    if (!whole(body.score, 1, catchLimit)) return invalid("score");
    await db.prepare(`INSERT INTO ufcsa_hub_scores (game,period,member,score,created) VALUES ('catch',?,?,?,?)
      ON CONFLICT DO UPDATE SET score=excluded.score, created=excluded.created WHERE excluded.score>score`).bind(weekOf(now.slice(0, 10)), me, body.score, Date.now()).run();
    return reply({ saved: true });
  },
};

async function openItem(id, kind, { db, now }) {
  if (!validId(id)) return { error: invalid() };
  const row = await db.prepare("SELECT * FROM ufcsa_hub_items WHERE id=? AND kind=? AND status<>'draft'").bind(id, kind).first();
  if (!row) return { error: missing() };
  const state = stateOf(row, now);
  return state === "open" ? { item: { ...row, data: JSON.parse(row.data) } } : { error: reply({ error: state }, 409) };
}
const enterItem = (item, data, { db, me }) => db.prepare(`INSERT INTO ufcsa_hub_entries (item,member,created,data) VALUES (?,?,?,?)
  ON CONFLICT DO UPDATE SET data=excluded.data`).bind(item.id, me, Date.now(), data).run();

/* What the board sees and runs, from the dashboard. */
async function managerView(view, params, { storage, db, now, zh }) {
  if (view === "manage") {
    const { results } = await db.prepare("SELECT i.*, (SELECT COUNT(*) FROM ufcsa_hub_entries e WHERE e.item=i.id) AS total FROM ufcsa_hub_items i ORDER BY pinned DESC, created DESC LIMIT 300").all();
    return reply({ now, items: results.map((row) => ({ id: row.id, kind: row.kind, status: row.status, state: row.status === "draft" ? "draft" : stateOf(row, now), pinned: Boolean(row.pinned), opens: row.opens, closes: row.closes, code: row.code, created: row.created, updated: row.updated, total: row.total, data: JSON.parse(row.data) })) });
  }
  if (view === "results") {
    const id = Number(params.get("id"));
    if (!validId(id)) return invalid();
    const row = await db.prepare("SELECT * FROM ufcsa_hub_items WHERE id=?").bind(id).first();
    if (!row) return missing();
    const { results } = await db.prepare("SELECT member, created, data FROM ufcsa_hub_entries WHERE item=? ORDER BY created LIMIT 5000").bind(id).all();
    const data = JSON.parse(row.data), answer = { id, kind: row.kind, state: stateOf(row, now), data, total: results.length };
    if (row.kind === "vote") {
      answer.tally = {};
      for (const entry of results) for (const pick of JSON.parse(entry.data)) answer.tally[pick] = (answer.tally[pick] || 0) + 1;
    }
    // Survey answers are handed over without names, in an order that doesn't give them away.
    if (row.kind === "survey") answer.answers = results.map((entry) => entry.data).sort().map((entry) => JSON.parse(entry));
    if (row.kind === "raffle" || row.kind === "stamp") {
      const winners = JSON.parse(row.winners).filter((winner) => winner.prize >= 0), named = await namesFor(storage, results.map((entry) => entry.member).concat(winners.map((winner) => winner.member)), zh);
      answer.people = results.map((entry) => ({ ...named(entry.member), created: entry.created }));
      answer.winners = winners.map(({ prize, member, code }) => ({ prize, code, ...named(member) }));
    }
    return reply(answer);
  }
  const [posts, eats] = await db.batch([
    db.prepare("SELECT id, kind, category, author, created, title, body, data FROM ufcsa_hub_posts ORDER BY id DESC LIMIT 200"),
    db.prepare("SELECT id, author, created, data FROM ufcsa_hub_eats ORDER BY id DESC LIMIT 200"),
  ]);
  const named = await namesFor(storage, [...posts.results, ...eats.results].map((row) => row.author), zh);
  return reply({
    posts: posts.results.map((row) => ({ id: row.id, kind: row.kind, category: row.category, created: row.created, title: row.title, body: row.body, ...JSON.parse(row.data), ...named(row.author) })),
    eats: eats.results.map((row) => ({ id: row.id, created: row.created, ...JSON.parse(row.data), ...named(row.author) })),
  });
}

const imageOk = (value) => value === "" || Boolean(mediaId(value)) || (typeof value === "string" && value.length < 200 && /^\/[\w\-./]+$/.test(value) && !value.includes("//"));
const linkOk = (value) => {
  if (value === "" || /^\/(?!\/)/.test(value)) return true;
  try { return new URL(value).protocol === "https:"; } catch { return false; }
};
// Checks what the dashboard sends and keeps only the known fields. A string names the field that is wrong.
function cleanItem(kind, input = {}) {
  const title = pair(input.title, itemLimits.title, true), body = pair(input.body, itemLimits.body);
  if (!title) return "title";
  if (!body) return "body";
  const data = { title, body };
  if (kind === "news") {
    data.link = text(input.link, 500);
    if (data.link === null || !linkOk(data.link)) return "link";
  }
  if (kind === "stamp") {
    data.icon = text(input.icon, 8) || "🐊";
  }
  if (kind === "raffle") {
    if (!Array.isArray(input.prizes) || !input.prizes.length || input.prizes.length > itemLimits.prizes) return "prizes";
    data.prizes = input.prizes.map((prize) => ({ name: pair(prize?.name, itemLimits.option, true), count: prize?.count }));
    if (data.prizes.some(({ name, count }) => !name || !whole(count, 1, 100))) return "prizes";
  }
  if (kind === "vote") {
    if (!Array.isArray(input.options) || input.options.length < 2 || input.options.length > itemLimits.options) return "options";
    data.options = input.options.map((option) => ({ id: option?.id, title: pair(option?.title, itemLimits.option, true), body: pair(option?.body, itemLimits.detail), image: option?.image ?? "" }));
    if (data.options.some(({ id, title, body, image }) => typeof id !== "string" || !/^[a-z0-9]{1,12}$/.test(id) || !title || !body || !imageOk(image)) ||
        new Set(data.options.map(({ id }) => id)).size !== data.options.length) return "options";
    if (!whole(input.max, 1, data.options.length)) return "max";
    if (!own(resultPolicies, input.policy)) return "policy";
    Object.assign(data, { max: input.max, policy: input.policy });
  }
  if (kind === "survey") {
    if (!Array.isArray(input.questions) || !input.questions.length || input.questions.length > itemLimits.questions) return "questions";
    data.questions = input.questions.map((question) => {
      const { type, required = false } = question || {}, picks = type === "one" || type === "many";
      const choices = picks && Array.isArray(question.choices) ? question.choices.map((choice) => pair(choice, itemLimits.option, true)) : [];
      const title = pair(question?.title, itemLimits.detail, true);
      return own(questionTypes, type) && title && typeof required === "boolean" && (!picks || (choices.length >= 2 && choices.length <= itemLimits.choices && !choices.includes(null)))
        ? { type, title, required, ...(picks && { choices }) } : null;
    });
    if (data.questions.includes(null)) return "questions";
  }
  return data;
}

async function manage(body, { storage, db, now, credentials, access }) {
  const log = (what, detail) => storage.transaction((tx) => logActivity(tx, credentials.user, what, detail));
  const nameOf = (data) => (data.title[0] || data.title[1]).slice(0, 120);
  if (body.action === "moderate") {
    const table = { post: "ufcsa_hub_posts", eat: "ufcsa_hub_eats" }[body.target];
    if (!table || !validId(body.id)) return invalid();
    if (!access.publish) return reply({ error: "publish" }, 403);
    const { meta } = await db.prepare(`DELETE FROM ${table} WHERE id=?`).bind(body.id).run();
    if (!meta.changes) return missing();
    await log("Removed from Student Hub", body.target === "eat" ? "Restaurant" : "Member post");
    return reply({ deleted: true });
  }
  const row = body.id === undefined ? null : validId(body.id) && await db.prepare("SELECT * FROM ufcsa_hub_items WHERE id=?").bind(body.id).first();
  if (row === null ? body.action !== "save" : !row) return missing();
  // Drafts are open to every editor. Anything visitors can see needs publish rights, as for posts.
  if (!access.publish && !(body.action === "save" && (body.status ?? "draft") === "draft" && (!row || row.status === "draft")) &&
      !(body.action === "discard" && row?.status === "draft")) return reply({ error: "publish" }, 403);

  if (body.action === "save") {
    const kind = row?.kind ?? body.kind, { status = row?.status ?? "draft", opens = "", closes = "" } = body;
    if (!own(itemKinds, kind)) return invalid("kind");
    if (!["draft", "open", "closed"].includes(status)) return invalid("status");
    if (!validMinute(opens)) return invalid("opens");
    if (!validMinute(closes) || (closes && opens >= closes)) return invalid("closes");
    if (row && row.updated !== body.updated) return reply({ error: "stale" }, 409);
    const data = cleanItem(kind, body.data);
    if (typeof data === "string") return invalid(data);
    let code = null;
    if (kind === "stamp") {
      code = text(body.code, 20, true)?.toUpperCase();
      if (!code || !/^[\p{L}\p{N}-]{3,20}$/u.test(code)) return invalid("code");
    }
    if (row && row.kind === "survey" && row.status !== "draft" && JSON.stringify(JSON.parse(row.data).questions) !== JSON.stringify(data.questions) &&
        await db.prepare("SELECT 1 FROM ufcsa_hub_entries WHERE item=? LIMIT 1").bind(row.id).first()) return reply({ error: "answered" }, 409);
    if (row && JSON.parse(row.winners).length && JSON.stringify(JSON.parse(row.data).prizes) !== JSON.stringify(data.prizes)) return reply({ error: "drawn" }, 409);
    const image = status !== "draft" && await publishImages(storage, credentials, data);
    if (image) return image;
    const updated = Math.max(Date.now(), (row?.updated ?? 0) + 1);
    try {
      const saved = row
        ? await db.prepare("UPDATE ufcsa_hub_items SET status=?, opens=?, closes=?, code=?, data=?, updated=? WHERE id=? AND updated=? RETURNING id").bind(status, opens, closes, code, JSON.stringify(data), updated, row.id, row.updated).first()
        : await db.prepare("INSERT INTO ufcsa_hub_items (kind,status,opens,closes,created,updated,author,code,data) VALUES (?,?,?,?,?,?,?,?,?) RETURNING id").bind(kind, status, opens, closes, Date.now(), updated, credentials.user, code, JSON.stringify(data)).first();
      if (!saved) return reply({ error: "stale" }, 409);
      await log((row ? "Edited " : "Created ") + itemKinds[kind][0].toLowerCase(), nameOf(data));
      return reply({ ...saved, updated }, row ? 200 : 201);
    } catch (error) {
      if (/UNIQUE/i.test(error.message)) return reply({ error: "code-taken" }, 409);
      throw error;
    }
  }
  const data = JSON.parse(row.data), label = itemKinds[row.kind][0].toLowerCase();
  if (body.action === "status") {
    if (!["draft", "open", "closed"].includes(body.status)) return invalid("status");
    const image = body.status !== "draft" && await publishImages(storage, credentials, data);
    if (image) return image;
    // Opening or closing by hand wins over a time that has already passed.
    const closes = body.status === "open" && row.closes && row.closes <= now ? "" : row.closes, opens = body.status === "open" && row.opens > now ? "" : row.opens;
    await db.prepare("UPDATE ufcsa_hub_items SET status=?, opens=?, closes=?, updated=updated+1 WHERE id=?").bind(body.status, opens, closes, row.id).run();
    await log({ draft: "Hid ", open: "Opened ", closed: "Closed " }[body.status] + label, nameOf(data));
    return reply({ status: body.status });
  }
  if (body.action === "pin") {
    if (typeof body.pinned !== "boolean") return invalid();
    await db.prepare("UPDATE ufcsa_hub_items SET pinned=? WHERE id=?").bind(+body.pinned, row.id).run();
    return reply({ pinned: body.pinned });
  }
  if (body.action === "discard") {
    await db.prepare("DELETE FROM ufcsa_hub_items WHERE id=?").bind(row.id).run();
    await log("Deleted " + label, nameOf(data));
    return reply({ deleted: true });
  }
  if (row.kind !== "raffle") return invalid("kind");
  const winners = JSON.parse(row.winners), { prize } = body;
  if (!whole(prize, 0, data.prizes.length - 1)) return invalid("prize");
  if (stateOf(row, now) !== "closed") return reply({ error: "open" }, 409);
  let next;
  if (body.action === "undraw") {
    // For a winner who can't claim the prize; they stay out of the hat for the next draw.
    const at = winners.findIndex((winner) => winner.prize === prize && winner.code === body.code);
    if (at < 0) return missing();
    next = winners.map((winner, i) => i === at ? { ...winner, prize: -1 } : winner);
  } else {
    if (winners.filter((winner) => winner.prize === prize).length >= data.prizes[prize].count) return reply({ error: "drawn" }, 409);
    const { results } = await db.prepare("SELECT member FROM ufcsa_hub_entries WHERE item=?").bind(row.id).all();
    const hat = results.map((entry) => entry.member).filter((member) => !winners.some((winner) => winner.member === member));
    if (!hat.length) return reply({ error: "empty" }, 409);
    next = [...winners, { prize, member: hat[fairPick(hat.length)], code: Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[fairPick(31)]).join(""), at: Date.now() }];
  }
  const { meta } = await db.prepare("UPDATE ufcsa_hub_items SET winners=?, updated=updated+1 WHERE id=? AND winners=?").bind(JSON.stringify(next), row.id, row.winners).run();
  if (!meta.changes) return reply({ error: "stale" }, 409);
  await log(body.action === "draw" ? "Drew a raffle winner" : "Returned a raffle prize", nameOf(data));
  const last = next.at(-1), named = await namesFor(storage, [last.member], body.lang === "zh");
  return reply({ winner: body.action === "draw" ? { prize, code: last.code, ...named(last.member) } : null });
}

// An index from 0 to size - 1, each equally likely.
function fairPick(size) {
  const [value] = crypto.getRandomValues(new Uint32Array(1)), limit = 2 ** 32 - 2 ** 32 % size;
  return value < limit ? value % size : fairPick(size);
}

// Pictures of contestants become public together with the vote.
async function publishImages(storage, credentials, data) {
  const ids = [...new Set((data.options || []).map(({ image }) => mediaId(image)).filter(Boolean))];
  if (!ids.length) return null;
  const ok = await storage.transaction(async (tx) => {
    for (const id of ids) {
      const info = await tx.get("media:" + id);
      if (!info?.type?.startsWith("image/") || !(info.published || info.shared || info.owner === credentials.user)) return false;
      if (!info.published) {
        await tx.put("media:" + id, { ...info, published: true });
        await queueSync(tx, "media", id);
      }
    }
    return true;
  });
  return ok ? null : reply({ error: "image-unavailable" }, 400);
}
