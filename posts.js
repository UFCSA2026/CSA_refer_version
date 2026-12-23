import {
  allowedTags, cleanAttribute, droppedTags, embedHost, externalImages, mediaIds, postBodyLimit,
  postFieldLimits, postSlug, requiredAttributes,
} from "./public/post-policy.js";
import { mediaId } from "./public/layout.js";
import { checkSession, reply, sessionCredentials } from "./editor-auth.js";
import { logActivity } from "./editor-activity.js";
import { queueSync } from "./editor-sync.js";

// Article bodies live in D1, outside the 350 KB site document and its version history.
export const postsSchema = `CREATE TABLE IF NOT EXISTS ufcsa_posts (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  cover TEXT NOT NULL DEFAULT '',
  cover_alt TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  embed_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  publish_at INTEGER,
  author TEXT NOT NULL,
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL,
  external_images INTEGER NOT NULL DEFAULT 0,
  pinned INTEGER
)`;

// Up to this many posts can be pinned to the front of the home Posts row.
export const pinLimit = 2;

export async function preparePosts(db) {
  await db.batch([
    db.prepare(postsSchema),
    db.prepare("CREATE INDEX IF NOT EXISTS posts_public ON ufcsa_posts(status, publish_at DESC)"),
  ]);
  // Tables made before pinning existed get the column here.
  await db.prepare("ALTER TABLE ufcsa_posts ADD COLUMN pinned INTEGER").run().catch((error) => {
    if (!/duplicate column/i.test(error.message)) throw error;
  });
  // The column and translations are committed together, once, for older sites.
  const translations = [
    ["【邀请函】佛罗里达大学 UFCSA 2027届官方学生群来啦！还有同学没找到组织吗？",
      "Join UFCSA’s Official 2027 Student Group",
      "Get ready for UF with campus resources, advice from current students, and a community of fellow Gators."],
    ["【邀请函】羊年春晚节目招募正式开始！1/24 截止",
      "Perform at the Lunar New Year Gala — Apply by January 24",
      "Bring your talent to the stage. We look forward to your performance!"],
    ["【荣耀时刻】冠军揭晓！让我们一起见证属于他们的巅峰荣耀！",
      "Meet the 2026 CSA × CASA Esports Champions",
      "Celebrate the winners of the 2026 CSA × CASA esports tournament."],
  ];
  await db.batch([
    db.prepare("ALTER TABLE ufcsa_posts ADD COLUMN english TEXT NOT NULL DEFAULT '{}'"),
    ...translations.map(([title, englishTitle, subtitle]) => db.prepare(
      "UPDATE ufcsa_posts SET english=? WHERE title=?",
    ).bind(JSON.stringify({ title: englishTitle, subtitle, summary: subtitle }), title)),
  ]).catch(error => {
    if (!/duplicate column/i.test(error.message)) throw error;
  });
}

