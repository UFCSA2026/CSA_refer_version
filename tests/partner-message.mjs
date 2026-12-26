import assert from "node:assert/strict";
import { partnerMessage } from "../partner-message.js";

const values = new Map(), sent = [];
const db = { get: async (key) => values.get(key), put: async (key, value) => values.set(key, value), transaction: (run) => run(db) };
let broken = false;
const env = { ACCOUNT_EMAIL: { send: async (mail) => { if (broken) throw Error("down"); sent.push(mail); } } };
const site = { email: "site@example.org" };
const good = { name: "Ada Li", organization: "Gator Tea", email: "ada@example.com", type: "fundraiser", message: "Hello\n你好", website: "" };
const send = (body, { ip = "1.1.1.1", to = site, at = 1e12, bindings = env } = {}) => partnerMessage(new Request("https://ufcsa.org/api/partner-message", {
  method: "POST", headers: { "CF-Connecting-IP": ip }, body: JSON.stringify(body) }), db, bindings, to, at);

assert.equal((await send(good)).status, 200);
assert.equal(sent[0].to, "site@example.org");
assert.equal(sent[0].replyTo, "ada@example.com");
assert.equal(sent[0].subject, "Partner with us: Gator Tea (Fundraiser)");
for (const text of ["Ada Li", "Gator Tea", "Fundraiser · 筹款活动", "Hello\n你好"]) assert(sent[0].text.includes(text));
// The request can't choose the recipient or add header lines.
await send({ ...good, to: "x@evil.example", organization: "Tea\r\nBcc: x@evil.example" }, { ip: "2", to: { ...site, sponsors: { email: "partners@example.org" } } });
assert.equal(sent[1].to, "partners@example.org");
assert.doesNotMatch(sent[1].subject, /[\r\n]/);
for (const [field, value] of [["name", " "], ["organization", ""], ["email", "nope"], ["email", "a@b.com\nx"], ["type", "constructor"], ["message", ""], ["message", "x".repeat(3001)], ["name", 5]]) {
  const response = await send({ ...good, [field]: value }, { ip: "3" });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).field, field);
}
assert.equal((await send(null)).status, 400);
assert.equal((await send({ ...good, website: "http://spam.example" }, { ip: "4" })).status, 200);
assert.equal(sent.length, 2, "nothing is sent for invalid input or the trap field");
for (let i = 0; i < 4; i++) assert.equal((await send(good)).status, 200);
assert.equal((await send(good)).status, 429, "five an hour for one visitor");
assert.equal((await send(good, { at: 1e12 + 3600001 })).status, 200, "allowed again after an hour");
values.clear();
for (let i = 0; i < 30; i++) assert.equal((await send(good, { ip: "v" + i })).status, 200);
assert.equal((await send(good, { ip: "new" })).status, 429, "thirty an hour for the site");
assert(!JSON.stringify([...values]).includes("Ada"), "messages aren't stored");
values.clear();
broken = true;
const { error } = console; console.error = () => {};
assert.equal((await send(good)).status, 502);
console.error = error;
assert.equal((await send(good, { bindings: {} })).status, 503);
console.log("Partner messages: delivery, validation, limits and failures passed.");
