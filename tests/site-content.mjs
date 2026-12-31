// Boxes, buttons and labels edited in the website editor: node tests/site-content.mjs (no server needed)
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { layoutFor, mediaReferences } from "../public/layout.js";
import { problemAt, valid } from "../public/schema.js";
import { describeProblem } from "../public/schema-message.js";
import { cardDefaults, cardLists, cardsOf, resolveLink, siteTexts, textOf, validLink } from "../public/site-content.js";
import { earlierWords } from "../public/hub-places.js";
import { newPartner } from "../public/layout.js";
import { aboutPageFor, newAboutPage } from "../public/organization-page.js";
import { siteMarkup } from "../public/site-view.js";

const seed = JSON.parse(await readFile(new URL("../public/content.json", import.meta.url), "utf8"));
const draw = (site, slug, lang = "en") => siteMarkup(site, { lang, page: layoutFor(site).pages.find((page) => page.slug === slug) });
const pages = [undefined, "about", "events", "resources", "sponsor", "contact", "forum"];

// Saving the wording the website comes with changes nothing a visitor sees.
const saved = structuredClone(seed);
saved.cards = Object.fromEntries(Object.keys(cardLists).map((key) => [key, cardDefaults(seed, key)]));
saved.texts = Object.fromEntries(Object.keys(siteTexts).map((key) => [key, textOf(seed, key)]));
assert(valid(saved), describeProblem(saved, problemAt(saved)));
for (const slug of pages) for (const lang of ["en", "zh"])
  for (const part of ["main", "footer"]) assert.equal(draw(saved, slug, lang)[part], draw(seed, slug, lang)[part], `${slug} ${lang}`);

// Every text has English and Chinese, unless it may be blank.
for (const [key, [, label, en, zh, options]] of Object.entries(siteTexts)) assert(label.every(Boolean) && (options?.blank || (en && zh)), key);
const pairs = (value) => Array.isArray(value) && value.length === 2 && value.every((part) => typeof part === "string") ? [value]
  : value && typeof value === "object" ? Object.values(value).flatMap(pairs) : [];
for (const key of Object.keys(cardLists)) for (const pair of pairs(cardDefaults(seed, key))) assert(pair.every(Boolean), key + JSON.stringify(pair));

{
  // Sections an editor made for clubs and help take the place of the ones added later, whether or not those were saved too.
  const site = structuredClone(seed), card = (id, icon, en, zh, body = ["", ""]) => ({ id, icon, title: [en, zh], body, link: "", image: "", alt: ["", ""], links: [] });
  const [first, , chat, orgs, mentor, , , campus, help] = cardDefaults(seed, "resourceBoard");
  const mine = [first, chat, card("a1b2", "globe", "Student Organizations", "学生组织"), campus, mentor, card("c3d4", "phone", "Help & Support", "帮助与支持", ["Call us.", ""])];
  for (const saved of [mine, [...mine.slice(0, 2), orgs, ...mine.slice(2), help]]) {
    site.cards = { resourceBoard: saved };
    const list = cardsOf(site, "resourceBoard");
    assert.deepEqual(list.map(({ id }) => id), ["new", "groupchat", "orgs", "campus", "mentor", "help"]);
    assert.deepEqual([list[2].title[0], list[2].body, list[5].body], ["Student Organizations", orgs.body, ["Call us.", help.body[1]]]);
    assert(valid({ ...site, cards: { resourceBoard: list } }));
    const { main } = draw(site, "resources");
    assert(main.includes('class="org-list"') && main.includes('class="help-lines"'));
    assert.equal(main.match(/class="board-button"/g).length, 6);
  }
}

