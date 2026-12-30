// Run only against disposable local Wrangler state: it replaces and removes the stored handbook.
// TEST_MANAGER_PASSWORD=... node tests/handbook.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { globSync, readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { handbookLimit } from "../public/layout.js";

const base = "http://localhost:" + (Number(process.env.TEST_PORT) || 8787);
const from = "10.4." + Math.floor(Math.random() * 250) + ".";
let calls = 0;
const post = async (path, body) => (await fetch(base + "/api/" + path, { method: "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": from + ++calls }, body: JSON.stringify(body) })).json();
const book = (method, token, body, query = "") => fetch(base + "/api/handbook" + query, { method, body, headers: { ...(token && { Authorization: "Bearer " + token }), ...(body && { "Content-Type": "application/pdf" }) } });
const status = async (...options) => { const response = await book(...options); await response.arrayBuffer(); return response.status; };

const files = () => globSync(".wrangler/tmp/email/*/email-text/*.txt"), before = new Set(files());
const email = randomUUID() + "@ufl.edu", password = randomUUID();
await post("signup", { email, portal: "student" });
let code;
for (let i = 0; i < 40 && !code; i++) {
  await delay(150);
  for (const file of files()) if (!before.has(file)) code ||= readFileSync(file, "utf8").match(/form: (\w+)/)?.[1];
}
const { token: student } = await post("verify-email", { email, password, confirmation: password, code });
const { token: owner } = await post("login", { username: process.env.TEST_MANAGER || "President", password: process.env.TEST_MANAGER_PASSWORD, portal: "admin" });
assert(student && owner);

const pdf = "%PDF-1.7\n" + randomUUID();
assert.equal(await status("DELETE", owner), 200);
assert.equal((await (await book("GET", student, undefined, "?info")).json()).size, 0);
assert.equal(await status("GET", student), 404);
// Only editors change it, and only to a PDF of a sensible size.
for (const token of [undefined, student, student + "x"]) for (const method of ["POST", "DELETE"]) assert([401, 403].includes(await status(method, token, method === "POST" ? pdf : undefined)), method);
assert.equal(await status("POST", owner, "<html>"), 415);
assert.equal(await status("POST", owner, Buffer.alloc(handbookLimit + 1)), 413);
assert.equal(await status("POST", owner, pdf), 200);
// Only someone signed in reads it, and nothing on the way may keep a copy.
for (const query of ["", "?info"]) for (const token of [undefined, "student:nobody.secret", student + "x"]) assert.equal(await status("GET", token, undefined, query), 401);
for (const token of [student, owner]) {
  const response = await book("GET", token);
  assert.equal(await response.text(), pdf);
  assert.match(response.headers.get("cache-control"), /private.*no-store/);
  assert.equal(response.headers.get("content-type"), "application/pdf");
}
for (const lang of ["en", "zh"]) assert.match(await (await fetch(`${base}/${lang}/resources`)).text(), /data-handbook data-sign-in=/);
assert.equal(await status("DELETE", owner), 200);
console.log("The student handbook can be read only after signing in and changed only by editors.");
