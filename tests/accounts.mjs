// Run with a local Wrangler dev server in an isolated checkout. This test uses
// Miniflare's simulated messages and never addresses a deployed Worker.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { globSync, readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";

const base = "http://localhost:" + (Number(process.env.TEST_PORT) || 8787);
const call = async (path, body, token, status = 200) => {
  const res = await fetch(base + "/api/" + path, {
    method: body === undefined ? "GET" : "POST",
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
  });
  assert.equal(res.status, status, path);
  return res.json();
};
const files = () => globSync(".wrangler/tmp/email/*/email-text/*.txt");
async function message(path, email, pattern) {
  const before = new Set(files());
  await call(path, { email });
  for (let i = 0; i < 40; i++) {
    await delay(200);
    for (const file of files()) {
      if (before.has(file)) continue;
      const match = readFileSync(file, "utf8").match(pattern);
      if (match) return match[1];
    }
  }
  throw Error("Expected local simulated " + path + " email");
}
const current = process.env.TEST_MANAGER_PASSWORD;
assert(current, "Provide TEST_MANAGER_PASSWORD for a local manager.");
const email = randomUUID() + "@ufl.edu";
const pw = randomUUID();
const replacement = randomUUID();
const account = {
  email,
  english: "Test Student",
  degree: "Undergrad",
  year: "2027",
  major: "Physics",
  gender: "Female",
  password: pw,
  confirmation: pw,
  role: "admin",
};
await call("signup", { email: "not-uf@example.org" }, null, 400);
const code = await message("signup", email, /form: (\w+)/);
const student = await call("verify-email", { ...account, code }, null, 201);
assert.equal(student.canPublish, false);
await call("accounts", undefined, student.token, 403);
await call("me", { ...account, bio: "Test profile" }, student.token);
assert.equal((await call("me", undefined, student.token)).role, "student");
await call(
  "password",
  { current: pw, password: replacement, confirmation: replacement },
  student.token,
);
await call("me", undefined, student.token, 403);
const reset = await message("forgot-password", email, /reset=([0-9a-f]+)/);
await call("reset-password", {
  email,
  token: reset,
  password: pw,
  confirmation: pw,
});
await call(
  "reset-password",
  { email, token: reset, password: pw, confirmation: pw },
  null,
  400,
);
const login = (username, password, status) =>
  call("login", { username, password }, null, status);
const adminLogin = (username, password, status) =>
  call("login", { username, password, portal: "admin" }, null, status);
await adminLogin(email, pw, 403);
const second = await login(email, pw);
assert.equal(
  (await call("me", undefined, second.token)).profile.bio,
  "Test profile",
);
const { token } = await adminLogin(
  process.env.TEST_MANAGER || "manager",
  current,
);
const officer = randomUUID() + "@example.org";
const manage = (data, status) =>
  call("accounts", { email, current, ...data }, token, status);
await manage({
  action: "create",
  english: "Officer",
  email: officer,
  password: pw,
  confirmation: pw,
});
await login(officer, pw, 403);
assert.equal((await adminLogin(officer, pw)).canPublish, true);
await manage({
  action: "update",
  role: "admin",
  disabled: false,
  title: "President",
});
await call("me", undefined, second.token, 403);
const member = await login(email, pw);
const admin = await adminLogin(email, pw);
assert.equal(member.canPublish, false);
assert.equal(admin.canPublish, true);
await call("accounts", undefined, member.token, 403);
await call("accounts", undefined, admin.token);
await call(
  "accounts",
  undefined,
  member.token.replace("student:", "admin:"),
  403,
);
await call("logout", {}, admin.token);
assert.equal((await call("me", undefined, member.token)).role, "student");
await call("accounts", undefined, admin.token, 403);
await manage({ action: "update", role: "student", disabled: true });
await login(email, pw, 401);
await manage({ action: "delete" });
await manage({ action: "delete", email: officer });
console.log("Local account lifecycle passed.");
