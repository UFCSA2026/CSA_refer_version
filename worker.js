import { askUfcsa } from "./ask-ufcsa.js";
import { chatbotData, chatbotNotes, prepareChatbot } from "./chatbot-data.js";
import { localizedPost } from "./public/post-language.js";
import { forum, forumFile, prepareForum } from "./forum.js";
import { forumImageLimit, forumVideoLimit } from "./public/forum-fields.js";
import { hub, prepareHub } from "./hub.js";
import { dreams, prepareDreams } from "./dreams.js";
import { handbook } from "./handbook.js";
import { posts, preparePosts } from "./posts.js";
import { postRequestLimit } from "./public/post-policy.js";
import { queueSync, initializeSync, runSync, syncStatus } from "./editor-sync.js";
import { logActivity } from "./editor-activity.js";
import { secured } from "./privacy.js";
import { DurableObject } from "cloudflare:workers";
import model from "./public/content.json";
import { problemAt, valid } from "./public/schema.js";
import { handbookLimit, mediaId, mediaSizeLimit, videoSizeLimit, siteSizeLimit, withoutGatorConnect } from "./public/layout.js";
import {
  accountRequest,
  checkSession,
  handleAuth,
  isAuthRoute,
  reply,
  sessionCredentials,
} from "./editor-auth.js";
import { mediaLibrary, resolveMedia, publishImages, serveMedia, storeMedia, ensureEventFolders, withEventMedia, dropDeletedPartnerLogos } from "./editor-media.js";

import { boardRequest } from "./editor-board.js";
import { commitSite, enqueue, copyPending, backups, historyPage, validSnapshotId } from "./editor-backups.js";
import { partnerMessage } from "./partner-message.js";
import { prepareQuestions, questions } from "./questions.js";
import { cardLists, siteTexts } from "./public/site-content.js";
import { excludedPage, pageResponse, publicPage, robots, sitemap, stripEditorStyles } from "./site-search.js";

