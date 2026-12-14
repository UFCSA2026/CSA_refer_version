import { DurableObject } from "cloudflare:workers";
import model from "./public/content.json";
import { valid } from "./public/schema.js";
import { mediaId, mediaSizeLimit, siteSizeLimit } from "./public/layout.js";
import { checkSession, handleAuth, isAuthRoute, reply, sessionCredentials } from "./editor-auth.js";
import { publishImages, serveImage, storeImage } from "./editor-media.js";

export class SiteEditor extends DurableObject {
  async fetch(request) {
    const path = new URL(request.url).pathname;
    const db = this.ctx.storage;
    const read = request.method === "GET" || request.method === "HEAD";
    const publicImage = mediaId(path);
    if (read && publicImage) return serveImage(db, request, publicImage);
    if (path === "/api/site" && request.method === "GET") {
      return reply((await db.get("site")) ?? { version: 0, data: model });
    }
    if (request.method === "POST" && isAuthRoute(path))
      return handleAuth(request, path, db, this.env, this.ctx);
    const logout = path === "/api/logout" && request.method === "POST";
    const publish = path === "/api/site" && request.method === "PUT";
    const upload = path === "/api/media" && request.method === "POST";
    const draftImage = read && path.startsWith("/api/media/") && mediaId(path.slice(4));
    if (!logout && !publish && !upload && !draftImage) return reply(null, 404);
    const credentials = await sessionCredentials(request);
    if (!credentials) return reply(null, 401);
    if (upload || draftImage) {
      const session = await checkSession(db, this.env, credentials);
      if (!session) return reply(null, 401);
      if (!session.canPublish) return reply(null, 403);
      return upload ? storeImage(db, request, credentials.user) : serveImage(db, request, draftImage, credentials.user);
    }
    const payload = publish ? await request.json().catch(() => null) : null;
    return db.transaction(async (tx) => {
      const session = await checkSession(tx, this.env, credentials);
      if (!session) return reply(null, 401);
      if (logout) {
        await tx.delete("session:" + credentials.user);
        return reply(true);
      }
      if (!session.canPublish) return reply(null, 403);
      const { version, data } = payload || {};
      if (!valid(data)) return reply(null, 400);
      if (((await tx.get("site"))?.version ?? 0) !== version)
        return reply(null, 409);
      if (!await publishImages(tx, data, credentials.user)) return reply({ error: "image-unavailable" }, 400);
      await tx.put("site", { version: version + 1, data });
      return reply({ version: version + 1 });
    });
  }
}
export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith("/api/") && !pathname.startsWith("/media/")) return env.ASSETS.fetch(request);
    if (request.method === "POST" || request.method === "PUT") {
      const size = Number(request.headers.get("content-length") ?? -1);
      const limit = pathname === "/api/media" ? mediaSizeLimit : pathname === "/api/site" ? siteSizeLimit : 4096;
      if (!Number.isSafeInteger(size) || size < 0 || size > limit)
        return reply(null, 413);
    }
    if (request.method === "POST" && isAuthRoute(pathname)) {
      if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json")
        return reply(null, 415);
      const ip = request.headers.get("CF-Connecting-IP") || "local";
      const { success } = await env.AUTH_LIMIT.limit({ key: "ip:" + ip });
      if (!success) return reply({ error: "limit" }, 429);
    }
    return env.CMS.getByName("ufcsa").fetch(request);
  },
};
