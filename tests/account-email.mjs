// What people are told when an account email can't be sent. node tests/account-email.mjs
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// Wrangler reads JSON imports by itself; Node wants them marked.
registerHooks({ load: (url, context, next) => next(url, url.endsWith(".json") ? { ...context, importAttributes: { type: "json" } } : context) });
const { letter } = await import("../email-letter.js");
const { handleAuth } = await import("../editor-auth.js");

const map = new Map(), db = { get: async (key) => map.get(key), put: async (key, value) => map.set(key, value), delete: async (keys) => [keys].flat().forEach((key) => map.delete(key)), transaction: (run) => run(db) };
let failure, sent = [], waiting = [];
const env = { EDITOR_ORIGIN: "https://example.org", AUTH_LIMIT: { limit: async () => ({ success: true }) },
  ACCOUNT_EMAIL: { send: async (message) => { if (failure) throw Object.assign(Error("refused for someone@ufl.edu"), { code: failure }); sent.push(message); } } };
const call = async (path, email) => {
  const response = await handleAuth(new Request("https://example.org", { method: "POST", body: JSON.stringify({ email, portal: "student" }) }), "/api/" + path, db, env, { waitUntil: (work) => waiting.push(work) });
  return [response.status, await response.json()];
};
const quiet = console.error, logs = [];
console.error = (line) => logs.push(line);

/* A refused email is reported with its reason, logged without the address, and can be tried again at once. */
for (const [path, email] of [["signup", "a@ufl.edu"], ["request-signup", "a@example.com"], ["check-in/send-code", "a@ufl.edu"]]) {
  failure = "E_RECIPIENT_PLAN_RESTRICTED";
  assert.deepEqual(await call(path, email), [502, { error: "mail", reason: failure }], path);
  assert.equal(map.size, 0, "the lost code is dropped");
  failure = "someone@ufl.edu";
  assert.equal((await call(path, email))[1].reason, "E_UNKNOWN");
  failure = "";
  assert((await call(path, email))[0] < 300);
  map.clear();
}
assert(sent.every(({ from, text, html }) => from.name.startsWith("UFCSA") && text.includes("ufcsa.org") && html.includes("ufcsa.org")));
assert(sent[0].html.includes(sent[0].text.match(/form: (\w{8})/)[1]) && !/<(script|img)/.test(sent[0].html), "both versions hold the code");
assert.match(letter("<b>\n\nOpen https://x.org/?a=1&b=2", { link: "https://x.org/?a=1&b=2" }).html, /&lt;b&gt;.*<a href="https:\/\/x\.org\/\?a=1&amp;b=2"/);
assert(logs.length === 6 && !logs.join().includes("@"));

/* The owner of an address that is in use gets a note, and the page answers as for any other. */
sent = [];
map.set("member:b@ufl.edu", { verified: true, role: "student" });
map.set("application:c@example.com", {});
assert.deepEqual(await call("signup", "b@ufl.edu"), [200, true]);
assert.deepEqual(await call("request-signup", "c@example.com"), [200, true]);
assert.deepEqual(sent.map(({ to, subject }) => [to, subject]), [["b@ufl.edu", "You already have a UFCSA account"], ["c@example.com", "UFCSA already has your request"]]);
assert(sent.every(({ text }) => !/form: \w+/.test(text)), "no code");
await call("signup", "b@ufl.edu");
assert.equal(sent.length, 2, "one email a minute");

/* A reset never shows whether an account exists. */
failure = "E_SENDER_NOT_VERIFIED";
assert.deepEqual([await call("forgot-password", "b@ufl.edu"), await call("forgot-password", "nobody@ufl.edu")], [[200, true], [200, true]]);
await Promise.all(waiting);
console.error = quiet;
console.log("Account email failures, notes and retries passed.");
