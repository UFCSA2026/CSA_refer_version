import { layoutFor, sitePages } from "./public/layout.js";
import { groupedResources } from "./public/resource-groups.js";
import { namedEvent } from "./public/event-calendar.js";
import { calendarHtml } from "./public/calendar-view.js";
import { canonicalPath, findPage, publicRoute, searchSettings, siteName } from "./public/search-settings.js";

const languages = [["en", "en"], ["zh", "zh-Hans"]];
const xml = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const scriptJson = (data) => JSON.stringify(data).replaceAll("<", "\\u003c");
const absolute = (origin, lang, page) => new URL(canonicalPath(lang, page), origin).href;

export function sitemap(request, origin) {
  const pages = [undefined, ...sitePages.map(([slug]) => ({ slug }))];
  const entries = pages.flatMap((page) => languages.map(([lang]) =>
    `<url><loc>${xml(absolute(origin, lang, page))}</loc></url>`));
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join("")}</urlset>\n`;
  return new Response(request.method === "HEAD" ? null : body, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}

export function robots(request, origin) {
  const body = `User-agent: *\nAllow: /\nSitemap: ${new URL("/sitemap.xml", origin).href}\n`;
  return new Response(request.method === "HEAD" ? null : body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}

export function publicPage(pathname) {
  const route = publicRoute(pathname);
  if (!route || (route.slug && !sitePages.some(([slug]) => slug === route.slug))) return null;
  return route;
}

export function excludedPage(pathname) {
  return /^\/(?:(?:en|zh)\/)?(?:admin|account)(?:\/|$)/.test(pathname);
}

export async function pageResponse(request, assets, { searchOrigin, site, route, excluded }) {
  const template = await assets.fetch(new Request(new URL("/", request.url)));
  if (!template.ok) return template;
  const headOnly = request.method === "HEAD";
  const headers = new Headers(template.headers);
  for (const name of ["Content-Length", "Content-Encoding", "ETag", "Last-Modified"]) headers.delete(name);
  headers.set("Cache-Control", "no-cache");
  const status = route || excluded ? 200 : 404;
  if (excluded || !route) headers.set("X-Robots-Tag", "noindex");
  if (headOnly) return new Response(null, { status, headers });
  if (excluded || !route) return new Response(template.body, { status, headers });

  const { language: lang, slug } = route;
  const { data } = site;
  const page = findPage(data, slug);
  const meta = searchSettings(data, page, lang);
  const index = lang === "zh" ? 1 : 0;
  const canonical = absolute(searchOrigin, lang, page);
  const alternate = languages.map(([key, tag]) =>
    `<link rel="alternate" hreflang="${tag}" href="${xml(absolute(searchOrigin, key, page))}">`).join("");
  const website = !page ? `<script type="application/ld+json">${scriptJson({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: meta.websiteName,
    alternateName: meta.websiteName === siteName ? "University of Florida Chinese Student Association" : siteName,
    url: absolute(searchOrigin, "en"),
  })}</script>` : "";
  const tags = `
    <meta name="description" content="${xml(meta.description)}">
    <link rel="canonical" href="${xml(canonical)}">
    ${alternate}
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="${xml(meta.websiteName)}">
    <meta property="og:title" content="${xml(meta.title)}">
    <meta property="og:description" content="${xml(meta.description)}">
    <meta property="og:url" content="${xml(canonical)}">
    ${website}`;
  const layout = layoutFor(data);
  const pages = [undefined, ...layout.pages];
  const navigation = `<nav aria-label="${index ? "主导航" : "Main navigation"}">${pages.map((entry) =>
    `<a href="${xml(canonicalPath(lang, entry))}">${xml(searchSettings(data, entry, lang).name)}</a>`).join(" ")}</nav>`;
  const heading = page ? meta.name : data.hero.title[index];
  const intro = page ? meta.description : data.hero.body[index];
  const calendar = calendarHtml(page?.calendar, lang);
  const signature = slug === "events" && layout.home.find((block) => block.id === "events" && !block.hidden);
  const eventList = signature ? `<section class="wrap block"><h2>${xml(signature.title?.[index] ?? (index ? "特色活动" : "Signature Events"))}</h2>
    <ul>${data.events.filter(namedEvent).map((event) =>
      `<li>${xml(event.title[index])} · ${xml(event.date[index])}</li>`).join("")}</ul></section>` : "";
  const groups = slug === "resources" && !layout.home.some((block) => block.id === "directory" && block.hidden)
    ? groupedResources(data.directory).map((group) =>
      `<section><h2>${xml(group.title[index])}</h2><p>${xml(group.description[index])}</p><ul>${group.entries.map(([, item]) =>
        `<li>${xml(item.title[index])}</li>`).join("")}</ul></section>`).join("") : "";
  const content = slug === "events"
    ? `<div class="page-heading"><div class="wrap"><h1>${xml(heading)}</h1></div></div>${calendar}${eventList}`
    : `<section class="wrap block"><h1>${xml(heading)}</h1><p>${xml(intro)}</p>${groups}</section>`;
  const html = (await template.text())
    .replace('<html lang="en">', `<html lang="${languages[index][1]}">`)
    .replace(/<title>[^<]*<\/title>/, () => `<title>${xml(meta.title)}</title>`)
    .replace("</head>", () => tags + "</head>")
    .replace("<header></header>", () => "<header>" + navigation + "</header>")
    .replace("<main></main>", () => "<main>" + content + "</main>")
    .replace("</body>", () => `<script type="application/json" id="site-state">${scriptJson(site)}</script></body>`);
  return new Response(html, { status, headers });
}
