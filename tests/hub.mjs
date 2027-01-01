// Run only against disposable local Wrangler state. Nothing in production changes.
// TEST_MANAGER_PASSWORD=... node tests/hub.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { globSync, readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { ufLocalMinute } from "../public/event-calendar.js";
import { firstEats } from "../hub-eats.js";
import { answerFits, cuisineGroups, cuisineNames, cuisineOf, cuisines, eatLimits, itemKinds, levels, postLimits, scoreLimit } from "../public/hub-fields.js";
import { choice, grips, plainLook, sets, slots, tidyLook, wardrobe, wear } from "../public/gator-wardrobe.js";
import { sceneArt } from "../public/hub-scenes.js";
import { parts, sculpt } from "../public/gator-model.js";

/* Animations have names of their own: a second one with the same name silently replaces the first on every page that loads both. */
const motions = globSync("public/*.css").flatMap((file) => [...readFileSync(file, "utf8").matchAll(/@keyframes ([\w-]+)/g)].map(([, name]) => name));
assert.deepEqual(motions.filter((name, at) => motions.indexOf(name) !== at), [], "no two animations share a name");

/* The wardrobe: every item is complete, in both languages, and can be sculpted. */
const used = new Set();
for (const [slot] of slots) for (const [key, item] of Object.entries(wardrobe[slot])) {
  assert(item.name.length === 2 && item.name.every(Boolean), slot + " " + key + " has both names");
  for (const pair of item.colours || []) for (const hex of pair) assert.match(hex, /^#([0-9a-f]{3}){1,2}$/i);
  for (const [mesh, , , tint] of item.layers || []) {
    assert(wear[mesh], "missing shape " + mesh);
    assert(typeof tint === "string" ? /^#[0-9a-f]{6}$/i.test(tint) : tint === 0 || tint === 1);
    used.add(mesh);
  }
}
for (const { meshes = [] } of Object.values(grips)) for (const mesh of meshes) { assert(wear[mesh], mesh); used.add(mesh); }
assert.deepEqual(Object.keys(wear).filter((mesh) => !used.has(mesh) || parts[mesh]), [], "every shape is worn, under a name of its own");
for (const mesh of ["crown", "longGown", "blade"]) assert(sculpt(wear[mesh]).index.length > 900);
// Every backdrop is drawn, every held item has a hand that fits, and every outfit has something to say.
for (const scene of Object.keys(wardrobe.scene)) if (scene !== "moon") { const art = sceneArt(scene); assert(art.includes("<svg") && !/undefined|NaN/.test(art), "backdrop " + scene); }
for (const [key, item] of Object.entries(wardrobe.hand)) assert(!item.grip || grips[item.grip], key + " is held");
const spoken = readFileSync("public/hub-dresser.js", "utf8"), outfits = Object.values(sets).flatMap(Object.entries);
assert.equal(new Set(outfits.map(([key]) => key)).size, outfits.length, "every outfit has a key of its own");
for (const [key] of outfits) assert(new RegExp("\\b" + key + ": \\[\"").test(spoken), key + " says something");
assert.equal(wardrobe.friend, undefined);
for (const { name, wear: pieces } of outfits.map(([, outfit]) => outfit)) {
  assert(name.every(Boolean));
  for (const [slot, value] of Object.entries(pieces)) assert.equal(tidyLook(pieces)[slot], value, slot + " " + value);
}
assert.deepEqual(tidyLook({ hat: "nothing", top: "hoodie.99", __proto__: { back: "cape" }, scene: "toString" }), { ...plainLook(), top: "hoodie." + (wardrobe.top.hoodie.colours.length - 1), back: "cape" });
assert.equal(choice("hat", "constructor").key, "none");

const base = "http://localhost:" + (Number(process.env.TEST_PORT) || 8787);
let calls = 0;
async function call(path, body, token, status = 200, retry = true) {
  const response = await fetch(base + "/api/" + path, {
    method: body === undefined ? "GET" : "POST", redirect: "error",
    // A new address each time, as this suite sends more in a minute than one person would.
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": "10.0." + (++calls >> 8) + "." + (calls & 255), ...(token && { Authorization: "Bearer " + token }) }, body: JSON.stringify(body),
  });
  if (response.status === 429 && retry) {
    await delay(61000);
    return call(path, body, token, status, false);
  }
  const text = await response.text();
  assert.equal(response.status, status, `${path} ${JSON.stringify(body)?.slice(0, 120)} ${text.slice(0, 200)}`);
  return JSON.parse(text);
}
let reader;
const view = (query, token = reader, status) => call("hub?view=" + query, undefined, token, status);
const act = (body, token, status) => call("hub", body, token, status);

const files = () => globSync(".wrangler/tmp/email/*/email-text/*.txt");
async function student(english) {
  const email = randomUUID() + "@ufl.edu", password = randomUUID(), before = new Set(files());
  await call("signup", { email, portal: "student" });
  let code;
  for (let i = 0; i < 40 && !code; i++) {
    await delay(150);
    for (const file of files()) if (!before.has(file)) code ||= readFileSync(file, "utf8").match(/form: (\w+)/)?.[1];
  }
  const first = await call("verify-email", { email, password, confirmation: password, code }, null, 201);
  for (const path of ["hub?view=home", "forum?section=resources"]) await call(path, undefined, first.token, 403);
  await call("hub", { action: "post" }, first.token, 403);
  await call("me", { english, degree: "Undergrad", year: "2027", major: "Physics", gender: "Female" }, first.token);
  const { token } = await call("login", { username: email, password });
  return { email, token };
}
const [amy, ben, cam] = [await student("Amy Private"), await student("Ben Private"), await student("Cam Private")];
// Only the big screen can be read without an account.
for (const query of ["home", "board&kind=buddy", "eats", "games"]) await view(query, null, 401);
reader = cam.token;
const { token: owner } = await call("login", { username: process.env.TEST_MANAGER || "President", password: process.env.TEST_MANAGER_PASSWORD, portal: "admin" });
const now = ufLocalMinute(new Date()), today = now.slice(0, 10), tag = randomUUID().slice(0, 6);
const after = (days) => new Date(Date.parse(today + "T00:00Z") + days * 864e5).toISOString().slice(0, 10);

/* Boards. */
const ride = { action: "post", kind: "carpool", category: "offer", from: "UF Reitz Union", to: "Orlando MCO " + tag, day: after(3), time: "09:30", seats: 1, price: "$15", body: "One suitcase each", contact: "wechat-amy" };
await act(ride, undefined, 401);
await act(ride, owner, 401);
for (const [field, value] of Object.entries({ kind: "taxi", category: "sell", from: " ", day: after(-1), time: "25:00", seats: 0, contact: "", price: "x".repeat(postLimits.price + 1), body: 7 }))
  assert.equal((await act({ ...ride, [field]: value }, amy.token, 400)).field, field);
const { id } = await act(ride, amy.token, 201);
const find = async (token, zh) => (await view("board&kind=carpool" + (zh ? "&lang=zh" : ""), token)).items.find((item) => item.id === id);
const visitor = await find();
assert.deepEqual([visitor.to, visitor.seats, visitor.joined, visitor.mine, visitor.inside], [ride.to, 1, 0, false, false]);
assert(!("contact" in visitor) && !("people" in visitor), "visitors don't see contact details");
assert(!("contact" in await find(ben.token)), "nor do members who haven't joined");
for (const secret of [amy.email, "Amy Private", ride.contact]) assert(!JSON.stringify(visitor).includes(secret));
await act({ action: "join", id, note: "me" }, amy.token, 409);
await act({ action: "join", id, note: "" }, ben.token, 400);
const seats = await Promise.all([ben, cam].map(({ token }) => fetch(base + "/api/hub", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ action: "join", id, note: "wechat-rider" }) })));
assert.deepEqual(seats.map((r) => r.status).sort(), [200, 409], "the last seat goes to one person");
const rider = seats[0].ok ? ben : cam, other = rider === ben ? cam : ben;
assert.equal((await find(rider.token)).contact, ride.contact);
assert(!("people" in await find(rider.token)));
assert.deepEqual((await find(amy.token)).people.map((person) => person.note), ["wechat-rider"]);
await act({ action: "leave", id }, rider.token);
await act({ action: "close", id, closed: true }, rider.token, 404);
await act({ action: "close", id, closed: true }, amy.token);
await act({ action: "join", id, note: "late" }, other.token, 409);
await act({ action: "delete", id }, ben.token, 404);
await act({ action: "moderate", target: "post", id }, amy.token, 401);
await act({ action: "moderate", target: "post", id }, owner);
assert.equal(await find(), undefined);
const buddy = await act({ action: "post", kind: "buddy", category: "food", title: "Hot pot " + tag, seats: 3, contact: "amy" }, amy.token, 201);
assert.equal((await view("home")).latest.buddy, "Hot pot " + tag);
assert((await view("board&kind=buddy&category=food")).items.some((item) => item.id === buddy.id));
assert(!(await view("board&kind=buddy&category=game")).items.some((item) => item.id === buddy.id));
await view("board&kind=buddy&category=offer", undefined, 400);
await act({ action: "delete", id: buddy.id }, amy.token);
for (let i = 0; i < 5; i++) await act({ action: "post", kind: "market", category: "sell", title: "Lamp " + i + tag, price: "$5", contact: "amy" }, amy.token, 201);
assert.equal((await act({ action: "post", kind: "market", category: "sell", title: "Lamp", contact: "amy" }, amy.token, 409)).error, "full");
for (const item of (await view("board&kind=market", amy.token)).items) if (item.mine) await act({ action: "delete", id: item.id }, amy.token);

