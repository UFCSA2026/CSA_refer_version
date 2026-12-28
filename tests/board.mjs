// Use isolated local Wrangler state. Board positions set on the dashboard appear on the About page.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { boardPositions, boardSeat, newAboutPage, seatOnBoard } from "../public/organization-page.js";
import { valid } from "../public/schema.js";
import model from "../public/content.json" with { type: "json" };

assert.deepEqual(Object.values(boardPositions).map(([en]) => en), ["President", "Vice President", "Treasurer", "Secretary",
  "Tech Department Lead", "Media Department Lead", "Event Department Lead", "PR Department Lead"]);
// Pages saved before positions had keys are matched by title. Other people on the list stay.
const old = structuredClone(model);
old.aboutPage = newAboutPage();
for (const entry of old.aboutPage.board) delete entry.position;
old.aboutPage.board.splice(4, 0, old.aboutPage.board.splice(6, 1)[0]);
old.aboutPage.board.push({ title: ["Advisor", "顾问"], name: "Kept", image: "", alt: ["", ""] });
seatOnBoard(old, "treasurer", { name: "Ada", image: "/1.jpg" });
assert.equal(old.aboutPage.board.length, 9);
assert.equal(old.aboutPage.board[2].name, "Ada");
assert.deepEqual(old.aboutPage.board.map((entry) => entry.position), [...Object.keys(boardPositions), undefined]);
old.aboutPage.board.splice(2, 1);
seatOnBoard(old, "treasurer", { name: "Bo", image: "" });
assert.equal(old.aboutPage.board[2].name, "Bo", "a removed position is put back");
assert(valid(old));
old.aboutPage.board[8].position = "king";
assert(!valid(old));

const origin = "http://localhost:" + (Number(process.env.TEST_PORT) || 8787);
const current = process.env.TEST_MANAGER_PASSWORD;
assert(current, "Set a disposable local TEST_MANAGER_PASSWORD");
let calls = Math.floor(Math.random() * 60000);
async function call(path, token, data, expected = 200, method = data ? "POST" : "GET") {
  const response = await fetch(origin + "/api/" + path, {
    method, redirect: "error", body: data && JSON.stringify(data),
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": "10.1." + (++calls >> 8) + "." + (calls & 255), ...(token && { Authorization: "Bearer " + token }) },
  });
  assert.equal(response.status, expected, path + " " + JSON.stringify(data)?.slice(0, 200));
  return response.json();
}
const login = async (username, password) => (await call("login", null, { username, password, portal: "admin" })).token;
const owner = await login("President", current);
const password = randomUUID();
async function person(english, level = "viewer", publish = true) {
  const email = randomUUID() + "@ufl.edu";
  await call("accounts", owner, { action: "create", email, current, password, confirmation: password, english, role: "admin", level, upload: true, publish });
  await call("accounts", owner, { action: "membership", email, membership: "member", title: "" });
  return email;
}
const site = () => call("site");
const about = async () => (await site()).data.aboutPage;
const account = async (email) => (await call("accounts", owner)).find((row) => row.user === email && row.role === "student");
const seat = (position, data, expected, token = owner) => call("board", token, { position, user: "", name: "", image: "", ...data }, expected);

const [ada, bo, helper, writer] = [await person("Ada Lin"), await person("Bo Chen"), await person("Helper", "manager", false), await person("Writer", "editor")];
await call("board", null, { position: "president" }, 401);
await seat("president", { name: "X" }, 403, await login(writer, password));
await seat("president", { name: "X" }, 403, await login(helper, password));
for (const bad of [{ position: "king", name: "X" }, { name: "x".repeat(101) }, { image: "/csa.svg" }, { user: ada }, { name: "X", image: "https://example.com/1.jpg" },
  { name: "X", image: "/media/" + "0".repeat(32) }, { user: "nobody@ufl.edu", name: "X" }]) await seat("president", bad, 400);

// A photo uploaded as a draft is published with the position, and other drafts keep up.
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const upload = await fetch(origin + "/api/media", { method: "POST", headers: { Authorization: "Bearer " + owner, "Content-Type": "image/png" }, body: png });
assert.equal(upload.status, 201);
const image = (await upload.json()).path;
assert.equal((await fetch(origin + image)).status, 404);
const editor = await login(writer, password);
const before = await site();
const draft = structuredClone(before.data);
draft.aboutPage ??= newAboutPage();
draft.aboutPage.clubsTitle = ["Draft clubs", "草稿社团"];
draft.aboutPage.clubsAction = ["Join one", "加入"];
const { revision } = await call("draft", editor, { version: before.version, data: draft, revision: null }, 200, "PUT");
await seat("president", { user: ada, name: "Ada Lin 林", image });
const after = await site();
assert.equal(after.version, before.version + 1);
assert.equal(boardSeat(after.data.aboutPage, "president").name, "Ada Lin 林");
assert.equal(boardSeat(after.data.aboutPage, "president").image, image);
assert.equal((await fetch(origin + image)).status, 200);
const page = await (await fetch(origin + "/en/about")).text();
assert(page.includes(`src="${image}"`) && page.includes("Ada Lin 林"));
assert(!JSON.stringify(after.data).includes(ada), "no email reaches the website");
assert.equal((await account(ada)).position, "president");
const carried = await call("draft", editor);
assert.equal(carried.version, after.version);
assert.notEqual(carried.revision, revision);
assert.equal(carried.data.aboutPage.clubsTitle[0], "Draft clubs");
assert.equal(boardSeat(carried.data.aboutPage, "president").image, image);

// One person holds one position, wherever it is changed.
await seat("president", { user: bo, name: "Bo Chen" });
assert.equal((await account(ada)).position, "officer");
assert.equal((await account(ada)).membership, "board");
await seat("tech-lead", { user: bo, name: "Bo Chen", image });
assert.equal(boardSeat(await about(), "president").name, "");
assert.equal((await account(bo)).department, "ufcsa-technology");
const move = { action: "membership", email: bo, membership: "board", title: "", position: "secretary" };
await call("accounts", await login(helper, password), move, 403);
await call("accounts", owner, move);
assert.equal(boardSeat(await about(), "tech-lead").name, "");
assert.equal(boardSeat(await about(), "secretary").image, image, "the photo moves with the person");
await call("accounts", owner, { action: "membership", email: ada, membership: "board", title: "", position: "secretary" });
assert.equal(boardSeat(await about(), "secretary").name, "Ada Lin");
assert.equal(boardSeat(await about(), "secretary").image, "");
assert.equal((await account(bo)).position, "officer");
await seat("treasurer", { name: "No Account", image });
assert.equal(boardSeat(await about(), "treasurer").name, "No Account");
await call("accounts", owner, { action: "delete", email: ada, current });
assert.equal(boardSeat(await about(), "secretary").name, "");
await seat("treasurer", {});
const open = await about();
for (const position of ["president", "tech-lead", "secretary", "treasurer"])
  assert.deepEqual([boardSeat(open, position).name, boardSeat(open, position).image], ["", ""], position);
const { version } = await site();
await seat("treasurer", {});
assert.equal((await site()).version, version, "saving no change publishes nothing");
console.log("Board positions, photos, drafts, permissions and the About page passed.");