{
  // The clubs' own introductions reach a page saved before them, once.
  const site = structuredClone(seed), before = newAboutPage();
  before.clubs = [{ title: ["EFGH Band", "EFGH 乐队"], body: ["Old", "旧"], image: "https://example.com/band.jpg", alt: ["", ""] },
    { title: ["A Cappella Group", "阿卡贝拉合唱团"], body: ["Old", "旧"], image: "", alt: ["", ""], socials: [{ icon: "instagram", name: "@wrong", link: "https://www.instagram.com/wrong/" }, { icon: "rednote", name: "Cing", link: "" }] },
    { title: ["Badminton Club", "羽毛球社"], body: ["Kept", "保留"], image: "", alt: ["", ""] }];
  site.aboutPage = before;
  const { clubs } = site.aboutPage = aboutPageFor(site);
  assert.deepEqual([clubs[0].image, clubs[0].title[0], clubs[2].body[0], clubs.length], ["https://example.com/band.jpg", "EFGH · UF Chinese Band", "Kept", 8]);
  assert.deepEqual(clubs[1].socials.map(({ name }) => name), ["@cingacappella", "Cing"]);
  assert(valid(site), describeProblem(site, problemAt(site)));
  clubs.splice(clubs.findIndex(({ title }) => title[0].includes("CCSA")), 1);
  assert.equal(aboutPageFor(site), site.aboutPage, "a club the board removes stays removed");
  const plain = clubs[1];
  assert.deepEqual([plain.image, plain.photos], ["", undefined], "a club without a picture is not given one");
  const { main } = draw(site, "resources");
  assert(main.includes("https://www.instagram.com/cingacappella/") && !main.includes("instagram.com/wrong") && !main.includes("whxlx"));
  assert(main.split("WeChat, through UFCSA").length > 3, "clubs with an account still show UFCSA's WeChat");
  // A page that already has the first introductions gets the two that came later, unless the board rewrote them.
  const old = { title: ["Basketball Club", "篮球社"], body: ["Find a team, find a court and play.", "找到队友，找到球场，一起上场。"], image: "https://example.com/ball.jpg", alt: ["", ""] };
  const second = { ...site, aboutPage: { ...site.aboutPage, clubs: [clubs[0], old, { ...old, body: ["Ours", "我们的"] }] } };
  const updated = aboutPageFor(second).clubs;
  assert.deepEqual([updated[1].title[0], updated[1].image, updated[1].socials[0].name, updated[2].body[0], updated.length], ["UFCSA Basketball Team", old.image, "@ufcsacb", "Ours", 3]);
  assert.deepEqual(aboutPageFor({ ...second, aboutPage: aboutPageFor(second) }).clubs, updated);
  // A partner that is also a club shows once: its own picture, the club's text.
  site.sponsors = { ...site.sponsors, partners: [newPartner({ title: ["Cing", "嗣音 A Cappella"], image: "https://example.com/cing.png", types: ["organizations"] })] };
  site.sponsors.partners[0].title[0] = "UF A Cappella";
  const both = draw(site, "resources").main;
  assert.equal(both.split("Cing A Cappella Club</h3>").length, 2);
  assert(both.includes("https://example.com/cing.png") && !both.includes("UF A Cappella</h3>"));
}

{
  // Clubs with pictures and accounts of their own, and chats saved while each had its own text and code.
  const site = structuredClone(seed);
  site.aboutPage = newAboutPage();
  const club = site.aboutPage.clubs[0], through = draw(site, "resources").main.split(textOf(site, "orgsThrough")[0]).length;
  Object.assign(club, { image: "/campus.jpg", photos: [{ image: "/1.jpg", alt: ["Rehearsal", "排练"] }, { image: "", alt: ["", ""] }],
    socials: [{ icon: "instagram", name: "@band<", link: "https://www.instagram.com/band/" }, { icon: "wechat", name: "BandUF", link: "" }] });
  site.cards = { groupChats: [{ title: ["Pets chat", "宠物群"], body: ["Old text", "旧文字"], action: ["Email us", "发邮件"], image: "", alt: ["", ""] }] };
  assert(valid(site), describeProblem(site, problemAt(site)));
  const { main } = draw(site, "resources"), first = main.split('class="org"')[1];
  assert.equal(first.match(/data-list="clubs"/g).length, 2);
  assert(first.includes('href="https://www.instagram.com/band/"') && first.includes("@band&lt;") && first.includes("BandUF"));
  assert.equal(main.split(textOf(site, "orgsThrough")[0]).length, through - 1, "a club with accounts no longer shows UFCSA's");
  assert(main.includes("Pets chat") && !main.includes("Old text") && !main.includes("Email us"));
  for (const bad of [{ socials: [{ icon: "nope", name: "", link: "" }] }, { socials: [{ icon: "link", name: "", link: "javascript:alert(1)" }] }, { photos: Array(9).fill({ image: "", alt: ["", ""] }) }]) {
    const other = structuredClone(site);
    Object.assign(other.aboutPage.clubs[0], bad);
    assert(!valid(other));
    assert(describeProblem(other, problemAt(other)));
  }
}

