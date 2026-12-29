// Run only against disposable local Wrangler state. Nothing in production changes.
// TEST_MANAGER_PASSWORD=... node tests/forum.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { globSync, readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { improper, nameAllowed } from "../forum-words.js";
import { forumFiles, videoFits, videoInfo } from "../public/forum-fields.js";

/* Wording. The second list holds ordinary text that contains or resembles a refused word. */
for (const line of ["what the fuck", "fuuuuck", "f u c k you", "f.u.c.k", "f*ck", "sh*t", "$hit", "a$$hole", "ＦＵＣＫ", "kill yourself", "niggger", "你是傻逼", "傻 逼", "傻*逼", "你真sb", "操你妈", "幹你娘", "他媽的!", "你去死吧", "賤人", "你cnm", "shit你好"])
  assert(improper(line).length, "refused: " + line);
for (const line of ["Scunthorpe", "Matsushita sensei", "class assignment", "Niger and Nigeria", "push-it", "Moby Dick", "a chink in the armor", "**it** works", "looking for sb to eat with", "找sb一起去", "去死海旅游", "做爱心餐", "路口交通", "他妈妈的菜", "你妈比我妈高", "今日你妈妈来吗", "体操你会吗", "智障人士权益", "一支那样的笔", "牲畜生病", "几把椅子", "累死我了", "蛋黄片", "", undefined])
  assert.deepEqual(improper(line), [], "allowed: " + line);
for (const name of ["maozedong", "Mao Zedong", "xi_jin.ping", "習近平", "毛澤東", "Trump", "trump2024", "TrumpFan", "0bama", "川普", "蔡徐坤", "蔡 徐 坤666", "caixukun", "Taylor Swift", "肖战", "Hitler88", "F U C K", "傻逼", "dick", "操"])
  assert(!nameAllowed(name), "refused name: " + name);
for (const name of ["", "Gator小鱼", "Blue 蓝", "Trumpet player", "Computing", "Xiao Zhang", "Yang Ming", "Jackman", "Mao", "小毛", "王菲菲", "望子成龙", "体操小子", "坤坤", "李强", "Dickson", "Gator 12345678"])
  assert(nameAllowed(name), "allowed name: " + name);

/* Videos, built by hand: only the parts that say what a file is and how long it runs. */
const u32 = (value) => { const bytes = Buffer.alloc(4); bytes.writeUInt32BE(value); return bytes; };
const box = (type, ...parts) => { const inside = Buffer.concat(parts.map((part) => Buffer.from(part))); return Buffer.concat([u32(inside.length + 8), Buffer.from(type), inside]); };
const mp4 = (seconds, { brand = "isom", track = "vide", fragments = false, last = false } = {}) => {
  const moov = box("moov", box("mvhd", u32(0), u32(0), u32(0), u32(1000), u32(fragments ? 0 : seconds * 1000), Buffer.alloc(80)),
    box("trak", box("mdia", box("hdlr", u32(0), u32(0), track, Buffer.alloc(12)))), ...(fragments ? [box("mvex", box("mehd", u32(0), u32(seconds * 1000)))] : []),
    box("udta", "©xyz +29.6436-082.3549/"));
  const data = box("mdat", Buffer.alloc(200, 7)), start = box("ftyp", brand, u32(0), brand);
  return Buffer.concat(last ? [start, data, moov] : [start, moov, data]);
};
const ebml = (id, inside) => Buffer.concat([Buffer.from(id, "hex"), Buffer.from([0x40 | inside.length >> 8, inside.length & 255]), inside]);
const webm = (seconds) => { const length = Buffer.alloc(8); length.writeDoubleBE(seconds * 1000); return Buffer.concat([ebml("1a45dfa3", ebml("4282", Buffer.from("webm"))), ebml("18538067", ebml("1549a966", Buffer.concat([ebml("2ad7b1", Buffer.from([15, 66, 64])), ...(seconds ? [ebml("4489", length)] : [])])))]); };
const info = (bytes) => videoInfo(async (at, length) => new Uint8Array(bytes.subarray(at, at + length)), bytes.length);
for (const [bytes, type, seconds] of [[mp4(12), "video/mp4", 12], [mp4(14.9, { brand: "qt  ", last: true }), "video/mp4", 14.9], [mp4(8, { fragments: true }), "video/mp4", 8], [webm(9), "video/webm", 9], [webm(0), "video/webm", 0]]) {
  const read = await info(bytes);
  assert.deepEqual([read.type, read.seconds], [type, seconds]);
}
const tagged = mp4(5), { personal } = await info(tagged);
assert.deepEqual(personal.map((at) => tagged.toString("latin1", at, at + 4)), ["udta"], "the place a phone saves is found");
assert.equal(await info(mp4(5, { track: "soun" })), null);
assert.equal(await info(Buffer.alloc(300, 1)), null);
assert.deepEqual([0, 3, 15, 15.2, 16].map(videoFits), [false, true, true, true, false]);

