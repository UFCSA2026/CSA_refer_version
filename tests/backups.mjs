import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
const base =
  "http://localhost:" + (Number(process.env.TEST_PORT) || 8787) + "/api/";
let token;
async function call(path, method = "GET", body, status = 200) {
  const res = await fetch(base + path, {
    method,
    redirect: "error",
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      "Content-Type": body instanceof Buffer ? "image/png" : "application/json",
    },
    body: body instanceof Buffer ? body : JSON.stringify(body),
  });
  assert.equal(res.status, status, path);
  return res.headers.get("content-type")?.startsWith("image/")
    ? Buffer.from(await res.arrayBuffer())
    : res.json();
}
await call("backups", "GET", undefined, 401);
const original = await call("site");
token = (
  await call("login", "POST", {
    username: "President",
    password: process.env.TEST_MANAGER_PASSWORD,
    portal: "admin",
  })
).token;
const photo = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);
const edited = structuredClone(original);
edited.data.hero.image = (await call("media", "POST", photo, 201)).path;
const draft = { ...edited, revision: (await call("draft"))?.revision ?? null };
const { revision } = await call("draft", "PUT", draft);
assert.deepEqual((await call("draft")).data, edited.data);
await call("draft", "PUT", draft, 409);
assert.deepEqual(await call("site"), original);
await call("site", "PUT", edited, 409);
const { version } = await call("site", "PUT", { ...edited, revision });
assert.equal(await call("draft"), null);
await call("site", "PUT", { version, data: original.data });
for (let i = 0; i < 30 && (await call("backups")).pending; i++) await wait(500);
const { versions, pending } = await call("backups");
assert.equal(pending, false);
const entry = versions.find((item) => item.version === version);
assert(entry);
assert.equal(entry.actor, "president");
assert(entry.changes.includes("hero"));
await call("backups", "POST", { id: entry.id, label: "Test checkpoint" });
assert.equal(
  (await call("backups")).versions.find((item) => item.id === entry.id).label,
  "Test checkpoint",
);
const log = await call("activity");
assert(
  log.some(
    (e) => e.actor === "president" && e.action === "Published v" + version,
  ),
);
assert(!JSON.stringify(log).includes(token));
assert(!JSON.stringify(log).includes(process.env.TEST_MANAGER_PASSWORD));
const url = "backups?id=" + entry.id;
assert.deepEqual(await call(url), edited.data);
assert.deepEqual(
  await call(url + "&photo=" + edited.data.hero.image.slice(7)),
  photo,
);
assert.deepEqual((await call("site")).data, original.data);
console.log("Draft, conflict, archive and photo recovery passed");