{
  // Get involved: change a box and its link, remove one, add one.
  const site = structuredClone(seed);
  site.cards = { involve: cardDefaults(site, "involve") };
  const [first, , third] = site.cards.involve;
  Object.assign(first, { title: ["Freshman <b>", "新生"], body: ["Read this", "请读"], action: ["Go", "前往"], icon: "star", link: "https://example.com/a?b=1&c=2" });
  third.link = "wechat";
  site.cards.involve.splice(1, 1);
  site.cards.involve.push({ title: ["Donate", "捐款"], icon: "heart", body: ["", ""], action: ["", ""], link: "" });
  assert(valid(site), describeProblem(site, problemAt(site)));
  const { main } = draw(site);
  assert.match(main, /<a class="involve-card" data-builder-item="involve-0" href="https:\/\/example\.com\/a\?b=1&amp;c=2" target="_blank" rel="noopener noreferrer"><svg.*?<h3>Freshman &lt;b>/s);
  assert.match(main, /<button type="button" class="involve-card" data-builder-item="involve-1" aria-haspopup="dialog" data-open="wechat">/);
  assert.match(main, /<div class="involve-card" data-builder-item="involve-3"><svg[^]*?<h3>Donate<\/h3><\/div>/);
  assert(!main.includes("Find a mentor"));
  assert.match(draw(site, undefined, "zh").main, /<h3>新生<\/h3><p>请读<\/p><span>前往 /);
  assert(!draw(site, undefined, "zh").main.includes("寻找导师"));
  site.cards.involve = [];
  assert(valid(site) && !draw(site).main.includes('class="involve-card"'));
}
{
  // One change reaches every place that shows it.
  const site = structuredClone(seed);
  site.cards = { social: cardDefaults(site, "social"), popups: cardDefaults(site, "popups"), hubPlaces: cardDefaults(site, "hubPlaces") };
  site.cards.social[0] = { title: ["LinkedIn", "领英"], icon: "linkedin", body: ["UFCSA", "学联"], link: "https://www.linkedin.com/company/ufcsa" };
  const picture = "0123456789abcdef0123456789abcdef";
  site.cards.popups[0].image = "/media/" + picture;
  // A site that saved the forum and the games under their earlier words shows the new ones. Words of its own stay.
  {
    const saved = structuredClone(site), [, games] = saved.cards.hubPlaces, forum = saved.cards.hubPlaces[7];
    games.body = [...earlierWords.games.body]; games.title = ["Play", "玩"]; forum.title = [...earlierWords.forum.title];
    const now = cardsOf(saved, "hubPlaces");
    assert.deepEqual([now[7].title, now[1].title, now[1].body], [["Anonymous Forum", "匿名论坛"], ["Play", "玩"], cardDefaults(site, "hubPlaces")[1].body]);
  }
  site.cards.hubPlaces[0].title = ["Bulletin", "布告栏"];
  site.texts = { footerName: ["CSA at UF", "佛大学联"], footerExplore: ["", ""], statTeamUnit: ["K", "千"], sponsorWaysTitle: ["Work with us", "合作"] };
  assert(valid(site), describeProblem(site, problemAt(site)));
  assert(mediaReferences(site).has(picture), "a new QR code is published with the site");
  const { main, footer } = draw(site);
  for (const part of [main, footer]) assert(part.includes("LinkedIn") && part.includes("https://www.linkedin.com/company/ufcsa"));
  assert(footer.includes("CSA at UF") && footer.includes(">Explore</h2>"), "an empty box brings back the original wording");
  assert.match(main, /data-count="30">30<\/span>K\+/);
  assert(draw(site, "sponsor").main.includes(">Work with us</h2>"));
  assert(draw(site, "forum", "zh").main.includes("布告栏"));
}
{
  // Descriptions saved with the partners before stay.
  const site = structuredClone(seed);
  site.sponsors = { ...site.sponsors, visibility: ["Seen by everyone", "人人可见"] };
  assert(valid(site) && draw(site, "sponsor").main.includes("Seen by everyone"));
}

for (const link of ["", "email", "check-in", "/", "/resources#mentor-mentee", "/forum?stall=news", "/first-week", "https://ufl.edu/a?b=c", "mailto:a@b.co", "tel:352-555-0100"]) assert(validLink(link), link);
for (const link of ["javascript:alert(1)", "JAVASCRIPT:1", "data:text/html,x", "http://ufl.edu", "//evil.com", "/\\evil.com", "/%09/evil\n", "https://", "mailto:x", "mailto:a@b.co\"onclick=", "constructor", null, 5]) {
  assert(!validLink(link), String(link));
  assert.equal(resolveLink(link, { lang: "en", data: seed }), null);
}
assert.equal(resolveLink("/resources#mentor-mentee", { lang: "zh", data: seed }).href, "/zh/resources#mentor-mentee");
assert.equal(resolveLink("/first-week", { lang: "zh", data: seed }).href, "/first-week?lang=zh");

