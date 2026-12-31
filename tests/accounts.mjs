// Run with a local Wrangler dev server in an isolated checkout. This test uses
// Miniflare's simulated messages and never addresses a deployed Worker.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { globSync, readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";

const base = "http://localhost:" + (Number(process.env.TEST_PORT) || 8787);
const call = async (path, body, token, status = 200, retry = true) => {
  const res = await fetch(base + "/api/" + path, {
    method: body === undefined ? "GET" : "POST",
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
  });
  if (res.status === 429 && retry) {
    await delay(61000);
    return call(path, body, token, status, false);
  }
  assert.equal(res.status, status, path);
  return res.json();
};
const files = () => globSync(".wrangler/tmp/email/*/email-text/*.txt");
async function message(path, email, pattern, portal = "student") {
  const before = new Set(files());
  await call(path, { email, portal });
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
const adminPw = randomUUID();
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
// The profile comes after the account, and most of it can only be entered once.
for (const weak of ["short-1", "a".repeat(14), "1".repeat(14)])
  await call("verify-email", { email, code, password: weak, confirmation: weak }, null, 400);
const student = await call("verify-email", { email, code, password: pw, confirmation: pw }, null, 201);
assert.deepEqual((await call("me", undefined, student.token)).profile, {});
await call("forum?section=resources", undefined, student.token, 403);
await call("me", { ...account, gender: "" }, student.token, 400);
assert.equal(student.canPublish, false);
await call("accounts", undefined, student.token, 403);
await call(
  "me",
  {
    ...account,
    bio: "Test profile",
    avatar: "data:image/jpeg;base64,/9j/2Q==",
  },
  student.token,
);
assert.equal((await call("me", undefined, student.token)).role, "student");
for (const change of [{ english: "Someone Else" }, { gender: "Male" }, { year: "2028" }, { degree: "PhD" }])
  await call("me", { ...account, bio: "Test profile", ...change }, student.token, 400);
await call("me", { ...account, bio: "Test profile", chinese: "小林" }, student.token);
await call("me", { ...account, bio: "Test profile" }, student.token, 400);
account.chinese = "小林";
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
  process.env.TEST_MANAGER || "President",
  current,
);
// An administrator can correct what the member can't, and nothing else.
const correct = (profile, by = token, status = 200) =>
  call("accounts", { action: "correct-details", email, profile }, by, status);
await correct({ english: "Someone Else" }, second.token, 403);
await correct({ english: "Someone Else" }, null, 401);
for (const bad of [{}, null, { english: " " }, { degree: "Doctor" }, { major: "Art" }, { bio: "Hi" }, { gender: "" }])
  await correct(bad, token, 400);
await correct({ english: "Corrected Name", year: "2028", chinese: "" });
const corrected = (await call("me", undefined, second.token)).profile;
assert.deepEqual(corrected, { ...corrected, english: "Corrected Name", year: "2028", chinese: "", gender: account.gender, major: account.major, bio: "Test profile" });
await correct({ english: account.english, year: account.year, chinese: account.chinese });
// A verified external address can only submit an application, never sign in directly.
const outside = randomUUID() + "@example.org";
const application = {
  ...account,
  email: outside,
  level: "manager",
  upload: true,
};
const requests = (session, status) =>
  call("registration-requests", undefined, session, status);
await requests(null, 401);
await requests(second.token, 403);
await call("request-signup", { email }, null, 400);
const externalCode = await message("request-signup", outside, /form: (\w+)/);
await call("verify-email", { ...application, code: externalCode }, null, 400);
await call("verify-request", { ...application, code: "invalid" }, null, 400);
assert(!(await requests(token)).some((r) => r.user === outside));
assert.deepEqual(
  await call(
    "verify-request",
    { ...application, code: externalCode },
    null,
    202,
  ),
  { pending: true },
);
await call("verify-request", { ...application, code: externalCode }, null, 400);
await login(outside, pw, 401);
await adminLogin(outside, pw, 401);
const pending = (await requests(token)).find((r) => r.user === outside);
assert.equal(pending.english, account.english);
assert.deepEqual(Object.keys(pending).sort(), [
  "chinese",
  "degree",
  "english",
  "id",
  "major",
  "submitted",
  "user",
  "year",
]);
assert(
  !(await call("accounts", undefined, token)).some((r) => r.user === outside),
);
const decision = { action: "approve", email: outside, id: pending.id, current };
await call("accounts", { ...decision, current: "wrong" }, token, 403);
await call("accounts", { ...decision, id: randomUUID() }, token, 409);
const officer = randomUUID() + "@example.org";
const manage = (data, status) =>
  call("accounts", { email, current, ...data }, token, status);
