import { DurableObject } from "cloudflare:workers";
import model from "./public/content.json";
import managers from "./managers.json";
import { valid } from "./public/schema.js";

const reply = (value, status = 200) =>
  Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
const digest = async (value) =>
  new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
  );
const hex = (bytes) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const encode = (s) => new TextEncoder().encode(s);

export class SiteEditor extends DurableObject {
  async fetch(request) {
    const path = new URL(request.url).pathname;
    const db = this.ctx.storage;
    if (path === "/api/site" && request.method === "GET") {
      return reply((await db.get("site")) ?? { version: 0, data: model });
    }
    if (request.method === "POST" && path === "/api/login") {
      const credentials = await request.json().catch(() => null);
      const { username, password } = credentials || {};
      if (
        typeof username !== "string" ||
        typeof password !== "string" ||
        password.length !== 43
      )
        return reply(null, 401);
      const expected = Object.hasOwn(managers, username)
        ? managers[username]
        : null;
      const actual = hex(await digest(password));
      if (
        !expected ||
        !crypto.subtle.timingSafeEqual(encode(expected), encode(actual))
      )
        return reply(null, 401);
      // One session per manager. Rotating a password invalidates prior sessions.
      const token = hex(crypto.getRandomValues(new Uint8Array(32)));
      await db.put("session:" + username, {
        hash: hex(await digest(token)),
        verifier: expected,
        expires: Date.now() + 8 * 3600000,
      });
      return reply({ token: username + "." + token });
    }
    const logout = path === "/api/logout" && request.method === "POST";
    if (!logout && !(path === "/api/site" && request.method === "PUT"))
      return reply(null, 404);
    const match = /^Bearer ([a-z][a-z0-9_-]{1,39})\.([a-f0-9]{64})$/.exec(
      request.headers.get("authorization") || "",
    );
    if (!match) return reply(null, 401);
    const [, user, key] = match;
    const hash = hex(await digest(key));
    const payload = logout ? null : await request.json().catch(() => null);
    return db.transaction(async (tx) => {
      const session = await tx.get("session:" + user);
      if (
        !session ||
        session.expires <= Date.now() ||
        session.verifier !== managers[user] ||
        session.hash !== hash
      )
        return reply(null, 401);
      if (logout) {
        await tx.delete("session:" + user);
        return reply(true);
      }
      const { version, data } = payload || {};
      if (!valid(data, model)) return reply(null, 400);
      if (((await tx.get("site"))?.version ?? 0) !== version)
        return reply(null, 409);
      await tx.put("site", { version: version + 1, data });
      return reply({ version: version + 1 });
    });
  }
}
export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (request.method !== "GET") {
      const size = Number(request.headers.get("content-length") ?? -1);
      if (size < 0 || size > (pathname === "/api/site" ? 120000 : 1024))
        return reply(null, 413);
    }
    return env.CMS.getByName("ufcsa").fetch(request);
  },
};
