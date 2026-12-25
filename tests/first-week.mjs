// Run against local Wrangler. The SPA fallback can return HTTP 200 for a missing guide.
import assert from "node:assert/strict";

const base = "http://127.0.0.1:" + (Number(process.env.TEST_PORT) || 8787);
async function read(path, type) {
  const response = await fetch(base + path, { redirect: "error" });
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get("content-type"), type, path);
  return response.text();
}

for (const lang of ["en", "zh"]) {
  const path = "/first-week?lang=" + lang;
  const resources = await read("/" + lang + "/resources", /text\/html/);
  const main = resources.split("<main>")[1]?.split("</main>")[0];
  assert.ok(main?.includes(`href="${path}"`), "Missing resource page link for " + lang);
  assert.match(main, /<details id="mentor-mentee">/);
  const guide = await read(path, /text\/html/);
  assert.match(guide, /<ul id="tasks">/);
  assert.match(guide, /<progress id="progress"/);
  assert.match(guide, /src="\/first-week.js"/);
  assert.match(guide, /href="\/first-week.css"/);
  assert.doesNotMatch(guide, /id="site-state"|\/script\.js/);
}
await read("/first-week.css", /text\/css/);
const script = await read("/first-week.js", /javascript/);
assert.match(script, /ufcsa-first-week-v1/);
assert.match(script, /showNewStudentPreview/);
for (const host of ["campusmap.ufl.edu", "taps.ufl.edu", "businessservices.ufl.edu", "housing.ufl.edu"])
  assert.ok(script.includes("https://" + host + "/"), host);
console.log("Both first-week routes, resource links, campus resources and checklist assets passed.");