const base = "http://localhost:" + (Number(process.env.TEST_PORT) || 8787);
let calls = 0;
async function call(path, body, token, status = 200, type = "application/json") {
  const response = await fetch(base + "/api/" + path, {
    method: body === undefined ? "GET" : "POST", redirect: "error",
    // A new address each time, as this suite sends more in a minute than one person would.
    headers: { "Content-Type": type, "CF-Connecting-IP": "10.9." + (++calls >> 8) + "." + (calls & 255), ...(token && { Authorization: "Bearer " + token }) },
    body: type === "application/json" ? JSON.stringify(body) : body,
  });
  const text = await response.text();
  assert.equal(response.status, status, `${path} ${type === "application/json" ? JSON.stringify(body)?.slice(0, 120) : type} ${text.slice(0, 200)}`);
  return JSON.parse(text);
}
const files = () => globSync(".wrangler/tmp/email/*/email-text/*.txt");
async function student(english) {
  const email = randomUUID() + "@ufl.edu", password = randomUUID(), before = new Set(files());
  await call("signup", { email, portal: "student" });
  let code;
  for (let i = 0; i < 40 && !code; i++) {
    await delay(150);
    for (const file of files()) if (!before.has(file)) code ||= readFileSync(file, "utf8").match(/form: (\w+)/)?.[1];
  }
  const { token } = await call("verify-email", { email, password, confirmation: password, code }, null, 201);
  await call("me", { english, degree: "Undergrad", year: "2027", major: "Physics", gender: "Female" }, token);
  return { email, token };
}
const [amy, ben] = [await student("Amy Private"), await student("Ben Private")];
const { token: owner } = await call("login", { username: process.env.TEST_MANAGER || "President", password: process.env.TEST_MANAGER_PASSWORD, portal: "admin" });
const board = "forum?section=interests", send = (body, who = amy, status = 201) => call("forum", { action: "post", section: "interests", ...body }, who?.token ?? who, status);

/* Names */
for (const webName of ["Trump", "蔡徐坤", "xijinping", "傻逼"]) assert.equal((await call("me", { action: "forum-settings", mode: "web", webName }, amy.token, 400)).error, "webName");
await call("me", { action: "forum-settings", mode: "web", webName: "Amy小鱼" }, amy.token);

/* Wording */
const refused = await send({ title: "hi", body: "你是傻逼" }, amy, 422);
assert.deepEqual([refused.error, refused.words], ["language", ["傻逼"]]);
await send({ title: "what the fuck", body: "hello" }, amy, 422);
await send({ action: "check", title: "hi", body: "sh1t" }, amy, 422);
await send({ action: "check", title: "hi", body: "" }, amy, 200);

