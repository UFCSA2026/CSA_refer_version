import { partnerInquiries, partnerMessageLimits as limits } from "./public/layout.js";

export const sender = "accounts@ufcsa.org";
const hour = 3600000;
// Enough for real inquiries, too few to flood the inbox.
const perVisitor = 5, perHour = 30;
const reply = (data, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

// Names go into the subject line, so keep them on one line.
export const line = (value) => typeof value === "string" ? value.replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, " ").trim() : "";
export const block = (value) => typeof value === "string"
  ? value.replace(/\r\n?/g, "\n").replace(/[^\P{Cc}\n\t]/gu, "").trim() : "";

async function visitor(request, kind) {
  const ip = request.headers.get("CF-Connecting-IP") || "local";
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(kind + ":" + ip));
  return [...new Uint8Array(hash).slice(0, 8)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Counts one message of a kind from this visitor, unless they or the whole site sent too many this hour.
export async function withinLimit(request, db, kind, now) {
  const from = await visitor(request, kind), key = kind + "-message-times";
  return db.transaction(async (tx) => {
    const recent = ((await tx.get(key)) || []).filter((entry) => entry.at > now - hour);
    if (recent.length >= perHour || recent.filter((entry) => entry.from === from).length >= perVisitor) return false;
    await tx.put(key, [...recent, { from, at: now }]);
    return true;
  });
}

// Emails one "Partner with us" message to UFCSA. The address comes from the published
// site, never from the request, and the message itself is not stored.
export async function partnerMessage(request, db, env, site, now = Date.now()) {
  if (request.method !== "POST") return reply(null, 405);
  const input = await request.json().catch(() => null);
  if (!input || typeof input !== "object") return reply({ error: "fields" }, 400);
  // People never see this field. Answer as usual so scripts learn nothing.
  if (input.website) return reply({ sent: true });
  const name = line(input.name), organization = line(input.organization), email = line(input.email), message = block(input.message);
  const type = partnerInquiries.find(([id]) => id === input.type);
  const field = !name || name.length > limits.name ? "name"
    : !organization || organization.length > limits.organization ? "organization"
    : email.length > limits.email || !/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(email) ? "email"
    : !type ? "type"
    : !message || message.length > limits.message ? "message" : null;
  if (field) return reply({ error: "fields", field }, 400);
  if (!env.ACCOUNT_EMAIL) return reply({ error: "unavailable" }, 503);

  if (!await withinLimit(request, db, "partner", now)) return reply({ error: "limit" }, 429);

  try {
    await env.ACCOUNT_EMAIL.send({
      from: sender,
      to: site.sponsors?.email || site.email,
      replyTo: email,
      subject: `Partner with us: ${organization} (${type[1][0]})`,
      text: [
        `Name · 姓名: ${name}`, `Organization · 机构: ${organization}`, `Email · 邮箱: ${email}`,
        `Partner type · 合作类型: ${type[1].join(" · ")}`, "", message, "",
        "—", "Sent from the Partner with us form on the UFCSA website. Reply to this email to answer the sender.",
      ].join("\n"),
    });
  } catch {
    console.error("UFCSA partner message delivery failed.");
    return reply({ error: "delivery" }, 502);
  }
  return reply({ sent: true });
}
