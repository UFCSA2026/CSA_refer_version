import { newAboutPage } from "../public/organization-page.js";
// Public routing and metadata work without JavaScript, credentials or a live CMS.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { layoutFor, mediaReferences } from "../public/layout.js";
import { searchSettings } from "../public/search-settings.js";
import { valid } from "../public/schema.js";
import { excludedPage, pageResponse, publicPage, sitemap } from "../site-search.js";

const origin = "https://ufcsa.org";
const template = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const data = JSON.parse(readFileSync(new URL("../public/content.json", import.meta.url)));
const assets = { fetch: () => new Response(template) };
const response = (path, method = "GET") =>
  pageResponse(new Request(origin + path, { method }), assets, {
    searchOrigin: origin, route: publicPage(path), excluded: excludedPage(path),
    site: Promise.resolve({ data, version: 1 }),
  });

data.layout = layoutFor(data);
const pages = data.layout.pages;
assert(valid(data));
assert(!valid({ ...data, rednote: "javascript:alert(1)" }));
data.rednote = "https://example.org/ufcsa";
assert(valid(data));
assert((await (await response("/en/contact")).text()).includes('href="https://example.org/ufcsa"'));
delete data.rednote;

assert.equal(searchSettings(data, undefined, "en").browserTitle, "UFCSA | Home");
for (const page of pages) {
  for (const [i, lang] of ["en", "zh"].entries()) {
    const path = "/" + lang + "/" + page.slug;
    const html = await (await response(path)).text();
    assert.equal(searchSettings(data, page, lang).browserTitle, "UFCSA | " + page.title[i]);
    assert(html.includes(`<title>UFCSA | ${page.title[i]}</title>`));
    const heading = page.slug === "sponsor" ? data.partners.title[i]
      : page.slug === "about" ? newAboutPage().title[i] : page.title[i];
    assert(html.includes(`<h1>${heading}</h1>`));
    assert(html.includes(`rel="canonical" href="${origin + path}"`));
    assert(html.includes('hreflang="x-default"'));
    assert(!html.includes('id="site-schema"'));
    if (page.slug === "contact") assert(html.includes('href="https://xhslink.com/m/ADQYRMaSw54"'));
    const footer = html.split("<footer>")[1].split("</footer>")[0];
    for (const [id, label] of [
      ["wechat-open", i ? "微信" : "WeChat"],
      ["wechat-official", i ? "微信公众号" : "WeChat Official Account"],
      ["rednotes-open", i ? "小红书" : "RedNote"],
    ]) {
      const button = footer.split(`id="${id}"`)[1].split("</button>")[0];
      assert.match(button, /aria-haspopup="dialog"[^>]*>\s*<svg/);
      assert.equal(button.split("</svg>")[1].trim(), label);
    }
    assert.match(footer, /class="footer-instagram" href="https:\/\/www\.instagram\.com\/ufcsa\?[^"]+" target="_blank" rel="noopener noreferrer"[^>]*>\s*<svg/);
    assert(html.includes('class="brand"') && html.includes("<footer><div"));
  }
}
const home = await (await response("/")).text();
assert(home.includes('<title>UFCSA | University of Florida Chinese Student Association</title>'));
assert(home.includes('fetchpriority="high"'));
assert(home.includes('"@type":"Organization"'));
assert(home.includes('"@type":"WebSite"'));
assert(!home.includes("admin-builder.css"));
for (const ending of ["\n", "\r\n"]) {
  const html = await (await pageResponse(new Request(origin + "/en"), {
    fetch: () => new Response(template.replace(/\r?\n/g, ending)),
  }, { searchOrigin: origin, route: publicPage("/en"), excluded: false, site: { data, version: 1 } })).text();
  assert(!html.includes("admin-builder.css") && !html.includes("media-library.css"));
  assert(html.includes('href="/styles.css"'));
}
assert.equal((await response("/admin")).headers.get("X-Robots-Tag"), "noindex");
assert.equal((await response("/en/unknown")).status, 404);

const events = pages.find((page) => page.slug === "events");
data.homePage = { title: ["Welcome", "欢迎"], siteName: "UFCSA Test" };
events.title = ["Calendar", "日历"];
const id = "a".repeat(32);
events.search = {
  title: ["Meet & greet", "见面会"],
  description: ['"><script>alert(1)</script>', "欢迎参加活动"],
  image: "/media/" + id, alt: ["Friends", "朋友"], indexed: false,
};
assert(valid(data));
assert(mediaReferences(data).has(id));
assert.equal(searchSettings(data, events, "zh").browserTitle, "UFCSA Test | 日历");
const edited = await (await response("/en/events")).text();
assert(edited.includes("<title>Meet &amp; greet</title>"));
assert(edited.includes("<h1>Calendar</h1>"));
assert(!edited.includes("<script>alert(1)</script>"));
assert(edited.includes(`property="og:image" content="${origin}/media/${id}"`));
assert(edited.includes("noindex,follow"));
assert.equal((await response("/zh/events", "HEAD")).headers.get("X-Robots-Tag"), "noindex, follow");
const xml = await sitemap(new Request(origin + "/sitemap.xml"), origin, data).text();
assert.equal(xml.match(/<loc>/g).length, 12);
assert(!xml.includes("/events"));
events.search.indexed = "false";
assert(!valid(data));
console.log("Public pages, tab names, search settings, indexing and safe bilingual markup passed.");
