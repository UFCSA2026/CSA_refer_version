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
await call("storage", "GET", undefined, 401);
async function synced() {
  for (let i = 0; i < 80; i++) {
    const status = await call("storage");
    if (status.state === "complete") return status.counts;
    await wait(300);
  }
  assert.fail("Sync did not drain");
}
const original = await call("site");
token = (
  await call("login", "POST", {
    username: "President",
    password: process.env.TEST_MANAGER_PASSWORD,
    portal: "admin",
  })
).token;
const initial = await synced();
const photo = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);
const edited = structuredClone(original);
edited.data.hero.image = (await call("media", "POST", photo, 201)).path;
assert.equal((await synced()).media, initial.media + 1);
assert.equal((await fetch(new URL(edited.data.hero.image, base))).status, 404);
const draft = { ...edited, revision: (await call("draft"))?.revision ?? null };
const { revision } = await call("draft", "PUT", draft);
assert.deepEqual((await call("draft")).data, edited.data);
assert((await synced()).drafts > 0);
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
const final = await synced();
assert.equal(final.publications, initial.publications + 2);
assert.equal(final.media, initial.media + 1);
assert.equal(final.drafts, initial.drafts - (draft.revision ? 1 : 0));
console.log("Draft, conflict, archive, photo recovery and storage sync passed");

const timeline = await call("backups?timeline=1");
assert(
  timeline.entries.some(
    (r) => r.id === entry.id && r.label === "Test checkpoint",
  ),
);
assert(
  timeline.entries.some(
    (r) => r.action === "Signed in" && r.actor === "president",
  ),
);
if (timeline.before) {
  const older = await call("backups?timeline=1&before=" + timeline.before);
  assert(
    older.entries.length &&
      older.entries.every((row) => row.cursor < timeline.before),
  );
}
const currentSite = await call("site");
const draftCopy = {
  version: currentSite.version,
  revision: null,
  data: original.data,
};
await call("draft", "PUT", draftCopy);
const restore = { version: currentSite.version, restoreId: entry.id };
await call("site", "PUT", { ...restore, version: 0 }, 409);
await call("site", "PUT", { ...restore, restoreId: "not-a-version" }, 400);
const restored = await call("site", "PUT", { ...restore, data: original.data });
assert.equal(restored.version, currentSite.version + 1);
assert.deepEqual((await call("site")).data, edited.data);
assert.deepEqual((await call("draft")).data, original.data);
await call("site", "PUT", restore, 409);
await call("site", "PUT", {
  version: restored.version,
  revision: (await call("draft")).revision,
  data: original.data,
});
for (let i = 0; i < 40 && (await call("backups")).pending; i++) await wait(400);
const archive = (await call("backups?timeline=1")).entries;
assert(
  archive.some(
    (r) =>
      r.version === restored.version &&
      r.actor === "president" &&
      r.changes.includes("Restored v" + version),
  ),
);
assert(archive.some((r) => r.id === entry.id));
assert.deepEqual((await call("site")).data, original.data);
console.log(
  "Timeline, version conflict protection, restore, preserved draft and audit trail passed",
);
