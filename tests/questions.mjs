// Run against disposable local Wrangler. TEST_MANAGER_PASSWORD=... node tests/questions.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { withinLimit } from "../partner-message.js";

const base = "http://localhost:" + (Number(process.env.TEST_PORT) || 8787);
const from = "10.7." + Math.floor(Math.random() * 250) + ".";
let calls = 0;
async function call(body, { token, ip = from + ++calls, query = "" } = {}) {
  const response = await fetch(base + "/api/questions" + query, { method: body ? "POST" : "GET", body: body && JSON.stringify(body),
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip, ...(token && { Authorization: "Bearer " + token }) } });
  return { status: response.status, ...await response.json().catch(() => null) };
}
const { token } = await (await fetch(base + "/api/login", { method: "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": from + 200 },
  body: JSON.stringify({ username: process.env.TEST_MANAGER || "President", password: process.env.TEST_MANAGER_PASSWORD, portal: "admin" }) })).json();
assert(token);
const open = async () => (await call()).items, all = async () => (await call(null, { token, query: "?all" })).items;

// Anyone can ask; a bad question or address says which field to fix.
const mark = randomUUID(), asked = `Where do I park? <b>${mark}</b>`;
for (const [body, field, status = 400] of [[{ question: " a " }, "question"], [{ question: 5 }, "question"], [{ question: "x".repeat(601) }, "question"], [{ question: asked, email: "nope" }, "email"], [{ question: asked, email: "a@b.com\nx" }, "email"], [{ question: "What the fuck is this" }, "question", 422]]) {
  const result = await call(body);
  assert.deepEqual([result.status, result.field], [status, field], JSON.stringify(body).slice(0, 80));
}
assert.equal((await call({ question: "spam " + mark, website: "https://spam.example" })).status, 200);
assert.equal((await call({ question: asked, email: "Student@Example.com", lang: "en" })).status, 200);
assert.equal((await call({ question: "停车在哪里？" + mark, lang: "zh" })).status, 200);
const mine = (await all()).filter((item) => item.asked.includes(mark));
assert.equal(mine.length, 2, "the trap field stores nothing");
const [english, chinese] = [mine.find(({ lang }) => lang === "en"), mine.find(({ lang }) => lang === "zh")];
assert.equal(english.email, "student@example.com");
assert.deepEqual(english.question, [asked, ""]);
assert.equal(chinese.question[0], "");

// Only editors read or answer them, and nobody else learns that one is waiting.
for (const bad of [undefined, "admin:President." + "0".repeat(64), "student:a@ufl.edu." + "0".repeat(64)]) {
  assert.equal((await call(null, { token: bad, query: "?all" })).status, 401);
  for (const action of ["save", "delete"]) assert.equal((await call({ action, id: english.id, question: ["a", "a"], answer: ["b", "b"], publish: true }, { token: bad })).status, 401);
}
assert(!JSON.stringify(await open()).includes(mark));

// The FAQ needs both languages, and never carries an address.
const save = (more) => call({ action: "save", id: english.id, question: ["Where can I park?", "在哪里停车？"], answer: ["Ask TAPS.", ""], ...more }, { token });
assert.deepEqual([(await save({ publish: true })).field, (await open()).some(({ id }) => id === english.id)], ["answer1", false]);
assert.equal((await save()).item.published, false);
assert.equal((await save({ answer: ["Ask TAPS.", "请咨询 TAPS。"], publish: true })).item.published, true);
const shown = (await open()).find(({ id }) => id === english.id);
assert.deepEqual(shown, { id: english.id, title: ["Where can I park?", "在哪里停车？"], body: ["Ask TAPS.", "请咨询 TAPS。"] });
assert.equal((await save({ answer: ["", ""] })).item.answered, null);
assert(!(await open()).some(({ id }) => id === english.id), "taking it off the FAQ hides it");
for (const { id } of mine) assert.equal((await call({ action: "delete", id }, { token })).deleted, true);
assert.equal((await call({ action: "delete", id: english.id }, { token })).status, 404);

// Five an hour from one visitor.
const values = new Map(), storage = { get: async (key) => values.get(key), put: async (key, value) => values.set(key, value), transaction: (run) => run(storage) };
const visitor = (ip) => new Request(base, { headers: { "CF-Connecting-IP": ip } }), now = Date.now();
for (let i = 0; i < 5; i++) assert(await withinLimit(visitor("10.0.0.1"), storage, "question", now));
assert(!await withinLimit(visitor("10.0.0.1"), storage, "question", now));
assert(await withinLimit(visitor("10.0.0.2"), storage, "question", now));
assert(await withinLimit(visitor("10.0.0.1"), storage, "partner", now), "partner messages are counted apart");
assert(await withinLimit(visitor("10.0.0.1"), storage, "question", now + 3601e3));
console.log("Student questions: asking, answering, publishing, privacy and limits passed.");
