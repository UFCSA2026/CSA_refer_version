// Run against local Wrangler. The SPA fallback can return HTTP 200 for a missing guide.
import assert from "node:assert/strict";
import { campusLinks } from "../public/student-resources.js";
import { cardDefaults, cardsOf, guideParts, resolveLink } from "../public/site-content.js";
import seed from "../public/content.json" with { type: "json" };

const base = "http://127.0.0.1:" + (Number(process.env.TEST_PORT) || 8787);
async function read(path, type) {
  const response = await fetch(base + path, { redirect: "error" });
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get("content-type"), type, path);
  return response.text();
}

assert.deepEqual(Object.keys(campusLinks).sort(), ["bus", "dining", "housing", "map", "shuttle"]);
for (const [i, lang] of ["en", "zh"].entries()) {
  const path = "/first-week?lang=" + lang;
  const home = await read("/" + lang, /text\/html/);
  assert.ok(home.includes(`class="guide-shortcut" href="${path}"`), "Missing homepage link for " + lang);
  assert.doesNotMatch(home, /data-open="check-in"/);
  assert.ok(home.includes(`href="/${lang}/events"`) && home.includes(`href="/${lang}/about"`));
  const resources = await read("/" + lang + "/resources", /text\/html/);
  const main = resources.split("<main>")[1]?.split("</main>")[0];
  assert.ok(main?.includes(`href="${path}"`), "Missing resource page link for " + lang);
  // The board: nine buttons, their sections in the same order, and the anchors older links use.
  assert.equal(main.match(/class="board-button"/g)?.length, 9);
  const names = ["new", "handbook", "groupchat", "orgs", "mentor", "career", "sports", "campus", "help"];
  assert.deepEqual([...main.matchAll(/<a href="#(\w+)" class="board-button"/g)].map((match) => match[1]), names);
  assert.deepEqual([...main.matchAll(/<section class="resource[^"]*" id="(\w+)"/g)].map((match) => match[1]), names);
  assert.match(main, /id="mentor"[^>]*><span id="mentor-mentee">/);
  assert.match(main, /class="board-screen" inert/);
  const campus = cardDefaults(seed, "campusGroups").flatMap(({ places }) => places);
  for (const link of Object.values(campusLinks)) {
    assert.match(link[2], /^https:\/\/[a-z]+\.ufl\.edu\//);
    assert.ok(main.includes(`href="${link[2]}"`), link[2]);
    assert.ok(campus.some((entry) => entry.link === link[2] && entry.title[i] === link[i]), link[i]);
  }
  // New to UF is the cover of the guide, with a link to each of its parts. A board saved before Student Orgs and Help & Support gets both.
  assert.match(main, /<section class="resource is-new"[^]*?class="campus-banner"/);
  for (const [id] of guideParts) assert.ok(main.includes(`href="${path}#${id}"`), id);
  assert.equal(main.split('class="guide-tabs"')[1].split("</ol>")[0].match(/<a /g).length, guideParts.length);
  assert.doesNotMatch(main, /class="letter-text"/);
  // Each chat by name only, with one way to join; each club with a picture and accounts.
  const chats = main.split('id="groupchat"')[1].split("</section>")[0], orgs = main.split('id="orgs"')[1].split("</section>")[0];
  assert.equal(chats.match(/<li /g).length, cardDefaults(seed, "groupChats").length);
  assert.equal(chats.split("UF_CSA").length, 2);
  assert.doesNotMatch(chats, /ufl\.edu|Crushes/);
  assert.equal(orgs.match(/class="org"/g).length, orgs.match(/class="org-social"/g).length);
  assert.equal(orgs.match(/class="org"/g).length, orgs.match(/class="sig-deck"/g).length);
  const saved = cardDefaults(seed, "resourceBoard").filter(({ id }) => id !== "orgs" && id !== "help");
  assert.deepEqual(cardsOf({ cards: { resourceBoard: saved } }, "resourceBoard").map(({ id }) => id), names);
  const guide = await read(path, /text\/html/);
  for (const [id] of guideParts) assert.ok(guide.includes(`id="${id}"`), id);
  assert.match(guide, /<ul id="tasks">/);
  assert.match(guide, /<progress id="progress"/);
  assert.match(guide, /src="\/first-week.js"/);
  assert.match(guide, /href="\/first-week.css"/);
  assert.doesNotMatch(guide, /id="site-state"|\/script\.js/);
}
assert.equal(resolveLink("/first-week#faq", { lang: "zh", data: seed }).href, "/first-week?lang=zh#faq");
await read("/first-week.css", /text\/css/);
assert.match(await read("/confetti.js", /javascript/), /prefers-reduced-motion/);
assert.match(await read("/first-week-campus.svg", /image\/svg\+xml/), /<svg /);
const script = await read("/first-week.js", /javascript/);
assert.match(script, /student-resources\.js/);
const resources = await read("/student-resources.js", /javascript/);
assert.match(script, /ufcsa-first-week-v1/);
assert.match(script, /showNewStudentPreview/);
for (const host of ["campusmap.ufl.edu", "taps.ufl.edu", "businessservices.ufl.edu", "housing.ufl.edu"])
  assert.ok(resources.includes("https://" + host + "/"), host);
console.log("Both first-week routes, resource links, campus resources and checklist assets passed.");
