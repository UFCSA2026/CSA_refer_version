import { askUfcsa } from "./ask-ufcsa.js";
import { forum, prepareForum } from "./forum.js";
import { queueSync, initializeSync, runSync, syncStatus } from "./editor-sync.js";
import { logActivity, sectionsChanged } from "./editor-activity.js";
import { DurableObject } from "cloudflare:workers";
import model from "./public/content.json";
import { valid } from "./public/schema.js";
import { mediaId, mediaSizeLimit, videoSizeLimit, siteSizeLimit } from "./public/layout.js";
import {
  accountRequest,
  checkSession,
  handleAuth,
  isAuthRoute,
  reply,
  sessionCredentials,
} from "./editor-auth.js";
import { mediaLibrary, resolveMedia, publishImages, serveMedia, storeMedia, ensureEventFolders, withEventMedia } from "./editor-media.js";

import { enqueue, copyPending, backups, historyPage, validSnapshotId } from "./editor-backups.js";
import { excludedPage, pageResponse, publicPage, robots, sitemap } from "./site-search.js";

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
    if (path === "/api/forum") {
      return forum(request, db, this.env.DB, () => {
        this.forumReady ??= prepareForum(this.env.DB, db).catch((error) => {
          this.forumReady = null;
          throw error;
        });
        return this.forumReady;
      });
    }
    if (path === "/api/library") {
      const credentials = await sessionCredentials(request);
      return credentials ? mediaLibrary(db, request, credentials) : reply(null, 401);
    }
    if (path === "/api/site" && request.method === "GET") {
      const state = await db.get([
        "site",
        "archive-started",
        "archived-version",
        "sync-initialized",
        "synced-version",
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
      // Older publications still contain the original Instagram handle. Leave
      // custom URLs and stored version history untouched.
      const legacyInstagram = "https://instagram.com/uf.csa";
      if (site.data.instagram === legacyInstagram) site.data.instagram = model.instagram;
      if (site.data.directory.gallery?.link === legacyInstagram)
        site.data.directory.gallery.link = site.data.instagram;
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
      if (!valid(data)) return reply(null, 400);
      const previous = (await tx.get("site")) ?? { version: 0, data: model };
      if (previous.version !== version) return reply(null, 409);
      // Restores append a publication without consuming any editor's draft.
      if (!snapshot) {
        const draft = await tx.get("draft:" + credentials.user);
        if ((draft?.revision ?? null) !== (payload.revision ?? null)) return reply(null, 409);
      }
      if (!(await ensureEventFolders(tx, data, false, Boolean(snapshot)))) return reply({ error: "event-folder" }, 400);
      if (!(await publishImages(tx, data, credentials.user)))
        return reply({ error: "image-unavailable" }, 400);
      if (!(await tx.get("archive-started"))) {
        await enqueue(tx, (await tx.get("site")) ?? { version: 0, data: model });
        await tx.put("archive-started", true);
      }
      const site = { version: version + 1, data };
      await initializeSync(tx, previous);
      await queueSync(tx, "site", site);
      if (!snapshot) await queueSync(tx, "draft", credentials.user);
      await tx.put("site", site);
      const changes = sectionsChanged(previous.data, data);
      if (snapshot) changes.unshift("Restored v" + snapshot.version);
      await enqueue(tx, { ...site, actor: credentials.user, changes });
      await logActivity(
        tx,
        credentials.user,
        "Published v" + site.version,
        changes.join(", ") || "No changes",
      );
      if (!snapshot) await tx.delete("draft:" + credentials.user);
      return reply({ version: version + 1, data });
    });
  }
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    if (pathname === "/api/ask-ufcsa") {
      return askUfcsa(request, env, async () => {
        const site = await env.CMS.getByName("ufcsa").fetch(new Request(new URL("/api/site?event-media=1", url)));
        if (!site.ok) throw new Error("Published site unavailable");
        return (await site.json()).data;
      });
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
      const excluded = excludedPage(pathname) || url.searchParams.has("builder-preview");
      const route = excluded ? null : publicPage(pathname);
      if (!route)
        return pageResponse(request, env.ASSETS, { searchOrigin, route, excluded });
      try {
        return await pageResponse(request, env.ASSETS, { searchOrigin, site: published(), route, excluded });
      } catch (error) {
        console.error("Public search response failed:", error.message);
        return env.ASSETS.fetch(request);
      }
    }
    if (request.method === "POST" || request.method === "PUT") {
      const size = Number(request.headers.get("content-length") ?? -1);
      const limit =
        pathname === "/api/forum" ? 20000 : pathname === "/api/me"
          ? 230000
          : pathname === "/api/media"
            ? request.headers.get("content-type")?.startsWith("video/")
              ? videoSizeLimit
              : mediaSizeLimit
            : pathname === "/api/site" || pathname === "/api/draft"
              ? siteSizeLimit
              : 4096;
      if (!Number.isSafeInteger(size) || size < 0 || size > limit) return reply(null, 413);
    }
    if (
      request.method === "POST" &&
      (isAuthRoute(pathname) || ["/api/password", "/api/management", "/api/accounts", "/api/me", "/api/forum"].includes(pathname))
    ) {
      if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json")
        return reply(null, 415);
      const ip = request.headers.get("CF-Connecting-IP") || "local";
      const { success } = await env.AUTH_LIMIT.limit({
        key: (pathname === "/api/forum" ? "forum:" : isAuthRoute(pathname) ? "ip:" : "management:") + ip,
      });
      if (!success) return reply({ error: "limit" }, 429);
    }
    return env.CMS.getByName("ufcsa").fetch(request);
  },
};
