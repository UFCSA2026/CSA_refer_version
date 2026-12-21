// Run against local Wrangler only. Read the simulated outbox instead of sending real mail.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { globSync, readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";

const base = "http://localhost:" + (Number(process.env.TEST_PORT) || 8787);
const email = "checkin-" + randomUUID() + "@ufl.edu";
const files = () => globSync(".wrangler/tmp/email/*/email-text/*.txt");
const call = (route, payload) => fetch(base + "/api/check-in/" + route, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(payload),
});

async function requestCode() {
  const before = new Set(files());
  assert.equal((await call("send-code", { email })).status, 202);
  for (let i = 0; i < 40; i++) {
    for (const file of files()) {
      if (before.has(file)) continue;
      const message = readFileSync(file, "utf8");
      const match = message.match(/UFCSA check-in code: ([0-9A-F]{8})/);
      if (match) return match[1];
    }
    await delay(200);
  }
  assert.fail("Missing check-in code in local email outbox");
}

assert.equal((await call("send-code", { email: "student@example.com" })).status, 400);
const first = await requestCode();
const wrong = first === "00000000" ? "11111111" : "00000000";
assert.equal((await call("verify", { email, code: wrong })).status, 400);
assert.deepEqual(await (await call("verify", { email, code: first })).json(),
  { checkedIn: true, already: false });
assert.equal((await call("verify", { email, code: first })).status, 400);
const second = await requestCode();
assert.deepEqual(await (await call("verify", { email, code: second })).json(),
  { checkedIn: true, already: true });
console.log("UF email validation, check-in, replay protection and repeat check-in passed.");
