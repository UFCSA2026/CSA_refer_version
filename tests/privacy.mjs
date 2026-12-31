// Run against disposable local Wrangler. TEST_MANAGER_PASSWORD=... node tests/privacy.mjs
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { globSync, readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { countGuess, forgetGuesses, guessedTooOften, inlineScript, isSealed, seal, securityHeaders, unseal, withoutPersonal } from "../privacy.js";
import { forumByline } from "../public/member-fields.js";

/* Sealed text can't be read or repeated, and older plain text still opens. */
const saved = new Map(), storage = { transaction: (run) => run({ get: async (key) => saved.get(key), put: async (key, value) => saved.set(key, value) }) };
const sealed = await seal(storage, "微信 lin-2028");
assert(isSealed(sealed) && !sealed.includes("lin") && sealed !== await seal(storage, "微信 lin-2028"));
assert.deepEqual([await unseal(storage, sealed), await unseal(storage, "old plain"), await seal(storage, ""), await unseal(storage, sealed.slice(0, -6) + "AAAAA=")], ["微信 lin-2028", "old plain", "", ""]);

/* The chat drops personal details and keeps years, dates and prices. */
assert.equal(withoutPersonal("I'm lin@ufl.edu, (352) 555-0100, UFID 1234-5678 or 12345678, 微信电话13812345678"), "I'm [email], [phone], UFID [ID number] or [ID number], 微信电话[phone]");
for (const kept of ["2026-2027 board", "on 2026-09-01 at 18:30", "20260901", "a $1200 rent in 32608", "MAC2311"]) assert.equal(withoutPersonal(kept), kept);

/* Guessing passwords stops after a while, for that visitor first. */
const from = (ip) => new Request("http://localhost", { headers: { "CF-Connecting-IP": ip } });
for (let i = 0; i < 10; i++) countGuess(from("1.1.1.1"), "a@ufl.edu", 1000);
assert.deepEqual([guessedTooOften(from("1.1.1.1"), "a@ufl.edu", 2000), guessedTooOften(from("2.2.2.2"), "a@ufl.edu", 2000), guessedTooOften(from("1.1.1.1"), "a@ufl.edu", 1e6)], [true, false, false]);
forgetGuesses(from("1.1.1.1"), "a@ufl.edu");
assert(!guessedTooOften(from("1.1.1.1"), "a@ufl.edu", 2000));

/* Real names are shortened on the big screen. */
assert.deepEqual(forumByline({ english: "Jamie Lin", chinese: "林月" }, { mode: "real" }, "Gator 1").map((line) => line.screen), ["Jamie L.", "林＊＊"]);
assert.equal(forumByline({ english: "Jamie Lin" }, { mode: "web", webName: "Blue" }, "Gator 1")[0].screen, undefined);

/* The one inline script matches the policy, and files served without the Worker carry the same headers. */
const [, script] = readFileSync("public/hub-page.js", "utf8").match(/<script>([^]*?)<\/script>/);
assert.equal(inlineScript, "sha256-" + createHash("sha256").update(script).digest("base64"), "update inlineScript in privacy.js and public/_headers");
const file = readFileSync("public/_headers", "utf8");
for (const [name, value] of Object.entries(securityHeaders)) assert(file.includes(`  ${name}: ${value}\n`), name + " in public/_headers");

const base = "http://localhost:" + (Number(process.env.TEST_PORT) || 8787), net = "10.9." + Math.floor(Math.random() * 250) + ".";
let calls = 0;
async function call(path, body, token, status = 200) {
  const response = await fetch(base + "/api/" + path, { method: body ? "POST" : "GET", body: body && JSON.stringify(body),
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": net + (++calls % 250), ...(token && { Authorization: "Bearer " + token }) } });
  const text = await response.text();
  assert.equal(response.status, status, path + " " + text.slice(0, 200));
  return JSON.parse(text);
}
for (const path of ["/", "/en", "/en/forum", "/first-week", "/admin", "/api/site", "/script.js", "/nothing-here"]) {
  const { headers } = await fetch(base + path);
  for (const [name, value] of Object.entries(securityHeaders)) assert.equal(headers.get(name), value, name + " on " + path);
}

const files = () => globSync(".wrangler/tmp/email/*/email-text/*.txt");
async function join(settings) {
  const email = randomUUID() + "@ufl.edu", password = "privacy-" + randomUUID(), before = new Set(files());
  await call("signup", { email });
  let code;
  for (let i = 0; i < 50 && !code; i++) {
    await delay(200);
    for (const path of files()) if (!before.has(path)) code ||= readFileSync(path, "utf8").match(/form: (\w+)/)?.[1];
  }
  const { token } = await call("verify-email", { email, code, password, confirmation: password }, null, 201);
  await call("me", { english: "Jamie Lin", chinese: "林月", degree: "Undergrad", year: "2028", major: "Physics", gender: "Female", bio: "" }, token);
  await call("me", { action: "forum-settings", ...settings }, token);
  return { email, password, token };
}
const amy = await join({ mode: "real", webName: "" }), ben = await join({ mode: "web", webName: "Ben" });
const { token: owner } = await call("login", { username: "president", password: process.env.TEST_MANAGER_PASSWORD, portal: "admin" });

/* Contacts still reach the two sides of a match, and nobody else. */
const mark = randomUUID().slice(0, 8);
const post = await call("hub", { action: "post", kind: "market", category: "sell", title: "Desk " + mark, body: "", contact: "wx-" + mark, price: "$5" }, amy.token, 201);
const seen = async ({ token }) => (await call("hub?view=board&kind=market", null, token)).items.find(({ id }) => id === post.id);
assert.equal((await seen(ben)).contact, undefined);
await call("hub", { action: "join", id: post.id, note: "ben-" + mark }, ben.token);
assert.deepEqual([(await seen(ben)).contact, (await seen(amy)).people[0].note], ["wx-" + mark, "ben-" + mark]);

/* The big screen shows a shortened name. */
const raffle = await call("hub", { action: "save", kind: "raffle", status: "open", data: { title: ["R " + mark, ""], body: ["", ""], prizes: [{ name: ["P", ""], count: 1 }] } }, owner, 201);
await call("hub", { action: "enter", id: raffle.id, on: true }, amy.token);
assert.deepEqual((await call("hub?view=show&id=" + raffle.id)).item.names, ["Jamie L."]);

/* Deleting an account needs the password and takes everything with it. */
const talk = await call("forum", { action: "post", section: "confessions", title: "Hello " + mark, body: "Hi" }, amy.token, 201);
await call("me", { action: "delete-account", current: "wrong" }, amy.token, 403);
await call("me", { action: "delete-account", current: amy.password }, amy.token);
await call("me", null, amy.token, 403);
await call("login", { username: amy.email, password: amy.password }, null, 401);
for (let i = 0; i < 40 && (await seen(ben) || (await call("hub?view=show&id=" + raffle.id)).item.total); i++) await delay(500);
assert.equal(await seen(ben), undefined);
assert.equal((await call("hub?view=show&id=" + raffle.id)).item.total, 0);
await call("forum?section=confessions&thread=" + talk.id, null, ben.token, 404);
assert(!JSON.stringify(await call("accounts", null, owner)).includes(amy.email));
await call("me", { action: "delete-account", current: process.env.TEST_MANAGER_PASSWORD }, owner, 403);
await call("hub", { action: "discard", id: raffle.id }, owner);
await call("me", { action: "delete-account", current: ben.password }, ben.token);
console.log("Encryption, security headers, sign-in guard, big-screen names and account deletion passed.");
