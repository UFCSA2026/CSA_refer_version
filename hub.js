import { answerFits, boards, cuisines, eatLimits, itemKinds, itemLimits, levels, postLimits, ratings, hasChoices, questionTypes, resultPolicies, scoreLimit } from "./public/hub-fields.js";
import { ufLocalMinute, validDay, validTime } from "./public/event-calendar.js";
import { mediaId } from "./public/layout.js";
import { checkSession, forumAlias, forumMember, initializeBylines, reply, sessionCredentials } from "./editor-auth.js";
import { improper } from "./forum-words.js";
import { fillEats, plainName } from "./hub-eats.js";
import { logActivity } from "./editor-activity.js";
import { queueSync } from "./editor-sync.js";
import { seal, sealColumn, unseal } from "./privacy.js";

// The Student Hub: member boards, restaurant ratings and games, and what the board runs there
// (announcements, raffles, votes, surveys). Like the forum it lives in D1, apart from site drafts.
// The tables may still hold event stamps and scores of games the hub had before, and the hearts restaurants had before ratings.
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
    `CREATE TABLE IF NOT EXISTS ufcsa_hub_reviews (id INTEGER PRIMARY KEY AUTOINCREMENT, eat INTEGER NOT NULL REFERENCES ufcsa_hub_eats(id) ON DELETE CASCADE,
      member TEXT NOT NULL, created INTEGER NOT NULL, taste INTEGER NOT NULL, service INTEGER NOT NULL, place INTEGER NOT NULL, body TEXT NOT NULL, UNIQUE (eat, member))`,
    "CREATE TABLE IF NOT EXISTS ufcsa_hub_seeds (name TEXT PRIMARY KEY)",
    `CREATE TABLE IF NOT EXISTS ufcsa_hub_scores (game TEXT NOT NULL, period TEXT NOT NULL, member TEXT NOT NULL, score INTEGER NOT NULL,
      created INTEGER NOT NULL, PRIMARY KEY (game, period, member))`,
  ].map((sql) => db.prepare(sql)));
  await clearOld(db, ufLocalMinute(new Date()).slice(0, 10));
  await fillEats(db);
  await sealColumn(db, storage, "ufcsa_hub_posts", "contact");
  await sealColumn(db, storage, "ufcsa_hub_joins", "note");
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
// A few good ratings shouldn't beat many: everybody starts from two ratings of 3.5.
const standing = "(COALESCE(SUM(r.taste+r.service+r.place),0)/3.0+7)/(COUNT(r.id)+2)";
const weekOf = (day) => addDays(day, -((new Date(day + "T00:00Z").getUTCDay() + 6) % 7));
const stateOf = (item, now) => item.status === "paused" ? "paused" : item.status !== "open" || (item.closes && item.closes <= now) ? "closed" : item.opens && item.opens > now ? "soon" : "open";