export class SiteEditor extends DurableObject {
  // Only the Worker can call these RPCs. The archive is a separate SQLite database.
  get archive() {
    return this.env.CMS.getByName("ufcsa-published-backups-v1");
  }
  async missingPhotos(ids) {
    if (!ids.length) return [];
    const found = await this.ctx.storage.get(ids.map((id) => "type:" + id));
    return ids.filter((id) => !found.has("type:" + id));
  }
  async storePhoto(id, type, bytes) {
    await this.ctx.storage.put({ ["type:" + id]: type, ["photo:" + id]: bytes });
  }
  async photo(id) {
    const db = this.ctx.storage;
    return { type: await db.get("type:" + id), bytes: await db.get("photo:" + id) };
  }
  async storeVersion(id, version, saved, data, actor, changes) {
    await this.ctx.storage.put({
      ["index:" + id]: { id, version, saved, actor, changes },
      ["content:" + id]: data,
    });
  }
  async versions() {
    const db = this.ctx.storage;
    const recent = await db.list({ prefix: "index:", reverse: true, limit: 50 });
    const named = await db.list({ prefix: "named:" });
    for (const item of named.values()) recent.set("index:" + item.id, item);
    return [...recent.values()].sort((a, b) => b.saved - a.saved);
  }
  async versionPage(before) {
    return historyPage(this.ctx.storage, "index:", before);
  }
  async snapshot(id) {
    const db = this.ctx.storage;
    const item = await db.get("index:" + id);
    return item && { version: item.version, data: await this.versionData(id) };
  }
  async nameVersion(id, label) {
    const db = this.ctx.storage;
    const item = await db.get("index:" + id);
    if (!item) return false;
    if (label) await db.put("named:" + id, { ...item, label });
    else await db.delete("named:" + id);
    return true;
  }
  async versionData(id) {
    return this.ctx.storage.get("content:" + id);
  }
  async alarm() {
    try {
      await copyPending(this.ctx.storage, this.archive);
    } catch (error) {
      console.error("Content backup failed", error.message);
      await this.ctx.storage.setAlarm(Date.now() + 60000);
    }
    try {
      await runSync(this.ctx.storage, this.env);
    } catch (error) {
      console.error("Storage sync unavailable", error.name);
      await this.ctx.storage.put("sync-error", { kind: "storage", at: Date.now() });
      if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now() + 60000);
    }
  }
  async fetch(request) {
    const path = new URL(request.url).pathname;
    const db = this.ctx.storage;
    const read = request.method === "GET" || request.method === "HEAD";
    if (read && path.startsWith("/media/")) {
      const id = await resolveMedia(db, path.slice(7));
      return id ? serveMedia(db, this.env, request, id) : reply(null, 404);
    }
    if (path === "/api/forum" || path === "/api/forum-media") {
      return forum(request, db, this.env, () => {
        this.forumReady ??= prepareForum(this.env.DB, db).catch((error) => {
          this.forumReady = null;
          throw error;
        });
        return this.forumReady;
      });
    }
    if (path === "/api/hub") {
      return hub(request, db, this.env.DB, () => {
        this.hubReady ??= prepareHub(this.env.DB, db).catch((error) => {
          this.hubReady = null;
          throw error;
        });
        return this.hubReady;
      });
    }
    if (path === "/api/dreams") {
      const site = (await db.get("site")) ?? { data: model };
      return dreams(request, db, this.env.DB, site.data, () => {
        this.dreamsReady ??= prepareDreams(this.env.DB).catch((error) => {
          this.dreamsReady = null;
          throw error;
        });
        return this.dreamsReady;
      });
    }
    if (path === "/api/posts" || path.startsWith("/api/posts/")) {
      return posts(request, db, this.env.DB, () => {
        this.postsReady ??= preparePosts(this.env.DB).catch((error) => {
          this.postsReady = null;
          throw error;
        });
        return this.postsReady;
      });
    }
    if (path === "/api/questions") {
      const site = (await db.get("site")) ?? { data: model };
      return questions(request, db, this.env, site.data, () => {
        this.questionsReady ??= prepareQuestions(this.env.DB, db).catch((error) => {
          this.questionsReady = null;
          throw error;
        });
        return this.questionsReady;
      });
    }
    if (path === "/api/chatbot") {
      return chatbotData(request, db, this.env.DB, () => {
        this.chatbotReady ??= prepareChatbot(this.env.DB).catch((error) => {
          this.chatbotReady = null;
          throw error;
        });
        return this.chatbotReady;
      });
    }
    if (path === "/api/handbook") return handbook(request, db, this.env);
    if (path === "/api/partner-message") {
      const site = (await db.get("site")) ?? { data: model };
      return partnerMessage(request, db, this.env, site.data);
    }
    if (path === "/api/library") {
      const credentials = await sessionCredentials(request);
      return credentials ? mediaLibrary(db, request, credentials, this.env) : reply(null, 401);
    }
    if (path === "/api/site" && request.method === "GET") {
      const state = await db.get([
        "site",
        "archive-started",
        "archived-version",
        "sync-initialized",
        "synced-version",
        "profiles-sealed",
      ]);
      const site = state.get("site") ?? { version: 0, data: model };
      if (!state.has("archive-started")) {
        await db.transaction(async (tx) => {
          if (await tx.get("archive-started")) return;
          await enqueue(tx, (await tx.get("site")) ?? { version: 0, data: model });
          await tx.put("archive-started", true);
        });
      }
      if (!state.has("sync-initialized")) {
        await db.transaction(async (tx) =>
          initializeSync(tx, (await tx.get("site")) ?? { version: 0, data: model }),
        );
      }
      // The database copies of profiles made before they were encrypted are written again, once.
      if (!state.has("profiles-sealed")) {
        await db.transaction(async (tx) => {
          if (await tx.get("profiles-sealed")) return;
          await tx.put("profiles-sealed", true);
          await queueSync(tx, "scan", { index: 1 });
        });
      }
      // Older publications still contain the original Instagram handle. Leave
      // custom URLs and stored version history untouched.
      const legacyInstagram = "https://instagram.com/uf.csa";
      if (site.data.instagram === legacyInstagram) site.data.instagram = model.instagram;
      if (site.data.directory.gallery?.link === legacyInstagram)
        site.data.directory.gallery.link = site.data.instagram;
      site.data = withoutGatorConnect(site.data);
      if (new URL(request.url).searchParams.has("event-media")) return reply(await withEventMedia(db, site));
      const etag = `W/"site-${site.version}"`;
      const response = request.headers.get("If-None-Match") === etag
        ? new Response(null, { status: 304, headers: { "Cache-Control": "no-store" } })
        : reply(site);
      response.headers.set("ETag", etag);
      response.headers.set(
        "X-UFCSA-Sync",
        state.get("synced-version") === site.version ? "complete" : "pending",
      );
      response.headers.set(
        "X-UFCSA-Backup",
        state.get("archived-version") === site.version ? "complete" : "pending",
      );
      return response;
    }
    if (request.method === "POST" && isAuthRoute(path))
      return handleAuth(request, path, db, this.env, this.ctx);
    if (path === "/api/storage" && request.method === "GET") {
      const credentials = await sessionCredentials(request);
      if (!credentials) return reply(null, 401);
      if (!(await checkSession(db, credentials))?.admins) return reply(null, 403);
      try {
        return reply(await syncStatus(db, this.env));
      } catch {
        return reply({ state: "unavailable" });
      }
    }
    const logout = path === "/api/logout" && request.method === "POST";
    const publish = path === "/api/site" && request.method === "PUT";
    const upload = path === "/api/media" && request.method === "POST";
    const draftImage = read && path.startsWith("/api/media/") && mediaId(path.slice(4));
    if (["/api/me", "/api/management", "/api/accounts", "/api/registration-requests", "/api/password"].includes(path)) {
      const auth = await sessionCredentials(request);
      return auth ? accountRequest(request, db, auth, path) : reply(null, 401);
    }
    if (path === "/api/board") {
      const auth = await sessionCredentials(request);
      return auth ? boardRequest(request, db, auth) : reply(null, 401);
    }
    if (path === "/api/draft" || path === "/api/backups" || path === "/api/activity") {
      const auth = await sessionCredentials(request);
      return auth ? backups(request, db, this.archive, auth) : reply(null, 401);
    }
    if (!logout && !publish && !upload && !draftImage) return reply(null, 404);
    const credentials = await sessionCredentials(request);
    if (!credentials) return reply(null, 401);
    if (upload || draftImage) {
      const access = await checkSession(db, credentials);
      if (!access) return reply(null, 401);
      if (upload ? !access.upload : !access.edit) return reply(null, 403);
      return upload
        ? storeMedia(db, this.env, request, credentials)
        : serveMedia(db, this.env, request, draftImage, credentials.user);
    }
    const payload = publish ? await request.json().catch(() => null) : null;
    let snapshot;
    if (payload?.restoreId !== undefined) {
      if (!(await checkSession(db, credentials))?.admins) return reply(null, 403);
      if (!validSnapshotId(payload.restoreId)) return reply(null, 400);
      snapshot = await this.archive.snapshot(payload.restoreId);
      if (!snapshot?.data) return reply(null, 404);
    }
    return db.transaction(async (tx) => {
      const access = await checkSession(tx, credentials, !logout);
      if (!access) return reply(null, 401);
      if (publish && !access.publish) return reply(null, 403);
      if (logout) {
        if (credentials.portal === "admin") await logActivity(tx, credentials.user, "Signed out");
        await tx.delete(credentials.key);
        return reply(true);
      }
      if (snapshot && !access.admins) return reply(null, 403);
      const version = payload?.version;
      const data = snapshot ? snapshot.data : payload?.data;
      // Say where the data is invalid, so the editor can name the field to fix.
      if (!valid(data)) return reply({ error: "invalid", problem: problemAt(data) }, 400);
      const previous = (await tx.get("site")) ?? { version: 0, data: model };
      if (previous.version !== version) return reply(null, 409);
      // Restores append a publication without consuming any editor's draft.
      if (!snapshot) {
        const draft = await tx.get("draft:" + credentials.user);
        if ((draft?.revision ?? null) !== (payload.revision ?? null)) return reply(null, 409);
      }
      if (!(await ensureEventFolders(tx, data, false, Boolean(snapshot)))) return reply({ error: "event-folder" }, 400);
      await dropDeletedPartnerLogos(tx, data);
      if (!(await publishImages(tx, data, credentials.user)))
        return reply({ error: "image-unavailable" }, 400);
      if (!snapshot) await queueSync(tx, "draft", credentials.user);
      await commitSite(tx, previous, data, credentials.user, snapshot ? ["Restored v" + snapshot.version] : []);
      if (!snapshot) await tx.delete("draft:" + credentials.user);
      return reply({ version: version + 1, data });
    });
  }
}
const escapeHtml = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

