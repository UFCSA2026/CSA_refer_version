// What keeps members' details private: encryption of contact details, security headers, and erasing a deleted account.
import { Buffer } from "node:buffer";

const encoder = new TextEncoder(), mark = "enc1.";
const keys = new WeakMap();
// One random key, made on first use. It stays in the CMS object, so the database alone doesn't reveal what was sealed.
function keyOf(storage) {
  if (!keys.has(storage)) keys.set(storage, makeKeys(storage).catch((error) => { keys.delete(storage); throw error; }));
  return keys.get(storage);
}
const makeKeys = (storage) => storage.transaction(async (tx) => {
  const saved = await tx.get("data-key");
  if (saved) return saved;
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  await tx.put("data-key", bytes);
  return bytes;
}).then((bytes) => Promise.all([
  crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]),
  crypto.subtle.importKey("raw", bytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
]));

export const isSealed = (value) => typeof value === "string" && value.startsWith(mark);
export async function seal(storage, value) {
  if (!value) return "";
  const [key] = await keyOf(storage), iv = crypto.getRandomValues(new Uint8Array(12));
  return mark + Buffer.concat([iv, Buffer.from(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(value)))]).toString("base64");
}
// Text saved before encryption comes back as it is.
export async function unseal(storage, value) {
  if (!isSealed(value)) return value;
  const [key] = await keyOf(storage), bytes = Buffer.from(value.slice(mark.length), "base64");
  try {
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.subarray(0, 12) }, key, bytes.subarray(12)));
  } catch {
    console.error("A sealed value could not be opened.");
    return "";
  }
}
// A code for counting repeats, such as one visitor's messages. Without the key it can't be traced back to an address.
export async function blur(storage, value) {
  const [, key] = await keyOf(storage);
  return Buffer.from(await crypto.subtle.sign("HMAC", key, encoder.encode(value))).toString("hex").slice(0, 16);
}

// Seals what a column held before encryption, a few rows at a time.
export async function sealColumn(db, storage, table, column) {
  for (;;) {
    const { results } = await db.prepare(`SELECT rowid AS id, ${column} AS value FROM ${table} WHERE ${column}<>'' AND ${column} NOT LIKE '${mark}%' LIMIT 50`).all();
    if (!results.length) return;
    // Only if nobody changed it in the meantime.
    await db.batch(await Promise.all(results.map(async ({ id, value }) =>
      db.prepare(`UPDATE ${table} SET ${column}=? WHERE rowid=? AND ${column}=?`).bind(await seal(storage, value), id, value))));
  }
}

// Personal numbers and addresses people type into the chat don't go to the AI service.
export const withoutPersonal = (text) => text
  .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[email]")
  .replace(/(?<![\d-])(?:\+?\d{1,3}[ .-]?)?\(?\d{3}\)?[ .-]?\d{3}[ .-]?\d{4}(?![\d-])/g, "[phone]")
  .replace(/(?<!\d)(?:\+?86[ -]?)?1[3-9]\d(?:[ -]?\d{4}){2}(?!\d)/g, "[phone]")
  .replace(/(?<![\d-])(?!(?:19|20)\d\d-?(?:19|20|0\d|1[0-2])\d\d(?![\d-]))\d{4}-?\d{4}(?![\d-])/g, "[ID number]");

// The one script written into a page, by its fingerprint (hub-page.js). tests/privacy.mjs says if it changes.
export const inlineScript = "sha256-TcmgyZdFbA6m6og11XwXaldUhn267gap66gXpMKRZoo=";
const policy = [
  "default-src 'self'", `script-src 'self' '${inlineScript}' https://static.cloudflareinsights.com`, "style-src 'self' 'unsafe-inline'",
  // Posts may show pictures from other sites, and Xiumi articles in a frame.
  "img-src 'self' data: blob: https:", "media-src 'self' blob: https:", "font-src 'self' data:",
  "connect-src 'self' blob: data: https://cloudflareinsights.com", "frame-src 'self' https://xiumi.us https://*.xiumi.us", "worker-src 'self' blob:",
  "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'self'",
].join("; ");
export const securityHeaders = {
  "Strict-Transport-Security": "max-age=31536000",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Content-Security-Policy": policy,
};
export function secured(response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(securityHeaders)) headers.set(name, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

// Wrong passwords, counted for 15 minutes: 10 for an account from one address, 60 for an account in all.
const wait = 15 * 60000, misses = new Map();
const recent = (key, now) => (misses.get(key) || []).filter((at) => at > now - wait);
const guards = (request, user) => [[user + " " + (request.headers.get("CF-Connecting-IP") || "local"), 10], [user, 60]];
export const guessedTooOften = (request, user, now = Date.now()) => guards(request, user).some(([key, most]) => recent(key, now).length >= most);
export function countGuess(request, user, now = Date.now()) {
  if (misses.size > 5000) for (const key of misses.keys()) if (!recent(key, now).length) misses.delete(key);
  for (const [key] of guards(request, user)) misses.set(key, [...recent(key, now), now]);
}
export const forgetGuesses = (request, user) => misses.delete(guards(request, user)[0][0]);

// Erases what a deleted account left in the Student Hub. `all` also takes its forum posts, which stay when the board deletes an account.
export async function eraseMember(env, { member, all }) {
  const run = async (sql, ...values) => {
    try { return (await env.DB.prepare(sql).bind(...values).all()).results; }
    // The hub or forum may not have been opened yet.
    catch (error) { if (/no such table/i.test(error.message)) return []; throw error; }
  };
  for (const [table, column] of [["ufcsa_hub_posts", "author"], ["ufcsa_hub_joins", "member"], ["ufcsa_hub_entries", "member"], ["ufcsa_hub_reviews", "member"],
    ["ufcsa_hub_hearts", "member"], ["ufcsa_hub_scores", "member"], ["ufcsa_dream_votes", "member"]]) await run(`DELETE FROM ${table} WHERE ${column}=?`, member);
  // Restaurants stay for the others, without who added them.
  await run("UPDATE ufcsa_hub_eats SET author='' WHERE author=?", member);
  if (!all) return;
  await run("DELETE FROM ufcsa_forum_hearts WHERE member=?", member);
  const files = (await run("SELECT id FROM ufcsa_forum_files WHERE author=?", member)).map(({ id }) => "forum/" + id);
  for (let i = 0; i < files.length; i += 500) await env.PRIVATE_STORAGE.delete(files.slice(i, i + 500));
  await run("DELETE FROM ufcsa_forum_files WHERE author=?", member);
  await run("DELETE FROM ufcsa_forum WHERE author=?", member);
}