await manage({
  action: "create",
  role: "admin",
  level: "viewer",
  english: "Officer",
  email: officer,
  password: pw,
  confirmation: pw,
});
await login(officer, pw, 403);
const viewer = await adminLogin(officer, pw);
assert.equal(viewer.canPublish, false);
await call("accounts", undefined, viewer.token, 403);
async function checkSiteAccess(session, upload, publish) {
  const check = async (path, method) =>
    (
      await fetch(base + "/api/" + path, {
        method,
        headers: {
          Authorization: "Bearer " + session.token,
          "Content-Type": "application/json",
        },
        body: "{}",
      })
    ).status;
  // Invalid content reaches validation only for allowed actions.
  assert.equal(await check("media", "POST"), upload ? 415 : 403);
  assert.equal(await check("site", "PUT"), publish ? 400 : 403);
}
await checkSiteAccess(viewer, false, false);
const assign = async (level, upload, publish) => {
  await manage({
    action: "update",
    email: officer,
    role: "admin",
    level,
    disabled: false,
    upload,
    publish,
  });
  return adminLogin(officer, pw);
};
const editor = await assign("editor", true, false);
await call("me", undefined, viewer.token, 403);
await call("accounts", undefined, editor.token, 403);
await checkSiteAccess(editor, true, false);
const webManager = await assign("manager", false, true);
await checkSiteAccess(webManager, false, true);
for (const route of ["activity", "backups", "storage"]) {
  await call(route, undefined, webManager.token, 403);
  await call(route, undefined, second.token, 403);
}
await requests(webManager.token, 403);
await call("accounts", { ...decision, current: pw }, webManager.token, 403);
await call(
  "accounts",
  { ...decision, action: "reject", current: pw },
  webManager.token,
  403,
);
await manage({ ...decision, role: "admin", level: "manager" });
await manage(decision, 409);
await adminLogin(outside, pw, 403);
const outsideUser = await login(outside, pw);
assert.equal(
  (await call("me", undefined, outsideUser.token)).access.level,
  "student",
);
// Only members read and post in the forum.
const post = {
  action: "post", section: "resources", title: "Study tips",
  body: "Study together? 一起学习", author: "untrusted",
};
const board = "forum?section=resources";
await call("forum", post, null, 401);
await call("forum", post, token, 401);
await call("forum", { ...post, section: "unknown" }, second.token, 400);
await call("forum", { ...post, body: "  " }, second.token, 400);
const topic = await call("forum", post, second.token, 201);
const thread = board + "&thread=" + topic.id;
const publicView = (await call(thread, undefined, outsideUser.token)).topic;
assert.equal(publicView.mine, false);
assert.match(publicView.author, /^Anonymous Gator [A-F0-9]{4}$/);
assert.equal(publicView.body, post.body);
// The forum never says who wrote something. The Student Hub's boards show the name a member chose.
const pinned = await call("hub", { action: "post", kind: "buddy", category: "food", title: "Hot pot", seats: 2, contact: "ask me" }, second.token, 201);
const named = async (lang = "en") => (await call("hub?view=board&kind=buddy&lang=" + lang, undefined, outsideUser.token)).items.find((item) => item.id === pinned.id);
const nickname = await named();
assert.match(nickname.author, /^Gator [A-F0-9]{8}$/);
assert.equal(nickname.classLabel, "27 undergrad");
assert.equal((await named("zh")).classLabel, "27 本");
const web = { action: "forum-settings", mode: "web", webName: "Gator小鱼" };
const real = { ...web, mode: "real" };
await call("me", web, token, 403);
await call("me", { ...web, webName: email }, second.token, 400);
await call("me", { ...web, webName: "test＠ufl.edu" }, second.token, 400);
await call("me", { ...web, mode: "email" }, second.token, 400);
const hidden = [email, "小林", account.english, account.major];
const forumStaysAnonymous = async () => {
  for (const lang of ["en", "zh"]) {
    const json = JSON.stringify([await call(thread + "&lang=" + lang, undefined, outsideUser.token), await call(board + "&lang=" + lang, undefined, outsideUser.token)]);
    for (const secret of [...hidden, web.webName, nickname.author]) assert(!json.includes(secret), secret);
  }
  const { topic } = await call(thread, undefined, outsideUser.token);
  // The class is the one thing readers see.
  assert.deepEqual([topic.author, topic.classLabel.slice(0, 3)], [publicView.author, "27 "]);
};
await call("me", web, second.token);
assert.equal((await named()).author, web.webName);
assert.equal((await call("me", undefined, second.token)).forumSettings.webName, web.webName);
for (const lang of ["en", "zh"]) for (const secret of hidden) assert(!JSON.stringify(await named(lang)).includes(secret));
await forumStaysAnonymous();
await call("me", real, second.token);
assert.equal((await named()).author, account.english);
await call("me", { ...account, english: email }, second.token, 400);
assert.deepEqual((({ author, classLabel }) => [author, classLabel])(await named("zh")), ["小林", "27 本"]);
await forumStaysAnonymous();
await call("me", { ...web, webName: "" }, second.token);
assert.equal((await named()).author, nickname.author);
await call("hub", { action: "delete", id: pinned.id }, second.token);
await call("me", account, second.token);
assert.equal((await call(thread, undefined, second.token)).topic.mine, true);
const remove = { action: "delete", id: topic.id };
await call("forum", remove, outsideUser.token, 404);
const replyPost = { ...post, parent: topic.id };
await call("forum", { ...replyPost, section: "trending" }, outsideUser.token, 404);
const answer = await call("forum", replyPost, outsideUser.token, 201);
assert.equal((await call(board, undefined, outsideUser.token)).items.find((item) => item.id === topic.id).replies, 1);
assert.equal((await call(thread, undefined, outsideUser.token)).items[0].id, answer.id);
await call("me", web, outsideUser.token);
assert.notEqual((await call(thread, undefined, second.token)).items[0].author, publicView.author, "two people, two nicknames");
await call("forum", remove, second.token);
await call(thread, undefined, null, 401);
await call(thread, undefined, second.token, 404);
await call("forum", { ...remove, id: answer.id }, outsideUser.token, 404);
await requests(outsideUser.token, 403);
assert(!(await requests(token)).some((r) => r.user === outside));
await call(
  "accounts",
  { action: "membership", email: outside, membership: "member", title: "" },
  webManager.token,
);
await manage({
  action: "enroll",
  email: outside,
  role: "admin",
  level: "viewer",
});
assert(
  (await call("accounts", undefined, webManager.token)).some(
    (r) => r.user === outside && r.membershipOnly,
  ),
);
await manage({ action: "revoke", email: outside });
assert.equal(
  (await call("me", undefined, (await login(outside, pw)).token)).membership,
  "member",
);
await manage({ action: "delete", email: outside });
const rejected = randomUUID() + "@example.org";
const rejectCode = await message("request-signup", rejected, /form: (\w+)/);
await call(
  "verify-request",
  { ...application, email: rejected, code: rejectCode },
  null,
  202,
);
const rejectedId = (await requests(token)).find((r) => r.user === rejected).id;
await manage({ action: "reject", email: rejected, id: rejectedId });
await manage({ action: "approve", email: rejected, id: rejectedId }, 409);
await login(rejected, pw, 401);
assert(!(await requests(token)).some((r) => r.user === rejected));
console.log(
  "External user approval, rejection, membership and portal separation passed.",
);
const students = await call("accounts", undefined, webManager.token);
assert(students.some((row) => row.user === email));
assert(students.every((row) => row.role === "student"));
const mute = { action: "mute", email, current: pw, muted: true };
await call("accounts", mute, webManager.token);
assert.equal((await call("me", undefined, second.token)).muted, true);
await call("forum", post, second.token, 403);
await call("me", { ...account, bio: "Blocked" }, second.token, 403);
await call("accounts", { ...mute, muted: false }, webManager.token);
await call("me", { ...account, bio: "Allowed" }, second.token);
const change = {
  action: "change-password",
  email: officer,
  password: replacement,
  confirmation: replacement,
};
await manage({ ...change, email }, 403);
await manage({ action: "mute", email: officer, muted: true }, 403);
const update = {
  action: "update",
  disabled: false,
  role: "student",
  email,
  current: pw,
};
await call(
  "accounts",
  { ...update, role: "admin", level: "manager" },
  webManager.token,
  403,
);
const classify = {
  action: "membership",
  email,
  title: "VP of Tech Department",
  membership: "board",
};
await call(
  "accounts",
  { ...classify, membership: "admin" },
  webManager.token,
  400,
);
await call("accounts", { ...classify, disabled: true }, webManager.token, 400);
await call("accounts", { ...classify, role: "admin" }, webManager.token, 400);
await call(
  "accounts",
  { ...classify, title: "a".repeat(61) },
  webManager.token,
  400,
);
await call("accounts", classify, second.token, 403);
await call("accounts", classify, webManager.token);
assert.equal((await call("me", undefined, second.token)).title, classify.title);
assert.equal((await call("me", undefined, second.token)).membership, "board");
await adminLogin(email, pw, 403);
await manage(
  { action: "update", role: "admin", level: "manager", disabled: false },
  403,
);
await call(
  "accounts",
  {
    ...classify,
    current: pw,
    action: "enroll",
    role: "admin",
    level: "manager",
  },
  webManager.token,
  403,
);
await call(
  "accounts",
  { ...update, email: officer, action: "create" },
  webManager.token,
  400,
);
await call(
  "accounts",
  {
    ...update,
    action: "create",
    email: randomUUID() + "@example.org",
    role: "admin",
    level: "manager",
    password: pw,
    confirmation: pw,
  },
  webManager.token,
  403,
);
const toggle = {
  email,
  action: "member-access",
  previous: "board",
  board: false,
};
await call(
  "accounts",
  { ...toggle, adminChange: "grant" },
  webManager.token,
  403,
);
await call("accounts", toggle, webManager.token);
assert.equal((await call("me", undefined, second.token)).membership, "member");
await manage(toggle, 409);
const grant = {
  ...toggle,
  previous: "member",
  board: true,
  adminChange: "grant",
};
await manage({ ...grant, current: "wrong" }, 403);
await manage(grant);
await call("me", undefined, second.token, 403);
const granted = await adminLogin(email, pw);
assert.equal(
  (await call("me", undefined, granted.token)).access.level,
  "viewer",
);
await call("accounts", undefined, granted.token, 403);
await manage({
  action: "update",
  role: "admin",
  level: "editor",
  disabled: false,
  upload: true,
  publish: true,
  title: "Officer",
});
const member = await login(email, pw);
const admin = await adminLogin(email, pw);
const dual = (await call("accounts", undefined, webManager.token)).filter(
  (r) => r.user === email,
);
assert.equal(dual.length, 1);
assert.equal(dual[0].membershipOnly, true);
assert.equal(dual[0].membership, "board");
assert.equal(dual[0].access.level, "student");
await call(
  "accounts",
  { ...classify, membership: "member", title: "Treasurer" },
  webManager.token,
);
assert.equal((await call("me", undefined, member.token)).membership, "member");
assert.equal((await call("me", undefined, member.token)).title, "Treasurer");
assert.equal((await call("me", undefined, admin.token)).title, "Officer");
await call(
  "accounts",
  { email, action: "suspend", current: pw },
  webManager.token,
  403,
);
assert.equal(member.canPublish, false);
assert.equal(admin.canPublish, true);
await call("accounts", undefined, member.token, 403);
await call("accounts", undefined, admin.token, 403);
await checkSiteAccess(admin, true, true);
await call("accounts", { ...update, action: "delete" }, webManager.token, 403);
await call(
  "accounts",
  undefined,
  member.token.replace("student:", "admin:"),
  403,
);
await call("logout", {}, admin.token);
assert.equal((await call("me", undefined, member.token)).role, "student");
await call("accounts", undefined, admin.token, 403);
await call(
  "accounts",
  { ...change, current: pw, email },
  webManager.token,
  403,
);
await manage({ ...change, current: "incorrect" }, 403);
await manage(change);
await call("accounts", undefined, webManager.token, 403);
await adminLogin(officer, pw, 401);
const rotated = await adminLogin(officer, replacement);
assert.equal(
  (await call("me", undefined, rotated.token)).access.level,
  "manager",
);
const adminReset = await message(
  "forgot-password",
  email,
  /reset=([0-9a-f]+)/,
  "admin",
);
const resetBody = {
  email,
  token: adminReset,
  password: replacement,
  confirmation: replacement,
};
await call("reset-password", resetBody, null, 400);
await call("reset-password", { ...resetBody, portal: "admin" });
await adminLogin(email, pw, 401);
await call("me", undefined, member.token, 403);
const newAdmin = await adminLogin(email, replacement);
const newUser = await login(email, replacement);
await call(
  "password",
  { current: replacement, password: adminPw, confirmation: adminPw },
  newAdmin.token,
);
await call("me", undefined, newUser.token, 403);
await call("me", undefined, newAdmin.token, 403);
const changedUser = await login(email, adminPw);
await adminLogin(email, adminPw);
await manage({ ...change, email, password: pw, confirmation: pw });
await call("me", undefined, changedUser.token, 403);
const beforeRevoke = await adminLogin(email, pw);
const revoke = { ...toggle, previous: "member", adminChange: "revoke" };
await manage({ ...revoke, current: "incorrect" }, 403);
await manage(revoke);
await call("me", undefined, beforeRevoke.token, 403);
await adminLogin(email, pw, 403);
await manage({ action: "suspend", current: "" }, 403);
await manage({ action: "suspend" });
await call("accounts", classify, rotated.token);
await login(email, pw, 401);
await manage({ action: "restore" });
assert.equal(
  (await call("me", undefined, (await login(email, pw)).token)).title,
  classify.title,
);
await call(
  "accounts",
  { action: "delete", email, current: replacement },
  rotated.token,
);
await manage({ action: "delete", email: officer });
console.log("Local account lifecycle passed.");
