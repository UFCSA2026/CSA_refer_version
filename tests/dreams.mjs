// Run only against disposable local Wrangler state. Nothing in production changes.
// node tests/dreams.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { existsSync, globSync, readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { calendarHtml } from "../public/calendar-view.js";
import { calendarDefaults, dreamLimit, dreamList } from "../public/event-calendar.js";
import { eventStyles, styleFor, styleOf } from "../public/event-styles.js";
import { layoutFor } from "../public/layout.js";
import { problemAt } from "../public/schema.js";
import { describeProblem } from "../public/schema-message.js";


/* Every design is complete and its picture is drawn. Titles in either language choose one. */
for (const [key, { name, ...colours }] of Object.entries(eventStyles)) {
  assert(name.length === 2 && name.every(Boolean) && existsSync(`public/art/event-${key}.webp`), key);
  for (const part of ["paper", "ink", "edge"]) assert.match(colours[part], /^#[0-9a-f]{6}$/, key);
  // Words on a design are easy to read.
  const light = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((sum, c, i) => sum + c * [.2126, .7152, .0722][i], 0);
  const [a, b] = [light(colours.paper), light(colours.ink)];
  assert((Math.max(a, b) + .05) / (Math.min(a, b) + .05) >= 7, key + " contrast");
}
for (const [title, style] of [[["Board Game Night", ""], "boardgame"], [["", "中秋晚会"], "moon"], [["A Cappella Auditions", ""], "music"], [["Fall Orientation", ""], "welcome"], [["", "包饺子"], "dumpling"], [["Something else", ""], "classic"],
  ...calendarDefaults.dreams.filter(({ key }) => key !== "gator-games").flatMap(({ title: [en, zh], style }) => [[[en, ""], style], [["", zh], style]])])
  assert.equal(styleFor(title), style, title.join(""));
assert.equal(styleOf({ title: ["Movie", "电影"], style: "tea" }), "tea");
assert.equal(styleOf({ title: ["Movie", "电影"], style: "toString" }), "movie");

const event = { day: "2027-06-05", title: ["Movie night", "电影之夜"], start: "18:00", end: "", details: ["", ""], body: ["", ""], link: "", photos: [], style: "tea" };
const dream = { key: "tea-day", title: ["Tea <day>", "茶会"], body: ["Sit down", "坐下来"], image: "/1.jpg", alt: ["", ""], style: "tea" };
const page = (extra, home = false) => calendarHtml({ hidden: false, items: [event], ...extra }, "en", {}, new Date("2027-06-05T14:00Z"), home);
assert.match(page({}), /data-scene.*class="lantern-town".*planner-event ev[^>]*data-style="tea".*data-dream="valentines-matchmaking"/s);
assert.match(page({ dreams: [dream] }), /data-dream="tea-day".*<img[^>]*src="\/1\.jpg".*Tea &lt;day&gt;/s);
assert.doesNotMatch(page({ dreams: [] }) + page({ showDreams: false }) + page({}, true), /dream-events/);
assert.doesNotMatch(page({}, true), /data-scene|lantern-town/);
// No empty gallery above the calendar. The scene stays when the pictures are hidden.
assert.doesNotMatch(page({}), /lantern-walk/);
assert.match(page({ showGallery: false }), /class="lantern-town"/);

/* A site saved with the first starting ideas shows the current ones, and keeps the board's own. Other lists stay as saved. */
const names = (list) => list.map(({ key }) => key), current = names(calendarDefaults.dreams);
assert.deepEqual(names(dreamList()), current);
assert.deepEqual(names(dreamList([{ ...dream, key: "hotpot-night" }, dream])), [...current, "tea-day"]);
assert.deepEqual(names(dreamList([dream])), ["tea-day"]);
assert.deepEqual(names(dreamList([dream, { ...dream, key: "gator-sport-day" }])), ["tea-day", "food-fest"]);
assert.deepEqual(dreamList([]), []);
assert.doesNotMatch(page({ dreams: [{ ...dream, key: "springs-float" }] }), /springs-float/);

/* A ranking: one numbered idea on each line, with its score between the arrows. */
assert.match(page({}), /class="dream-rank">1<.*data-vote="1".*class="dream-score">0<.*data-vote="-1".*class="dream-rank">2</s);

/* What the editor saves. */
const data = JSON.parse(readFileSync("public/content.json", "utf8"));
data.layout = structuredClone(layoutFor(data));
const calendar = data.layout.pages.find((item) => item.slug === "events").calendar;
Object.assign(calendar, { items: [event], dreams: structuredClone(calendarDefaults.dreams), dreamTitle: ["Ideas", "点子"], dreamIntro: ["", ""], showDreams: true });
assert.equal(problemAt(data), null);
calendar.items[0].style = "neon";
assert.match(describeProblem(data, problemAt(data)), /event design/);
delete calendar.items[0].style;
calendar.dreams[1].title[1] = "";
assert.match(describeProblem(data, problemAt(data)), /Dream Events/);
calendar.dreams[1] = calendar.dreams[0];
assert(problemAt(data));
calendar.dreams = Array.from({ length: dreamLimit + 1 }, (_, i) => ({ ...dream, key: "idea-" + i }));
assert(problemAt(data));
console.log("Event designs and Dream Events content passed.");

/* Voting. */
const base = "http://localhost:" + (Number(process.env.TEST_PORT) || 8787);
let calls = 0;
async function call(path, body, token, status = 200) {
  const response = await fetch(base + "/api/" + path, {
    method: body === undefined ? "GET" : "POST", redirect: "error",
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": "10.4.7." + ++calls, ...(token && { Authorization: "Bearer " + token }) }, body: JSON.stringify(body),
  });
  const text = await response.text();
  assert.equal(response.status, status, `${path} ${text.slice(0, 200)}`);
  return JSON.parse(text);
}
const files = () => globSync(".wrangler/tmp/email/*/email-text/*.txt");
async function student() {
  const email = randomUUID() + "@ufl.edu", password = randomUUID(), before = new Set(files());
  await call("signup", { email, portal: "student" });
  let code;
  for (let i = 0; i < 40 && !code; i++) {
    await delay(150);
    for (const file of files()) if (!before.has(file)) code ||= readFileSync(file, "utf8").match(/form: (\w+)/)?.[1];
  }
  const { token } = await call("verify-email", { email, password, confirmation: password, code }, null, 201);
  assert.equal((await call("dreams", { dream: "beach-day", vote: 1 }, token, 403)).error, "profile");
  await call("me", { english: "Private Name", degree: "Undergrad", year: "2027", major: "Physics", gender: "Female" }, token);
  return token;
}
const id = calendarDefaults.dreams[0].key;
const start = (await call("dreams")).votes[id] || [0, 0];
assert.equal((await call("dreams", { dream: id, vote: 1 }, null, 401)).error, "login");
const amy = await student(), ben = await student();
const vote = async (token, value) => { const { votes, mine } = await call("dreams", { dream: id, vote: value }, token); return [votes[0] - start[0], votes[1] - start[1], mine]; };
assert.deepEqual(await vote(amy, 1), [1, 0, 1]);
assert.deepEqual(await vote(amy, 1), [1, 0, 1], "a member counts once");
assert.deepEqual(await vote(ben, -1), [1, 1, -1]);
assert.deepEqual(await vote(ben, 1), [2, 0, 1]);
assert.equal((await call("dreams", undefined, ben)).mine[id], 1);
assert.deepEqual((await call("dreams")).mine, {});
assert.doesNotMatch(JSON.stringify(await call("dreams", undefined, amy)), /Private|@/);
assert.deepEqual(await vote(amy, 0), [1, 0, 0]);
assert.deepEqual(await vote(ben, 0), [0, 0, 0]);
for (const value of [2, "1", null, 1.5]) await call("dreams", { dream: id, vote: value }, amy, 400);
for (const key of ["not-listed", "__proto__", 7, undefined]) await call("dreams", { dream: key, vote: 1 }, amy, 404);
console.log("Dream Events voting passed.");