// Post pages use the site shell. The browser renders the article; the head carries its title and preview.
async function postPage(request, env, slug) {
  const [template, response] = await Promise.all([
    env.ASSETS.fetch(new Request(new URL("/", request.url))),
    env.CMS.getByName("ufcsa").fetch(new Request(new URL("/api/posts/" + slug, request.url))),
  ]);
  if (!template.ok) return template;
  let post = response.ok ? await response.json() : null;
  const headers = new Headers(template.headers);
  for (const name of ["Content-Length", "Content-Encoding", "ETag", "Last-Modified"]) headers.delete(name);
  headers.set("Cache-Control", "no-cache");
  if (!post) headers.set("X-Robots-Tag", "noindex");
  if (request.method === "HEAD") return new Response(null, { status: post ? 200 : 404, headers });
  let html = stripEditorStyles(await template.text());
  if (post) {
    const lang = new URL(request.url).pathname.startsWith("/zh/") ? "zh" : "en";
    post = localizedPost(post, lang);
    const description = escapeHtml(post.summary || post.subtitle || post.title);
    const image = post.cover ? new URL(post.cover, request.url).href : "";
    html = html.replace(/<title>[^<]*<\/title>/, () => `<title>UFCSA | ${escapeHtml(post.title)}</title>`)
      .replace("</head>", () => `<meta name="description" content="${description}">
    <meta property="og:type" content="article">
    <meta property="og:title" content="${escapeHtml(post.title)}">
    <meta property="og:description" content="${description}">${image ? `
    <meta property="og:image" content="${escapeHtml(image)}">` : ""}
  </head>`);
  }
  return new Response(html, { status: post ? 200 : 404, headers });
}

