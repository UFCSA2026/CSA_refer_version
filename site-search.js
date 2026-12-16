import { layoutFor, sitePages } from "./public/layout.js";
import { groupedResources } from "./public/resource-groups.js";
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
  const response = new Response(template.body, { status, headers });
  if (excluded || !route) return response;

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
  const pages = [undefined, ...layoutFor(data).pages];
  const navigation = `<nav aria-label="${index ? "主导航" : "Main navigation"}">${pages.map((entry) =>
    `<a href="${xml(canonicalPath(lang, entry))}">${xml(searchSettings(data, entry, lang).name)}</a>`).join(" ")}</nav>`;
  const heading = page ? meta.name : data.hero.title[index];
  const intro = page ? meta.description : data.hero.body[index];
  const eventList = slug === "events" ? `<ul>${data.events.map((event) =>
    `<li>${xml(event.title[index])} · ${xml(event.date[index])}</li>`).join("")}</ul>` : "";
  const groups = slug === "resources" && !layoutFor(data).home.some((block) => block.id === "directory" && block.hidden)
    ? groupedResources(data.directory).map((group) =>
      `<section><h2>${xml(group.title[index])}</h2><p>${xml(group.description[index])}</p><ul>${group.entries.map(([, item]) =>
        `<li>${xml(item.title[index])}</li>`).join("")}</ul></section>`).join("") : "";
  return new HTMLRewriter()
    .on("html", { element(element) { element.setAttribute("lang", languages[index][1]); } })
    .on("title", { element(element) { element.setInnerContent(meta.title); } })
    .on("head", { element(element) { element.append(tags, { html: true }); } })
    .on("header", { element(element) { element.setInnerContent(navigation, { html: true }); } })
    .on("main", { element(element) {
      element.setInnerContent(`<section class="wrap block"><h1>${xml(heading)}</h1><p>${xml(intro)}</p>${eventList}${groups}</section>`, { html: true });
    } })
    .on("body", { element(element) {
      element.append(`<script type="application/json" id="site-state">${scriptJson(site)}</script>`, { html: true });
    } })
    .transform(response);
}
