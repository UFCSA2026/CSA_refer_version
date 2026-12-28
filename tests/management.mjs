// Use isolated local Wrangler state. This exercises role changes across live sessions.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const origin = "http://localhost:" + (Number(process.env.TEST_PORT) || 8787);
const current = process.env.TEST_MANAGER_PASSWORD;
assert(current, "Set a disposable local TEST_MANAGER_PASSWORD");
async function call(path, token, data, expected = 200) {
  const response = await fetch(origin + "/api/" + path, {
    method: data ? "POST" : "GET", redirect: "error", body: JSON.stringify(data),
    headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
  });
  assert.equal(response.status, expected, path);
  return response.json();
}
const login = async (username, password, portal = "admin") =>
  (await call("login", null, { username, password, portal })).token;
const owner = await login("President", current);
const password = randomUUID();
async function create(level) {
  const email = randomUUID() + "@ufl.edu";
  await call("accounts", owner, {
    action: "create", email, current, password, confirmation: password, english: "Board Test",
    role: "admin", level, upload: true, publish: true,
  });
  return { email, token: await login(email, password) };
}
const manager = (await create("manager")).token;
const { email, token: editor } = await create("editor");
const student = await login(email, password, "student");
for (const token of [student, editor]) await call("management", token, undefined, 403);
const original = await call("management", owner);
for (const [name, nameZh] of [
  ["Technology", "技术部"], ["External Relations", "外联部"],
  ["Events", "活动部"], ["Publicity", "宣传部"], ["The Boss", "老大"],
]) {
  assert(original.departments.some(item => item.name === name && item.nameZh === nameZh));
}
const technology = original.departments.find(item => item.name === "Technology").id;
let settings = original;
async function change(token, data, expected = 200) {
  const result = await call("management", token, { revision: settings.revision, ...data }, expected);
  if (expected === 200) settings = result;
}
await change(manager, { action: "add", name: "Tech " + randomUUID() });
const department = settings.departments.at(-1).id;
await change(manager, { action: "rename", id: department, name: "Tech", revision: original.revision }, 409);
const appointment = { action: "membership", membership: "board", position: "lead", title: "VP", email, department };
await call("accounts", manager, { ...appointment, department: "" }, 400);
await call("accounts", manager, appointment);
const me = await call("me", student);
assert.equal(me.department, department);
assert.equal(me.position, "lead");
assert.equal(me.access.level, "student");
await change(manager, { action: "remove", id: department }, 400);
const correction = { action: "correct-details", email, profile: { english: "Corrected " + randomUUID().slice(0, 4) } };
await call("accounts", editor, correction, 403);
await call("accounts", manager, correction);
assert.equal((await call("me", student)).profile.english, correction.profile.english);
assert.equal((await call("me", student)).position, "lead");
const limits = { edit: true, upload: true, publish: false };
const editorRule = { action: "role", current: password, level: "editor", limits };
await change(manager, { ...editorRule, current: "wrong" }, 403);
await change(manager, { ...editorRule, level: "manager" }, 403);
await change(manager, { ...editorRule, limits: { ...limits, admins: true } }, 400);
await change(manager, editorRule);
assert.equal((await call("me", editor)).access.publish, false);
assert.equal((await fetch(origin + "/api/site", { method: "PUT", headers: { Authorization: "Bearer " + editor }, body: "{}" })).status, 403);
await change(owner, { ...editorRule, level: "manager", current });
await change(manager, { ...editorRule, limits: { ...limits, publish: true } }, 403);
await change(owner, { ...editorRule, current, limits: { edit: false, upload: false, publish: false } });
await call("draft", editor, undefined, 403);
await call("library", editor, undefined, 403);
for (const level of ["manager", "editor"])
  await change(owner, { action: "role", level, current, limits: original.roles[level] });
assert.equal((await call("me", editor)).access.edit, original.roles.editor.edit);
await call("accounts", manager, { action: "member-access", board: false, previous: "board", email, department: technology });
assert.equal((await call("me", student)).department, technology);
assert.equal((await call("me", student)).position, "officer");
assert.equal((await call("me", editor)).access.level, "editor");
await change(manager, { action: "remove", id: department });
console.log("Department assignments, role boundaries, protected settings and live permission changes passed.");
