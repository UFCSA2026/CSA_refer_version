// Run only against disposable local Wrangler state. No production content changes.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
const base = "http://localhost:" + (Number(process.env.TEST_PORT) || 8787);
const photo = readFileSync(new URL("../public/1.jpg", import.meta.url));
async function request(path, token, body, status = 200) {
  const response = await fetch(base + path, {
    redirect: "error",
    method: body ? "POST" : "GET",
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      "Content-Type": Buffer.isBuffer(body) ? "image/jpeg" : "application/json",
    },
    body: !body
      ? undefined
      : Buffer.isBuffer(body)
        ? body
        : JSON.stringify(body),
  });
  assert.equal(response.status, status, path);
  if (response.headers.get("Content-Type")?.startsWith("image"))
    return Buffer.from(await response.arrayBuffer());
  return response.json();
}
const login = async (username, password) =>
  (await request("/api/login", null, { username, password, portal: "admin" }))
    .token;
const current = process.env.TEST_MANAGER_PASSWORD;
const owner = await login("President", current);
const email = randomUUID() + "@example.org",
  pw = randomUUID();
const account = (action, level, upload = false, publish = false) =>
  request("/api/accounts", owner, {
    action,
    email,
    current,
    role: "admin",
    english: "Library Test",
    password: pw,
    confirmation: pw,
    disabled: false,
    level,
    upload,
    publish,
  });
const name = "photo-" + randomUUID();
const url = "/media/" + name;
const post = "/api/media?library=1&slug=" + name;
await request("/api/library", null, null, 401);
await account("create", "viewer");
try {
  let editor = await login(email, pw);
  await request("/api/library", editor, null, 403);
  await account("update", "editor", true, false);
  editor = await login(email, pw);
  await request(post + "&publish=1", editor, photo, 403);
  const draft = await request("/api/media", owner, photo, 201);
  await request("/api/media/" + draft.id, editor, null, 404);
  const shared = await request(post, editor, photo, 201);
  assert.equal(shared.url, url);
  await request(url, null, null, 404);
  await request(post, owner, photo, 409);
  await request("/api/media?library=1&slug=bad%20name", owner, photo, 400);
  const publish = { id: shared.id, action: "publish" };
  await request("/api/library", editor, publish, 403);
  assert.deepEqual(await request("/api/media/" + shared.id, owner), photo);
  const list = (await request("/api/library", editor)).items;
  assert(!list.some((row) => row.id === draft.id));
  assert(list.some((row) => row.id === shared.id));
  await request("/api/library", owner, publish);
  assert.deepEqual(await request(url), photo);
  const rename = { id: shared.id, action: "rename", slug: name + "-new" };
  await request("/api/library", editor, rename, 403);
  await request("/api/library", owner, rename);
  assert.deepEqual(await request(url), photo);
  assert.deepEqual(await request(url + "-new"), photo);
  assert.deepEqual(await request(shared.path), photo);
  assert.equal(
    (await request("/api/library?name=" + name, owner)).url,
    url + "-new",
  );
  await request(post, owner, photo, 409);
  const direct = await request(post + "-direct&publish=1", owner, photo, 201);
  assert.deepEqual(await request(direct.url), photo);
  console.log(
    "Media permissions, drafts, publication, URL collision and durable aliases passed",
  );
} finally {
  await account("delete", "viewer");
}
