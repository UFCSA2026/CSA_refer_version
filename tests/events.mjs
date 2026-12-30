// No credentials or running Worker required.
import { siteMarkup } from "../public/site-view.js";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { calendarHtml } from "../public/calendar-view.js";
import { lunarDay, monthHtml } from "../public/event-planner.js";
import { defaultCalendar, groupEvents, namedEvent, orientationPoster, validDay } from "../public/event-calendar.js";
import { linkUrl } from "../public/post-policy.js";
import { contactLink, gatorConnect, layoutFor, mapLink, mediaReferences, newItem, newPartner, newSponsors, partnerBackground, partnerList, upgradeSponsors, withoutGatorConnect } from "../public/layout.js";
import { partnerProblem, problemAt, valid } from "../public/schema.js";
import { describeProblem } from "../public/schema-message.js";
import { cardDefaults } from "../public/site-content.js";
import { pageResponse, publicPage } from "../site-search.js";

const seed = JSON.parse(readFileSync(new URL("../public/content.json", import.meta.url)));
const calendarOf = (data) => layoutFor(data).pages.find((page) => page.slug === "events").calendar;
const calendar = calendarOf(seed);
assert.equal(calendar.items.length, 4);
assert(readFileSync(new URL("../public" + orientationPoster, import.meta.url)).length > 0);
assert.notEqual(calendar.items, calendarOf(seed).items);
assert(valid(seed));

// Simulate a publication that predates the fixed Events page.
const data = structuredClone(seed);
data.layout = { home: layoutFor(data).home, pages: [
  { id: "p-12345678", slug: "new-page", nav: false, title: ["Old", "旧页"], sections: [] },
] };
const placeholder = newItem("events");
placeholder.date = ["2345678", "2345678"];
data.events.unshift(placeholder);
assert(valid(data));
assert.deepEqual(calendarOf(data), defaultCalendar());
assert.deepEqual(data.layout.pages.map((p) => p.slug), ["new-page"]);
assert(!namedEvent(placeholder));
assert(namedEvent({ title: ["New event", "迎新会"] }));
data.layout = layoutFor(data);
const saved = calendarOf(data);
assert(valid(data));
saved.hidden = true;
assert.equal(calendarHtml(calendarOf(data), "en"), "");
saved.hidden = false;
saved.items = [];
assert.deepEqual(calendarOf(data).items, []);
assert.equal(calendarHtml(calendarOf(data), "zh"), "");

assert(validDay("2028-02-29"));
for (const date of ["", "2027-02-29", "2026-04-31", "2026-13-01", "2026-8-02", null]) assert(!validDay(date));
const event = (day, en) => ({ ...newItem("calendar"), day, title: [en, "活动"] });
const dates = [event("2027-01-30", "Later"), event("2026-10-09", "Fall"), event("2027-01-29", "A"),
  event("2027-01-29", "B"), event("2026-08-30", "Summer"), event("", "Draft"),
  { ...newItem("calendar"), day: "2027-01-01" }];