/* What the board runs. Drafts stay private; opening and closing decide what members can do. */
const made = [];
const create = async (kind, data, more = {}) => {
  const saved = await act({ action: "save", kind, status: "open", data: { title: [kind + " " + tag, ""], ...data }, ...more }, owner, 201);
  made.push(saved.id);
  return saved;
};
const item = async (kind, id, token) => (await view("items&kind=" + kind, token)).items.find((entry) => entry.id === id);
await act({ action: "save", kind: "news", data: { title: ["x", ""] } }, amy.token, 401);
await view("manage", amy.token, 401);
await view("manage", null, 401);
for (const [kind, field, data] of [["news", "title", { title: ["", ""] }], ["news", "link", { title: ["a", ""], link: "javascript:alert(1)" }], ["raffle", "prizes", { title: ["a", ""], prizes: [] }],
  ["vote", "options", { title: ["a", ""], options: [{ id: "a", title: ["A", ""] }], max: 1, policy: "live" }], ["survey", "questions", { title: ["a", ""], questions: [{ type: "one", title: ["Q", ""], choices: [["one", ""]] }] }]])
  assert.equal((await act({ action: "save", kind, data }, owner, 400)).field, field);
const news = await create("news", { body: ["Bring a friend", "带上朋友"], link: "/en/events" }, { status: "draft" });
// The front page also has the newest line for every tile.
{
  const { latest } = await view("home");
  for (const [kind, line] of Object.entries(latest)) assert.ok(["games", "forum", "eats", "vote", "raffle", "survey", "buddy", "carpool", "market"].includes(kind) && line, kind);
}
const headline = async () => (await view("home")).news.find((entry) => entry.id === news.id);
assert.equal(await headline(), undefined);
await act({ action: "status", id: news.id, status: "open" }, owner);
await act({ action: "pin", id: news.id, pinned: true }, owner);
assert.deepEqual([(await headline()).pinned, (await headline()).body[1]], [true, "带上朋友"]);

