import { reply } from "./editor-auth.js";

// Stage the stream privately so large video files never enter a Durable Object
// value. Metadata and publication are committed only after the header check.
export async function stageVideo(bucket, key, request, type) {
  const size = Number(request.headers.get("content-length"));
  if (!request.body || size < 16 || !["video/mp4", "video/webm"].includes(type)) return false;
  const object = await bucket.put(key, request.body, { httpMetadata: { contentType: type } });
  if (object.size !== size) return false;
  const header = await bucket.get(key, { range: { offset: 0, length: Math.min(512, size) } });
  const bytes = new Uint8Array(await header.arrayBuffer());
  const ascii = new TextDecoder("latin1").decode(bytes);
  return type === "video/mp4"
    ? ascii.slice(4, 8) === "ftyp" && /^(?:iso[0-9m]|mp4[12]|avc1|M4V |dash|MSNV)/.test(ascii.slice(8, 12))
    : bytes[0] === 26 && bytes[1] === 69 && bytes[2] === 223 && bytes[3] === 163 && ascii.includes("webm");
}

export async function serveVideo(env, request, id, info, headers) {
  const key = "media/" + id;
  const size = info.size;
  headers["Accept-Ranges"] = "bytes";
  headers["Content-Length"] = String(size);
  if (request.method === "HEAD") return new Response(null, { headers });
  const range = request.headers.get("Range");
  let options = {};
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    const start = match?.[1] ? Number(match[1]) : Math.max(0, size - Number(match?.[2]));
    const end = match?.[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
    if (!Number.isSafeInteger(start) || start > end)
      return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
    options = { range: { offset: start, length: end - start + 1 } };
    headers["Content-Range"] = "bytes " + start + "-" + end + "/" + size;
    headers["Content-Length"] = String(end - start + 1);
  }
  // A new publication is readable from staging while the sync job runs.
  let object = info.published ? await env.MEDIA.get(key, options) : null;
  if (!object) object = await env.PRIVATE_STORAGE.get(key, options);
  if (!object && info.published) object = await env.MEDIA.get(key, options);
  if (!object) return reply(null, 404);
  return new Response(object.body, { status: range ? 206 : 200, headers });
}

export async function syncVideo(env, key, info) {
  if (!info.published) return;
  const options = { httpMetadata: { contentType: info.type } };
  for (const bucket of [env.MEDIA, env.BACKUPS]) {
    if (await bucket.head(key)) continue;
    const source = await env.PRIVATE_STORAGE.get(key);
    if (!source) throw Error("Missing staged video");
    await bucket.put(key, source.body, options);
  }
  await env.PRIVATE_STORAGE.delete(key);
}
