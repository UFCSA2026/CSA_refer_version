import {
  allowedAttributes, allowedTags, cleanAttribute, droppedTags, mediaUrl, requiredAttributes,
} from "./post-policy.js";
import { localizedPost } from "./post-language.js";

const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
export const postUrl = (lang, slug) => `/${lang}/posts/${slug}`;
export const postDate = (time, lang) => time ? new Intl.DateTimeFormat(lang === "zh" ? "zh-CN" : "en-US",
  { year: "numeric", month: "short", day: "numeric", timeZone: "America/New_York" }).format(new Date(time)) : "";

let purifier;
// DOMPurify loads only where post HTML is pasted or shown.
export async function loadPurifier() {
  if (purifier) return purifier;
  const { default: DOMPurify } = await import("./vendor/purify.es.mjs");
  DOMPurify.addHook("uponSanitizeAttribute", (node, data) => {
    const value = cleanAttribute(node.nodeName.toLowerCase(), data.attrName, data.attrValue);
    if (value === null) data.keepAttr = false;
    else data.attrValue = value;
  });
  purifier = DOMPurify;
  return purifier;
}

const config = {
  ALLOWED_TAGS: [...allowedTags],
  ALLOWED_ATTR: [...allowedAttributes],
  FORBID_CONTENTS: [...droppedTags],
  ALLOW_DATA_ATTR: false,
  RETURN_DOM_FRAGMENT: true,
};

// Wrappers and attributes the renderer adds back itself are not worth reporting.
const quiet = new Set(["#comment", "#text", "html", "head", "body", "meta", "loading", "decoding", "referrerpolicy", "sandbox", "target", "rel"]);

// Same allowlist as the Worker. Returns clean HTML and what was removed.
export async function sanitizeHtml(html) {
  const DOMPurify = await loadPurifier();
  const fragment = DOMPurify.sanitize(prepare(html), config);
  for (const node of fragment.querySelectorAll("iframe:not([src]), img:not([src])")) node.remove();
  for (const node of fragment.querySelectorAll("a, img, iframe")) {
    const attributes = Object.fromEntries([...node.attributes].map((a) => [a.name, a.value]));
    for (const [name, value] of Object.entries(requiredAttributes(node.localName, attributes))) node.setAttribute(name, value);
  }
  const removed = {};
  for (const item of DOMPurify.removed) {
    const name = item.element ? item.element.nodeName.toLowerCase() : item.attribute?.name;
    if (name && !quiet.has(name) && !/^data-/.test(name)) removed[name] = (removed[name] || 0) + 1;
  }
  const holder = document.createElement("div");
  holder.append(fragment);
  return { html: holder.innerHTML, removed };
}

// Clipboard HTML from WeChat and Xiumi: keep the article, drop the copy wrapper and lazy-load markers.
function prepare(html) {
  const doc = new DOMParser().parseFromString(String(html), "text/html");
  for (const img of doc.querySelectorAll("img")) {
    const lazy = img.getAttribute("data-src") || img.getAttribute("data-original");
    const src = img.getAttribute("src") || "";
    if (lazy && (!src || src.startsWith("data:") || /^\s*$/.test(src))) img.setAttribute("src", lazy);
  }
  const content = doc.querySelector("#js_content, .rich_media_content") || doc.body;
  return content.innerHTML.replace(/<!--(?:Start|End)Fragment-->/g, "");
}

// WeChat-like defaults: Xiumi designs its layouts for WeChat's article view.
export function articleCss(root) {
  return `${root}{display:block;position:relative;isolation:isolate;contain:layout paint;color:#333;background:transparent;
  font:16px/1.75 -apple-system,BlinkMacSystemFont,"Helvetica Neue","PingFang SC","Hiragino Sans GB","Microsoft YaHei UI","Microsoft YaHei",Arial,sans-serif;
  text-align:left;letter-spacing:0;word-wrap:break-word;overflow-wrap:break-word;-webkit-text-size-adjust:100%;text-size-adjust:100%}
.post-body{max-width:677px;margin:0 auto;overflow-x:hidden}
.post-body *{max-width:100% !important;box-sizing:border-box !important;overflow-wrap:break-word}
.post-body :where(p){margin:0;min-height:1em;clear:both}
.post-body :where(h1,h2,h3,h4,h5,h6){margin:1em 0 .5em;line-height:1.4;font-weight:bold}
.post-body :where(h1){font-size:1.6em}.post-body :where(h2){font-size:1.35em}.post-body :where(h3){font-size:1.15em}
.post-body :where(ul,ol){margin:0;padding-left:2em}
.post-body :where(blockquote){margin:0;padding:0 1em;border-left:3px solid #dbdbdb;color:rgba(0,0,0,.55)}
.post-body :where(a){color:#576b95;text-decoration:none}
.post-body :where(hr){border:0;border-top:1px solid rgba(0,0,0,.1);margin:1em 0}
.post-body img{height:auto !important;vertical-align:bottom}
.post-body svg{max-width:100%}
.post-body :where(table){border-collapse:collapse;margin:0}
.post-body :where(td,th){padding:5px 10px;border:1px solid #ddd;vertical-align:top}
.post-body .post-table-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch;max-width:100%}
.post-body .post-table-scroll > table{max-width:none !important}
.post-body iframe,.post-body video{display:block;width:100%;height:auto;aspect-ratio:16/9;border:0;background:#000}
.post-body audio{width:100%}`;
}