const option = (id) => ({ id, title: ["Singer " + id, ""], body: ["", ""], image: "" });
const contest = { options: ["a", "b", "c"].map(option), max: 2, policy: "voted" };
const vote = await create("vote", contest);
assert.equal((await view("home")).latest.vote[0], "vote " + tag);
await act({ action: "vote", id: vote.id, picks: ["a"] }, undefined, 401);
for (const picks of [[], ["a", "a"], ["a", "b", "c"], ["z"], "a"]) await act({ action: "vote", id: vote.id, picks }, amy.token, 400);
await act({ action: "vote", id: vote.id, picks: ["a", "b"] }, amy.token);
await act({ action: "vote", id: vote.id, picks: ["b"] }, amy.token);
await act({ action: "vote", id: vote.id, picks: ["b", "c"] }, ben.token);
assert.equal((await item("vote", vote.id, cam.token)).tally, undefined, "results wait for your own vote");
const voted = await item("vote", vote.id, amy.token);
assert.deepEqual([voted.tally, voted.total, voted.picks], [{ b: 2, c: 1 }, 2, ["b"]], "a changed vote counts once");
assert.equal((await view("show&id=" + vote.id, null)).item.tally, undefined);
assert.equal((await act({ action: "save", id: vote.id, updated: 1, data: { title: ["x", ""], ...contest } }, owner, 409)).error, "stale");
await act({ action: "status", id: vote.id, status: "closed" }, owner);
await act({ action: "vote", id: vote.id, picks: ["a"] }, cam.token, 409);
assert.deepEqual((await view("show&id=" + vote.id, null)).item.tally, { b: 2, c: 1 });
assert.deepEqual((await view("results&id=" + vote.id, owner)).tally, { b: 2, c: 1 });

