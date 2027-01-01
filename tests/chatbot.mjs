// Run against disposable local Wrangler. TEST_MANAGER_PASSWORD=... node tests/chatbot.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { botLimit, memberFits } from "../public/member-fields.js";

// People filters: a board member is a member too, and a major counts however it was typed.
const everyone = { group: "", degree: "", major: "", year: "" };
const lin = { membership: "board", profile: { degree: "Undergrad", major: " Computer  science ", year: "2027" } };
const fits = (row, chosen) => memberFits(row, { ...everyone, ...chosen });
assert(fits(lin, {}) && fits({}, {}) && fits(lin, { group: "member" }) && fits(lin, { group: "board", degree: "Undergrad", major: "computer science", year: "2027" }));
assert(!fits(lin, { group: "none" }) && fits({ membership: "student" }, { group: "none" }) && !fits({ membership: "member" }, { group: "board" }));
assert(!fits(lin, { degree: "PhD" }) && !fits(lin, { major: "art" }) && !fits(lin, { year: "2028" }) && !fits({}, { year: "2027" }));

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
const [manager, drafter, editor, viewer] = [await person("manager", true), await person("manager", false), await person("editor", true), await person("viewer", false)];

// Only Web Managers and the President can read or change it.
for (const token of [undefined, "student:a@ufl.edu." + "0".repeat(64)]) for (const body of [undefined, { body: "x", updated: 0 }]) assert.equal((await api("chatbot", body, token)).status, 401);
for (const token of [editor, viewer]) for (const body of [undefined, { body: "x", updated: 0 }]) assert.equal((await api("chatbot", body, token)).status, 403);

const before = await api("chatbot", undefined, owner), text = "Fee " + randomUUID() + "\n\nTen dollars. 每年十美元。";
assert.equal((await api("chatbot", undefined, drafter)).status, 200);
assert.equal((await api("chatbot", { body: text, updated: before.updated }, drafter)).status, 403, "saving needs the right to publish");
for (const body of [5, undefined, "x".repeat(botLimit + 1), "a\0b"]) assert.deepEqual(Object.values(await api("chatbot", { body, updated: before.updated }, manager)).slice(0, 3), [400, "invalid", "body"]);
const saved = await api("chatbot", { body: "  " + text.replaceAll("\n", "\r\n") + "  ", updated: before.updated }, manager);
assert.deepEqual([saved.status, saved.body], [200, text]);
assert.equal((await api("chatbot", undefined, owner)).body, text);
assert.equal((await api("chatbot", { body: "other", updated: before.updated }, owner)).error, "stale");
// A long Chinese text fits, and it can be emptied.
const long = await api("chatbot", { body: "汉".repeat(botLimit), updated: saved.updated }, owner);
assert.equal(long.body.length, botLimit);
const empty = await api("chatbot", { body: "", updated: long.updated }, owner);
assert.deepEqual([empty.status, empty.body], [200, ""]);
await api("chatbot", { body: before.body, updated: empty.updated }, owner);
console.log("The chatbot's text, who may edit it, and the People filters passed.");