// What Ask UFCSA reads besides the site document. The hub checks the visitor's own sign-in, so only students get its content.
async function askExtras(request, env) {
  const load = (path, headers) => env.CMS.getByName("ufcsa").fetch(new Request(new URL(path, request.url), { headers }))
    .then((response) => response.ok ? response.json() : null).catch(() => null);
  const Authorization = request.headers.get("authorization");
  const hub = (query) => Authorization ? load("/api/hub?" + query, { Authorization }) : null;
  const [notes, questions, dreams, posts, home, eats, ...items] = await Promise.all([
    chatbotNotes(env.DB), load("/api/questions"), load("/api/dreams"),
    env.DB.prepare("SELECT slug, title, subtitle, summary, english, body, publish_at FROM ufcsa_posts WHERE status='published' AND publish_at<=? ORDER BY publish_at DESC LIMIT 30").bind(Date.now()).all().catch(() => null),
    hub("view=home"), hub("view=eats"), ...["vote", "raffle", "survey"].map((kind) => hub("view=items&kind=" + kind)),
  ]);
  return {
    // The hub answers only signed-in students, so it also tells who may hear the notes for them.
    notes: notes.filter(({ members }) => !members || home), questions: questions?.items, votes: dreams?.votes,
    posts: posts?.results.map(({ english, publish_at: publishAt, ...post }) => ({ ...post, english: JSON.parse(english || "{}"), publishAt })),
    // Only what the board publishes: member posts and comments stay out.
    ...(home && { hub: { news: home.news, items: items.flatMap((list) => list?.items || []), eats: eats?.items } }),
  };
}

// The first-week guide, with the checklist and wording from the website editor.
async function guidePage(request, env, published) {
  const page = await env.ASSETS.fetch(new Request(new URL("/first-week", request.url), { method: request.method }));
  if (request.method === "HEAD" || !page.ok || !page.headers.get("content-type")?.includes("text/html")) return page;
  try {
    const { data } = await published();
    const { email, instagram, cards, texts = {} } = data;
    const content = { email, instagram, cards: Object.fromEntries(Object.entries(cards || {}).filter(([key]) => cardLists[key]?.section.includes("guide"))),
      texts: Object.fromEntries(Object.entries(texts).filter(([key]) => siteTexts[key]?.[0] === "guide")) };
    const headers = new Headers(page.headers);
    for (const name of ["Content-Length", "Content-Encoding", "ETag", "Last-Modified"]) headers.delete(name);
    headers.set("Cache-Control", "no-cache");
    const json = JSON.stringify(content).replaceAll("<", "\\u003c");
    return new Response((await page.text()).replace("</head>", () => `<script type="application/json" id="guide-content">${json}</script></head>`), { headers });
  } catch (error) {
    // Without the content, the page shows the checklist it comes with.
    console.error("First-week guide content failed:", error.message);
    return env.ASSETS.fetch(request);
  }
}

export default {
  async fetch(request, env) {
    return secured(await answer(request, env));
  },
};

