import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { aboutPageFor, newAboutPage, aboutParts } from "../public/organization-page.js";
import { layoutFor } from "../public/layout.js";
import { problemAt, valid } from "../public/schema.js";
import { describeProblem } from "../public/schema-message.js";
import { siteMarkup } from "../public/site-view.js";

const data = JSON.parse(readFileSync(new URL("../public/content.json", import.meta.url), "utf8"));
data.layout = layoutFor(data);
const pages = Object.fromEntries(data.layout.pages.map(page => [page.slug, page]));
const render = (lang) => siteMarkup(data, { lang, page: pages.about }).main;
const about = newAboutPage();
assert.equal(about.departments.length, 4);
// Every part the editor lists can be clicked in the preview.
for (const id of Object.keys(aboutParts)) assert(render("en").includes(`data-builder-section="${id}"`), id);
for (const list of ["board", "departments", "clubs", "major", "other"]) assert(render("zh").includes(`data-builder-item="${list}-1"`), list);

for (const [lang, index, unnamed] of [["en", 0, "To be announced"], ["zh", 1, "即将公布"]]) {
  const html = render(lang);
  assert.equal(html.match(/<h1/g).length, 1);
  assert(html.includes(`<h1 class="only-read">${pages.about.title[index]}</h1>`));
  assert(html.includes(`<h2>${about.title[index]}</h2>`));
  assert.equal((html.match(/class="board-cord"/g) || []).length, 9);
  assert.match(html, /class="board-cord"[^>]*><a href="\/campus.jpg"/, "pictures hang there before the Board folder has any");
  assert(!html.includes("page-heading"));
  // Order: story, board, departments, clubs, annual events.
  const order = ["story", "board", "departments", "clubs", "events"].map((id) => html.indexOf(`about-${id}"`));
  assert(order.every((at, i) => at > (order[i - 1] ?? 0)), lang);
  assert(html.includes("1985") && html.includes("2014"));
  assert.equal(html.split('data-about-event="departments-').length - 1, 4, "each department opens its introduction");
  assert.equal(html.split("/art/department-").length - 1, 4, "a placeholder picture stands in for each missing photo");
  assert(html.includes('about-join" href="https://forms.gle/AGWM2Vo57nWd8RD26" target="_blank"') && html.includes(["Join UFCSA", "加入学生会"][index]));
  for (const list of ["board", "departments", "clubs", "major", "other"])
    for (const item of about[list]) assert(html.includes(item.title[index].replaceAll("&", "&amp;")), item.title[index]);
  assert.equal(html.split(unnamed).length - 1, 8, "all eight roles wait for names");
  for (const slug of ["events", "sponsor"]) assert(!siteMarkup(data, { lang, page: pages[slug] }).main.includes("about-board"));
}
// Every photo starts empty: the layout shows placeholders until photos are uploaded.
assert(![about, ...about.board, ...about.departments, ...about.clubs, ...about.major, ...about.other].some((item) => item.image));

// The Board folder's pictures replace the site's own, in order, and start again after the last.
data.boardPhotos = ["/media/aa", "/media/team/bb", "/media/cc", "javascript:alert(1)"];
assert.deepEqual([...render("en").matchAll(/data-photo="\d+"[^>]*><img src="([^"]*)"/g)].map(([, src]) => src).slice(0, 5), ["/media/aa", "/media/team/bb", "/media/cc", "/media/aa", "/media/team/bb"]);
delete data.boardPhotos;

data.aboutPage = aboutPageFor(data);
assert(valid(data), JSON.stringify(problemAt(data)));
Object.assign(data.aboutPage.board[0], { name: "<b>Ada", image: "/1.jpg" });
assert(valid(data));
assert.match(render("en"), /about-window"><div><img src="\/1.jpg"[^>]*><\/div><\/div>\s*<h3>&lt;b>Ada<\/h3>/);
// Pages saved before departments had photos and events had details stay valid.
data.aboutPage.lead = ["", ""];
for (const item of data.aboutPage.departments) { delete item.image; delete item.alt; }
for (const item of data.aboutPage.major) { delete item.when; delete item.details; delete item.link; }
assert(valid(data), JSON.stringify(problemAt(data)));
assert.match(render("en"), /data-about-event="major-0"/);
data.aboutPage.major[0].link = "javascript:alert(1)";
assert(!valid(data));
data.aboutPage.major[0].link = "https://example.com";
assert(valid(data));
data.aboutPage.joinLink = "http://example.com";
assert.equal(valid(data), false);
data.aboutPage.joinLink = "";
assert(valid(data) && !render("en").includes("about-join"), "an empty link hides the button");
data.aboutPage.clubs = [];
assert(!render("en").includes("about-clubs"), "an empty list hides its section");
data.aboutPage.major[1].title = ["Welcome Party", ""];
assert(!valid(data));
assert.match(describeProblem(data, problemAt(data)), /About page.*Signature events #2.*Welcome Party.*Chinese/);

// Page routes such as /about* reach the Worker first, so a script or style named
// like one would return a 404 page and stop the whole site from working.
const config = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8");
const routes = JSON.parse(/"run_worker_first":\s*(\[[^\]]*\])/.exec(config)[1]).filter((route) => route.endsWith("*"));
assert(routes.length);
for (const file of readdirSync(new URL("../public/", import.meta.url)))
  assert(!routes.some((route) => ("/" + file).startsWith(route.slice(0, -1))), `/${file} is hidden by a page route`);

console.log("About page layout, translations, placeholders and validation passed.");

// Two departments got new Chinese names. A page saved before that shows them too; a name an editor chose stays.
{
  const old = structuredClone(data);
  old.aboutPage = newAboutPage();
  assert.deepEqual(old.aboutPage.departments.map((entry) => entry.title), [["Event Department", "活动部"], ["Tech Department", "技术部"], ["Media Department", "宣传部"], ["PR Department", "外联部"]]);
  assert.equal(aboutPageFor(old), old.aboutPage, "an up-to-date page is left alone");
  const names = { "宣传部": "媒体部", "外联部": "公关部", "宣传部部长": "媒体部部长", "外联部部长": "公关部部长" };
  for (const entry of [...old.aboutPage.board, ...old.aboutPage.departments]) entry.title[1] = names[entry.title[1]] || entry.title[1];
  old.aboutPage.departments[1].title = ["Tech Department", "网站部"];
  const [first, , third] = old.aboutPage.departments;
  delete first.details;
  first.body = ["Own words", "自己写的简介"];
  third.body = third.details;
  old.aboutPage.departments[3].details = ["", ""];
  delete old.aboutPage.joinLink;
  const shown = aboutPageFor(old);
  assert.deepEqual([shown.departments[0].body, shown.departments[0].details], [["Own words", "自己写的简介"], newAboutPage().departments[0].details]);
  assert.deepEqual(shown.departments[2].body, newAboutPage().departments[2].body, "the panel keeps its short text");
  assert.deepEqual(shown.departments[3].details, ["", ""], "an emptied introduction stays empty");
  assert.deepEqual(shown.departments.map((entry) => entry.title), [["Event Department", "活动部"], ["Tech Department", "网站部"], ["Media Department", "宣传部"], ["PR Department", "外联部"]]);
  assert.deepEqual(shown.board.filter((entry) => ["media-lead", "pr-lead"].includes(entry.position)).map((entry) => entry.title), [["Media Department Lead", "宣传部部长"], ["PR Department Lead", "外联部部长"]]);
  console.log("Department names passed.");
}
