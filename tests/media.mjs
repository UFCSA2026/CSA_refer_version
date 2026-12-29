// Run only against disposable local Wrangler state. No production content changes.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { mediaSorter } from "../public/layout.js";
const base = "http://localhost:" + (Number(process.env.TEST_PORT) || 8787);
const photo = readFileSync(new URL("../public/1.jpg", import.meta.url));
async function request(path, token, body, status = 200, type = "image/jpeg") {
  const response = await fetch(base + path, {
    redirect: "error",
    method: body ? "POST" : "GET",
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      "Content-Type": Buffer.isBuffer(body) ? type : "application/json",
    },
    body: !body
      ? undefined
      : Buffer.isBuffer(body)
        ? body
        : JSON.stringify(body),
  });
  assert.equal(response.status, status, path);
  if (/^(image|video)\//.test(response.headers.get("Content-Type")))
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
  const folderRequest = { action: "add-folder", name: "Event " + randomUUID() };
  await request("/api/library", editor, folderRequest, 403);
  const folder = await request("/api/library", owner, folderRequest, 201);
  await request("/api/library", owner, folderRequest, 409);
  await request(
    "/api/library",
    owner,
    { action: "add-folder", name: "Unfiled" },
    409,
  );
  assert(
    (await request("/api/library", owner)).folders.some(
      (f) => f.id === folder.id,
    ),
  );
  // Organizations, Sponsors and Event Posters are in every library. They hold files and folders, and stay.
  const shelves = ["past-events", "event-posters", "event-misc", "post-covers", "organizations", "sponsors", "components"];
  for (const id of shelves) {
    assert.equal((await request("/api/library", owner)).folders.filter((f) => f.id === id && f.category === id).length, 1);
    await request("/api/library", owner, { action: "delete-folder", id }, 400);
    const inner = await request("/api/library", owner, { action: "add-folder", name: id + " " + randomUUID().slice(0, 8), category: id }, 201);
    assert.equal(inner.category, id);
    await request("/api/library", owner, { action: "delete-folder", id: inner.id });
  }
  for (const taken of ["event posters", "活动海报", "组织机构"])
    await request("/api/library", owner, { action: "add-folder", name: taken }, 409);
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
  // The library comes in pages of 100, in ID order.
  const list = [];
  for (let after = ""; after !== undefined;) {
    const part = await request("/api/library" + (after && "?after=" + after), editor);
    list.push(...part.items);
    after = part.after || undefined;
  }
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
  const move = (id, folder) =>
    request("/api/library", owner, { action: "move", id, folder });
  for (const id of shelves) assert.equal((await move(shared.id, id)).folder, id);
  // A dragged order is saved for the folder, and new files come before it.
  {
    const [one, two, three] = ["1", "2", "3"].map((digit) => digit.repeat(32));
    const order = (ids, status, place = folder.id) => request("/api/library", owner, { action: "order", folder: place, ids }, status);
    await order([two, one]);
    assert.deepEqual((await request("/api/library", owner)).orders[folder.id], [two, one]);
    for (const wrong of [[], [one, one], ["x"], "x"]) await order(wrong, 400);
    await order([one], 400, "missing");
    await request("/api/library", null, { action: "order", folder: folder.id, ids: [one] }, 401);
    const files = [{ id: one, created: 1 }, { id: two, created: 2 }, { id: three, created: 3 }];
    assert.deepEqual([...files].sort(mediaSorter()).map((file) => file.id), [three, two, one], "newest first");
    assert.deepEqual([...files].sort(mediaSorter([one, two])).map((file) => file.id), [three, one, two]);
  }
  // An event's gallery plays its folder in the library's order.
  {
    const eventsOf = async () => (await request("/api/site?event-media=1")).data.layout.pages.find((page) => page.slug === "events").calendar.items;
    const event = (await eventsOf()).find((item) => item.mediaFolder);
    const files = [];
    for (let i = 0; i < 3; i++) files.push(await request("/api/media?library=1&publish=1&folder=" + event.mediaFolder, owner, photo, 201));
    const played = async () => {
      const { photos } = (await eventsOf()).find((item) => item.mediaFolder === event.mediaFolder);
      return photos.map((item) => files.findIndex((file) => file.url === item.image)).filter((index) => index >= 0);
    };
    assert.deepEqual(await played(), [2, 1, 0], "newest first");
    const orders = (await request("/api/library", owner)).orders;
    const saveOrder = (ids) => request("/api/library", owner, { action: "order", folder: event.mediaFolder, ids });
    await saveOrder([files[1], files[0], files[2]].map((file) => file.id));
    assert.deepEqual(await played(), [1, 0, 2], "dragged order");
    if (orders[event.mediaFolder]) await saveOrder(orders[event.mediaFolder]);
    for (const { id } of files) await request("/api/library", owner, { action: "delete", id });
  }
  // The About page's lantern turns through the Board folder's public pictures, in its order.
  {
    const upload = (publish, folder = "board") => request(`/api/media?library=1&publish=${publish}&folder=${folder}`, owner, photo, 201);
    const boardPhotos = async () => (await request("/api/site?event-media=1")).data.boardPhotos;
    const [first, second, unpublished, elsewhere] = [await upload(1), await upload(1), await upload(0), await upload(1, "")];
    const shown = async () => (await boardPhotos()).filter((url) => [first, second, unpublished, elsewhere].some((file) => file.url === url));
    const order = (await request("/api/library", owner)).orders.board;
    const saveOrder = (ids) => request("/api/library", owner, { action: "order", folder: "board", ids });
    await saveOrder([second.id, first.id]);
    assert.deepEqual(await shown(), [second.url, first.url]);
    await saveOrder([first.id, second.id]);
    assert.deepEqual(await shown(), [first.url, second.url]);
    assert.equal((await request("/api/site")).data.boardPhotos, undefined, "never part of the saved site");
    for (const { id } of [first, second, unpublished, elsewhere]) await request("/api/library", owner, { action: "delete", id });
    assert.deepEqual(await shown(), []);
    if (order) await saveOrder(order);
  }
  // Categories made in the library: two names, an address, files and folders inside. Deleting one keeps both.
  {
    const library = (body, status) => request("/api/library", owner, body, status);
    const tag = randomUUID().slice(0, 8);
    const made = await library({ action: "add-category", name: "Merch " + tag, nameZh: "周边 " + tag }, 201);
    assert(made.isCategory && made.segment === "merch-" + tag);
    await library({ action: "add-category", name: "周边 " + tag }, 409);
    await library({ action: "add-category", name: "Sponsors" }, 409);
    await library({ action: "add-category", name: " " }, 400);
    await library({ action: "add-category", name: "a/b" }, 400);
    const chinese = await library({ action: "add-category", nameZh: "贴纸" + tag }, 201);
    assert(chinese.name === "贴纸" + tag && /^[a-z0-9-]+$/.test(chinese.segment));
    await library({ action: "delete-folder", id: chinese.id });
    const inner = await library({ action: "add-folder", name: "Shirts " + tag, category: made.id }, 201);
    const bulk = await library({ action: "move", ids: [shared.id, shared.id, "0".repeat(32)], folder: made.id });
    assert.deepEqual(bulk.items.map((item) => [item.id, item.folder]), [[shared.id, made.id]]);
    await library({ action: "move", ids: [], folder: "" }, 400);
    await library({ action: "move", ids: [shared.id], folder: "missing" }, 400);
    await library({ action: "move", ids: Array(101).fill(0).map((_, i) => String(i).padStart(32, "0")), folder: "" }, 400);
    await library({ action: "delete-folder", id: made.id });
    const after = await request("/api/library?name=" + shared.id, owner);
    assert.equal(after.folder, "");
    const list = (await request("/api/library", owner)).folders;
    assert(!list.some((f) => f.id === made.id));
    assert.equal(list.find((f) => f.id === inner.id).category, "general");
    await library({ action: "delete-folder", id: inner.id });
  }
  assert.equal((await move(shared.id, folder.id)).folder, folder.id);
  assert.deepEqual(await request(url), photo);
  assert.deepEqual(await request(url + "-new"), photo);
  await request(
    "/api/library",
    owner,
    { action: "move", id: shared.id, folder: "missing" },
    400,
  );
  await request(post + "-fake", owner, photo, 415, "video/mp4");
  for (const ext of ["webm", "mp4"]) {
    const video = process.env.MEDIA_FIXTURES
      ? readFileSync(process.env.MEDIA_FIXTURES + "/media-video." + ext)
      : ext === "webm"
        ? Buffer.from("1a45dfa39f4282847765626d0000000000000000", "hex")
        : Buffer.from(
            "000000186674797069736f6d0000020069736f6d6d703432",
            "hex",
          );
    const row = await request(
      post + "-" + ext + "&folder=" + folder.id,
      editor,
      video,
      201,
      "video/" + ext,
    );
    assert.equal(row.folder, folder.id);
    await request(row.url, null, null, 404);
    assert.deepEqual(await request("/api/media/" + row.id, owner), video);
    await request("/api/library", owner, { action: "publish", id: row.id });
    assert.deepEqual(await request(row.url), video);
    const moved = await move(row.id, "");
    assert.equal(moved.url, row.url);
    const renamed = await request("/api/library", owner, {
      action: "rename",
      id: row.id,
      slug: name + "-clip-" + ext,
    });
    const part = await fetch(base + renamed.url, {
      headers: { Range: "bytes=2-9" },
    });
    assert.equal(part.status, 206);
    assert.equal(
      part.headers.get("content-range"),
      "bytes 2-9/" + video.length,
    );
    assert.deepEqual(
      Buffer.from(await part.arrayBuffer()),
      video.subarray(2, 10),
    );
    assert.deepEqual(await request(row.url), video);
    assert.deepEqual(await request(row.path), video);
    const suffix = await fetch(base + row.url, {
      headers: { Range: "bytes=-10" },
    });
    assert.equal(suffix.status, 206);
    assert.deepEqual(
      Buffer.from(await suffix.arrayBuffer()),
      video.subarray(-10),
    );
    const invalid = await fetch(base + row.url, {
      headers: { Range: "bytes=" + video.length + "-" },
    });
    assert.equal(invalid.status, 416);
    assert.equal(
      (await fetch(base + row.url, { method: "HEAD" })).headers.get(
        "content-type",
      ),
      "video/" + ext,
    );
  }
  // Removing a file: unused files go for good; files still used on the site are kept.
  {
    const spare = await request("/api/media?library=1&publish=1", owner, photo, 201);
    assert.equal((await fetch(base + spare.url)).status, 200);
    await request("/api/library", null, { action: "delete", id: spare.id }, 401);
    await request("/api/library", owner, { action: "delete", id: spare.id });
    assert.equal((await fetch(base + spare.url)).status, 404);
    assert.equal((await fetch(base + spare.url + "?again")).status, 404);
    await request("/api/library", owner, { action: "delete", id: spare.id }, 403);
    const used = await request("/api/media?library=1&publish=1", owner, photo, 201);
    const post = await request("/api/posts", owner, {
      action: "save", title: "Media delete test", status: "draft", body: `<p><img src="${used.path}" alt=""></p>`,
    }, 201);
    const refused = await request("/api/library", owner, { action: "delete", id: used.id }, 409);
    assert.deepEqual(refused, { error: "media-in-use", where: ["post:Media delete test"], partners: [] });
    await request("/api/posts", owner, { action: "delete", id: post.post.id });
    await request("/api/library", owner, { action: "delete", id: used.id });
  }
  // A photo used only as partner logos is taken out of them (live site and drafts) and removed.
  {
    const put = (path, body) => fetch(base + path, {
      method: "PUT", headers: { Authorization: "Bearer " + owner, "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const logo = await request("/api/media?library=1&publish=1", owner, photo, 201);
    const partner = (name, image) => ({ title: [name, name], body: ["", ""], image, alt: ["", ""], link: "", social: "",
      annual: true, more: false });
    const live = await request("/api/site", owner);
    const original = structuredClone(live.data);
    const data = structuredClone(live.data);
    data.sponsors = { ...data.sponsors, partners: [partner("Logo partner", logo.path), partner("Kept partner", "/1.jpg")] };
    delete data.sponsors.platinum;
    delete data.sponsors.more;
    let draft = await request("/api/draft", owner);
    assert.equal((await put("/api/site", { version: live.version, data, revision: draft?.revision ?? null })).status, 200);
    data.sponsors.partners.push(partner("Draft partner", logo.path));
    assert.equal((await put("/api/draft", { version: live.version + 1, data, revision: null })).status, 200);
    draft = await request("/api/draft", owner);
    const removed = await request("/api/library", owner, { action: "delete", id: logo.id });
    assert.deepEqual(removed.partners.sort(), ["Draft partner", "Logo partner"]);
    const site = await request("/api/site", owner);
    assert.equal(site.version, live.version + 1);
    assert.deepEqual(site.data.sponsors.partners.map((item) => item.image), ["", "/1.jpg"]);
    const after = await request("/api/draft", owner);
    assert.deepEqual(after.data.sponsors.partners.map((item) => item.image), ["", "/1.jpg", ""]);
    assert.notEqual(after.revision, draft.revision);
    assert.equal((await put("/api/draft", { version: site.version, data, revision: draft.revision })).status, 409);
    // A copy that still holds the deleted logo saves and publishes without it.
    assert.equal((await put("/api/draft", { version: site.version, data, revision: after.revision })).status, 200);
    const resaved = await request("/api/draft", owner);
    assert.equal(resaved.data.sponsors.partners[2].image, "");
    assert.equal((await put("/api/site", { version: site.version, data, revision: resaved.revision })).status, 200);
    assert.equal((await request("/api/site", owner)).data.sponsors.partners[0].image, "");
    assert.doesNotMatch(await (await fetch(base + "/en")).text(), new RegExp(logo.id));
    const restore = await request("/api/site", owner);
    assert.equal((await put("/api/site", { version: restore.version, data: original, revision: null })).status, 200);
  }
  console.log(
    "Media permissions, drafts, publication, URL collision, durable aliases and removal passed",
  );
} finally {
  await account("delete", "viewer");
}