// A contestant's picture goes public with the vote, and can't be removed while the vote uses it.
const upload = await fetch(base + "/api/media?library=1&publish=0", { method: "POST", headers: { "Content-Type": "image/jpeg", Authorization: "Bearer " + owner }, body: readFileSync(new URL("../public/1.jpg", import.meta.url)) });
const picture = await upload.json(), seenBy = () => fetch(base + picture.path).then((response) => response.status);
assert.equal(upload.status, 201);
const album = await create("vote", { ...contest, options: [{ ...option("a"), image: picture.path }, option("b")] }, { status: "draft" });
assert.notEqual(await seenBy(), 200);
await act({ action: "status", id: album.id, status: "open" }, owner);
assert.equal(await seenBy(), 200);
assert.deepEqual((await call("library", { action: "delete", id: picture.id }, owner, 409)).where, ["vote:vote " + tag]);
await act({ action: "discard", id: album.id }, owner);
made.splice(made.indexOf(album.id), 1);
await call("library", { action: "delete", id: picture.id }, owner);

const raffle = await create("raffle", { prizes: [{ name: ["Boba card", "奶茶卡"], count: 2 }] });
for (const { token } of [amy, ben]) await act({ action: "enter", id: raffle.id, on: true }, token);
await act({ action: "enter", id: raffle.id, on: true }, amy.token);
await act({ action: "enter", id: raffle.id, on: true }, cam.token);
await act({ action: "enter", id: raffle.id, on: false }, cam.token);
assert.equal((await act({ action: "draw", id: raffle.id, prize: 0 }, owner, 409)).error, "open");
await act({ action: "status", id: raffle.id, status: "closed" }, owner);
await act({ action: "draw", id: raffle.id, prize: 0 }, amy.token, 401);
const first = await act({ action: "draw", id: raffle.id, prize: 0 }, owner);
await act({ action: "undraw", id: raffle.id, prize: 0, code: first.winner.code }, owner);
const second = await act({ action: "draw", id: raffle.id, prize: 0 }, owner);
assert.notEqual(second.winner.code, first.winner.code);
assert.equal((await act({ action: "draw", id: raffle.id, prize: 0 }, owner, 409)).error, "empty", "nobody wins twice, and a returned prize goes to somebody else");
const seen = await Promise.all([amy, ben, cam].map(async ({ token }) => (await item("raffle", raffle.id, token)).winners));
assert.equal(seen[2].length, 1);
assert.deepEqual(seen.map((list) => list.filter((winner) => winner.me && winner.code === second.winner.code).length).sort(), [0, 0, 1], "only the winner sees the claim code");
assert(!JSON.stringify(await view("show&id=" + raffle.id, null)).includes(second.winner.code));

