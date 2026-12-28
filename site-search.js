import { layoutFor, sitePages } from "./public/layout.js";
import { siteMarkup } from "./public/site-view.js";
import { canonicalPath, findPage, publicRoute, searchHead } from "./public/search-settings.js";

const languages = [["en", "en"], ["zh", "zh-Hans"]];
const xml = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const scriptJson = (data) => JSON.stringify(data).replaceAll("<", "\\u003c");
const absolute = (origin, lang, page) => new URL(canonicalPath(lang, page), origin).href;

export function sitemap(request, origin, data) {
  const pages = [undefined, ...layoutFor(data).pages].filter((page) =>
    (page || data.homePage)?.search?.indexed !== false);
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

export function stripEditorStyles(html) {
  return html.replace(/    <link rel="stylesheet" href="\/(?:admin-builder|media-library)\.css" \/>\r?\n/g, "");
}

export async function pageResponse(request, assets, { searchOrigin, site, route, excluded, posts }) {
  const [template, published, feed] = await Promise.all([
    assets.fetch(new Request(new URL("/", request.url))), site, posts,
  ]);
  if (!template.ok) return template;
  const headOnly = request.method === "HEAD";
  const headers = new Headers(template.headers);
  for (const name of ["Content-Length", "Content-Encoding", "ETag", "Last-Modified"]) headers.delete(name);
  headers.set("Cache-Control", "no-cache");
  const status = route || excluded ? 200 : 404;
  if (excluded || !route) headers.set("X-Robots-Tag", "noindex");
  if (excluded || !route) return new Response(headOnly ? null : template.body, { status, headers });

  const { language: lang, slug } = route;
  const { data } = published;
  const page = findPage(data, slug);
  const meta = searchHead(data, page, lang, searchOrigin);
  if (!meta.indexed) headers.set("X-Robots-Tag", "noindex, follow");
  if (headOnly) return new Response(null, { status, headers });
  const tags = `
    <meta name="description" content="${xml(meta.description)}">
    <meta name="robots" content="${meta.indexed ? "index,follow" : "noindex,follow"}">
    <link rel="canonical" href="${xml(meta.canonical)}">
    ${Object.entries(meta.alternates).map(([tag, href]) =>
      `<link rel="alternate" hreflang="${tag}" href="${xml(href)}">`).join("\n    ")}
    ${Object.entries(meta.properties).map(([property, value]) =>
      `<meta property="${property}" content="${xml(value)}">`).join("\n    ")}
    ${meta.website ? `<script id="site-schema" type="application/ld+json">${scriptJson(meta.website)}</script>` : ""}`;
  const view = siteMarkup(data, { lang, page, posts: feed?.items });
  const html = stripEditorStyles(await template.text())
    .replace('<html lang="en">', `<html lang="${lang === "zh" ? "zh-Hans" : "en"}">`)
    .replace(/<title>[^<]*<\/title>/, () => `<title>${xml(meta.title)}</title>`)
    .replace("</head>", () => tags + "</head>")
    .replace(/<(header|main|footer)><\/\1>/g, (_, tag) => `<${tag}>${view[tag]}</${tag}>`)
    .replace("</body>", () => `<script type="application/json" id="site-state">${scriptJson(published)}</script>${
      feed ? `<script type="application/json" id="post-feed-state">${scriptJson(feed)}</script>` : ""}</body>`);
  return new Response(html, { status, headers });
}