/* Files */
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const upload = async (bytes, type, who = amy, status = 201) => await call("forum-media?w=40&h=30", bytes, who?.token ?? who, status, type);
await upload(png, "image/png", null, 401);
await upload(png, "image/png", owner, 401);
await upload(png, "image/jpeg", amy, 415);
await upload(Buffer.from("<svg/>"), "image/svg+xml", amy, 415);
await upload(png, "video/mp4", amy, 415);
assert.equal((await upload(mp4(16), "video/mp4", amy, 400)).error, "long");
assert.equal((await upload(webm(0), "video/webm", amy, 400)).error, "length");
const [one, two, clip, second, theirs] = [await upload(png, "image/png"), await upload(png, "image/png"), await upload(mp4(14, { brand: "qt  ", last: true }), "video/quicktime"), await upload(webm(4), "video/webm"), await upload(png, "image/png", ben)];
await send({ title: "Two videos", body: "", files: [clip.id, second.id] }, amy, 400);
await send({ title: "Not mine", body: "", files: [theirs.id] }, amy, 400);
await send({ title: "Too many", body: "", files: Array.from({ length: forumFiles + 1 }, () => randomUUID().replaceAll("-", "")) }, amy, 400);
await send({ title: "Nothing", body: " " }, amy, 400);
const topic = await send({ title: "Lake Alice", body: "", files: [two.id, clip.id, one.id] });
await send({ title: "Again", body: "", files: [one.id] }, amy, 400);
const thread = board + "&thread=" + topic.id, open = (who = ben, more = "") => call(thread + more, undefined, who.token);
const shown = (await open()).topic;
assert.deepEqual(shown.files, [[two, "image/png"], [clip, "video/mp4"], [one, "image/png"]].map(([{ id }, type]) => ({ id, type, width: 40, height: 30 })), "files keep their order");
assert.deepEqual([shown.author, shown.hearts, shown.hearted, shown.mine], ["Amy小鱼", 0, false, false]);
const file = (id, headers) => fetch(base + "/api/forum-media/" + id, { headers });
const whole = await file(one.id);
assert.deepEqual([whole.status, whole.headers.get("content-type"), whole.headers.get("x-content-type-options"), whole.headers.get("x-robots-tag")], [200, "image/png", "nosniff", "noindex"]);
assert(Buffer.from(await whole.arrayBuffer()).equals(png));
const part = await file(clip.id, { Range: "bytes=4-7" });
assert.deepEqual([part.status, await part.text(), part.headers.get("content-range").split("/")[0]], [206, "ftyp", "bytes 4-7"]);
assert.equal((await file(clip.id, { Range: "bytes=99999-" })).status, 416);
assert.equal((await file("..")).status, 404);

/* Hearts */
const heart = (id, on, who, status) => call("forum", { action: "heart", id, on }, who.token, status);
assert.deepEqual(await heart(topic.id, true, ben), { hearts: 1, hearted: true });
assert.deepEqual(await heart(topic.id, true, ben), { hearts: 1, hearted: true }, "one heart each");
assert.deepEqual(await heart(topic.id, true, amy), { hearts: 2, hearted: true });
assert.deepEqual(await heart(topic.id, false, amy), { hearts: 1, hearted: false });
await heart(topic.id, "yes", ben, 400);
await heart(2 ** 40, true, ben, 404);
assert.deepEqual((await call(board, undefined, ben.token)).items.filter((item) => item.id === topic.id).map((item) => [item.hearts, item.hearted]), [[1, true]]);

/* Comments and replies to them */
const comment = await send({ parent: topic.id, body: "So pretty", files: [theirs.id] }, ben);
const under = [];
for (let i = 1; i < 6; i++) under.push((await send({ parent: topic.id, to: i === 2 ? under[0] : comment.id, body: "Reply " + i }, i % 2 ? amy : ben)).id);
await send({ parent: topic.id, to: comment.id, body: "fuck" }, ben, 422);
await send({ parent: topic.id, to: topic.id, body: "x" }, ben, 404);
await send({ parent: comment.id, body: "x" }, ben, 404);
await send({ title: "x", to: comment.id, body: "x" }, ben, 400);
await heart(under[0], true, ben);
let page = await open();
assert.equal(page.items.length, 1);
assert.deepEqual([page.items[0].replies, page.items[0].files.length, page.items[0].under.map((item) => item.body)], [5, 1, ["Reply 1", "Reply 2", "Reply 3"]]);
assert.deepEqual([page.items[0].under[0].hearted, page.items[0].under[1].answers, page.items[0].under[0].answers], [true, "Amy小鱼", undefined]);
assert.deepEqual((await open(ben, "&branch=" + comment.id)).items.map((item) => item.id), under);
assert.deepEqual((await open(ben, "&branch=" + comment.id + "&after=" + under[2])).items.map((item) => item.id), under.slice(3));
assert.equal((await call(board, undefined, ben.token)).items.find((item) => item.id === topic.id).replies, 6);
assert(!JSON.stringify([page, await open(amy)]).includes("Private"), "real names stay private");
await call("forum", { action: "delete", id: under[0] }, ben.token, 404);
await call("forum", { action: "delete", id: under[0] }, amy.token);
page = await open();
assert.deepEqual([page.items[0].replies, page.items[0].under[0].body, page.items[0].under[0].answers], [4, "Reply 2", undefined], "an answer outlives the reply it answered");