const listColumns = "id, slug, title, subtitle, summary, english, cover, cover_alt, embed_url, status, publish_at, author, created, updated, external_images, pinned";
const uuid = (value) => typeof value === "string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value);
const limited = (value, max) => typeof value === "string" && value.length <= max && !value.includes("\0");
const imageField = (value) => value === "" || Boolean(mediaId(value)) || /^\/[\w\-./]+$/.test(value) || /^https:\/\/[^\s"]+$/.test(value);

function view(row, full = false) {
  if (!row) return null;
  const post = {
    id: row.id, slug: row.slug, title: row.title, subtitle: row.subtitle, summary: row.summary,
    english: JSON.parse(row.english || "{}"),
    cover: row.cover, coverAlt: row.cover_alt, embedUrl: row.embed_url, status: row.status,
    publishAt: row.publish_at, created: row.created, updated: row.updated,
    externalImages: row.external_images, pinned: Boolean(row.pinned),
  };
  if (full) post.body = row.body;
  return post;
}

const publicView = (row, full) => {
  const { status, created, updated, externalImages, ...post } = view(row, full);
  return post;
};

export async function posts(request, storage, db, ready) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, "");
  const admin = url.searchParams.has("admin");
  if (path === "/api/posts/image" && request.method === "GET") return fetchImage(request, storage, url);
  if (request.method === "GET" && !admin) {
    await ready();
    const now = Date.now();
    if (path === "/api/posts") {
      const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 12, 1), 50);
      const { results } = await db.prepare(`SELECT ${listColumns} FROM ufcsa_posts
        WHERE status='published' AND publish_at<=? ORDER BY pinned IS NULL, pinned DESC, publish_at DESC, created DESC LIMIT ?`).bind(now, limit).all();
      return reply({ items: results.map((row) => publicView(row)) });
    }
    const slug = decodeURIComponent(path.slice("/api/posts/".length));
    if (!postSlug(slug)) return reply(null, 404);
    const row = await db.prepare("SELECT * FROM ufcsa_posts WHERE slug=? AND status='published' AND publish_at<=?")
      .bind(slug, now).first();
    return row ? reply(publicView(row, true)) : reply(null, 404);
  }

  const credentials = await sessionCredentials(request);
  if (!credentials) return reply(null, 401);
  const access = await checkSession(storage, credentials);
  if (!access) return reply(null, 401);
  if (!access.edit) return reply(null, 403);
  await ready();
  if (request.method === "GET") {
    if (path === "/api/posts") {
      const { results } = await db.prepare(`SELECT ${listColumns} FROM ufcsa_posts ORDER BY pinned IS NULL, pinned DESC, COALESCE(publish_at, updated) DESC LIMIT 500`).all();
      return reply({ items: results.map((row) => view(row)), now: Date.now() });
    }
    const id = path.slice("/api/posts/".length);
    if (!uuid(id)) return reply(null, 404);
    const row = await db.prepare("SELECT * FROM ufcsa_posts WHERE id=?").bind(id).first();
    return row ? reply(view(row, true)) : reply(null, 404);
  }
  if (request.method !== "POST" || path !== "/api/posts") return reply(null, 405);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return reply({ error: "invalid" }, 400);
  if (body.action === "pin") {
    if (!uuid(body.id) || typeof body.pinned !== "boolean") return reply({ error: "invalid" }, 400);
    // Pinning changes the public home page, so it needs publish rights.
    if (!access.publish) return reply({ error: "publish" }, 403);
    const row = await db.prepare("SELECT id, title, pinned FROM ufcsa_posts WHERE id=?").bind(body.id).first();
    if (!row) return reply({ error: "missing" }, 404);
    if (body.pinned && !row.pinned) {
      // The count and the update run as one statement, so two editors can't pass the limit together.
      const result = await db.prepare(`UPDATE ufcsa_posts SET pinned=? WHERE id=? AND pinned IS NULL
        AND (SELECT COUNT(*) FROM ufcsa_posts WHERE pinned IS NOT NULL) < ?`).bind(Date.now(), row.id, pinLimit).run();
      if (!result.meta.changes) return reply({ error: "pin-limit" }, 409);
    } else if (!body.pinned && row.pinned) {
      await db.prepare("UPDATE ufcsa_posts SET pinned=NULL WHERE id=?").bind(row.id).run();
    }
    if (body.pinned !== Boolean(row.pinned)) {
      await storage.transaction((tx) => logActivity(tx, credentials.user, body.pinned ? "Pinned post" : "Unpinned post", row.title));
    }
    return reply({ pinned: body.pinned });
  }
  if (body.action === "delete" || body.action === "duplicate") {
    if (!uuid(body.id)) return reply({ error: "invalid" }, 400);
    const row = await db.prepare("SELECT * FROM ufcsa_posts WHERE id=?").bind(body.id).first();
    if (!row) return reply({ error: "missing" }, 404);
    if (body.action === "delete") {
      if (row.status === "published" && !access.publish) return reply({ error: "publish" }, 403);
      await db.prepare("DELETE FROM ufcsa_posts WHERE id=?").bind(row.id).run();
      await storage.transaction((tx) => logActivity(tx, credentials.user, "Deleted post", row.title));
      return reply({ deleted: true });
    }
    const id = crypto.randomUUID();
    const now = Date.now();
    const slug = (row.slug.slice(0, postFieldLimits.slug - 14) + "-copy-" + id.slice(0, 8)).replace(/^-/, "");
    await db.prepare(`INSERT INTO ufcsa_posts (id, slug, title, subtitle, summary, cover, cover_alt, body, embed_url,
      status, publish_at, author, created, updated, external_images, english) VALUES (?,?,?,?,?,?,?,?,?,'draft',NULL,?,?,?,?,?)`)
      .bind(id, slug, (row.title + " (copy)").slice(0, postFieldLimits.title), row.subtitle, row.summary, row.cover,
        row.cover_alt, row.body, row.embed_url, credentials.user, now, now, row.external_images, row.english || "{}").run();
    await storage.transaction((tx) => logActivity(tx, credentials.user, "Duplicated post", row.title));
    return reply(view(await db.prepare("SELECT * FROM ufcsa_posts WHERE id=?").bind(id).first(), true), 201);
  }
  if (body.action !== "save") return reply({ error: "invalid" }, 400);
  return save(body, { storage, db, credentials, access });
}