// A raffle with a passcode that draws by itself: start, pause, resume, end.
{
  const prizes = [{ name: ["Mug", "杯子"], count: 1 }, { name: ["Sticker", ""], count: 5 }], data = { title: ["auto " + tag, ""], prizes, passcode: " Gator 88 ", auto: true };
  for (const [field, bad] of [["passcode", { passcode: "abc" }], ["passcode", { passcode: "x".repeat(31) }], ["prizes", { prizes: [{ ...prizes[0], image: "https://evil.example/a.png" }] }]])
    assert.equal((await act({ action: "save", kind: "raffle", data: { ...data, ...bad } }, owner, 400)).field, field);
  assert.equal((await act({ action: "save", kind: "raffle", closes: "2020-01-01T10:00", data }, owner, 400)).field, "closes");
  const raffle = await create("raffle", data, { status: "draft" }), id = raffle.id, mine = (token) => item("raffle", id, token), status = (status, code) => act({ action: "status", id, status }, owner, code);
  const enter = (who, passcode, code) => act({ action: "enter", id, on: true, passcode }, who.token, code);
  assert.equal(await mine(amy.token), undefined, "nobody sees it before it starts");
  await enter(amy, "gator 88", 404);
  await status("paused", 409);
  await status("open");
  const shown = await mine(amy.token);
  assert.deepEqual([shown.state, shown.locked, shown.winners], ["open", true, []]);
  assert(!JSON.stringify([shown, await view("show&id=" + id, null)]).includes("Gator 88"), "the passcode never reaches students");
  for (const wrong of [undefined, "", "gator 8", 5]) assert.equal((await enter(amy, wrong, 403)).error, "passcode");
  await enter(amy, "ＧＡＴＯＲ 88");
  await status("paused");
  assert.equal((await enter(ben, "gator 88", 409)).error, "paused");
  assert.equal((await mine(amy.token)).state, "paused");
  await status("open");
  await enter(ben, "gator 88");
  for (let i = 0; i < 8; i++) await enter(cam, "guess", 403);
  assert.equal((await enter(cam, "gator 88", 429)).error, "tries");
  await status("closed");
  const [forAmy, forBen, forCam] = await Promise.all([amy, ben, cam].map(({ token }) => mine(token)));
  assert.deepEqual([forAmy.state, forAmy.winners.length, forCam.winners.filter((winner) => winner.me || winner.code).length], ["closed", 2, 0]);
  const prizesWon = [forAmy, forBen].map(({ winners }) => winners.find((winner) => winner.me));
  assert.deepEqual([prizesWon.map(({ prize }) => prize).sort(), prizesWon.every(({ code }) => /^[A-Z2-9]{6}$/.test(code))], [[0, 1], true], "everyone wins at most once, first prizes first");
  assert.deepEqual((await mine(amy.token)).winners, forAmy.winners, "the winners are drawn once");
  assert.equal((await status("open", 409)).error, "drawn");
  const kept = (await view("manage", owner)).items.find((entry) => entry.id === id);
  assert.deepEqual([kept.drawn, kept.data.passcode, kept.status], [true, "Gator 88", "closed"]);
  assert.equal((await act({ action: "save", id, updated: kept.updated, status: "open", data }, owner, 409)).error, "drawn");
  await act({ action: "save", id, updated: kept.updated, data: { ...data, title: ["renamed " + tag, ""] } }, owner);
  assert.equal((await mine(amy.token)).winners.length, 2);
}
const survey = await create("survey", { questions: [
  { type: "one", title: ["How was it?", ""], required: true, choices: [["Great", ""], ["OK", ""]] }, { type: "many", title: ["Snacks", ""], choices: [["A", ""], ["B", ""], ["C", ""]] },
  { type: "stars", title: ["Rate it", ""] }, { type: "text", title: ["Ideas", ""] }] });