// Shadow DOM keeps site styles out of the article and the article's styles out of the site.
export async function renderArticle(host, html) {
  const { html: clean } = await sanitizeHtml(html);
  const root = host.shadowRoot || host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>${articleCss(":host")}</style><div class="post-body">${clean}</div>`;
  for (const table of root.querySelectorAll("table")) {
    const scroll = document.createElement("div");
    scroll.className = "post-table-scroll";
    table.replaceWith(scroll);
    scroll.append(table);
  }
  // Xiumi stacks layers (curtains, lanterns, sparkles) in one grid cell. Their images have no
  // height until they load, so the browser's lazy loading never starts them. Load those now.
  requestAnimationFrame(() => {
    for (const img of root.querySelectorAll('img[loading="lazy"]'))
      if (!img.complete && img.getBoundingClientRect().height < 1) img.loading = "eager";
  });
  return root;
}

export function postCard(post, lang) {
  post = localizedPost(post, lang);
  const image = post.cover && mediaUrl(post.cover);
  return `<a class="post-card" href="${postUrl(lang, esc(post.slug))}">
    ${post.pinned ? `<span class="post-card-pin">${lang === "zh" ? "📌 置顶" : "📌 Pinned"}</span>` : ""}
    <div class="post-card-image">${image ? `<img src="${esc(image)}" alt="${esc(post.coverAlt)}" loading="lazy" decoding="async">`
      : `<span aria-hidden="true">UFCSA</span>`}</div>
    <div class="post-card-text"><h3>${esc(post.title)}</h3>${post.subtitle ? `<p>${esc(post.subtitle)}</p>` : ""}</div>
  </a>`;
}

// The Worker puts the current list in the home page (#post-feed-state), so the row is
// there on first paint. Later renders reuse the last list while it refreshes.
let feedItems;
function knownPosts() {
  if (feedItems === undefined && typeof document !== "undefined") {
    try {
      feedItems = JSON.parse(document.getElementById("post-feed-state")?.textContent || "null")?.items;
    } catch {
      feedItems = undefined;
    }
  }
  return feedItems;
}
const feedCards = (items, lang) => items.map((post) => `<div role="listitem">${postCard(post, lang)}</div>`).join("");

export function postFeedHtml(lang, items = knownPosts(), title = lang === "zh" ? "最新文章" : "Posts") {
  return `<section class="post-feed" aria-labelledby="post-feed-title"${items?.length ? "" : " hidden"}>
    <div class="wrap post-feed-heading"><h2 id="post-feed-title">${esc(title)}</h2></div>
    <div class="post-feed-row" role="list">${items?.length ? feedCards(items, lang) : ""}</div>
  </section>`;
}

// Newest posts first, left to right. Only touches the row when the list changed.
export async function mountPostFeed(main, lang) {
  const feed = main.querySelector(".post-feed");
  if (!feed) return;
  try {
    const response = await fetch("/api/posts?limit=12", { cache: "no-store" });
    if (!response.ok) return;
    const { items } = await response.json();
    const changed = JSON.stringify(items) !== JSON.stringify(knownPosts());
    feedItems = items;
    if (!feed.isConnected || !changed) return;
    feed.querySelector(".post-feed-row").innerHTML = feedCards(items, lang);
    feed.hidden = !items.length;
  } catch {
    // The rest of the home page works without posts.
  }
}

export function articleShell(lang) {
  return `<article class="post-page" aria-busy="true"><div class="post-head wrap"><p class="post-status">${lang === "zh" ? "加载中…" : "Loading…"}</p></div></article>`;
}

export function embedFrame(url, lang) {
  const zh = lang === "zh";
  return `<div class="post-embed">
    <iframe src="${esc(url)}" title="${zh ? "秀米 H5 页面" : "Xiumi H5 page"}" sandbox="allow-scripts allow-same-origin allow-popups" referrerpolicy="no-referrer" loading="lazy" allow="autoplay; fullscreen"></iframe>
    <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${zh ? "全屏打开 H5 页面" : "Open the H5 page full screen"} ↗</a>
  </div>`;
}

export async function mountArticle(main, slug, lang) {
  const zh = lang === "zh";
  const article = main.querySelector(".post-page");
  const fail = (message) => {
    article.removeAttribute("aria-busy");
    article.innerHTML = `<div class="post-head wrap"><h1>${message}</h1><a class="btn" href="/${lang}">${zh ? "返回首页" : "Go to homepage"}</a></div>`;
  };
  let post;
  try {
    const response = await fetch("/api/posts/" + encodeURIComponent(slug), { cache: "no-store" });
    if (response.status === 404) return fail(zh ? "文章不存在或尚未发布" : "This post isn’t available");
    if (!response.ok) throw new Error();
    post = await response.json();
  } catch {
    return fail(zh ? "文章加载失败，请刷新。" : "Unable to load this post. Please reload.");
  }
  if (!article.isConnected) return;
  post = localizedPost(post, lang);
  document.title = "UFCSA | " + post.title;
  article.innerHTML = `<header class="post-head wrap">
      <h1>${esc(post.title)}</h1>${post.subtitle ? `<p class="post-subtitle">${esc(post.subtitle)}</p>` : ""}
      <p class="post-meta"><time datetime="${new Date(post.publishAt).toISOString()}">${postDate(post.publishAt, lang)}</time> · UFCSA</p>
    </header>
    ${post.embedUrl ? `<div class="wrap">${embedFrame(post.embedUrl, lang)}</div>` : ""}
    <div class="post-content"></div>`;
  await renderArticle(article.querySelector(".post-content"), post.body);
  article.removeAttribute("aria-busy");
}
