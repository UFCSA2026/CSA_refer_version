// Run against disposable local Wrangler. TEST_MANAGER_PASSWORD=... node tests/chatbot.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { botLink, memberFits } from "../public/member-fields.js";

// People filters: a board member is a member too, and a major counts however it was typed.
const everyone = { group: "", degree: "", major: "", year: "" };
const lin = { membership: "board", profile: { degree: "Undergrad", major: " Computer  science ", year: "2027" } };
const fits = (row, chosen) => memberFits(row, { ...everyone, ...chosen });
assert(fits(lin, {}) && fits({}, {}) && fits(lin, { group: "member" }) && fits(lin, { group: "board", degree: "Undergrad", major: "computer science", year: "2027" }));
assert(!fits(lin, { group: "none" }) && fits({ membership: "student" }, { group: "none" }) && !fits({ membership: "member" }, { group: "board" }));
assert(!fits(lin, { degree: "PhD" }) && !fits(lin, { major: "art" }) && !fits(lin, { year: "2028" }) && !fits({}, { year: "2027" }));
assert(["/en/events", "https://ufl.edu/a?b=1"].every(botLink));
for (const bad of ["//evil.example", "/\\evil.example", "http://ufl.edu", "javascript:alert(1)", "https://a b", "ufl.edu"]) assert(!botLink(bad), bad);

const base = "http://localhost:" + (Number(process.env.TEST_PORT) || 8787), from = "10.11." + Math.floor(Math.random() * 250) + ".";
let calls = 0;
async function api(path, body, token) {
  const response = await fetch(base + "/api/" + path, { method: body ? "POST" : "GET", body: body && JSON.stringify(body),
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": from + ++calls, ...(token && { Authorization: "Bearer " + token }) } });
  return { status: response.status, ...await response.json().catch(() => null) };
}
const current = process.env.TEST_MANAGER_PASSWORD, login = async (username, password) => (await api("login", { username, password, portal: "admin" })).token;
const owner = await login(process.env.TEST_MANAGER || "President", current);
assert(owner);
const person = async (level, publish) => {
  const email = randomUUID() + "@ufl.edu", password = "test-" + randomUUID();
  assert.equal((await api("accounts", { action: "create", email, current, password, confirmation: password, english: "Chatbot test", role: "admin", level, upload: true, publish }, owner)).status < 300, true);
  return login(email, password);
};
const [writer, viewer] = [await person("editor", false), await person("viewer", false)];
const mark = randomUUID(), entry = { action: "save", topic: "membership", title: "Fee " + mark, body: " Ten dollars.\n每年十美元。 ", link: "/en/contact", members: false, active: true };
const mine = ({ items }) => items.find(({ title }) => title.includes(mark));

// Nobody outside the dashboard can read or change it.
for (const token of [undefined, "student:a@ufl.edu." + "0".repeat(64)]) for (const body of [undefined, entry]) assert.equal((await api("chatbot", body, token)).status, 401);
for (const body of [undefined, entry]) assert.equal((await api("chatbot", body, viewer)).status, 403);

for (const [bad, field] of [[{ topic: "x" }, "topic"], [{ title: " " }, "title"], [{ title: "x".repeat(201) }, "title"], [{ body: 5 }, "body"], [{ body: "x".repeat(3001) }, "body"], [{ link: "javascript:alert(1)" }, "link"]]) {
  const result = await api("chatbot", { ...entry, ...bad }, owner);
  assert.deepEqual([result.status, result.field], [400, field]);
}

// Editors who can't publish write entries that stay off until someone turns them on.
assert.equal((await api("chatbot", entry, writer)).error, "publish");
let saved = mine(await api("chatbot", { ...entry, active: false }, writer));
assert.deepEqual([saved.active, saved.body, saved.members], [false, "Ten dollars.\n每年十美元。", false]);
const old = saved;
saved = mine(await api("chatbot", { ...saved, action: "save", active: true }, owner));
assert(saved.active && saved.id === old.id);
assert.equal((await api("chatbot", { ...old, action: "save", active: true }, owner)).error, "stale");
for (const body of [{ ...saved, action: "save", active: false }, { action: "delete", id: saved.id, updated: saved.updated }]) assert.equal((await api("chatbot", body, writer)).error, "publish");
assert.equal(mine(await api("chatbot", { action: "delete", id: saved.id, updated: saved.updated }, owner)), undefined);
assert.equal((await api("chatbot", { action: "delete", id: saved.id, updated: saved.updated }, owner)).status, 404);
console.log("Chatbot data, its permissions and the People filters passed.");
