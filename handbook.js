// The student handbook: one PDF in private storage. Signed-in students read it; editors who may publish replace it.
import { checkSession, reply, sessionCredentials } from "./editor-auth.js";
import { logActivity } from "./editor-activity.js";
import { handbookLimit } from "./public/layout.js";

const key = "handbook/current.pdf";

export async function handbook(request, storage, env) {
  const credentials = await sessionCredentials(request);
  const access = credentials && await checkSession(storage, credentials, false);
  if (!access) return reply(null, 401);
  const bucket = env.PRIVATE_STORAGE;
  if (request.method === "GET" || request.method === "HEAD") {
    // The page asks for this first, to know whether there is a handbook and which one.
    if (new URL(request.url).searchParams.has("info")) {
      const info = await bucket.head(key);
      return reply(info ? { size: info.size, uploaded: info.uploaded.getTime(), version: info.etag } : { size: 0 });
    }
    const file = await bucket.get(key);
    if (!file) return reply(null, 404);
    return new Response(request.method === "HEAD" ? null : file.body, { headers: {
      "Content-Type": "application/pdf", "Content-Length": String(file.size), "Content-Disposition": 'attachment; filename="UFCSA-Student-Handbook.pdf"',
      "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex",
    } });
  }
  if (credentials.portal !== "admin" || !access.publish) return reply(null, 403);
  if (request.method === "DELETE") {
    await bucket.delete(key);
    await logActivity(storage, credentials.user, "Removed the student handbook");
    return reply({ size: 0 });
  }
  if (request.method !== "POST") return reply(null, 405);
  const bytes = await request.arrayBuffer().catch(() => null);
  if (!bytes || bytes.byteLength > handbookLimit) return reply({ error: "size" }, 413);
  if (new TextDecoder("latin1").decode(bytes.slice(0, 5)) !== "%PDF-") return reply({ error: "format" }, 415);
  const saved = await bucket.put(key, bytes, { httpMetadata: { contentType: "application/pdf" } });
  await logActivity(storage, credentials.user, "Uploaded the student handbook");
  return reply({ size: saved.size, uploaded: saved.uploaded.getTime(), version: saved.etag });
}
