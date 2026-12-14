import { Buffer } from "node:buffer";
import { scrypt, timingSafeEqual } from "node:crypto";
import managers from "./managers.json";

const encoder = new TextEncoder();
const sessionDuration = 8 * 60 * 60 * 1000;
const challengeDuration = 20 * 60 * 1000;
const resendDelay = 60 * 1000;
const legacyUsername = /^[a-z][a-z0-9_-]{1,39}$/;
const mailbox = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const mailDomain = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
const tokenPattern = /^[a-f0-9]{64}$/;
const authRoutes = new Set([
  "/api/login", "/api/signup", "/api/verify-email",
  "/api/forgot-password", "/api/reset-password",
]);
const sender = "accounts@ufcsa.org";

export const reply = (value, status = 200) =>
  Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
export const isAuthRoute = (path) => authRoutes.has(path);

const normalize = (value) => typeof value === "string" ? value.trim().toLowerCase() : "";
const randomHex = (length) => Buffer.from(crypto.getRandomValues(new Uint8Array(length))).toString("hex");
const digest = async (value) => Buffer.from(await crypto.subtle.digest("SHA-256", encoder.encode(value))).toString("hex");
const matches = (left, right) => left.length === right.length && timingSafeEqual(encoder.encode(left), encoder.encode(right));

function validEmail(email) {
  const separator = email.indexOf("@");
  if (email.length > 254 || separator < 1 || separator > 64) return false;
  const local = email.slice(0, separator);
  return mailbox.test(local) && !local.startsWith(".") && !local.endsWith(".") &&
    !local.includes("..") && mailDomain.test(email.slice(separator + 1));
}

function approvedEditor(email, env) {
  return normalize(env.EDITOR_EMAILS).split(/[\s,]+/).includes(email);
}

async function findAccount(storage, email) {
  // Earlier releases recognize account: as editor enrollment. Keep public signups separate.
  const editorKey = "account:" + email;
  const editor = await storage.get(editorKey);
  if (editor) return { key: editorKey, record: editor, verified: true };
  const memberKey = "member:" + email;
  const member = await storage.get(memberKey);
  return member ? { key: memberKey, record: member, verified: member.verified === true } : null;
}

const hasPassword = (password) => typeof password === "string" && password !== "";
const matchingPasswords = (password, confirmation) => hasPassword(password) && password === confirmation;

function passwordHash(password, salt) {
  // OWASP's 32 MiB scrypt setting, using Workers' native Node crypto.
  const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 32, options, (error, key) => {
      if (error) reject(error);
      else resolve(key.toString("hex"));
    });
  });
}

async function newAccount(password) {
  const salt = randomHex(16);
  return { salt, hash: await passwordHash(password, salt) };
}

async function sessionFor(user, verifier) {
  const secret = randomHex(32);
  return {
    token: user + "." + secret,
    record: { hash: await digest(secret), verifier, expires: Date.now() + sessionDuration },
  };
}

export async function sessionCredentials(request) {
  const match = /^Bearer ([^\s]{1,254})\.([a-f0-9]{64})$/.exec(request.headers.get("authorization") || "");
  if (!match) return null;
  const [, user, secret] = match;
  if (!legacyUsername.test(user) && !validEmail(user)) return null;
  return { user, hash: await digest(secret) };
}

export async function checkSession(storage, env, { user, hash }) {
  const session = await storage.get("session:" + user);
  if (!session || session.expires <= Date.now() || !matches(session.hash, hash)) return null;
  if (Object.hasOwn(managers, user) && session.verifier === managers[user])
    return { canPublish: true };
  const account = validEmail(user) && await findAccount(storage, user);
  if (!account?.verified || session.verifier !== account.record.hash) return null;
  return { canPublish: approvedEditor(user, env) };
}

async function login(db, env, credentials) {
  const user = normalize(credentials.username);
  const { password } = credentials;
  if (!hasPassword(password)) return reply(null, 401);

  if (legacyUsername.test(user) && Object.hasOwn(managers, user)) {
    const verifier = managers[user];
    if (!matches(verifier, await digest(password))) return reply(null, 401);
    const { token, record } = await sessionFor(user, verifier);
    await db.put("session:" + user, record);
    return reply({ token, canPublish: true });
  }

  if (!validEmail(user)) return reply(null, 401);
  const account = await findAccount(db, user);
  const actual = await passwordHash(password, account?.record.salt ?? "ufcsa-unused-account-salt");
  if (!account?.verified || !matches(account.record.hash, actual)) return reply(null, 401);
  const { token, record } = await sessionFor(user, account.record.hash);
  return db.transaction(async (tx) => {
    if ((await tx.get(account.key))?.hash !== account.record.hash) return reply(null, 401);
    await tx.put("session:" + user, record);
    return reply({ token, canPublish: approvedEditor(user, env) });
  });
}