const names = (items) => items.map((item) => item.title[0]);
const winter = groupEvents(dates, new Date("2027-01-30T04:59:59Z"));
assert.deepEqual(names(winter.upcoming), ["A", "B", "Later"]);
assert.deepEqual(names(winter.past), ["Fall", "Summer"]);
assert.deepEqual(names(groupEvents(dates, new Date("2027-01-30T05:00:00Z")).past), ["A", "B", "Fall", "Summer"]);
assert.equal(groupEvents(dates, new Date("2026-08-31T03:59:59Z")).today, "2026-08-30");
assert.equal(groupEvents(dates, new Date("2026-08-31T04:00:00Z")).today, "2026-08-31");
assert.equal(dates[0].title[0], "Later");
const timed = ["16:30", "09:30", "12:00"].map(start => ({ ...event("2027-06-05", start), start }));
const noon = groupEvents(timed, new Date("2027-06-05T16:00:00Z"));
assert.deepEqual(names(noon.upcoming), ["16:30"]);
assert.deepEqual(names(noon.past), ["12:00", "09:30"]);
const timedHtml = calendarHtml({ items: timed }, "en", {}, new Date("2027-06-05T13:00:00Z"), true);
assert.match(timedHtml, /id="next-events".*class="event-stage".*class="event-controls".*data-step="1"/s);
assert.doesNotMatch(timedHtml.split('</section>')[0], /data-play/);
assert.match(timedHtml, /1 \/ 3/);
assert.match(timedHtml, /9:30 AM ET/);
assert.match(timedHtml, /4:30 PM ET/);
// The Events page has a month calendar with the upcoming events beside it instead of the slider.
const planned = (lang, items, now, extra) => calendarHtml({ items, ...extra }, lang, {}, new Date(now));
for (const [lang, title, month, clock] of [["en", "UFCSA Calendar", "June 2027", "4:30pm"], ["zh", "学联日历", "2027年6月", "16:30"]]) {
  const view = planned(lang, timed, "2027-06-05T14:00:00Z");
  assert.doesNotMatch(view, /event-stage|event-controls|event-item/);
  assert(view.includes(title) && view.includes(month) && view.includes(clock));
  const [grid, agenda] = view.split('planner-agenda'), list = agenda.split("</ol>")[0];
  assert.equal((grid.match(/<td/g) || []).length, 35);
  assert.equal((grid.match(/class="planner-event/g) || []).length, 3);
  assert.equal((grid.match(/class="planner-event ev[^"]* is-past/g) || []).length, 1);
  assert.match(grid, /class="is-today has-events" data-day="2027-06-05" aria-current="date"/);
  assert.equal((list.match(/<li class="ev/g) || []).length, 2);
  for (const label of lang === "en" ? ["Date", "Time", "Location"] : ["日期", "时间", "地点"]) assert(list.includes(`<dt>${label}</dt>`));
}
const crowded = planned("en", [...timed, ...timed], "2027-06-05T13:00:00Z");
assert.equal((crowded.match(/class="planner-event/g) || []).length, 2);
assert.match(crowded, /\+4 more/);
// Opens on the next event's month when this month has none; hidden events and drafts stay out.
assert.match(planned("en", dates, "2026-12-20T12:00:00Z"), /January 2027/);
assert.match(planned("en", dates, "2026-10-01T12:00:00Z"), /October 2026/);
assert.match(planned("en", dates.map(item => ({ ...item, hidden: true })), "2026-12-20T12:00:00Z", { upcomingEmpty: ["None", "无"] }), /December 2026.*planner-empty">None/s);
assert.doesNotMatch(planned("en", timed, "2027-06-05T13:00:00Z", { showUpcoming: false }), /event-planner/);
const february = monthHtml({ items: [] }, "en", "2026-02", new Date("2026-02-28T12:00Z"));
assert.equal((february.match(/<td/g) || []).length, 28);
assert.equal((monthHtml({ items: [] }, "zh", "2026-08", new Date()).match(/<td/g) || []).length, 42);

const legacy = { ...event("2027-01-29", "Legacy"), details: ["6:30–10:30 PM ET · Reitz", "美东时间 18:30–22:30 · Reitz"] };
delete legacy.start;
assert.equal(groupEvents([legacy], new Date("2027-01-29T23:30:00Z")).past.length, 1);

const entry = event("2027-01-29", 'Board games & "cards" <3');
entry.start = "18:30";
const id = "a".repeat(32);
const photo = { ...newItem("gallery"), image: "/media/" + id };
entry.poster = photo;
entry.photos.push({ ...photo, image: "/1.jpg" });
saved.items = [entry];
assert(valid(data));
assert(mediaReferences(data).has(id));
const rendered = calendarHtml(saved, "en", { [photo.image]: "blob:preview" }, new Date("2027-01-29T12:00Z"), true);
assert.match(rendered, /Upcoming Events/);
assert.match(rendered, /Board games &amp; &quot;cards&quot; &lt;3/);
assert.match(rendered, /src="blob:preview"/);
assert.match(rendered, /View poster/);
assert.doesNotMatch(rendered, /\/1.jpg/);
assert.match(calendarHtml(saved, "en", {}, new Date("2027-01-29T12:00Z")), /Board games &amp; &quot;cards&quot; &lt;3<\/b>/);
const { poster, ...legacyPictures } = entry;
assert.match(calendarHtml({ items: [{ ...legacyPictures, photos: [poster, ...entry.photos] }] }, "en", {}, new Date("2027-01-29T12:00Z"), true), /View poster/);
assert.doesNotMatch(rendered, /calendar-past/);
const afterStart = new Date("2027-01-30T12:00Z");
for (const lang of ["en", "zh"]) {
  for (const home of [true, false]) {
    const view = calendarHtml({ items: [
      { ...entry, body: ["Private body", "活动介绍"], photos: [...entry.photos, { ...photo, image: "/2.jpg" }] },
      { ...entry, photos: [] },
    ] }, lang, {}, afterStart, home);
    if (!home) {
      // The Events page hangs the posters and photos under lanterns instead of the wheel.
      assert.doesNotMatch(view, /event-gallery|event-album/);
      const walk = view.split('class="lantern-walk"')[1];
      assert.equal((walk.match(/class="lantern-stop"/g) || []).length, 2);
      assert.equal((walk.match(/data-go="/g) || []).length, 2);
      assert.equal((walk.match(/class="lantern-print"/g) || []).length, 4);
      assert(walk.includes("/1.jpg") && walk.includes("/2.jpg") && walk.includes(lang === "zh" ? "灯下时光" : "Under the Lanterns"));
      assert.match(walk, /1\.29<\/text>/);
      assert.doesNotMatch(walk, /Private body|活动介绍|"cards" <3/);
      continue;
    }
    const gallery = view.split('class="event-gallery"')[1].split("</section>")[0];
    const slideshow = gallery.split('class="event-album-photos"')[1].split('</div>')[0];
    assert.equal((slideshow.match(/<img /g) || []).length, 2);
    assert(gallery.includes("/1.jpg") && gallery.includes("/2.jpg"));
    assert.doesNotMatch(slideshow, /calendar-info|<time|<h3|<dl|calendar-link|Private body|活动介绍|campus.jpg|\/media\//);
  }
}
for (const patch of [{ start: "25:01" }, { end: "12:61" }, { day: "2026-02-30" }, { link: "http://example.org" }, { title: ["Name", ""] },
  { photos: [newItem("gallery")] }, { photos: [{ ...photo, image: "//example.org/x.jpg" }] },
  { photos: Array(41).fill(photo) }]) {
  saved.items = [{ ...entry, ...patch }];
  assert(!valid(data));
}
saved.items = Array(61).fill(entry);
assert(!valid(data));
// Keep one future and three past records regardless of the date the suite runs.
saved.items = calendar.items.map((item, index) => ({ ...item, day: index ? "2020-01-01" : "2099-01-01" }));
const about = data.layout.pages.find((page) => page.slug === "about");
about.calendar = saved;
assert(!valid(data));
delete about.calendar;
assert(valid(data));

const template = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
async function markup(path) {
  const searchOrigin = "https://example.org";
  const response = await pageResponse(new Request(searchOrigin + path), { fetch: () => new Response(template) },
    { searchOrigin, site: { version: 4, data }, route: publicPage(path), excluded: false });
  assert.equal(response.status, 200);
  // The page metadata can mention an event even when its section is hidden.
  return (await response.text()).split("<main>")[1].split("</main>")[0];
}
const en = await markup("/en/events");
assert.equal((en.match(/<time datetime=/g) || []).length, 1);
assert(en.includes(orientationPoster));
assert.match(en, /Board Game Night/);
assert.doesNotMatch(en, /New event|2345678/);
assert.match(await markup("/zh/events"), /灯下时光/);
assert.match(await markup("/zh"), /活动相册/);
const home = await markup("/en");
const launch = newSponsors();
assert(valid({ ...seed, sponsors: launch }));
assert.equal(launch.partners.length, 3);
assert(launch.partners.every((partner) => partner.annual && !partner.more));
for (const path of ["/en/sponsor", "/zh/sponsor"]) {
  const view = await markup(path);
  assert.equal((view.match(/<h1>/g) || []).length, 1);
  assert.equal((view.match(/data-tier="annual"/g) || []).length, 3);
  assert(!view.includes("partner-track"));
  assert(view.includes(path.startsWith("/zh") ? "如何与我们合作" : "Ways to partner with UFCSA"));
  for (const partner of launch.partners) assert(view.includes(partner.title[+path.startsWith("/zh")]));
}
for (const partner of launch.partners) {
  assert(home.includes(partner.title[0]));
  assert((await markup("/zh")).includes(partner.title[1]));
  assert(readFileSync(new URL("../public" + partner.image, import.meta.url)).length);
}
launch.partners.length = 0;
assert.equal(newSponsors().partners.length, 3);
data.sponsors = launch;
assert.doesNotMatch(await markup("/en"), /data-partner=/);
assert.doesNotMatch(await markup("/en/sponsor"), /data-partner=|Annual Partners/);
delete data.sponsors;
assert.match(home, /data-compact/);
const settings = {
  calendarTitle: ["Dates", "活动日历"], upcomingTitle: ["Next on campus", "校园预告"], galleryTitle: ["Recaps", "活动回顾"], lanternTitle: ["Good nights", "美好夜晚"],
  upcomingEmpty: ["Coming soon", "敬请期待"], galleryEmpty: ["No photos yet", "暂无照片"],
  compact: false, seconds: 8, autoplay: false, showGallery: true, showUpcoming: true,
};
Object.assign(saved, settings);
saved.items[0].linkLabel = ["Details here", "查看详情"];
saved.items[0].link = "https://example.org/event";
assert(valid(data));
for (const path of ["/en", "/en/events", "/zh", "/zh/events"]) {
  const view = await markup(path);
  const zh = path.startsWith("/zh");
  assert(view.includes(settings.upcomingTitle[+zh]) && view.includes(settings[path.endsWith("events") ? "lanternTitle" : "galleryTitle"][+zh]));
  assert(view.includes(saved.items[0].linkLabel[+zh]));
  assert.doesNotMatch(view, /data-compact/);
}
saved.items[0].hidden = true;
saved.showGallery = false;
assert.doesNotMatch(await markup("/en"), /event-gallery/);
assert.doesNotMatch(await markup("/en/events"), /lantern-walk/);
for (const invalid of [0, 1, 5.5, 61, "5"]) {
  saved.seconds = invalid;
  assert(!valid(data));
}
delete saved.items[0].hidden;
delete saved.items[0].linkLabel;
for (const key of Object.keys(settings)) delete saved[key];
const order = ['id="top"', "Upcoming Events", "post-feed", "event-gallery", "Annual Partners", "More Partners", "partner-stats", "data-partner-form", "Partner with us <span", 'id="join"', "Join our community", "Get involved"];
let last = -1;
for (const text of order) {
  const index = home.indexOf(text);
  assert(index > last, text);
  last = index;
}
assert.doesNotMatch(home, /Explore UFCSA|id="programs"/);
// The home page has no sponsor button; the Partners page keeps its own.
assert.doesNotMatch(home, /partner-contact|Become a sponsor/);
assert.match(await markup("/en/sponsor"), /partner-contact[^>]*data-partner-form>Become a sponsor/);
// The Partners page: no cover photo, even when one is saved, the poster figure holding the thread, a knot at its end, and a box for every way to partner.
const sponsorMarkup = await markup("/en/sponsor");
assert.doesNotMatch(sponsorMarkup, /partner-cover/);
const partnersText = data.partners;
data.partners = { ...partnersText, image: "/saved-cover.png" };
assert.doesNotMatch(await markup("/en/sponsor"), /saved-cover/);
data.partners = partnersText;
assert.equal(sponsorMarkup.match(/class="thread-point"/g).length, 1);
assert.match(sponsorMarkup, /We want <em>you<\/em><\/p><h1>Partner with us<\/h1>/);
assert.match(sponsorMarkup, /class="end-knot"/);
assert.doesNotMatch(sponsorMarkup, /sponsor-kicker|Email us/);
for (const field of ["name", "organization", "email", "type", "message"]) assert.match(sponsorMarkup, new RegExp(`<(input|select|textarea) name="${field}"[^>]*required`));
assert.match(sponsorMarkup, /class="way-pick" aria-label="Brand visibility"/);
for (const id of ["wechat", "wechat-official", "rednote"]) assert(home.includes(`data-open="${id}"`));
{
  // The menu: Student Hub in the middle, Contact only reachable from links.
  const menu = (html) => [.../<nav>(.*?)<\/nav>/s.exec(html)[1].matchAll(/href="([^"]+)".*?<(?:span|text[^>]*)>([^<]*)<\//gs)].map((link) => link.slice(1).join(" "));
  const header = (lang, site = data) => siteMarkup(site, { lang }).header;
  assert.deepEqual(menu(header("en")), ["/en/about About", "/en/events Events", "/en/forum Student Hub", "/en/resources Resources", "/en/sponsor Partners"]);
  assert.deepEqual(menu(header("zh")).map((link) => link.split(" ")[1]), ["关于我们", "活动", "学生中心", "资源", "合作伙伴"]);
  // Saved sites that kept the earlier names get the new ones; a chosen name stays.
  const saved = structuredClone(data);
  saved.layout.pages.find((page) => page.slug === "forum").title = ["Forum", "论坛"];
  assert.equal(menu(header("zh", saved))[2], "/zh/forum 学生中心");
  saved.layout.pages.find((page) => page.slug === "forum").title = ["Student Hub", "学生之家"];
  assert.equal(menu(header("zh", saved))[2], "/zh/forum 学生中心");
  saved.layout.pages.find((page) => page.slug === "sponsor").title = ["Friends", "朋友"];
  assert.deepEqual(menu(header("en", saved)).filter((link) => /forum|sponsor/.test(link)), ["/en/forum Student Hub", "/en/sponsor Friends"]);
}
assert.match(await markup("/en/contact"), /id="join".*Email us/s);
{
  // Each page with a title band can have a photo behind it; without one it looks as before.
  const image = "/media/0123456789abcdef0123456789abcdef";
  const site = structuredClone(data);
  site.layout = layoutFor(site);
  const main = (slug) => siteMarkup(site, { lang: "zh", page: layoutFor(site).pages.find((page) => page.slug === slug) }).main;
  for (const slug of ["resources", "contact", "forum"]) {
    const page = site.layout.pages.find((item) => item.slug === slug);
    const plain = main(slug);
    assert(!plain.includes("has-photo"), slug);
    page.banner = { image, alt: ["Friends", "朋友"] };
    assert(valid(site));
    assert(mediaReferences(site).has(image.slice(7)), "the photo is published with the site");
    assert.match(main(slug), new RegExp((slug === "resources" ? `has-photo[^>]*>[^]*<div class="board-picture"[^>]*>` : `has-photo"[^>]*>\\s*(<div class="hub-photo">)?`) + `<img src="${image}" alt="朋友"`), slug);
    page.banner = { image: "" };
    assert(valid(site));
    assert.equal(main(slug), plain, slug);
  }
  // The Events page has no band: the pictures come first, then the calendar.
  const events = main("events");
  assert(!events.includes("page-heading"));
  assert.equal(events.match(/<h1/g).length, 1);
  assert(events.includes("lantern-walk") && events.indexOf("lantern-walk") < events.indexOf("event-planner"));
  // Signature Events stand once, below the calendar and above Dream Events.
  assert.equal(events.match(/id="events"/g).length, 1);
  assert(events.indexOf("event-planner") < events.indexOf('id="events"'));
  if (events.includes("dream-events")) assert(events.indexOf('id="events"') < events.indexOf("dream-events"));
  site.layout.pages.find((item) => item.slug === "events").banner = { image: "javascript:1" };
  assert.match(describeProblem(site, problemAt(site)), /Events.*top background: picture/);
}
{
  // Older layouts move Partner with us up once. A saved order is then left alone.
  const block = (id) => ({ id, type: "builtin", hidden: id === "join" });
  const ids = (home) => layoutFor({ layout: { home, pages: [] } }).home.map((item) => item.id);
  const old = ["hero", "events", "directory", "about", "join", "partners"].map(block);
  assert.deepEqual(ids(old), ["hero", "events", "directory", "about", "partners", "join", "involve"]);
  assert.equal(old.length, 6, "the saved layout itself isn't changed");
  const chosen = ["hero", "involve", "join", "partners", "events", "directory", "about"].map(block);
  assert.deepEqual(ids(chosen), chosen.map((item) => item.id));
  const { layout } = data;
  // Wherever a saved layout keeps it, Home shows Join our community after Partner with us, even when that is hidden.
  data.layout = { ...layout, home: ["hero", "involve", "join", "partners", "events", "directory", "about"].map((id) => ({ id, type: "builtin", hidden: id === "partners" })) };
  assert.match(await markup("/en"), /id="involve".*id="join".*Upcoming Events/s);
  assert.equal((await markup("/en")).split('id="join"').length, 2);
  data.layout = { ...layout, home: old };
  assert(valid(data), "sites saved before the new section stay valid");
  data.layout = layout;
  assert(valid(data));
}
assert.doesNotMatch(home, /id="(about|conference|gator-games|stem-connect|interns|career-team|web-dev|sports)"/);
assert.match(await markup("/en/resources"), /id="sports"/);
assert.doesNotMatch(await markup("/en/resources"), /resource-groups|id="search"|Find what you need/);
assert.match(await markup("/en/about"), /id="about"/);
assert.match(await markup("/zh"), /近期活动.*活动相册.*年度合作伙伴.*更多合作伙伴.*服务学生/s);
assert.deepEqual([...home.matchAll(/data-count="(\d+)"/g)].map(x => x[1]), ["1500", "15", "30"]);
const partners = data.layout.home.find(block => block.id === "partners");
partners.counts = [1600, 16, 35];
assert(valid(data));
assert.match(await markup("/en"), /data-count="1600"/);
partners.counts = [-1, 16, 35];
assert(!valid(data));
delete partners.counts;
const noDates = calendarHtml({ items: [] }, "en", {}, undefined, true);
assert.match(noDates, /Upcoming Events.*Gallery/s);
saved.hidden = true;
assert.doesNotMatch(await markup("/en"), /event-calendar/);
assert.doesNotMatch(await markup("/en/events"), /event-calendar/);
assert((await markup("/en/events")).includes(seed.events[0].title[0]));
saved.hidden = false;
data.layout.home.find((item) => item.id === "events").hidden = true;
const calendarOnly = await markup("/en/events");
assert.match(calendarOnly, /Board Game Night/);
assert(!calendarOnly.includes(seed.events[0].title[0]));
// Signature Events come with their pictures and parts, and show what an editor saved.
{
  const site = structuredClone(seed);
  for (const [lang, names] of [["en", ["Orientation", "Mid-Autumn Festival", "Esports Competition", "Spring Festival Gala", "Top Ten Singers"]],
    ["zh", ["开学迎新会", "中秋晚会", "电竞大赛", "春节联欢晚会", "十佳歌手"]]]) {
    const page = siteMarkup(site, { lang, page: layoutFor(site).pages.find((entry) => entry.slug === "events") }).main;
    const shown = [...page.matchAll(/<article class="sig"[\s\S]*?<\/article>/g)].map(([part]) => part);
    assert.deepEqual(shown.map((part) => /<h3>(.*?)<\/h3>/.exec(part)[1]), names);
    assert(shown.every((part) => /<img src="\//.test(part) && part.includes("<ol>")));
  }
  const [first] = cardDefaults(site, "signature");
  first.photos = [{ image: "/3.jpg", alt: ["<b>Dumplings", "饺子"] }];
  site.cards = { signature: [first] };
  assert(valid(site));
  const page = siteMarkup(site, { lang: "en", page: layoutFor(site).pages.find((entry) => entry.slug === "events") }).main;
  assert.equal(page.match(/class="sig"/g).length, 1);
  assert.match(page, /data-picture="1"[^>]*><img src="\/3\.jpg" alt="&lt;b>Dumplings"/);
  // The pictures are one deck with a dot for each. Only the front card can be reached; a single picture has no dots.
  assert.equal(page.match(/class="sig-card"/g).length, 2);
  assert.equal(page.match(/data-sig-dot=/g).length, 2);
  assert.match(page, /data-picture="0"(?![^>]*aria-hidden)[^>]*>/);
  assert.match(page, /data-picture="1"[^>]*tabindex="-1" aria-hidden="true">/);
  first.photos = [];
  assert(!siteMarkup(site, { lang: "en", page: layoutFor(site).pages.find((entry) => entry.slug === "events") }).main.includes("data-sig-dot"));
  first.photos = [{ image: "javascript:alert(1)", alt: ["", ""] }];
  assert(!valid(site));
  first.photos = []; first.points[0].title = ["Only English", ""];
  assert(!valid(site));
}
// No page links to GatorConnect, even when a saved site still holds such links.
assert.doesNotMatch(JSON.stringify(defaultCalendar()), /gatorconnect/i);
for (const url of ["https://gatorconnect.ufl.edu/event/1", "https://www.GatorConnect.ufl.edu", " http://gatorconnect.ufl.edu "]) assert(gatorConnect(url));
for (const url of ["", "GatorConnect", "https://ufl.edu/gatorconnect", "https://notgatorconnect.org", null]) assert(!gatorConnect(url));
{
  const old = structuredClone(seed), link = "https://gatorconnect.ufl.edu/organization/csa";
  const oldCalendar = layoutFor(old);
  old.layout = oldCalendar;
  calendarOf(old).items.forEach(item => { item.link = link; });
  old.events.forEach(item => { item.link = link; });
  old.cards = { heroButtons: [{ title: ["Events", "活动"], link }] };
  assert(valid(old));
  const clean = withoutGatorConnect(old);
  assert(valid(clean));
  assert.equal(withoutGatorConnect(clean), clean);
  assert(JSON.stringify(old).includes(link));
  assert(!JSON.stringify(clean).includes("gatorconnect"));
  for (const page of [undefined, ...old.layout.pages]) for (const lang of ["en", "zh"]) {
    const view = siteMarkup(old, { lang, page });
    assert.doesNotMatch(view.header + view.main + view.footer, /gatorconnect/i);
  }
  assert.equal(linkUrl(link), null);
}
console.log("Event calendar, Gainesville dates, gallery data and bilingual rendering passed.");

assert.match(home, /event-album-empty/);
assert.match(home, /data-album-index="1"/);
const sponsor = { title: ["Community & friends", "社区伙伴"], body: ["Partner profile", "合作伙伴简介"],
  alt: ["Logo", "标志"], image: "/media/" + id, link: "https://example.org" };
// Sites saved before the single partner list still show both rows.
data.sponsors = { platinum: [sponsor], more: [{ ...sponsor, image: "/1.jpg" }], email: "partners@example.org",
  platinumTitle: ["Platinum Sponsors", "白金赞助商"] };
assert(valid(data));
assert.match(await markup("/en"), /Annual Partners.*annual-logos.*Community &amp; friends.*partner-track.*data-tier="more"/s);
const upgraded = upgradeSponsors(structuredClone(data.sponsors));
assert.deepEqual(upgraded.partners.map((partner) => [partner.annual, partner.more]), [[true, false], [false, true]]);
assert(!("platinum" in upgraded) && !("platinumTitle" in upgraded));
// One list: each partner shows in Annual Partners, More Partners, both or neither.
data.sponsors = { partners: [
  newPartner({ ...sponsor, social: "https://www.instagram.com/ufcsa", annual: true, more: true }),
  newPartner({ ...sponsor, title: ["Quiet friend", "低调伙伴"], image: "/1.jpg", annual: false, more: false }),
  newPartner({ ...sponsor, title: ["Scrolling friend", "滚动伙伴"], image: "/2.jpg", annual: false, more: true }),
], email: "partners@example.org" };
assert(valid(data));
assert(mediaReferences(data).has(id));
const showcase = await markup("/en");
assert.match(showcase, /annual-logos.*Community &amp; friends.*partner-track.*data-partner="0".*Scrolling friend/s);
assert.doesNotMatch(showcase, /Quiet friend/);
assert.equal(partnerList(data.sponsors).length, 3);
// Box colour, contact and address are optional, and checked.
assert.match(showcase, /class="partner-box" data-tier="annual" data-partner="0"/);
assert.equal(partnerBackground({ image: "/auia.png" }), "black");
assert.equal(partnerBackground({ image: "/auia.png", background: "white" }), "white");
assert.equal(contactLink("hi@example.org"), "mailto:hi@example.org");
assert.equal(contactLink("(352) 555-0123"), "tel:3525550123");
assert.equal(contactLink("Ms. Chen"), "");
assert.match(mapLink("1 W University Ave"), /query=1%20W%20University%20Ave$/);
{
  const copy = structuredClone(data);
  Object.assign(copy.sponsors.partners[0], { background: "black", contact: "hi@example.org", address: "Gainesville, FL" });
  assert(valid(copy));
  copy.sponsors.partners[0].background = "#000";
  assert(!valid(copy));
  copy.sponsors.partners[0].background = "black";
  copy.sponsors.partners[0].address = "x".repeat(301);
  assert(!valid(copy));
  copy.sponsors.partners[0].address = "";
  data.sponsors.partners[2].background = "black";
  assert.match(await markup("/en"), /partner-box is-dark[^>]*data-tier="more"/);
  data.sponsors.partners[2].background = "white";
}
// Partner types are optional tags for the dashboard; the home page doesn't change with them.
{
  const before = await markup("/en");
  data.sponsors.partners[0].types = ["sponsor", "local"];
  assert(valid(data));
  assert.equal(await markup("/en"), before);
  for (const types of [["sponsor", "sponsor"], ["club"], "local"]) {
    data.sponsors.partners[0].types = types;
    assert(!valid(data), JSON.stringify(types));
  }
  data.sponsors.partners[0].types = [];
  assert(valid(data));
  delete data.sponsors.partners[0].types;
}
// A failed check names the item and field to fix.
{
  const copy = structuredClone(data);
  assert.equal(problemAt(copy), null);
  copy.sponsors.partners[2].title = ["Scrolling friend", ""];
  assert.deepEqual(problemAt(copy).path, ["sponsors", "partners", 2, "title"]);
  assert.equal(describeProblem(copy, problemAt(copy)),
    "Partners → “Scrolling friend” (#3 of 3): Chinese name is empty (English: “Scrolling friend”).");
  assert.match(describeProblem(copy, problemAt(copy), "zh"), /合作伙伴 → “Scrolling friend” \(#3\/3\)：?: ?中文名称为空/);
  copy.sponsors.partners[2].title = ["Scrolling friend", "滚动伙伴"];
  copy.sponsors.partners[0].social = "http://example.org";
  assert.match(describeProblem(copy, problemAt(copy)), /#1 of 3\): social media link must be a full link that starts with https:\/\/ \(now: “http:\/\/example.org”\)/);
  assert.deepEqual(partnerProblem(copy.sponsors.partners[0]).path, ["social"]);
  copy.sponsors.partners[0].social = "";
  copy.sponsors.partners[0].ribbon = true;
  assert.equal(problemAt(copy).reason, "unknown");
  assert.match(describeProblem(copy, problemAt(copy)), /doesn't know \(“ribbon”\)/);
  delete copy.sponsors.partners[0].ribbon;
  copy.sponsors.email = "nope";
  assert.match(describeProblem(copy, problemAt(copy)), /^Sponsors & partners: partnership contact email “nope” isn't a valid address/);
  copy.sponsors.email = "partners@example.org";
  const events = copy.layout.pages.find((page) => page.slug === "events");
  events.calendar.items[0].title = ["", "中文"];
  assert.match(describeProblem(copy, problemAt(copy)), /^Page “Events” → Event calendar → “中文” \(\d{4}-\d\d-\d\d\): English event title is empty/);
}
for (const bad of [{ social: "http://example.org" }, { annual: "yes" }, { title: ["", ""] }]) {
  const copy = structuredClone(data);
  Object.assign(copy.sponsors.partners[0], bad);
  assert(!valid(copy), JSON.stringify(bad));
}
data.sponsors.hidden = true;
data.sponsors.community = ["Welcome <students>", "欢迎新生"];
assert(valid(data));
assert.doesNotMatch(await markup("/en"), /data-partner=/);
assert.match(await markup("/en/sponsor"), /Community &amp; friends.*data-tier="more".*Welcome &lt;students>.*class="partner-fields"/s);
assert.match(await markup("/zh/sponsor"), /欢迎新生/);
assert.doesNotMatch(await markup("/en/resources"), /partner-track/);
data.sponsors.partners[0].link = "javascript:alert(1)";
assert(!valid(data));
data.sponsors.partners[0].link = "";
// A partner may have no logo (its name is shown instead), but not a bad one.
data.sponsors.partners[0].image = "";
assert(valid(data));
assert.match(await markup("/en/sponsor"), /data-partner="0"[^>]*><span class="partner-logo"><span class="partner-wordmark">Community &amp; friends/);
data.sponsors.partners[0].image = "javascript:alert(1)";
assert(!valid(data));
data.sponsors.partners[0].image = "";

// A saved gallery list picks the events and their order, up to 10, and the wheel has 10 segments.
{
  const key = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const photo = (image) => ({ image, alt: ["", ""], caption: ["", ""] });
  const items = Array.from({ length: 12 }, (_, n) => ({
    eventKey: key(n), day: `2026-0${1 + (n % 9)}-1${n % 9}`, title: [`Event ${n}`, `活动 ${n}`], details: ["", ""], body: ["", ""], link: "",
    poster: photo("/1.jpg"), photos: [photo("/2.jpg")], ...(n === 4 && { hidden: true }),
  }));
  const now = new Date("2027-01-01T12:00Z");
  const html = (gallery) => calendarHtml({ items, ...(gallery && { gallery }) }, "en", {}, now, true);
  const albums = (markup) => [...markup.matchAll(/class="event-album" aria-label="([^"]+)"/g)].map((match) => match[1]);
  const chosen = [key(7), key(4), key(2)];
  assert.deepEqual(albums(html(chosen)), ["Event 7", "Event 4", "Event 2"], "saved order, hidden events allowed");
  assert.equal(html(chosen).match(/data-album-index=/g).length, 10, "wheel has 10 segments");
  assert.equal(albums(html()).length, 10, "without a list, up to 10 newest past events");
  assert(!albums(html()).includes("Event 4"), "without a list, hidden events stay out");
  const site = structuredClone(seed);
  site.layout = layoutFor(site);
  const page = site.layout.pages.find((entry) => entry.slug === "events");
  page.calendar = { ...page.calendar, items, gallery: chosen };
  assert(valid(site));
  page.calendar.gallery = items.slice(0, 11).map((item) => item.eventKey);
  assert(!valid(site), "at most 10 gallery events");
  page.calendar.gallery = [key(1), key(1)];
  assert(!valid(site), "no duplicates");
  console.log("Gallery list: order, limit of 10 and 10-segment wheel passed.");
}

// An event's own wheel picture replaces its poster on the wheel, with its crop.
{
  const photo = (image) => ({ image, alt: ["", ""], caption: ["", ""] });
  const item = { day: "2026-03-03", title: ["Wheel", "转盘"], details: ["", ""], body: ["", ""], link: "",
    poster: photo("/1.jpg"), photos: [], coverCrop: [20, 40, 150] };
  const now = new Date("2027-01-01T12:00Z");
  const cover = (entry) => /class="event-album-cover"[^>]*>\s*<img[^>]*src="([^"]+)"[^>]*style="([^"]*)"/.exec(calendarHtml({ items: [entry] }, "en", {}, now, true))?.slice(1);
  assert.equal(cover(item)?.[0], "/1.jpg");
  assert.deepEqual(cover({ ...item, wheelPhoto: photo("/campus.jpg") }), ["/campus.jpg", "object-position:20% 40%;transform-origin:20% 40%;scale:1.5"]);
  assert.equal(cover({ ...item, wheelPhoto: photo("") })?.[0], "/1.jpg", "an empty wheel picture falls back to the poster");
  const site = structuredClone(seed);
  site.layout = layoutFor(site);
  const page = site.layout.pages.find((entry) => entry.slug === "events");
  page.calendar = { ...page.calendar, items: [{ ...item, wheelPhoto: photo("") }] };
  assert(valid(site), "empty wheel picture is valid");
  page.calendar.items[0].coverCrop = { zoom: 1.4, x: -.2, y: .1 };
  assert(valid(site), "a crop of the whole picture is valid");
  assert.equal(cover(page.calendar.items[0])?.[1], "object-fit:contain;scale:1.4;translate:-20% 10%");
  page.calendar.items[0].coverCrop = { zoom: 1.4, x: -.2 };
  assert(!valid(site), "an incomplete crop is rejected");
  page.calendar.items[0].coverCrop = [20, 40, 150];
  page.calendar.items[0].wheelPhoto = photo("javascript:alert(1)");
  assert(!valid(site), "unsafe wheel picture is rejected");
  console.log("Wheel picture and crop passed.");
}

// Safari misplaces HTML inside the turning wheel, so its pictures have to be SVG images.
{
  const photo = (image) => ({ image, alt: ["", ""], caption: ["", ""] });
  const view = calendarHtml({ items: [{ day: "2026-03-03", title: ["Wheel", "转盘"], details: ["", ""], body: ["", ""], link: "", poster: photo("/1.jpg"), photos: [], coverCrop: { zoom: 1.4, x: -.2, y: .1 } }] }, "en", {}, new Date("2027-01-01T12:00Z"), true);
  const wheel = view.split('class="event-album-wheel"')[1].split("</svg>")[0];
  assert.doesNotMatch(wheel, /foreignObject|<img/);
  assert.match(wheel, /<image [^>]*data-src="\/1\.jpg" data-crop="\{&quot;zoom&quot;:1\.4,&quot;x&quot;:-0\.2,&quot;y&quot;:0\.1\}"/);
  console.log("Wheel drawing passed.");
}

// The Chinese dates on the calendar, a leap month and a New Year that browsers place a day late included.
{
  const day = (date) => { const { festival, name } = lunarDay(Date.parse(date)); return festival?.[1] || name; };
  assert.deepEqual(["2027-02-05", "2027-02-06", "2027-02-20", "2026-06-19", "2026-09-25", "2025-07-25", "2024-01-01"].map(day), ["除夕", "春节", "元宵节", "端午节", "中秋节", "闰六月", undefined]);
  console.log("Chinese dates passed.");
}
