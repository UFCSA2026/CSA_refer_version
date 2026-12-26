import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { layoutFor, newSponsors, partnerList } from "../public/layout.js";
import { siteMarkup } from "../public/site-view.js";

const data = JSON.parse(readFileSync(new URL("../public/content.json", import.meta.url), "utf8"));
data.layout = layoutFor(data);
const pages = Object.fromEntries(data.layout.pages.map(page => [page.slug, page]));
const publishedPartners = partnerList(data.sponsors || newSponsors()).filter(item => item.annual || item.more);

for (const [lang, index, placeholders] of [
  ["en", 0, [
    "Department names and details will be added here once verified.",
    "Current Board names and details will be added here when confirmed.",
    "Verified names and details of affiliated student organizations will be added here when available.",
  ]],
  ["zh", 1, [
    "各部门名称及相关信息将在核实后补充。",
    "现任理事会成员姓名及相关信息将在核实后补充。",
    "经核实的关联学生组织名称及介绍将在此补充",
  ]],
]) {
  const about = siteMarkup(data, { lang, page: pages.about }).main;
  assert(about.includes(`<h2>${data.about.title[index]}</h2>`));
  assert(about.includes(data.about.body[index].split("\n")[0]));
  assert(about.includes(`<h2>${index ? "部门" : "Departments"}</h2>`));
  assert(about.includes(`<h2>${index ? "理事会" : "Board"}</h2>`));
  assert(about.includes(`<h2>${index ? "关联学生组织" : "Affiliated Student Organizations"}</h2>`));
  for (const placeholder of placeholders) assert(about.includes(placeholder));
  assert(about.includes(index ? ">联系理事会 <span" : ">Contact the board <span"));
  assert(!about.includes("about-partners"));
  assert(!about.includes("about-activities"));
  for (const partner of publishedPartners) assert(!about.includes(partner.title[index]));
  for (const event of data.events) assert(!about.includes(event.title[index]));

  const sponsor = siteMarkup(data, { lang, page: pages.sponsor }).main;
  for (const partner of publishedPartners) assert(sponsor.includes(partner.title[index]));
  const events = siteMarkup(data, { lang, page: pages.events }).main;
  for (const event of data.events) assert(events.includes(event.title[index]));
  assert(!events.includes("about-structure"));
  assert(!sponsor.includes("about-structure"));

  const homepage = siteMarkup(data, { lang }).main;
  assert(!homepage.includes("about-structure"));
}

console.log("About framework translations and separation from Sponsor and Events pages passed.");
