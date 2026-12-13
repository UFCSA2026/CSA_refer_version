import model from "../../public/content.json";
import { valid } from "../../public/schema.js";

const reply = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function onRequest({ request, env, params }) {
  const site = params.action === "site";
  if (site && request.method === "GET") {
    if (!env.DB) return reply(null, 503);
    const row = await env.DB.prepare(
      "SELECT version,data FROM site WHERE id=1",
    ).first();
    return reply(
      row
        ? { version: row.version, data: JSON.parse(row.data) }
        : { version: 0, data: model },
    );
  }
  const login = params.action === "login" && request.method === "POST";
  if (!login && !(site && request.method === "PUT")) return reply(null, 404);
  if (!env.ADMIN_TOKEN || !env.DB) return reply(null, 503);
  const digest = (s) =>
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  if (
    !crypto.subtle.timingSafeEqual(
      await digest(request.headers.get("authorization") || ""),
      await digest("Bearer " + env.ADMIN_TOKEN),
    )
  )
    return reply(null, 401);
  if (login) return reply(true);
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > 120000) return reply(null, 413);
  let payload;
  try {
    payload = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return reply(null, 400);
  }
  const { version, data } = payload || {};
  if (!Number.isSafeInteger(version) || version < 0 || !valid(data, model))
    return reply(null, 400);
  // Only the first writer for this version can publish.
  const json = JSON.stringify(data);
  const result =
    version === 0
      ? await env.DB.prepare(
          "INSERT OR IGNORE INTO site(id,version,data) VALUES(1,1,?)",
        )
          .bind(json)
          .run()
      : await env.DB.prepare(
          "UPDATE site SET version=version+1,data=? WHERE id=1 AND version=?",
        )
          .bind(json, version)
          .run();
  return result.meta.changes === 1
    ? reply({ version: version + 1 })
    : reply(null, 409);
}