// On the big screen, which anyone can open, a real name is shortened and the class stays out.
async function namesFor(storage, ids, zh, screen = false) {
  const names = new Map(), keys = [...new Set(ids)].map((id) => "byline:" + id);
  for (let i = 0; i < keys.length; i += 128) for (const [key, lines] of await storage.get(keys.slice(i, i + 128))) names.set(key.slice(7), lines[+zh]);
  if (screen) return (id) => ({ author: names.get(id)?.screen || names.get(id)?.author || forumAlias(id), classLabel: "" });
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
    if (["manage", "results", "moderate", "eats-desk"].includes(view)) {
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
  if (["save", "status", "pin", "draw", "undraw", "discard", "moderate", "eat-save"].includes(body.action)) {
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
  if (member.muted && ["post", "join", "eat", "rate"].includes(body.action)) return reply({ error: "muted" }, 403);
  await initialize();
  return actions[body.action](body, { storage, db, now, me: member.id });
}

/* What visitors read. */
async function memberView(view, params, { storage, db, now, zh, me }) {
  const today = now.slice(0, 10);
  if (view === "home") {
    const [news, items, counts, latestPosts, favorite, best] = await db.batch([
      db.prepare("SELECT * FROM ufcsa_hub_items WHERE kind='news' AND status='open' AND opens<=? AND (closes='' OR closes>?) ORDER BY pinned DESC, created DESC LIMIT 20").bind(now, now),
      db.prepare("SELECT i.id, i.kind, i.closes, i.data, (SELECT COUNT(*) FROM ufcsa_hub_entries e WHERE e.item=i.id) AS total FROM ufcsa_hub_items i WHERE kind IN ('vote','raffle','survey') AND status='open' AND opens<=? AND (closes='' OR closes>?) ORDER BY pinned DESC, id DESC LIMIT 100").bind(now, now),
      db.prepare("SELECT kind, COUNT(*) AS total FROM ufcsa_hub_posts WHERE closed=0 AND expires>=? GROUP BY kind").bind(today),
      db.prepare("SELECT kind, title, data FROM ufcsa_hub_posts WHERE id IN (SELECT MAX(id) FROM ufcsa_hub_posts WHERE closed=0 AND expires>=? GROUP BY kind)").bind(today),
      db.prepare(`SELECT e.data FROM ufcsa_hub_eats e JOIN ufcsa_hub_reviews r ON r.eat=e.id GROUP BY e.id ORDER BY ${standing} DESC, e.id LIMIT 1`),
      db.prepare("SELECT MAX(score) AS score FROM ufcsa_hub_scores WHERE game='newyear' AND period=?").bind(weekOf(today)),
    ]);
    // The forum keeps its own table, which may not exist before its first visit.
    const topic = await db.prepare("SELECT title FROM ufcsa_forum WHERE parent IS NULL ORDER BY id DESC LIMIT 1").first().catch(() => null);
    // One line for each tile on the hub's front page.
    const latest = { ...(best.results[0].score && { games: best.results[0].score }), ...(topic && { forum: topic.title }), ...(favorite.results[0] && { eats: JSON.parse(favorite.results[0].data).name }) };
    const open = items.results.map((row) => ({ id: row.id, kind: row.kind, closes: row.closes, total: row.total, title: JSON.parse(row.data).title }));
    for (const { kind, title } of open) { latest[kind] ??= title; }
    for (const row of latestPosts.results) { const { from, to, day } = JSON.parse(row.data); latest[row.kind] = from ? { from, to, day } : row.title; }
    return reply({
      now, news: news.results.map((row) => ({ id: row.id, pinned: Boolean(row.pinned), created: row.created, ...JSON.parse(row.data) })),
      counts: { ...Object.fromEntries(counts.results.map(({ kind, total }) => [kind, total])), ...Object.fromEntries(["vote", "raffle", "survey"].map((kind) => [kind, open.filter((item) => item.kind === kind).length]).filter(([, total]) => total)) },
      latest, open: open.slice(0, 6),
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
    const items = await Promise.all(rows.map(async (row) => {
      const inside = joins.some((join) => join.post === row.id && join.member === me), isMine = mine.includes(row.id);
      return {
        id: row.id, category: row.category, title: row.title, body: row.body, created: row.created, expires: row.expires, closed: Boolean(row.closed),
        seats: row.seats, joined: row.joined, ...JSON.parse(row.data), ...named(row.author), mine: isMine, inside,
        // Contact details are only for the two sides of a match.
        ...((inside || isMine) && { contact: await unseal(storage, row.contact) }),
        ...(isMine && { people: await Promise.all(joins.filter((join) => join.post === row.id).map(async (join) => ({ ...named(join.member), note: await unseal(storage, join.note) }))) }),
      };
    }));
    return reply({ items, before: results.length > page ? rows.at(-1).id : null });
  }
  if (view === "items" || view === "show") {
    const kind = params.get("kind"), id = Number(params.get("id"));
    if (view === "show" ? !validId(id) : !own(itemKinds, kind) || kind === "news") return invalid();
    await drawEnded(db, now);
    const { results } = view === "show"
      ? await db.prepare("SELECT * FROM ufcsa_hub_items WHERE id=? AND status<>'draft' AND kind IN ('raffle','vote')").bind(id).all()
      : await db.prepare("SELECT * FROM ufcsa_hub_items WHERE kind=? AND status<>'draft' ORDER BY status IN ('open','paused') DESC, pinned DESC, created DESC LIMIT 30").bind(kind).all();
    if (view === "show" && !results.length) return missing();
    const items = await itemsFor(results, { storage, db, now, zh, me, screen: view === "show" });
    if (view === "items") return reply({ now, items });
    const [item] = items;
    if (item.kind === "raffle") {
      // The big screen rolls through some of the names in the hat.
      const entrants = (await db.prepare("SELECT member FROM ufcsa_hub_entries WHERE item=? ORDER BY random() LIMIT 100").bind(id).all()).results.map((row) => row.member);
      const named = await namesFor(storage, entrants, zh, true);
      item.names = entrants.map((entrant) => named(entrant).author);
    }
    return reply({ now, item });
  }
  if (view === "eats") return reply({ items: await eatsFor(db, me) });
  if (view === "reviews") {
    const id = Number(params.get("id"));
    if (!validId(id)) return invalid();
    const { results } = await db.prepare("SELECT * FROM ufcsa_hub_reviews WHERE eat=? AND body<>'' ORDER BY id DESC LIMIT 100").bind(id).all(), named = await namesFor(storage, results.map((row) => row.member), zh);
    return reply({ items: results.map((row) => ({ ...reviewOf(row), ...named(row.member), mine: Boolean(me) && row.member === me })) });
  }
  if (view === "games") {
    const [ranking, best] = await db.batch([
      db.prepare("SELECT member, score FROM ufcsa_hub_scores WHERE game='newyear' AND period=? ORDER BY score DESC, created LIMIT 10").bind(weekOf(today)),
      db.prepare("SELECT MAX(score) AS score FROM ufcsa_hub_scores WHERE game='newyear' AND member=?").bind(me),
    ]);
    const named = await namesFor(storage, ranking.results.map((row) => row.member), zh);
    return reply({ ranking: ranking.results.map((row) => ({ ...named(row.member), score: row.score, me: Boolean(me) && row.member === me })), best: best.results[0].score || 0 });
  }
  return invalid("view");
}

// Public details of raffles, votes and surveys, with this member's own part in them.
async function itemsFor(rows, { storage, db, now, zh, me, screen }) {
  if (!rows.length) return [];
  const ids = rows.map((row) => row.id), marks = ids.map(() => "?").join();
  const [totals, mine, tallies] = await db.batch([
    db.prepare(`SELECT item, COUNT(*) AS total FROM ufcsa_hub_entries WHERE item IN (${marks}) GROUP BY item`).bind(...ids),
    db.prepare(`SELECT item, data FROM ufcsa_hub_entries WHERE member=? AND item IN (${marks})`).bind(me, ...ids),
    db.prepare(`SELECT e.item, j.value AS pick, COUNT(*) AS total FROM ufcsa_hub_entries e JOIN ufcsa_hub_items i ON i.id=e.item AND i.kind='vote', json_each(e.data) j WHERE e.item IN (${marks}) GROUP BY e.item, j.value`).bind(...ids),
  ]);
  const drawn = (row) => JSON.parse(row.winners).filter((winner) => winner.prize >= 0);
  const winners = rows.flatMap(drawn), named = await namesFor(storage, winners.map((winner) => winner.member), zh, screen);
  return rows.map((row) => {
    // The passcode stays here; the page only learns that there is one.
    const { policy, passcode, ...data } = JSON.parse(row.data), entry = me && mine.results.find((item) => item.item === row.id), state = stateOf(row, now);
    const item = { id: row.id, kind: row.kind, state, pinned: Boolean(row.pinned), opens: row.opens, closes: row.closes, ...data, total: totals.results.find((total) => total.item === row.id)?.total || 0, entered: Boolean(entry) };
    if (row.kind === "vote") {
      if (entry) item.picks = JSON.parse(entry.data);
      item.policy = policy;
      if (state === "closed" || policy === "live" || (policy === "voted" && entry)) item.tally = Object.fromEntries(tallies.results.filter((tally) => tally.item === row.id).map((tally) => [tally.pick, tally.total]));
    }
    // A member who changes their answers starts from what they sent.
    if (row.kind === "survey" && entry) {
      const answers = JSON.parse(entry.data);
      if (answers.length === data.questions.length && data.questions.every((question, i) => answerFits(question, answers[i]))) item.answers = answers;
    }
    if (passcode) item.locked = true;
    if (row.kind === "raffle") item.winners = drawn(row).map(({ prize, member, code }) => ({ prize, ...named(member), ...(me && member === me && { me: true, code }) }));
    return item;
  });
}

/* Restaurants */
const reviewOf = ({ id, created, taste, service, place, body }) => ({ id, created, taste, service, place, body });
async function eatsFor(db, me) {
  const { results } = await db.prepare(`SELECT e.*, COUNT(r.id) AS total, SUM(r.body<>'') AS comments, AVG(r.taste) AS taste, AVG(r.service) AS service, AVG(r.place) AS place, ${standing} AS standing
    FROM ufcsa_hub_eats e LEFT JOIN ufcsa_hub_reviews r ON r.eat=e.id GROUP BY e.id ORDER BY COUNT(r.id)=0, standing DESC, e.id LIMIT ${eatLimits.total}`).all();
  const mine = new Map(me ? (await db.prepare("SELECT * FROM ufcsa_hub_reviews WHERE member=?").bind(me).all()).results.map((row) => [row.eat, reviewOf(row)]) : []);
  // Places from before the list had levels are places to sit down.
  return results.map((row) => ({
    id: row.id, level: "dinein", ...JSON.parse(row.data), total: row.total, comments: row.comments || 0, ...(row.total && { taste: row.taste, service: row.service, place: row.place, score: (row.taste + row.service + row.place) / 3 }),
    mine: mine.get(row.id) || null, own: Boolean(me) && row.author === me,
  }));
}
// Checks a restaurant and keeps only the known fields. A string names the field that is wrong.
function cleanEat(body) {
  const name = pair(body.name, eatLimits.name, true), dish = text(body.dish, eatLimits.dish), address = text(body.address, eatLimits.address), { cuisine, level, price = 0 } = body;
  return !name ? "name" : !own(cuisines, cuisine) ? "cuisine" : !own(levels, level) ? "level" : !whole(price, 0, 4) ? "price" : dish === null ? "dish" : address === null ? "address" : { name, cuisine, level, price, dish, address };
}
const listed = (rows, name, id) => rows.some((row) => row.id !== id && JSON.parse(row.data).name.some((old, i) => old && plainName(old) === plainName(name[i])));

/* What members do. */
// Wrong passcodes of the last five minutes, by raffle and member.
const guesses = new Map();
const plainCode = (value) => typeof value === "string" ? value.normalize("NFKC").trim().toLowerCase() : "";
const actions = {
  async post(body, { storage, db, now, me }) {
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
      .bind(kind, category, me, Date.now(), data.day || addDays(today, 30), title, content, await seal(storage, contact), seats, JSON.stringify(data), me, kind, today).first();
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
  async join(body, { storage, db, now, me }) {
    const note = text(body.note, postLimits.note, true);
    if (!validId(body.id)) return invalid();
    if (note === null) return invalid("note");
    // The seat count and the new name go in together, so the last seat can't be taken twice.
    const row = await db.prepare(`INSERT INTO ufcsa_hub_joins (post,member,created,note) SELECT id,?,?,? FROM ufcsa_hub_posts p
      WHERE id=? AND author<>? AND closed=0 AND expires>=? AND (SELECT COUNT(*) FROM ufcsa_hub_joins WHERE post=p.id)<p.seats
      ON CONFLICT DO UPDATE SET note=excluded.note RETURNING post`).bind(me, Date.now(), await seal(storage, note), body.id, me, now.slice(0, 10)).first();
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
    if (body.on) {
      const { passcode } = item.data, { db, me } = context;
      if (passcode && !await db.prepare("SELECT 1 FROM ufcsa_hub_entries WHERE item=? AND member=?").bind(item.id, me).first()) {
        const key = item.id + ":" + me, tries = (guesses.get(key) || []).filter((at) => at > Date.now() - 3e5);
        if (tries.length >= 8) return reply({ error: "tries" }, 429);
        if (plainCode(body.passcode) !== plainCode(passcode)) {
          if (guesses.size > 5000) guesses.clear();
          guesses.set(key, [...tries, Date.now()]);
          return reply({ error: "passcode" }, 403);
        }
        guesses.delete(key);
      }
      await enterItem(item, "1", context);
    }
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
    const wrong = questions.findIndex((question, i) => !answerFits(question, answers[i]));
    if (wrong >= 0) return reply({ error: "invalid", field: "answers", question: wrong }, 400);
    await enterItem(item, JSON.stringify(answers), context);
    return reply({ answered: true });
  },
  async eat(body, { db, me }) {
    const data = cleanEat(body);
    if (typeof data === "string") return invalid(data);
    const words = improper(...data.name, data.dish, data.address);
    if (words.length) return reply({ error: "language", words }, 422);
    const { results } = await db.prepare("SELECT id, author, data FROM ufcsa_hub_eats").all();
    if (listed(results, data.name)) return reply({ error: "taken" }, 409);
    if (results.length >= eatLimits.total || results.filter((row) => row.author === me).length >= eatLimits.each) return reply({ error: "full" }, 409);
    return reply(await db.prepare("INSERT INTO ufcsa_hub_eats (author,created,data) VALUES (?,?,?) RETURNING id").bind(me, Date.now(), JSON.stringify(data)).first(), 201);
  },
  // People can take back a place they added until somebody else has rated it.
  async uneat(body, { db, me }) {
    if (!validId(body.id)) return invalid();
    const { meta } = await db.prepare("DELETE FROM ufcsa_hub_eats WHERE id=? AND author=? AND NOT EXISTS (SELECT 1 FROM ufcsa_hub_reviews WHERE eat=ufcsa_hub_eats.id AND member<>?)").bind(body.id, me, me).run();
    return meta.changes ? reply({ deleted: true }) : missing();
  },
  // One rating each, which can be changed.
  async rate(body, { db, me }) {
    if (!validId(body.id)) return invalid();
    for (const key of Object.keys(ratings)) if (!whole(body[key], 1, 5)) return invalid(key);
    const comment = text(body.body, eatLimits.comment);
    if (comment === null) return invalid("body");
    const words = improper(comment);
    if (words.length) return reply({ error: "language", words }, 422);
    const { meta } = await db.prepare(`INSERT INTO ufcsa_hub_reviews (eat,member,created,taste,service,place,body) SELECT id,?,?,?,?,?,? FROM ufcsa_hub_eats WHERE id=?
      ON CONFLICT DO UPDATE SET created=excluded.created, taste=excluded.taste, service=excluded.service, place=excluded.place, body=excluded.body`)
      .bind(me, Date.now(), body.taste, body.service, body.place, comment, body.id).run();
    return meta.changes ? reply({ rated: true }) : missing();
  },
  async unrate(body, { db, me }) {
    if (!validId(body.id)) return invalid();
    const { meta } = await db.prepare("DELETE FROM ufcsa_hub_reviews WHERE eat=? AND member=?").bind(body.id, me).run();
    return meta.changes ? reply({ deleted: true }) : missing();
  },
  async score(body, { db, now, me }) {
    if (!whole(body.score, 1, scoreLimit)) return invalid("score");
    await db.prepare(`INSERT INTO ufcsa_hub_scores (game,period,member,score,created) VALUES ('newyear',?,?,?,?)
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
  if (["manage", "results"].includes(view)) await drawEnded(db, now);
  if (view === "manage") {
    const { results } = await db.prepare("SELECT i.*, (SELECT COUNT(*) FROM ufcsa_hub_entries e WHERE e.item=i.id) AS total FROM ufcsa_hub_items i WHERE kind<>'stamp' ORDER BY pinned DESC, created DESC LIMIT 300").all();
    return reply({ now, items: results.map((row) => ({ id: row.id, kind: row.kind, status: row.status, state: row.status === "draft" ? "draft" : stateOf(row, now), pinned: Boolean(row.pinned), opens: row.opens, closes: row.closes, created: row.created, updated: row.updated, total: row.total, drawn: JSON.parse(row.winners).some((winner) => winner.prize >= 0), data: JSON.parse(row.data) })) });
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
    if (row.kind === "raffle") {
      const winners = JSON.parse(row.winners).filter((winner) => winner.prize >= 0), named = await namesFor(storage, results.map((entry) => entry.member).concat(winners.map((winner) => winner.member)), zh);
      answer.people = results.map((entry) => ({ ...named(entry.member), created: entry.created }));
      answer.winners = winners.map(({ prize, member, code }) => ({ prize, code, ...named(member) }));
    }
    return reply(answer);
  }
  if (view === "eats-desk") {
    const { results } = await db.prepare("SELECT r.*, e.data FROM ufcsa_hub_reviews r JOIN ufcsa_hub_eats e ON e.id=r.eat WHERE r.body<>'' ORDER BY r.id DESC LIMIT 200").all(), named = await namesFor(storage, results.map((row) => row.member), zh);
    return reply({ items: await eatsFor(db, ""), reviews: results.map((row) => ({ ...reviewOf(row), name: JSON.parse(row.data).name, ...named(row.member) })) });
  }
  const { results } = await db.prepare("SELECT id, kind, category, author, created, title, body, data FROM ufcsa_hub_posts ORDER BY id DESC LIMIT 200").all(), named = await namesFor(storage, results.map((row) => row.author), zh);
  return reply({ posts: results.map((row) => ({ id: row.id, kind: row.kind, category: row.category, created: row.created, title: row.title, body: row.body, ...JSON.parse(row.data), ...named(row.author) })) });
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
  if (kind === "raffle") {
    if (!Array.isArray(input.prizes) || !input.prizes.length || input.prizes.length > itemLimits.prizes) return "prizes";
    data.prizes = input.prizes.map((prize) => ({ name: pair(prize?.name, itemLimits.option, true), count: prize?.count, ...(prize?.image && { image: prize.image }) }));
    if (data.prizes.some(({ name, count, image = "" }) => !name || !whole(count, 1, 100) || !imageOk(image))) return "prizes";
    const passcode = text(input.passcode, itemLimits.passcode);
    if (passcode === null || (passcode && passcode.length < 4)) return "passcode";
    if (passcode) data.passcode = passcode;
    // Either every winner is drawn when it ends, or the board draws them one by one on the big screen.
    if (input.auto === true) data.auto = true;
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
      const { type, required = false, other, scale } = question || {}, picks = hasChoices(type);
      const choices = picks && Array.isArray(question.choices) ? question.choices.map((choice) => pair(choice, itemLimits.option, true)) : [];
      const title = pair(question?.title, itemLimits.detail, true), about = pair(question?.body, itemLimits.detail);
      if (!own(questionTypes, type) || !title || !about || typeof required !== "boolean" || (picks && (choices.length < 2 || choices.length > itemLimits.choices || choices.includes(null)))) return null;
      const labels = type === "scale" ? [0, 1].map((end) => pair(scale?.labels?.[end], itemLimits.option)) : [];
      if (type === "scale" && (!whole(scale?.low, 0, 1) || !whole(scale.high, 2, 10) || labels.includes(null))) return null;
      // What isn't used is left out, so surveys made before these parts existed still compare as unchanged.
      return { type, title, required, ...(picks && { choices }), ...(about.some(Boolean) && { body: about }),
        ...(other === true && ["one", "many"].includes(type) && { other }), ...(type === "scale" && { scale: { low: scale.low, high: scale.high, labels } }) };
    });
    if (data.questions.includes(null)) return "questions";
    // How many questions show at a time.
    data.each = input.each ?? 1;
    if (!whole(data.each, 1, itemLimits.questions)) return "each";
  }
  return data;
}

async function manage(body, { storage, db, now, credentials, access }) {
  const log = (what, detail) => storage.transaction((tx) => logActivity(tx, credentials.user, what, detail));
  const nameOf = (data) => (data.title[0] || data.title[1]).slice(0, 120);
  if (body.action === "moderate") {
    const table = { post: "ufcsa_hub_posts", eat: "ufcsa_hub_eats", review: "ufcsa_hub_reviews" }[body.target];
    if (!table || !validId(body.id)) return invalid();
    if (!access.publish) return reply({ error: "publish" }, 403);
    const { meta } = await db.prepare(`DELETE FROM ${table} WHERE id=?`).bind(body.id).run();
    if (!meta.changes) return missing();
    await log("Removed from Student Hub", { eat: "Restaurant", review: "Restaurant comment", post: "Member post" }[body.target]);
    return reply({ deleted: true });
  }
  if (body.action === "eat-save") {
    if (!access.publish) return reply({ error: "publish" }, 403);
    const data = cleanEat(body), { results } = await db.prepare("SELECT id, data FROM ufcsa_hub_eats").all();
    if (typeof data === "string") return invalid(data);
    if (body.id !== undefined && !results.some((row) => row.id === body.id)) return missing();
    if (listed(results, data.name, body.id)) return reply({ error: "taken" }, 409);
    if (body.id === undefined && results.length >= eatLimits.total) return reply({ error: "full" }, 409);
    const saved = body.id === undefined ? await db.prepare("INSERT INTO ufcsa_hub_eats (author,created,data) VALUES ('',?,?) RETURNING id").bind(Date.now(), JSON.stringify(data)).first()
      : await db.prepare("UPDATE ufcsa_hub_eats SET data=? WHERE id=? RETURNING id").bind(JSON.stringify(data), body.id).first();
    if (!saved) return missing();
    await log(body.id === undefined ? "Added a Student Hub restaurant" : "Edited a Student Hub restaurant", data.name[0] || data.name[1]);
    return reply(saved, body.id === undefined ? 201 : 200);
  }
  const row = body.id === undefined ? null : validId(body.id) && await db.prepare("SELECT * FROM ufcsa_hub_items WHERE id=? AND kind<>'stamp'").bind(body.id).first();
  if (row === null ? body.action !== "save" : !row) return missing();
  // Drafts are open to every editor. Anything visitors can see needs publish rights, as for posts.
  if (!access.publish && !(body.action === "save" && (body.status ?? "draft") === "draft" && (!row || row.status === "draft")) &&
      !(body.action === "discard" && row?.status === "draft")) return reply({ error: "publish" }, 403);

  if (body.action === "save") {
    const kind = row?.kind ?? body.kind, { status = row?.status ?? "draft", opens = "", closes = "" } = body;
    if (!own(itemKinds, kind)) return invalid("kind");
    if (!["draft", "open", "closed", ...(kind === "raffle" ? ["paused"] : [])].includes(status)) return invalid("status");
    if (!validMinute(opens)) return invalid("opens");
    if (!validMinute(closes) || (closes && opens >= closes)) return invalid("closes");
    if (kind === "raffle" && status !== "closed" && closes && closes <= now) return invalid("closes");
    if (row && row.updated !== body.updated) return reply({ error: "stale" }, 409);
    const data = cleanItem(kind, body.data);
    if (typeof data === "string") return invalid(data);
    if (row && row.kind === "survey" && row.status !== "draft" && JSON.stringify(JSON.parse(row.data).questions) !== JSON.stringify(data.questions) &&
        await db.prepare("SELECT 1 FROM ufcsa_hub_entries WHERE item=? LIMIT 1").bind(row.id).first()) return reply({ error: "answered" }, 409);
    if (row && JSON.parse(row.winners).length && (status !== "closed" || JSON.stringify(JSON.parse(row.data).prizes) !== JSON.stringify(data.prizes))) return reply({ error: "drawn" }, 409);
    const image = status !== "draft" && await publishImages(storage, credentials, data);
    if (image) return image;
    const updated = Math.max(Date.now(), (row?.updated ?? 0) + 1);
    const saved = row
      ? await db.prepare("UPDATE ufcsa_hub_items SET status=?, opens=?, closes=?, data=?, updated=? WHERE id=? AND updated=? RETURNING id").bind(status, opens, closes, JSON.stringify(data), updated, row.id, row.updated).first()
      : await db.prepare("INSERT INTO ufcsa_hub_items (kind,status,opens,closes,created,updated,author,data) VALUES (?,?,?,?,?,?,?,?) RETURNING id").bind(kind, status, opens, closes, Date.now(), updated, credentials.user, JSON.stringify(data)).first();
    if (!saved) return reply({ error: "stale" }, 409);
    await log((row ? "Edited " : "Created ") + itemKinds[kind][0].toLowerCase(), nameOf(data));
    return reply({ ...saved, updated }, row ? 200 : 201);
  }
  const data = JSON.parse(row.data), label = itemKinds[row.kind][0].toLowerCase();
  if (body.action === "status") {
    if (!["draft", "open", "closed", ...(row.kind === "raffle" ? ["paused"] : [])].includes(body.status)) return invalid("status");
    if (body.status !== "closed" && JSON.parse(row.winners).some((winner) => winner.prize >= 0)) return reply({ error: "drawn" }, 409);
    if (body.status === "paused" && stateOf(row, now) !== "open") return reply({ error: "closed" }, 409);
    const image = body.status !== "draft" && await publishImages(storage, credentials, data);
    if (image) return image;
    // Opening or closing by hand wins over a time that has already passed.
    const closes = body.status === "open" && row.closes && row.closes <= now ? "" : row.closes, opens = body.status === "open" && row.opens > now ? "" : row.opens;
    await db.prepare("UPDATE ufcsa_hub_items SET status=?, opens=?, closes=?, updated=updated+1 WHERE id=?").bind(body.status, opens, closes, row.id).run();
    if (body.status === "closed") await drawEnded(db, now);
    await log({ draft: "Hid ", open: "Opened ", closed: "Closed ", paused: "Paused " }[body.status] + label, nameOf(data));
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
    next = [...winners, { prize, member: hat[fairPick(hat.length)], code: claimCode(), at: Date.now() }];
  }
  const { meta } = await db.prepare("UPDATE ufcsa_hub_items SET winners=?, updated=updated+1 WHERE id=? AND winners=?").bind(JSON.stringify(next), row.id, row.winners).run();
  if (!meta.changes) return reply({ error: "stale" }, 409);
  await log(body.action === "draw" ? "Drew a raffle winner" : "Returned a raffle prize", nameOf(data));
  const last = next.at(-1), named = await namesFor(storage, [last.member], body.lang === "zh");
  return reply({ winner: body.action === "draw" ? { prize, code: last.code, ...named(last.member) } : null });
}

const claimCode = () => Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[fairPick(31)]).join("");
// Draws every prize of raffles that draw by themselves, once they have ended. It runs when somebody next looks, and only
// the first look can write the winners.
async function drawEnded(db, now) {
  const { results } = await db.prepare(`SELECT id, data FROM ufcsa_hub_items i WHERE kind='raffle' AND winners='[]' AND (status='closed' OR (status='open' AND closes<>'' AND closes<=?))
    AND json_extract(data,'$.auto')=1 AND EXISTS (SELECT 1 FROM ufcsa_hub_entries WHERE item=i.id)`).bind(now).all();
  for (const row of results) {
    const hat = (await db.prepare("SELECT member FROM ufcsa_hub_entries WHERE item=?").bind(row.id).all()).results.map((entry) => entry.member), winners = [];
    for (const [prize, { count }] of JSON.parse(row.data).prizes.entries())
      for (let i = 0; i < count && hat.length; i++) winners.push({ prize, member: hat.splice(fairPick(hat.length), 1)[0], code: claimCode(), at: Date.now() });
    await db.prepare("UPDATE ufcsa_hub_items SET winners=?, status='closed', updated=updated+1 WHERE id=? AND winners='[]'").bind(JSON.stringify(winners), row.id).run();
  }
}

// An index from 0 to size - 1, each equally likely.
function fairPick(size) {
  const [value] = crypto.getRandomValues(new Uint32Array(1)), limit = 2 ** 32 - 2 ** 32 % size;
  return value < limit ? value % size : fairPick(size);
}

// Pictures of contestants and prizes become public together with the vote or raffle.
async function publishImages(storage, credentials, data) {
  const ids = [...new Set((data.options || data.prizes || []).map(({ image }) => mediaId(image)).filter(Boolean))];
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