async function save(body, { storage, db, credentials, access }) {
  const { id, title, subtitle = "", summary = "", cover = "", coverAlt = "", embedUrl = "", status } = body;
  const invalid = (field) => reply({ error: "invalid", field }, 400);
  if (id !== undefined && !uuid(id)) return invalid("id");
  if (!limited(title, postFieldLimits.title) || !title.trim()) return invalid("title");
  for (const [field, value] of Object.entries({ subtitle, summary, coverAlt }))
    if (!limited(value, postFieldLimits[field])) return invalid(field);
  if (!limited(cover, 2000) || !imageField(cover)) return invalid("cover");
  if (!["draft", "published"].includes(status)) return invalid("status");
  if (typeof body.body !== "string" || body.body.length > postBodyLimit) return reply({ error: "too-large" }, 413);
  if (embedUrl && !validEmbed(embedUrl)) return invalid("embedUrl");
  const publishAt = status === "draft"
    ? (Number.isSafeInteger(body.publishAt) ? body.publishAt : null)
    : Number.isSafeInteger(body.publishAt) ? body.publishAt : Date.now();
  if (status === "published" && !access.publish) return reply({ error: "publish" }, 403);
  const postId = id || crypto.randomUUID();
  const slug = body.slug || "post-" + postId.slice(0, 8);
  if (!postSlug(slug)) return invalid("slug");

  const { html, removed } = await sanitizePostHtml(body.body);
  const external = externalImages(html);
  const existing = id ? await db.prepare("SELECT status, updated, english FROM ufcsa_posts WHERE id=?").bind(id).first() : null;
  if (id && !existing) return reply({ error: "missing" }, 404);
  if (existing && existing.updated !== body.updated) return reply({ error: "stale" }, 409);
  if (existing?.status === "published" && !access.publish) return reply({ error: "publish" }, 403);
  const english = body.english === undefined ? JSON.parse(existing?.english || "{}") : body.english;
  if (!english || typeof english !== "object" || Array.isArray(english)) return invalid("english");
  for (const field of ["title", "subtitle", "summary", "coverAlt"])
    if (english[field] !== undefined && !limited(english[field], postFieldLimits[field]))
      return invalid("english." + field);
  if (Object.keys(english).some(field => !["title", "subtitle", "summary", "coverAlt"].includes(field))) return invalid("english");
  if (status === "published" && /\p{Script=Han}/u.test(title) && !english.title?.trim())
    return invalid("englishTitle");

  // Publish the post's own uploads, as publishing the site does for its photos.
  const references = [...new Set([...mediaIds(html), ...mediaIds(cover)])];
  const ok = await storage.transaction(async (tx) => {
    const live = await checkSession(tx, credentials);
    if (!live?.edit || (status === "published" && !live.publish)) return false;
    for (const media of references) {
      const info = await tx.get("media:" + media);
      if (!info || !info.type?.startsWith("image/") || !(info.published || info.shared || info.owner === credentials.user))
        return "image";
      if (status === "published" && !info.published) {
        await tx.put("media:" + media, { ...info, published: true });
        await queueSync(tx, "media", media);
      }
    }
    await logActivity(tx, credentials.user, status === "published"
      ? (publishAt > Date.now() ? "Scheduled post" : "Published post") : "Saved post draft", title);
    return true;
  });
  if (ok === "image") return reply({ error: "image-unavailable" }, 400);
  if (!ok) return reply(null, 403);

  const now = Math.max(Date.now(), (existing?.updated ?? 0) + 1);
  const values = [slug, title.trim(), subtitle, summary, cover, coverAlt, html, embedUrl, status, publishAt, now, external.length, JSON.stringify(english)];
  try {
    if (existing) {
      const result = await db.prepare(`UPDATE ufcsa_posts SET slug=?, title=?, subtitle=?, summary=?, cover=?, cover_alt=?,
        body=?, embed_url=?, status=?, publish_at=?, updated=?, external_images=?, english=? WHERE id=? AND updated=?`)
        .bind(...values, id, existing.updated).run();
      if (!result.meta.changes) return reply({ error: "stale" }, 409);
    } else {
      await db.prepare(`INSERT INTO ufcsa_posts (slug, title, subtitle, summary, cover, cover_alt, body, embed_url, status,
        publish_at, updated, external_images, english, id, author, created) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
        .bind(...values, postId, credentials.user, now).run();
    }
  } catch (error) {
    if (/UNIQUE/i.test(error.message)) return reply({ error: "slug-taken" }, 409);
    throw error;
  }
  const row = await db.prepare("SELECT * FROM ufcsa_posts WHERE slug=?").bind(slug).first();
  return reply({ post: view(row, true), external, removed }, existing ? 200 : 201);
}

function validEmbed(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && embedHost(url.hostname) && value.length <= 2000;
  } catch {
    return false;
  }
}

const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", "#39": "'" };
const decode = (value) => value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (match, name) => {
  if (name[0] === "#") {
    const code = name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1));
    return code > 0 && code < 0x110000 && !(code >= 0xd800 && code < 0xe000) ? String.fromCodePoint(code) : "";
  }
  return entities[name.toLowerCase()] ?? match;
});
const encode = (value) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

// Allowlist sanitizer on the Worker. HTMLRewriter parses like a browser, so the
// saved markup is what visitors' browsers will build. Browsers sanitize again on display.
export async function sanitizePostHtml(input) {
  const removed = {};
  const count = (name) => { removed[name] = (removed[name] || 0) + 1; };
  const rewriter = new HTMLRewriter()
    .onDocument({
      doctype() {},
      comments(comment) { comment.remove(); },
    })
    .on("*", {
      element(element) {
        const tag = element.tagName.toLowerCase();
        if (droppedTags.has(tag) || (tag === "iframe" && !cleanAttribute("iframe", "src", decode(element.getAttribute("src") || "")))) {
          count(tag);
          element.remove();
          return;
        }
        if (!allowedTags.has(tag)) {
          element.removeAndKeepContent();
          return;
        }
        const kept = {};
        for (const [name, raw] of [...element.attributes]) {
          const key = name.toLowerCase();
          const value = cleanAttribute(tag, key, decode(raw));
          element.removeAttribute(name);
          if (value === null) {
            if (/^on/.test(key)) count("event handler");
            continue;
          }
          kept[key] = value;
        }
        // WeChat articles lazy-load images: the address is in data-src.
        if (tag === "img" && !kept.src && kept["data-src"]) kept.src = kept["data-src"];
        delete kept["data-src"];
        if (tag === "img" && !kept.src) {
          element.remove();
          return;
        }
        Object.assign(kept, requiredAttributes(tag, kept));
        for (const [name, value] of Object.entries(kept)) element.setAttribute(name, encode(value));
      },
    });
  const html = await rewriter.transform(new Response(input, { headers: { "Content-Type": "text/html; charset=utf-8" } })).text();
  return { html: html.trim(), removed };
}

// Download a pasted article's external image so the editor can optimize and upload it.
// Browsers cannot read most of these hosts directly because of CORS and hotlink checks.
async function fetchImage(request, storage, url) {
  const credentials = await sessionCredentials(request);
  const access = credentials && (await checkSession(storage, credentials));
  if (!access) return reply(null, 401);
  if (!access.upload) return reply(null, 403);
  let target;
  try {
    target = new URL(url.searchParams.get("url"));
  } catch {
    return reply({ error: "invalid" }, 400);
  }
  if (target.protocol === "http:") target.protocol = "https:";
  if (target.protocol !== "https:" || target.hostname === url.hostname || /^(localhost|[\d.]+|\[.*\])$/.test(target.hostname))
    return reply({ error: "invalid" }, 400);
  let response;
  try {
    response = await fetch(target, {
      redirect: "follow",
      headers: { Accept: "image/avif,image/webp,image/png,image/jpeg,image/gif,*/*;q=0.5", "User-Agent": "Mozilla/5.0 (compatible; UFCSA image import)" },
    });
  } catch {
    return reply({ error: "unreachable" }, 502);
  }
  const type = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!response.ok) return reply({ error: "unreachable", status: response.status }, 502);
  if (!["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"].includes(type))
    return reply({ error: "image-format", type }, 415);
  const limit = 25_000_000;
  if (Number(response.headers.get("content-length")) > limit) return reply({ error: "image-size" }, 413);
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      reader.cancel();
      return reply({ error: "image-size" }, 413);
    }
    chunks.push(value);
  }
  return new Response(new Blob(chunks), {
    headers: { "Content-Type": type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}