/* The board can look at everything and take it down, with its files. */
await call("forum?view=moderate", undefined, amy.token, 401);
const desk = await call("forum?view=moderate", undefined, owner);
assert.deepEqual(desk.items.find((item) => item.id === topic.id).files.length, 3);
assert(desk.items.some((item) => item.id === comment.id && item.parent === topic.id));
await call("forum", { action: "moderate", id: comment.id }, amy.token, 401);
await call("forum", { action: "moderate", id: comment.id }, owner);
await call("forum", { action: "moderate", id: comment.id }, owner, 404);
assert.deepEqual((await open()).items, [], "replies go with their comment");
assert.equal((await file(theirs.id)).status, 404, "and so do its files");
await call("forum", { action: "delete", id: topic.id }, amy.token);
for (const { id } of [one, two, clip]) assert.equal((await file(id)).status, 404);
/* Photos: shown only while a member chooses to, at a new address each time, and hidden when muted. */
const saved = { english: "Amy Private", degree: "Undergrad", year: "2027", major: "Physics", gender: "Female" }, jpeg = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
const face = async () => (await call(board, undefined, ben.token)).items.find((item) => item.id === pictured.id)?.photo;
const picture = (id) => fetch(base + "/api/forum-avatar/" + id);
const names = (more) => call("me", { action: "forum-settings", mode: "web", webName: "Amy小鱼", ...more }, amy.token);
const pictured = await send({ title: "Hello", body: "there" });
await call("me", { ...saved, avatar: jpeg }, amy.token);
assert.equal(await face(), undefined, "a profile photo stays private by default");
await call("me", { action: "forum-settings", mode: "web", webName: "Amy小鱼", photo: "yes" }, amy.token, 400);
await names({ photo: true });
const shownPhoto = await face(), sentPhoto = await picture(shownPhoto);
assert.match(shownPhoto, /^[a-f0-9]{32}$/);
assert.deepEqual([sentPhoto.status, sentPhoto.headers.get("content-type"), Buffer.from(await sentPhoto.arrayBuffer()).toString("base64")], [200, "image/jpeg", jpeg.split(",")[1]]);
assert.equal((await call("me", undefined, amy.token)).forumSettings.photo, true);
await names();
assert(await face(), "saving a name keeps the choice");
await call("me", saved, amy.token);
assert(await face(), "and so does saving other details");
assert.equal((await picture(shownPhoto)).status, 404, "an earlier address stops working");
await call("accounts", { action: "mute", email: amy.email, current: process.env.TEST_MANAGER_PASSWORD, muted: true }, owner);
assert.equal(await face(), undefined, "a muted member's photo is hidden");
await call("accounts", { action: "mute", email: amy.email, current: process.env.TEST_MANAGER_PASSWORD, muted: false }, owner);
const again = await face();
assert(again);
await names({ mode: "real", photo: true });
await names();
assert.equal(await face(), undefined, "changing to a web name hides the photo");
await names({ photo: true });
const last = await face();
await call("me", { ...saved, avatar: "" }, amy.token);
assert.equal(await face(), undefined);
for (const id of [again, last, "x"]) assert.equal((await picture(id)).status, 404);
await call("forum", { action: "delete", id: pictured.id }, amy.token);
console.log("Forum photos passed.");
console.log("Forum wording, names, files, hearts, comments and moderation passed.");