for (const answers of [[null, [], null, ""], [2, [], null, ""], [0, [0, 0], null, ""], [0, [], 6, ""], [0, [], null, 5], [0]]) await act({ action: "answer", id: survey.id, answers }, amy.token, 400);
await act({ action: "answer", id: survey.id, answers: [0, [0, 2], 5, "More dumplings"] }, amy.token);
const report = await view("results&id=" + survey.id, owner);
assert.deepEqual([report.answers, report.people], [[[0, [0, 2], 5, "More dumplings"]], undefined], "answers come without names");
const kept = (await view("manage", owner)).items.find((entry) => entry.id === survey.id);
assert.equal((await act({ action: "save", id: survey.id, updated: kept.updated, data: { ...kept.data, questions: kept.data.questions.slice(1) } }, owner, 409)).error, "answered");
assert.equal(kept.data.each, 1);
assert.deepEqual(kept.data.questions[0], { type: "one", title: ["How was it?", ""], required: true, choices: [["Great", ""], ["OK", ""]] }, "unused parts aren't stored");
await act({ action: "save", id: survey.id, updated: kept.updated, data: { ...kept.data, title: ["New title", ""], each: 3 } }, owner);
const again = await item("survey", survey.id, amy.token);
assert.deepEqual([again.title[0], again.each, again.answers], ["New title", 3, [0, [0, 2], 5, "More dumplings"]], "a member gets their own answers back to change them");
assert.equal((await item("survey", survey.id, ben.token)).answers, undefined);

// Every kind of question, with the same rules on the page and the server.
const choices = [["A", ""], ["B", ""]], kindsOf = [{ type: "short", title: ["S", ""], required: true }, { type: "menu", title: ["M", ""], choices }, { type: "one", title: ["O", ""], choices, other: true },
  { type: "many", title: ["N", ""], choices, other: true, body: ["Help", ""] }, { type: "scale", title: ["L", ""], scale: { low: 0, high: 10, labels: [["No", ""], ["Yes", ""]] } }, { type: "date", title: ["D", ""] }];
const wide = await create("survey", { questions: kindsOf, each: 2 }), good = ["hi", 1, "Pears", [0, "Plums"], 0, "2026-02-28"];
for (const [i, bad] of [[0, ""], [0, "  "], [0, "x".repeat(201)], [1, 2], [1, "A"], [2, "x".repeat(101)], [2, 2], [3, ["a", "b"]], [3, [0, 0]], [3, 0], [4, 11], [4, "5"], [5, "2026-02-30"], [5, "soon"]]) {
  assert(!answerFits(kindsOf[i], bad), JSON.stringify(bad));
  assert.equal((await act({ action: "answer", id: wide.id, answers: good.with(i, bad) }, amy.token, 400)).question, i);
}
await act({ action: "answer", id: wide.id, answers: good }, amy.token);
assert.deepEqual((await view("results&id=" + wide.id, owner)).answers, [good]);
for (const [field, data] of [["questions", { questions: [{ ...kindsOf[4], scale: { low: 3, high: 5 } }] }], ["questions", { questions: [{ ...kindsOf[1], choices: [["A", ""]] }] }], ["each", { questions: kindsOf, each: 0 }]])
  assert.equal((await act({ action: "save", kind: "survey", data: { title: ["a", ""], ...data } }, owner, 400)).field, field);