async function answer(request, env) {
  const url = new URL(request.url);
  const { pathname } = url;
  if (pathname === "/api/ask-ufcsa") {
    return askUfcsa(request, env, async () => {
      const site = await env.CMS.getByName("ufcsa").fetch(new Request(new URL("/api/site?event-media=1", url)));
      if (!site.ok) throw new Error("Published site unavailable");
      return (await site.json()).data;
    }, undefined, () => askExtras(request, env));
  }
  if (!pathname.startsWith("/api/") && !pathname.startsWith("/media/")) {
    if (request.method !== "GET" && request.method !== "HEAD") return env.ASSETS.fetch(request);
    const searchOrigin = env.EDITOR_ORIGIN || url.origin;
    const published = async () => {
      const content = await env.CMS.getByName("ufcsa").fetch(new Request(new URL("/api/site?event-media=1", url)));
      if (!content.ok) throw new Error("Could not load published content");
      return content.json();
    };
    if (pathname === "/sitemap.xml") {
      try {
        return sitemap(request, searchOrigin, (await published()).data);
      } catch {
        return new Response(null, { status: 503 });
      }
    }
    if (pathname === "/robots.txt") return robots(request, searchOrigin);
    const article = /^\/(?:(en|zh)\/)?posts\/([a-z0-9-]{1,80})\/?$/.exec(pathname);
    if (article) return postPage(request, env, article[2]);
    if (pathname === "/first-week") return guidePage(request, env, published);
    const excluded = excludedPage(pathname) || url.searchParams.has("builder-preview");
    const route = excluded ? null : publicPage(pathname);
    if (!route)
      return pageResponse(request, env.ASSETS, { searchOrigin, route, excluded });
    try {
      // The home page carries its post list so the Posts row doesn't appear after loading.
      const posts = route.slug ? undefined : env.CMS.getByName("ufcsa").fetch(new Request(new URL("/api/posts?limit=12", url)))
        .then((response) => (response.ok ? response.json() : null)).catch(() => null);
      return await pageResponse(request, env.ASSETS, { searchOrigin, site: published(), route, excluded, posts });
    } catch (error) {
      console.error("Public search response failed:", error.message);
      return env.ASSETS.fetch(request);
    }
  }
  if (request.method === "POST" || request.method === "PUT") {
    const size = Number(request.headers.get("content-length") ?? -1);
    const limit =
      ["/api/forum", "/api/partner-message", "/api/questions", "/api/chatbot"].includes(pathname) ? 20000 : pathname === "/api/posts" ? postRequestLimit : pathname === "/api/hub" ? 120000 : pathname === "/api/me"
        ? 230000
        : pathname === "/api/forum-media"
          ? request.headers.get("content-type")?.startsWith("video/") ? forumVideoLimit : forumImageLimit
        : pathname === "/api/handbook" ? handbookLimit
        : pathname === "/api/media"
          ? request.headers.get("content-type")?.startsWith("video/")
            ? videoSizeLimit
            : mediaSizeLimit
          : pathname === "/api/site" || pathname === "/api/draft"
            ? siteSizeLimit
            : 4096;
    if (!Number.isSafeInteger(size) || size < 0 || size > limit) return reply(null, 413);
  }
  if (pathname.startsWith("/api/forum-media/")) return forumFile(request, env, pathname.slice(17));
  // Hearts and pictures come in quick succession, and a dorm can share one address, so each account counts by itself.
  const account = () => (request.headers.get("authorization") || "").split(".").slice(0, -1).join(".").slice(0, 280) + ":";
  if (request.method === "POST" && pathname === "/api/forum-media") {
    const { success } = await env.AUTH_LIMIT.limit({ key: "forum-media:" + account() + (request.headers.get("CF-Connecting-IP") || "local") });
    if (!success) return reply({ error: "limit" }, 429);
  }
  if (
    request.method === "POST" &&
    (isAuthRoute(pathname) || ["/api/password", "/api/management", "/api/accounts", "/api/board", "/api/me", "/api/forum", "/api/hub", "/api/dreams", "/api/partner-message", "/api/questions", "/api/chatbot"].includes(pathname))
  ) {
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json")
      return reply(null, 415);
    const ip = request.headers.get("CF-Connecting-IP") || "local";
    const { success } = await env.AUTH_LIMIT.limit({
      // A whole event may vote from one campus address, so the hub counts each account there by itself.
      key: (pathname === "/api/hub" ? "hub:" + account() : pathname === "/api/dreams" ? "dreams:" + account() : pathname === "/api/forum" ? "forum:" + account() : pathname === "/api/partner-message" ? "partner:" : pathname === "/api/questions" ? "questions:" + account() : isAuthRoute(pathname) ? "ip:" : "management:") + ip,
    });
    if (!success) return reply({ error: "limit" }, 429);
  }
  return env.CMS.getByName("ufcsa").fetch(request);
}
