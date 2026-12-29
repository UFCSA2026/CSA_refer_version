// Run only against disposable local Wrangler state. No production content changes.
// TEST_MANAGER_PASSWORD=... node tests/posts.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const base = "http://localhost:" + (Number(process.env.TEST_PORT) || 8787);
const fixture = (name) => readFileSync(new URL("./fixtures/" + name, import.meta.url), "utf8");
async function request(path, token, body, status = 200) {
  const response = await fetch(base + path, {
    redirect: "error",
    method: body ? "POST" : "GET",
    headers: { ...(token ? { Authorization: "Bearer " + token } : {}), "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  assert.equal(response.status, status, path + " " + (await response.clone().text()).slice(0, 200));
  return response.headers.get("content-type")?.includes("json") ? response.json() : response.text();
}
const owner = (await request("/api/login", null, {
  username: process.env.TEST_MANAGER || "President", password: process.env.TEST_MANAGER_PASSWORD, portal: "admin",
})).token;

const slug = "test-" + Date.now();
const draft = { action: "save", title: "Mid-Autumn Gala 中秋晚会", subtitle: "Lanterns and mooncakes", summary: "Join us.",
  english: { title: "Mid-Autumn Celebration", subtitle: "Lanterns and mooncakes", summary: "Join us." },
  cover: "/board-games.svg", coverAlt: "", slug, status: "draft", body: fixture("xiumi-layout.html") };

// Visitors and anonymous writers.
await request("/api/posts?admin=1", null, null, 401);
await request("/api/posts", null, draft, 401);

// A draft keeps the Xiumi layout but is not public.
const created = await request("/api/posts", owner, draft, 201);
const html = created.post.body;
for (const kept of ["display: flex", "flex-flow: row nowrap", 'background-image: url(&quot;https://img.xiumi.us/',
  "font-family: &quot;PingFang SC&quot;", "<table", "<ul", 'src="https://mmbiz.qpic.cn/', "<svg", "linearGradient".toLowerCase(),
  'fill="url(#g1)"', 'src="https://v.qq.com/', "sandbox=", 'target="_blank"'])
  assert.ok(html.toLowerCase().includes(kept.toLowerCase()), "kept " + kept);
assert.ok(!/<animate/i.test(html), "SVG animation removed");
assert.ok(html.includes("https://example.org/signup") && html.includes("报名 Register") && !/gatorconnect/i.test(html), "GatorConnect link removed, its words kept");
assert.ok(!/data-src|data-ratio|<!--/.test(html), "lazy-load attributes and comments removed");
assert.equal(created.external.length, 2, "external Xiumi background and WeChat image flagged");
await request("/api/posts/" + slug, null, null, 404);
assert.ok(!(await request("/api/posts")).items.some((post) => post.slug === slug));

// Hostile markup loses every script path but keeps text.
const hostile = await request("/api/posts", owner, { ...draft, slug: slug + "-x", body: fixture("hostile.html") }, 201);
const unsafe = hostile.post.body;
for (const pattern of [/<script/i, /<style/i, /onerror|onclick/i, /javascript:/i, /data:text/i, /evil\.example/i,
  /<foreignobject/i, /<animate/i, /<form|<input/i, /position:\s*fixed/i, /expression/i, /behavior/i, /<mpvoice/i])
  assert.ok(!pattern.test(unsafe), "removed " + pattern);
assert.match(unsafe, /kept text/);
assert.match(unsafe, /color: red/);
await request("/api/posts", owner, { action: "delete", id: hostile.post.id });

// Stale saves and taken slugs are refused.
await request("/api/posts", owner, { ...draft, id: created.post.id, updated: created.post.updated - 1 }, 409);
await request("/api/posts", owner, { ...draft, slug: slug }, 409);

// Scheduled: published status with a future time stays hidden.
const later = Date.now() + 3_600_000;
const scheduled = await request("/api/posts", owner,
  { ...draft, id: created.post.id, updated: created.post.updated, status: "published", publishAt: later });
await request("/api/posts/" + slug, null, null, 404);

// Published now: listed newest first and readable.
const olderFixture = await request("/api/posts", owner,
  { ...draft, slug: slug + "-older", status: "published", publishAt: Date.now() - 10000 }, 201);
const live = await request("/api/posts", owner,
  { ...draft, id: created.post.id, updated: scheduled.post.updated, status: "published", publishAt: Date.now() - 1000 });
const list = (await request("/api/posts")).items;
assert.equal(list[0].slug, slug, "newest post first");
assert.equal(list[0].body, undefined, "list omits bodies");
assert.equal(list[0].status, undefined, "list omits editor fields");
const article = await request("/api/posts/" + slug);
assert.equal(article.title, draft.title);
assert.deepEqual(article.english, draft.english);
assert.ok(article.body.includes("display: flex"));

// The article page carries its own title.
const page = await request("/en/posts/" + slug);
assert.doesNotMatch(page, /(?:admin-builder|media-library)\.css/);
assert.match(page, /<title>UFCSA \| Mid-Autumn Celebration/);
assert.match(page, /<meta name="description" content="Join us\."/);
assert.match(await request("/zh/posts/" + slug), /<title>UFCSA \| Mid-Autumn Gala 中秋晚会<\/title>/);
await request("/en/posts/missing-" + slug, null, null, 404);

// Up to two posts can be pinned; pinned posts lead the list. Clear pins left by earlier runs first.
const pinsBefore = (await request("/api/posts?admin=1", owner)).items.filter((post) => post.pinned);
for (const post of pinsBefore) await request("/api/posts", owner, { action: "pin", id: post.id, pinned: false });
await request("/api/posts", null, { action: "pin", id: live.post.id, pinned: true }, 401);
const older = (await request("/api/posts")).items.find((post) => post.slug !== slug);
const olderId = (await request("/api/posts?admin=1", owner)).items.find((post) => post.slug === older.slug).id;
await request("/api/posts", owner, { action: "pin", id: olderId, pinned: true });
let pinned = (await request("/api/posts")).items;
assert.equal(pinned[0].slug, older.slug, "pinned post leads the list");
assert.equal(pinned[0].pinned, true);
await request("/api/posts", owner, { action: "pin", id: live.post.id, pinned: true });
assert.equal((await request("/api/posts")).items[0].slug, slug, "latest pin first");
const spare = (await request("/api/posts", owner, { ...draft, slug: slug + "-spare" }, 201)).post;
assert.equal((await request("/api/posts", owner, { action: "pin", id: spare.id, pinned: true }, 409)).error, "pin-limit");
await request("/api/posts", owner, { action: "delete", id: spare.id });
for (const id of [olderId, live.post.id]) await request("/api/posts", owner, { action: "pin", id, pinned: false });
assert.equal((await request("/api/posts")).items[0].slug, slug, "unpinned posts go back to newest first");
for (const post of pinsBefore) await request("/api/posts", owner, { action: "pin", id: post.id, pinned: true });

// Duplicates start as drafts.
const copy = await request("/api/posts", owner, { action: "duplicate", id: live.post.id }, 201);
assert.equal(copy.status, "draft");
assert.ok(copy.body.includes("display: flex"));
assert.deepEqual(copy.english, draft.english);

for (const id of [copy.id, live.post.id, olderFixture.post.id]) await request("/api/posts", owner, { action: "delete", id });
await request("/api/posts/" + slug, null, null, 404);
console.log("posts: ok");