async function startChallenge(db, env, ctx, email, kind) {
  if (!validEmail(email)) return reply({ error: "email" }, 400);
  if (!env.ACCOUNT_EMAIL || !env.EDITOR_ORIGIN)
    return reply({ error: "unavailable" }, 503);

  const key = kind + ":" + email;
  const value = randomHex(kind === "verify" ? 4 : 32);
  const hash = await digest(value);
  const now = Date.now();
  const created = await db.transaction(async (tx) => {
    const account = await findAccount(tx, email);
    if (kind === "verify" ? account?.verified : !account) return false;
    const previous = await tx.get(key);
    if (previous?.sentAt > now - resendDelay) return false;
    await tx.put(key, { hash, sentAt: now, expires: now + challengeDuration, attempts: 0 });
    return true;
  });
  if (!created) return reply(true);

  let subject = "Confirm your UFCSA account";
  let text = `Enter this code on the UFCSA account form: ${value.toUpperCase()}\n\nIt expires in 20 minutes. If you did not request it, ignore this message.`;
  if (kind === "reset") {
    const url = new URL("/admin", env.EDITOR_ORIGIN);
    url.hash = new URLSearchParams({ reset: value, email }).toString();
    subject = "Reset your UFCSA account password";
    text = `Open this link to choose a new password: ${url}\n\nIt expires in 20 minutes and can be used once. If you did not request it, ignore this message.`;
  }
  ctx.waitUntil((async () => {
    try {
      await env.ACCOUNT_EMAIL.send({ from: sender, to: email, subject, text });
    } catch {
      // Keep the same public response for every address and allow a retry.
      console.error("UFCSA account email delivery failed.");
      await db.transaction(async (tx) => {
        if ((await tx.get(key))?.hash === hash) await tx.delete(key);
      });
    }
  })());
  return reply(true);
}

async function finishSignup(db, env, credentials) {
  const email = normalize(credentials.email);
  const code = normalize(credentials.code);
  const { password, confirmation } = credentials;
  if (!validEmail(email)) return reply({ error: "email" }, 400);
  if (!matchingPasswords(password, confirmation)) return reply({ error: "password" }, 400);
  if (!/^[a-f0-9]{8}$/.test(code)) return reply({ error: "code" }, 400);

  const key = "verify:" + email;
  const codeHash = await digest(code);
  const confirmed = await db.transaction(async (tx) => {
    const challenge = await tx.get(key);
    if (!challenge || challenge.expires <= Date.now() || challenge.attempts >= 5) return false;
    if (matches(challenge.hash, codeHash)) return true;
    await tx.put(key, { ...challenge, attempts: challenge.attempts + 1 });
    return false;
  });
  if (!confirmed) return reply({ error: "code" }, 400);

  const account = await newAccount(password);
  const { token, record } = await sessionFor(email, account.hash);
  return db.transaction(async (tx) => {
    if ((await findAccount(tx, email))?.verified) return reply({ error: "duplicate" }, 409);
    const current = await tx.get(key);
    if (!current || current.expires <= Date.now() || current.hash !== codeHash || current.attempts >= 5)
      return reply({ error: "code" }, 400);
    await tx.put("member:" + email, { ...account, verified: true });
    await tx.put("session:" + email, record);
    await tx.delete(key);
    return reply({ token, canPublish: approvedEditor(email, env) }, 201);
  });
}

async function finishReset(db, credentials) {
  const email = normalize(credentials.email);
  const { token, password, confirmation } = credentials;
  if (!matchingPasswords(password, confirmation)) return reply({ error: "password" }, 400);
  if (!validEmail(email) || typeof token !== "string" || !tokenPattern.test(token))
    return reply({ error: "reset" }, 400);

  const key = "reset:" + email;
  const hash = await digest(token);
  const pending = await db.get(key);
  if (!pending || pending.expires <= Date.now() || !matches(pending.hash, hash))
    return reply({ error: "reset" }, 400);
  const account = await newAccount(password);
  return db.transaction(async (tx) => {
    const current = await tx.get(key);
    if (!current || current.expires <= Date.now() || current.hash !== hash)
      return reply({ error: "reset" }, 400);
    const existing = await findAccount(tx, email);
    if (!existing) return reply({ error: "reset" }, 400);
    await tx.put(existing.key, { ...account, verified: true });
    await tx.delete("session:" + email);
    await tx.delete(key);
    return reply(true);
  });
}

export async function handleAuth(request, path, db, env, ctx) {
  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return reply(null, 400);
  const email = normalize(payload.email);
  const identity = path === "/api/login" ? normalize(payload.username) : email;
  if (validEmail(identity) || (path === "/api/login" && Object.hasOwn(managers, identity))) {
    const { success } = await env.AUTH_LIMIT.limit({ key: "account:" + identity });
    if (!success) return reply({ error: "limit" }, 429);
  }
  switch (path) {
    case "/api/login": return login(db, env, payload);
    case "/api/signup": return startChallenge(db, env, ctx, email, "verify");
    case "/api/verify-email": return finishSignup(db, env, payload);
    case "/api/forgot-password": return startChallenge(db, env, ctx, email, "reset");
    case "/api/reset-password": return finishReset(db, payload);
  }
}