{
  // What can't be published, and how the editor says so.
  const refuse = (change, words) => {
    const site = structuredClone(seed);
    site.cards = { involve: cardDefaults(site, "involve"), popups: cardDefaults(site, "popups"), firstWeek: cardDefaults(site, "firstWeek") };
    site.texts = {};
    change(site);
    assert(!valid(site));
    for (const lang of ["en", "zh"]) assert(!/undefined|null/.test(describeProblem(site, problemAt(site), lang)), lang);
    assert.match(describeProblem(site, problemAt(site)), words);
  };
  refuse((site) => { site.cards.involve[1].link = "javascript:alert(1)"; }, /Boxes → box #2 “Find a mentor”: .*can't be used/);
  refuse((site) => { site.cards.involve[0].title = ["", ""]; }, /Boxes → box #1/);
  refuse((site) => { site.cards.involve[0].icon = "constructor"; }, /icon/);
  refuse((site) => { site.cards.involve = Array(13).fill(site.cards.involve[0]); }, /more than 12/);
  refuse((site) => { site.cards.popups.pop(); }, /QR code pop-ups/);
  refuse((site) => { site.cards.popups[0].image = "/etc/passwd"; }, /QR code pop-ups/);
  refuse((site) => { site.cards.firstWeek[1].id = "0"; }, /Checklist/);
  refuse((site) => { site.cards.firstWeek[0].links[0].link = "http://a.b"; }, /Checklist → task #1/);
  refuse((site) => { site.texts.other = ["a", "b"]; }, /Buttons & labels/);
}
console.log("Editable boxes, buttons, labels and links passed.");
{
  // The banner: no check-in button, even on a site that saved it; the university is over the English name only, and the guide is last.
  const site = structuredClone(seed);
  site.cards = { heroButtons: [{ title: ["Events", "活动"], link: "/events" }, { title: ["New Student Check-In", "新生报到"], link: "check-in" }] };
  assert(valid(site));
  const { main } = draw(site);
  assert(!main.includes('data-open="check-in"') && main.includes('data-builder-item="heroButtons-0"'));
  assert(main.indexOf("hero-school") < main.indexOf("<h1>") && main.indexOf('class="actions"') < main.indexOf('class="guide-shortcut"'));
  assert(!draw(site, "", "zh").main.includes("hero-school"));
}
{
  // Banner slides: the older event cards until they are edited, then the saved list, with its own pictures and texts.
  const site = structuredClone(seed);
  const slides = cardsOf(site, "heroSlides");
  assert.deepEqual(slides.map(({ title }) => title), site.events.slice(0, 2).map(({ title }) => title));
  assert.equal((draw(site).main.match(/aria-label="Slide \d"/g) || []).length, 3);
  // The festivals' buttons lead to their own signature events, whatever the slides call them.
  const button = (title, link = "") => /<div class="actions">(.*?)<\/div>/s.exec(siteMarkup({ ...site, cards: { heroSlides: [{ ...slides[0], title, link }] } }, { lang: "zh", slide: 1 }).main)[1];
  const eventsPage = draw(site, "events", "zh").main;
  for (const [title, id] of [[["CNY Gala", "春晚"], "spring-festival-gala"], [["Mid-Autumn Gala", "中秋"], "mid-autumn-festival"], [["Top Ten Singers", "歌手"], "top-ten-singers"]]) {
    assert(button(title).includes(`href="/zh/events#signature-${id}"`), id);
    assert.equal(eventsPage.split(`id="signature-${id}"`).length, 2, id);
  }
  assert(button(["Dumpling Night", "饺子之夜"]).includes('id="more"'), "no such signature event: a pop-up");
  // A link to a whole page goes on to the slide's own event. Any other link stays as chosen.
  for (const link of ["/events", "/about", "/about#event-spring-festival-gala", "/events#signature-renamed", "https://ufcsa.org/en/events"])
    assert(button(["CNY Gala", "春晚"], link).includes('href="/zh/events#signature-spring-festival-gala"'), link);
  for (const link of ["/resources", "/events#signature-orientation"]) assert(button(["CNY Gala", "春晚"], link).includes(`href="/zh${link}"`), link);
  assert(button(["Join us", "加入我们"], "/about").includes('href="/zh/about"'));
  site.cards = { heroSlides: [{ title: ["Lantern Walk", "灯笼夜行"], action: ["", ""], body: ["Bring a lantern", "带上灯笼"], image: site.events[2].image, alt: ["", ""], link: "wechat" }] };
  assert(valid(site), describeProblem(site, problemAt(site)));
  const { main } = siteMarkup(site, { lang: "zh", slide: 1 });
  const banner = main.slice(main.indexOf('id="top"'), main.indexOf("</section>"));
  for (const part of ["灯笼夜行", "带上灯笼", site.events[2].image]) assert(banner.includes(part), part);
  assert(!banner.includes('class="label'), "an empty small line is left out");
  site.cards.heroSlides = [];
  assert(valid(site) && !draw(site).main.includes('aria-label="Slide 1"'));
  site.cards.heroSlides = Array(9).fill(slides[0]);
  assert(!valid(site));
}