/* Restaurants and games. */
assert.deepEqual(["sichuan", "cantonese", "northern", "hotpot", "korean"].map(cuisineOf), ["chinese", "chinese", "chinese", "chinese", "korean"]);
assert(!("sichuan" in cuisineGroups) && Object.keys(cuisines).every((key) => cuisineGroups[cuisineOf(key)] && cuisineNames[key].every(Boolean)));
const place = { action: "eat", name: ["Noodle " + tag, "面 " + tag], cuisine: "northern", level: "dinein", price: 2, dish: "Beef noodles", address: "" };
for (const wrong of [{ price: 5 }, { level: "buffet" }, { cuisine: "moon" }, { name: ["", " "] }, { address: "x".repeat(eatLimits.address + 1) }]) await act({ ...place, ...wrong }, amy.token, 400);
assert.equal((await act({ ...place, dish: "bullshit" }, amy.token, 422)).error, "language");
const eat = await act(place, amy.token, 201);
assert.equal((await act({ ...place, name: ["", "面" + tag] }, ben.token, 409)).error, "taken");
const eatNow = async (who) => (await view("eats", who.token)).items.find((item) => item.id === eat.id);
const rating = { action: "rate", id: eat.id, taste: 5, service: 4, place: 3, body: "Great broth" };
for (const wrong of [{ taste: 0 }, { service: 6 }, { place: undefined }, { taste: 4.5 }, { body: "x".repeat(eatLimits.comment + 1) }, { id: 0 }]) await act({ ...rating, ...wrong }, ben.token, 400);
assert.equal((await act({ ...rating, body: "This place is shit" }, ben.token, 422)).error, "language");
await act({ ...rating, id: 99999999 }, ben.token, 404);
await act(rating, null, 401);
assert.deepEqual([(await eatNow(ben)).total, (await eatNow(ben)).score], [0, undefined]);
await act(rating, ben.token);
await act({ ...rating, taste: 4, service: 2 }, ben.token);
await act({ ...rating, taste: 2, service: 2, place: 1, body: "" }, cam.token);
const rated = await eatNow(ben);
assert.deepEqual([rated.total, rated.comments, rated.taste, rated.service, rated.place, rated.level, rated.own], [2, 1, 3, 2, 2, "dinein", false], "one rating each, the last one counts");
assert.deepEqual([rated.mine.taste, rated.mine.body, (await eatNow(amy)).mine, (await eatNow(amy)).own], [4, "Great broth", null, true]);
const said = (await view("reviews&id=" + eat.id, cam.token)).items;
assert.deepEqual([said.length, said[0].body, said[0].mine, "member" in said[0]], [1, "Great broth", false, false]);
await act({ action: "uneat", id: eat.id }, amy.token, 404);
await act({ action: "unrate", id: eat.id }, cam.token);
await act({ action: "unrate", id: eat.id }, cam.token, 404);
// The board edits the list and removes comments and places.
await view("eats-desk", amy.token, 401);
const fix = { action: "eat-save", id: eat.id, name: ["Noodle House " + tag, ""], cuisine: "chinese", level: "finedining", dish: "", address: "1 Main St" };
await act(fix, amy.token, 401);
assert.equal((await act({ ...fix, level: "x" }, owner, 400)).field, "level");
await act({ ...fix, id: 99999999 }, owner, 404);
await act(fix, owner);
const added = await act({ ...fix, id: undefined, name: ["Second " + tag, ""] }, owner, 201);
assert.equal((await act({ ...fix, name: ["second-" + tag, ""] }, owner, 409)).error, "taken");
assert.deepEqual([(await eatNow(ben)).name[0], (await eatNow(ben)).level, (await eatNow(ben)).total], ["Noodle House " + tag, "finedining", 1]);
const desk = await view("eats-desk", owner), comment = desk.reviews.find((review) => review.body === "Great broth" && review.name[0] === fix.name[0]);
assert(desk.items.length > 100 && firstEats.every((first) => cuisines[first.cuisine] && levels[first.level]));
await act({ action: "moderate", target: "review", id: comment.id }, owner);
assert.equal((await eatNow(ben)).total, 0);
await act({ action: "uneat", id: eat.id }, ben.token, 404);
await act({ action: "uneat", id: eat.id }, amy.token);
await act({ action: "moderate", target: "eat", id: added.id }, owner);
await act({ action: "heart", id: 1, on: true }, amy.token, 400);
await act({ action: "score", score: scoreLimit + 1 }, amy.token, 400);
for (const action of ["riddle", "stamp"]) assert.equal((await act({ action }, amy.token, 400)).field, "action", "the earlier games are gone");
assert.equal((await act({ action: "save", kind: "stamp", data: { title: ["x", ""] } }, owner, 400)).field, "kind");
await act({ action: "score", score: 40 }, amy.token);
await act({ action: "score", score: 12 }, amy.token);
assert.equal((await view("games", amy.token)).best, 40);
{
  // The list holds ten. Repeated runs on one local database fill it.
  const { ranking } = await view("games", amy.token);
  assert(ranking.some((row) => row.me && row.score === 40) || (ranking.length === 10 && ranking.every((row) => row.score >= 40)));
  assert((await view("home")).latest.games >= 40);
}

for (const id of made) await act({ action: "discard", id }, owner);
assert(!(await view("manage", owner)).items.some((entry) => made.includes(entry.id)));
assert.equal(Object.keys(itemKinds).length, 4);
console.log("Student Hub wardrobe, boards, votes, raffles, surveys, stamps, restaurants and games passed.");
