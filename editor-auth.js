import { assignMembership, changeManagement, management, defaultLimits } from "./editor-management.js";
import { seatChanged, syncSeat } from "./editor-board.js";
import { queueSync } from "./editor-sync.js";
import { logActivity } from "./editor-activity.js";
import { profileData, forumByline, publicName, lockedFields, profileComplete, strongPassword } from "./public/member-fields.js";
import { nameAllowed } from "./forum-words.js";
import { Buffer } from "node:buffer";
import { scrypt, timingSafeEqual } from "node:crypto";
import { countGuess, forgetGuesses, guessedTooOften } from "./privacy.js";
import { letter, mailFrom } from "./email-letter.js";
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
  "/api/login",
  "/api/signup",
  "/api/verify-email",
  "/api/request-signup",
  "/api/verify-request",
  "/api/forgot-password",
  "/api/reset-password",
  "/api/check-in/send-code",
  "/api/check-in/verify",
]);

export const reply = (value, status = 200) =>
  Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
export const isAuthRoute = (path) => authRoutes.has(path);

const normalize = (value) => (typeof value === "string" ? value.trim().toLowerCase() : "");
const randomHex = (length) => Buffer.from(crypto.getRandomValues(new Uint8Array(length))).toString("hex");
const digest = async (value) =>
  Buffer.from(await crypto.subtle.digest("SHA-256", encoder.encode(value))).toString("hex");
const matches = (left, right) =>
  left.length === right.length && timingSafeEqual(encoder.encode(left), encoder.encode(right));

export function validEmail(email) {
  const separator = email.indexOf("@");
  if (email.length > 254 || separator < 1 || separator > 64) return false;
  const local = email.slice(0, separator);
  return (
    mailbox.test(local) &&
    !local.startsWith(".") &&
    !local.endsWith(".") &&
    !local.includes("..") &&
    mailDomain.test(email.slice(separator + 1))
  );
}

async function findAccount(storage, email) {
  if (owner(email)) {
    const key = "owner:" + email;
    const saved = await storage.get(key);
    const record =
      saved?.bootstrap === managers[email]
        ? saved
        : { bootstrap: managers[email], hash: managers[email], role: "admin" };
    return { key, record, verified: true };
  }
  // Earlier releases recognize account: as editor enrollment. Keep public signups separate.
  const editorKey = "account:" + email;
  const editor = await storage.get(editorKey);
  if (editor) return { key: editorKey, record: editor, verified: true };
  const memberKey = "member:" + email;
  const member = await storage.get(memberKey);
  return member ? { key: memberKey, record: member, verified: member.verified === true } : null;
}

const hasPassword = (password) => typeof password === "string" && password !== "";
const matchingPasswords = (password, confirmation) =>
  strongPassword(password) && password === confirmation;
const studentEmail = (email) => validEmail(email) && email.endsWith("@ufl.edu");
// An admin-only address outside UF does not acquire a user login automatically.
const hasUserLogin = (email, record) => studentEmail(email) || record?.approvedExternal === true;
const isAdmin = (account) => account.record.role === "admin";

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

// Both portals validate the same password. Remove obsolete separate credentials on rotation.
function replacePassword(record, password) {
  const next = { ...record, ...password };
  delete next.adminPassword;
  return next;
}

const resetKey = (email, portal) => (portal === "admin" ? "reset-admin:" : "reset:") + email;
const sessionKey = (user, portal) => "session:" + portal + ":" + user;
const invalidate = (user) => [...sessions(user), resetKey(user, "student"), resetKey(user, "admin")];
const sessions = (user) => [sessionKey(user, "admin"), sessionKey(user, "student"), "session:" + user];

async function sessionFor(user, verifier, portal = "student") {
  const secret = randomHex(32);
  return {
    token: portal + ":" + user + "." + secret,
    record: { hash: await digest(secret), verifier, expires: Date.now() + sessionDuration },
  };
}

export async function sessionCredentials(request) {
  const match = /^Bearer (student|admin):([^\s]{1,254})\.([a-f0-9]{64})$/.exec(
    request.headers.get("authorization") || "",
  );
  if (!match) return null;
  const [, portal, user, secret] = match;
  if (!legacyUsername.test(user) && !validEmail(user)) return null;
  return { user, portal, key: sessionKey(user, portal), hash: await digest(secret) };
}

export async function checkSession(storage, { user, hash, portal, key }, adminOnly = true) {
  if (adminOnly && portal !== "admin") return false;
  const session = await storage.get(key);
  if (!session || session.expires <= Date.now() || !matches(session.hash, hash)) return false;
  const account = await findAccount(storage, user);
  if (!account?.verified || account.record.disabled || session.verifier !== account.record.hash) return false;
  if (portal === "student") return hasUserLogin(user, account.record) && { level: "student" };
  return isAdmin(account) && permissions(user, account, await management(storage));
}

export const forumAlias = (id) => "Gator " + id.slice(0, 8).toUpperCase();

// Resolve existing posts by random author ID. Never put email or the full profile
// in the public projection. An opt-out and its byline change commit together.
async function saveByline(tx, record) {
  if (!record.forumId) return;
  // A web name chosen before names were checked is replaced by the nickname until the member picks another.
  const settings = record.forumSettings;
  const shown = settings?.mode === "real" || nameAllowed(settings?.webName) ? settings : { mode: "web", webName: "" };
  const lines = forumByline(record.profile, shown, forumAlias(record.forumId));
  // The forum used to show profile photos. The copy it kept goes with the next change to the account.
  if (record.forumPhoto) await tx.delete("forum-photo:" + record.forumPhoto);
  delete record.forumPhoto;
  await tx.put("byline:" + record.forumId, lines);
}

export async function initializeBylines(storage) {
  if (await storage.get("bylines-v3")) return;
  for (const prefix of ["account:", "member:"]) {
    let after;
    do {
      after = await storage.transaction(async (tx) => {
        const rows = await tx.list({ prefix, limit: 100, ...(after && { startAfter: after }) });
        for (const record of rows.values()) await saveByline(tx, record);
        return rows.size === 100 ? [...rows.keys()].at(-1) : null;
      });
    } while (after);
  }
  await storage.put("bylines-v3", true);
}

// A random forum identity follows the account across password and profile changes.
export async function forumMember(storage, credentials, writing) {
  return storage.transaction(async (tx) => {
    if (credentials.portal !== "student" || !(await checkSession(tx, credentials, false))) return null;
    const { key, record } = await findAccount(tx, credentials.user);
    if (writing && !record.muted && !record.forumId) {
      record.forumId = crypto.randomUUID();
      await saveByline(tx, record);
      await tx.put(key, record);
    }
    // A muted member can't edit a profile, so an unfinished one doesn't shut them out.
    return { id: record.forumId, muted: record.muted, ready: Boolean(record.muted) || profileComplete(record.profile) };
  });
}

async function login(db, credentials, request) {
  const user = normalize(credentials.username);
  const portal = credentials.portal === "admin" ? "admin" : "student";
  const { password } = credentials;
  if (!hasPassword(password)) return reply(null, 401);

  if (!validEmail(user) && !owner(user)) return reply(null, 401);
  if (guessedTooOften(request, user)) return reply({ error: "limit" }, 429);
  const account = await findAccount(db, user);
  const actual =
    owner(user) && !account.record.salt
      ? await digest(password)
      : await passwordHash(password, account?.record.salt ?? "ufcsa-unused-account-salt");
  if (!account?.verified || account.record.disabled || !matches(account.record.hash, actual)) {
    countGuess(request, user);
    return reply(null, 401);
  }
  forgetGuesses(request, user);
  const { token, record } = await sessionFor(user, account.record.hash, portal);
  return db.transaction(async (tx) => {
    let current = await findAccount(tx, user);
    if (!current?.verified || current.record.disabled || current.record.hash !== account.record.hash)
      return reply(null, 401);
    if (portal === "student" && !hasUserLogin(user, current.record)) return reply({ error: "student" }, 403);
    if (portal === "admin" && user === initialManagerEmail) current = await grantInitialManager(tx, user, current);
    if (portal === "admin" && !isAdmin(current)) return reply({ error: "admin" }, 403);
    if (portal === "admin") await logActivity(tx, user, "Signed in");
    await tx.put(sessionKey(user, portal), record);
    return reply({ token, canPublish: portal === "admin" && permissions(user, current, await management(tx)).publish });
  });
}

// Sends one email and says why when it can't, such as E_RECIPIENT_PLAN_RESTRICTED: Cloudflare's free plan only
// writes to addresses verified there. The code that wasn't delivered is dropped, so the person can ask again at once.
async function deliver(db, env, key, hash, { to, subject, text, ...shown }) {
  try {
    await env.ACCOUNT_EMAIL.send({ from: mailFrom, to, subject, ...letter(text, shown) });
    return "";
  } catch (error) {
    const reason = /^E_[A-Z_]{2,60}$/.test(error?.code) ? error.code : "E_UNKNOWN";
    // Never the address: Cloudflare's own message may hold it.
    console.error("UFCSA account email delivery failed: " + reason);
    await db.transaction(async (tx) => {
      if ((await tx.get(key))?.hash === hash) await tx.delete(key);
    });
    return reason;
  }
}
const undelivered = (reason) => reply({ error: "mail", reason }, 502);

async function startChallenge(db, env, ctx, email, kind, portal) {
  const reset = kind === "reset";
  if (!validEmail(email) || (!reset && studentEmail(email) !== (kind === "verify")))
    return reply({ error: "email" }, 400);
  if (!env.ACCOUNT_EMAIL || !env.EDITOR_ORIGIN) return reply({ error: "unavailable" }, 503);

  const key = reset ? resetKey(email, portal) : kind + ":" + email;
  const value = randomHex(reset ? 32 : 4);
  const hash = await digest(value);
  const now = Date.now();
  let known = "";
  const created = await db.transaction(async (tx) => {
    const account = await findAccount(tx, email);
    if (reset && !account) return false;
    if (reset && !(portal === "admin" ? isAdmin(account) : hasUserLogin(email, account.record))) return false;
    // The page answers everyone alike. Only the owner of the address reads that it is already in use.
    if (!reset) known = account ? "account" : kind === "request" && (await tx.get("application:" + email)) ? "application" : "";
    const previous = await tx.get(key);
    if (previous?.sentAt > now - resendDelay) return false;
    await tx.put(key, { hash, sentAt: now, expires: now + challengeDuration, attempts: 0 });
    return true;
  });
  if (!created) return reply(true);

  let subject = "Your UFCSA verification code", shown = { code: value.toUpperCase() };
  let text = `Enter this code on the UFCSA account form: ${value.toUpperCase()}\n\nIt expires in 20 minutes. If you did not request it, ignore this message.

请在 UFCSA 注册页面输入验证码：${value.toUpperCase()}
验证码 20 分钟内有效。如非本人操作，请忽略此邮件。`;
  if (known === "account") {
    subject = "You already have a UFCSA account";
    shown = { link: String(new URL("/account", env.EDITOR_ORIGIN)) };
    text = `Someone tried to sign up with this address, which already has a UFCSA account. Sign in, or choose "Forgot password?" to set a new one: ${new URL("/account", env.EDITOR_ORIGIN)}

此邮箱已注册 UFCSA 账号，请直接登录；忘记密码可在登录页面重置。`;
  } else if (known) {
    subject = "UFCSA already has your request";
    shown = {};
    text = `Your request for a UFCSA account is waiting for review. You can sign in after it is approved.

我们已收到你的账号申请，正在审核中，通过后即可登录。`;
  } else if (reset) {
    const url = new URL(portal === "admin" ? "/admin" : "/account", env.EDITOR_ORIGIN);
    url.hash = new URLSearchParams({ reset: value, email }).toString();
    subject = "Reset your UFCSA account password";
    shown = { link: String(url) };
    text = `Open this link to choose a new password: ${url}\n\nIt expires in 20 minutes and can be used once. If you did not request it, ignore this message.`;
  }
  const sent = deliver(db, env, key, hash, { to: email, subject, text, ...shown });
  // A reset answers before the email leaves, so nobody can tell from it whether an account exists.
  if (reset) {
    ctx.waitUntil(sent);
    return reply(true);
  }
  const reason = await sent;
  return reason ? undelivered(reason) : reply(true);
}

async function startCheckIn(db, env, email) {
  if (!studentEmail(email)) return reply({ error: "email" }, 400);
  if (!env.ACCOUNT_EMAIL) return reply({ error: "unavailable" }, 503);
  const key = "check-in-code:" + email;
  const value = randomHex(4);
  const hash = await digest(value);
  const now = Date.now();
  const created = await db.transaction(async (tx) => {
    const previous = await tx.get(key);
    if (previous?.sentAt > now - resendDelay) return false;
    await tx.put(key, { hash, sentAt: now, expires: now + challengeDuration, attempts: 0 });
    return true;
  });
  const reason = created && await deliver(db, env, key, hash, {
    to: email, subject: "Your UFCSA new student check-in code", code: value.toUpperCase(),
    text: `UFCSA 新生报到验证码 / UFCSA check-in code: ${value.toUpperCase()}\n\nIt expires in 20 minutes. If you did not request it, ignore this message.`,
  });
  if (reason) return undelivered(reason);
  return reply(true, 202);
}

async function finishCheckIn(db, email, rawCode) {
  if (!studentEmail(email)) return reply({ error: "email" }, 400);
  const code = normalize(rawCode);
  if (!/^[a-f0-9]{8}$/.test(code)) return reply({ error: "code" }, 400);
  const hash = await digest(code);
  const key = "check-in-code:" + email;
  const registration = "check-in-registration:" + email;
  return db.transaction(async (tx) => {
    const challenge = await tx.get(key);
    if (!challenge || challenge.expires <= Date.now() || challenge.attempts >= 5)
      return reply({ error: "code" }, 400);
    if (!matches(challenge.hash, hash)) {
      await tx.put(key, { ...challenge, attempts: challenge.attempts + 1 });
      return reply({ error: "code" }, 400);
    }
    const existing = await tx.get(registration);
    if (!existing) await tx.put(registration, { verifiedAt: Date.now() });
    await tx.delete(key);
    return reply({ checkedIn: true, already: Boolean(existing) });
  });
}

async function finishSignup(db, credentials, external = false) {
  const email = normalize(credentials.email);
  const code = normalize(credentials.code);
  const { password, confirmation } = credentials;
  if (!validEmail(email) || studentEmail(email) === external) return reply({ error: "email" }, 400);
  // UF members fill in their profile right after this. An application needs it for the review.
  const profile = external ? profileData(credentials) : {};
  if (!profile) return reply({ error: "profile" }, 400);
  if (!matchingPasswords(password, confirmation)) return reply({ error: "password" }, 400);
  if (!/^[a-f0-9]{8}$/.test(code)) return reply({ error: "code" }, 400);

  const key = (external ? "request:" : "verify:") + email;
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
  const session = external ? null : await sessionFor(email, account.hash);
  return db.transaction(async (tx) => {
    if (await findAccount(tx, email)) return reply({ error: "duplicate" }, 409);
    const current = await tx.get(key);
    if (!current || current.expires <= Date.now() || current.hash !== codeHash || current.attempts >= 5)
      return reply({ error: "code" }, 400);
    await tx.delete(key);
    if (external) {
      // Applications are outside both login namespaces until the President approves.
      const pending = "application:" + email;
      if (await tx.get(pending)) return reply({ error: "duplicate" }, 409);
      await tx.put(pending, { id: crypto.randomUUID(), submitted: Date.now(), account, profile });
      return reply({ pending: true }, 202);
    }
    await queueSync(tx, "profile", email);
    await tx.put("member:" + email, { ...account, verified: true, role: "student", profile });
    await tx.put(sessionKey(email, "student"), session.record);
    return reply({ token: session.token, canPublish: false }, 201);
  });
}

async function finishReset(db, credentials) {
  const email = normalize(credentials.email);
  const { token, password, confirmation } = credentials;
  if (!matchingPasswords(password, confirmation)) return reply({ error: "password" }, 400);
  if (!validEmail(email) || typeof token !== "string" || !tokenPattern.test(token))
    return reply({ error: "reset" }, 400);

  const portal = credentials.portal === "admin" ? "admin" : "student";
  const key = resetKey(email, portal);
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
    if (!existing || !(portal === "admin" ? isAdmin(existing) : hasUserLogin(email, existing.record)))
      return reply({ error: "reset" }, 400);
    await tx.put(existing.key, {
      ...replacePassword(existing.record, account),
      verified: true,
    });
    await tx.delete(invalidate(email));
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
    case "/api/check-in/send-code":
      return startCheckIn(db, env, email);
    case "/api/check-in/verify":
      return finishCheckIn(db, email, payload.code);
    case "/api/login":
      return login(db, payload, request);
    case "/api/signup":
      return startChallenge(db, env, ctx, email, "verify");
    case "/api/verify-email":
      return finishSignup(db, payload);
    case "/api/request-signup":
      return startChallenge(db, env, ctx, email, "request");
    case "/api/verify-request":
      return finishSignup(db, payload, true);
    case "/api/forgot-password":
      return startChallenge(db, env, ctx, email, "reset", payload.portal);
    case "/api/reset-password":
      return finishReset(db, payload);
  }
}

// The protected primary login is outside the email account directory.
const owner = (user) => user === "president" && Object.hasOwn(managers, user);
const initialManagerEmail = "fengh@ufl.edu";
const initialManagerGrant = "initial-admin-grant:" + initialManagerEmail;
const levels = ["manager", "editor", "viewer"];

async function grantInitialManager(tx, user, account) {
  if (await tx.get(initialManagerGrant)) return account;
  const record = {
    ...account.record,
    role: "admin",
    level: "manager",
    adminManagement: true,
    upload: true,
    publish: true,
  };
  if (!isAdmin(account)) {
    record.memberTitle = record.title || "";
    record.title = "";
  }
  delete record.pendingAdmin;
  delete record.adminPassword;
  await tx.put({ [account.key]: record, [initialManagerGrant]: true });
  await queueSync(tx, "profile", user);
  await logActivity(tx, user, "Granted delegated admin access");
  return { ...account, record };
}

function permissions(user, account, settings) {
  if (owner(user))
    return { level: "president", admins: true, students: true, edit: true, upload: true, publish: true };
  if (!isAdmin(account)) return { level: "student" };
  const level = account.record.level ?? "editor";
  const limits = settings?.roles[level] ?? defaultLimits;
  const edit = (level === "editor" || level === "manager") && limits.edit;
  return {
    level,
    ...(level === "manager" && account.record.adminManagement === true && { admins: true }),
    students: level === "manager",
    edit,
    upload: edit && limits.upload && account.record.upload !== false,
    publish: edit && limits.publish && account.record.publish !== false,
  };
}
function assignment(body) {
  if (body.role !== "admin") return null;
  if (!levels.includes(body.level)) return null;
  return {
    level: body.level,
    upload: body.level !== "viewer" && body.upload === true,
    publish: body.level !== "viewer" && body.publish === true,
  };
}
function summary(user, account, settings) {
  const a = account?.record;
  return {
    user,
    role: owner(user) || isAdmin(account) ? "admin" : "student",
    membership: a?.membership || "student",
    owner: owner(user),
    userLogin: hasUserLogin(user, a),
    access: permissions(user, account, settings),
    ...(settings && isAdmin(account) && { individual: permissions(user, account) }),
    position: a?.position || "officer",
    department: a?.department || "",
    disabled: !!a?.disabled,
    muted: !!a?.muted,
    verified: owner(user) || account.verified,
    title: a?.title || "",
    memberTitle: a?.memberTitle || "",
    profile: a?.profile || {},
  };
}
async function confirm(db, user, password) {
  if (!hasPassword(password)) return false;
  const a = await findAccount(db, user);
  if (owner(user) && !a.record.salt) return matches(managers[user], await digest(password));
  return a && matches(a.record.hash, await passwordHash(password, a.record.salt));
}
// Wrong current passwords count like wrong sign-ins.
async function confirmed(request, db, user, password) {
  const ok = !guessedTooOften(request, user) && await confirm(db, user, password);
  if (!ok) countGuess(request, user);
  return ok;
}
const fail = (error, status = 400) => reply({ error }, status);

async function removeAdmin(tx, actor, target, record) {
  await logActivity(tx, actor, "Removed admin access", target);
  delete record.adminPassword;
  delete record.adminManagement;
  Object.assign(record, {
    role: "student",
    level: "student",
    upload: false,
    publish: false,
    title: record.memberTitle || "",
    memberTitle: "",
  });
  await tx.delete([sessionKey(target, "admin"), resetKey(target, "admin"), "session:" + target]);
}

// Both switches are saved together. Board changes never modify portal permissions.
async function manageMember(tx, actor, target, account, access, body) {
  if (!account || !hasUserLogin(target, account.record)) return fail("denied", 403);
  const next = { ...account.record };
  const change = body.adminChange;
  if (change !== undefined && !access.admins) return fail("denied", 403);
  if (body.action === "member-access") {
    if (typeof body.board !== "boolean" || !["member", "board"].includes(next.membership))
      return fail("invalid");
    if (next.membership !== body.previous) return fail("stale", 409);
    next.membership = body.board ? "board" : "member";
    if (!(await assignMembership(tx, next, body))) return fail("invalid");
    if (seatChanged(account.record, next) && !access.publish) return fail("publish", 403);
    if (body.title !== undefined) {
      if (typeof body.title !== "string" || body.title.length > 60) return fail("invalid");
      next[isAdmin(account) ? "memberTitle" : "title"] = body.title.trim();
    }
  } else if (change !== "cancel") return fail("invalid");

  if (change === "grant") {
    if (isAdmin(account)) return fail("stale", 409);
    if (next.disabled || !account.verified) return fail("unverified");
    delete next.pendingAdmin;
    delete next.adminPassword;
    Object.assign(next, {
      role: "admin",
      level: "viewer",
      upload: false,
      publish: false,
      memberTitle: next.title || "",
      title: "",
    });
    await tx.delete(invalidate(target));
    await logActivity(tx, actor, "Added admin", target + " · viewer");
  } else if (change === "cancel") {
    if (!next.pendingAdmin || next.pendingAdmin !== body.pendingAdmin) return fail("stale", 409);
    delete next.pendingAdmin;
    await logActivity(tx, actor, "Canceled admin setup", target);
  } else if (change === "revoke") {
    if (!isAdmin(account)) return fail("stale", 409);
    await removeAdmin(tx, actor, target, next);
  } else if (change !== undefined) return fail("invalid");

  if (
    body.action === "member-access" &&
    (next.membership !== account.record.membership || body.title !== undefined ||
      next.department !== account.record.department || next.position !== account.record.position)
  )
    await logActivity(
      tx,
      actor,
      "Updated membership",
      target + " · " + next.membership + (body.title?.trim() ? " · " + body.title.trim() : ""),
    );
  await syncSeat(tx, actor, target, account.record, next);
  await tx.put(account.key, next);
  await queueSync(tx, "profile", target);
  return reply(true);
}

// Corrects details members can't change themselves. Only the fields that were sent change.
async function correctDetails(tx, actor, target, account, changes) {
  if (!account || !hasUserLogin(target, account.record)) return fail("denied", 403);
  const saved = account.record.profile || {};
  const keys = Object.keys(changes ?? {});
  if (!keys.length || keys.some((key) => !lockedFields.includes(key))) return fail("invalid");
  const profile = profileData({ ...saved, ...changes }, false);
  if (!profile || keys.some((key) => key !== "chinese" && !profile[key])) return fail("profile");
  if (account.record.forumSettings?.mode === "real" &&
      (!publicName(profile.english) || (profile.chinese && !publicName(profile.chinese))))
    return fail("realName");
  const record = { ...account.record, profile };
  await saveByline(tx, record);
  await tx.put(account.key, record);
  await queueSync(tx, "profile", target);
  // The log says which details changed, not what they were.
  await logActivity(tx, actor, "Corrected member details", target + " · " + keys.join(", "));
  return reply(true);
}

// A member deletes their own account, with everything it posted. Admins and board members hold positions others
// depend on, and a muted member could come back unmuted, so those ask UFCSA.
async function deleteOwn(request, db, credentials, body) {
  const { user, portal } = credentials;
  if (portal !== "student") return fail("denied", 403);
  if (!(await confirmed(request, db, user, body.current))) return fail("current", 403);
  return db.transaction(async (tx) => {
    if (!(await checkSession(tx, credentials, false))) return fail("denied", 403);
    const { key, record } = await findAccount(tx, user);
    if (owner(user) || record.role === "admin" || record.pendingAdmin || record.membership === "board" || record.muted) return fail("ask", 403);
    if (record.forumId) await queueSync(tx, "erase", { member: record.forumId, all: true });
    const leftovers = ["draft:", "avatar:", "banner:", "verify:", "request:", "check-in-code:", "check-in-registration:"].map((prefix) => prefix + user);
    await tx.delete([key, ...leftovers, ...(record.forumId ? ["byline:" + record.forumId] : []), ...(record.forumPhoto ? ["forum-photo:" + record.forumPhoto] : [])]);
    await tx.delete(invalidate(user));
    await queueSync(tx, "profile", user);
    await logActivity(tx, "member", "Deleted their own account");
    return reply(true);
  });
}

export async function accountRequest(request, db, credentials, path) {
  const user = credentials.user;
  if (path === "/api/management") {
    const access = await checkSession(db, credentials);
    if (!access?.students) return fail("denied", 403);
    if (request.method === "GET") return reply(await management(db));
    if (request.method !== "POST") return fail("method", 405);
    const body = await request.json().catch(() => null);
    if (!body || typeof body.action !== "string") return fail("invalid");
    if (body.action === "role" && !(await confirmed(request, db, user, body.current))) return fail("current", 403);
    return db.transaction(async tx => {
      const live = await checkSession(tx, credentials);
      if (!live?.students) return fail("denied", 403);
      const result = await changeManagement(tx, user, live, body);
      if (typeof result !== "string") return reply(result);
      return fail(result, result === "denied" ? 403 : result === "stale" ? 409 : 400);
    });
  }
  if (path === "/api/registration-requests") {
    if (!(await checkSession(db, credentials))?.admins) return fail("denied", 403);
    if (request.method !== "GET") return fail("method", 405);
    const prefix = "application:";
    const applications = await db.list({ prefix });
    return reply(
      [...applications].map(([key, { id, profile, submitted }]) => {
        const { english, chinese, degree, year, major } = profile;
        return { id, user: key.slice(prefix.length), submitted, english, chinese, degree, year, major };
      }),
    );
  }
  const privileged = path === "/api/accounts";
  const access = await checkSession(db, credentials, privileged);
  if (!access || (privileged && !access.students)) return fail("denied", 403);
  if (request.method === "GET") {
    if (privileged) {
      const rows = [];
      const settings = await management(db);
      if (access.admins) rows.push(summary("president", await findAccount(db, "president")));
      for (const prefix of ["account:", "member:"]) {
        const records = await db.list({ prefix });
        for (const [key, record] of records) {
          const email = key.slice(prefix.length);
          const row = summary(email, {
            key,
            record,
            verified: prefix === "account:" || record.verified === true,
          }, settings);

          row.profile = { ...row.profile };
          delete row.profile.bio;
          if (access.admins && record.pendingAdmin) {
            // A pending row exists only in the President's directory. No admin role or login yet.
            row.pendingAdmin = record.pendingAdmin;
            rows.push({ ...row, role: "admin", access: {}, title: "" });
          }
          if (row.role === "admin" && row.userLogin) {
            // Dual accounts also have a user profile. Expose membership separately from portal grants.
            rows.push({
              ...row,
              individual: undefined,
              role: "student",
              access: { level: "student" },
              title: record.memberTitle || "",
              membershipOnly: true,
            });
          }
          if (access.admins || row.role !== "admin") rows.push(row);
        }
      }
      return reply(rows);
    }
    const account = await findAccount(db, user);
    const me = summary(user, account);
    if (credentials.portal === "student") {
      const { forumSettings, forumId } = account.record;
      me.forumSettings = {
        mode: forumSettings?.mode || "web",
        webName: nameAllowed(forumSettings?.webName) ? forumSettings?.webName || "" : "",
        alias: forumId ? forumAlias(forumId) : "",
      };
    }
    const images = await db.get(["avatar:" + user, "banner:" + user]);
    return reply({
      ...me,
      role: credentials.portal,
      title: credentials.portal === "student" && me.role === "admin" ? me.memberTitle : me.title,
      access,
      avatar: images.get("avatar:" + user),
      banner: images.get("banner:" + user),
    });
  }
  if (request.method !== "POST") return fail("method", 405);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("invalid");
  if (path === "/api/me" && body.action === "delete-account") return deleteOwn(request, db, credentials, body);
  const target = normalize(body.email);
  let password;
  if (privileged || path === "/api/password") {
    const membershipEdit =
      privileged &&
      (["membership", "correct-details"].includes(body.action) ||
        (body.action === "member-access" && [undefined, "cancel"].includes(body.adminChange)) ||
        body.action === "cancel-setup");
    if (!membershipEdit && !(await confirmed(request, db, user, body.current))) return fail("current", 403);
    if (privileged && (!validEmail(target) || (target === user && !membershipEdit))) return fail("target");
    if (privileged && ["create", "change-password", "enroll"].includes(body.action) && !access.admins)
      return fail("denied", 403);
    if (!privileged || ["create", "change-password"].includes(body.action)) {
      if (!matchingPasswords(body.password, body.confirmation)) return fail("password");
      password = await newAccount(body.password);
    }
  }
  return db.transaction(async (tx) => {
    const live = await checkSession(tx, credentials, privileged);
    if (!live) return fail("denied", 403);
    const account = await findAccount(tx, privileged ? target : user);
    if (privileged) {
      if (!live.students) return fail("denied", 403);
      const admin = account && isAdmin(account);
      if (body.action === "approve" || body.action === "reject") {
        if (!live.admins || studentEmail(target)) return fail("denied", 403);
        const key = "application:" + target;
        const pending = await tx.get(key);
        if (!pending || pending.id !== body.id) return fail("stale", 409);
        const approve = body.action === "approve";
        if (approve) {
          if (account) return fail("duplicate", 409);
          await tx.put("member:" + target, {
            ...pending.account,
            profile: pending.profile,
            approvedExternal: true,
            verified: true,
            role: "student",
          });
          await queueSync(tx, "profile", target);
        }
        await tx.delete(key);
        await logActivity(
          tx,
          user,
          approve ? "Approved user registration" : "Rejected user registration",
          target,
        );
        return reply(true);
      }
      if (body.action === "member-access" || body.action === "cancel-setup")
        return manageMember(tx, user, target, account, live, body);
      if (body.action === "correct-details") return correctDetails(tx, user, target, account, body.profile);
      if (body.action === "membership") {
        if (!account || !hasUserLogin(target, account.record)) return fail("denied", 403);
        if (
          !["student", "member", "board"].includes(body.membership) ||
          typeof body.title !== "string" ||
          body.title.length > 60 ||
          Object.keys(body).some((key) => !["email", "action", "membership", "title", "position", "department"].includes(key))
        )
          return fail("invalid");
        // A dual account's organization title is separate from its portal title.
        const next = {
          ...account.record,
          membership: body.membership,
          [admin ? "memberTitle" : "title"]: body.title.trim(),
        };
        if (!(await assignMembership(tx, next, body))) return fail("invalid");
        if (seatChanged(account.record, next) && !live.publish) return fail("publish", 403);
        await syncSeat(tx, user, target, account.record, next);
        await tx.put(account.key, next);
        await queueSync(tx, "profile", target);
        await logActivity(
          tx,
          user,
          "Updated user",
          target + " · " + next.membership + (body.title.trim() ? " · " + body.title.trim() : ""),
        );
        return reply(true);
      }
      if (!live.admins && (admin || !["mute", "delete", "suspend", "restore"].includes(body.action)))
        return fail("denied", 403);
      if (body.action === "suspend" || body.action === "restore") {
        if (!account || admin) return fail("denied", 403);
        const disabled = body.action === "suspend";
        await tx.put(account.key, { ...account.record, disabled });
        if (disabled) await tx.delete(sessions(target));
        await queueSync(tx, "profile", target);
        await logActivity(tx, user, disabled ? "Suspended sign-in" : "Restored sign-in", target);
        return reply(true);
      }
      if (body.action === "revoke") {
        if (!admin || !hasUserLogin(target, account.record)) return fail("denied", 403);
        const next = { ...account.record };
        await removeAdmin(tx, user, target, next);
        await tx.put(account.key, next);
        await queueSync(tx, "profile", target);
        return reply(true);
      }
      if (body.action === "update" && !admin) return fail("denied", 403);
      if (body.action === "mute") {
        if (!account || isAdmin(account) || typeof body.muted !== "boolean") return fail("denied", 403);
        await logActivity(tx, user, body.muted ? "Muted" : "Unmuted", target);
        await queueSync(tx, "profile", target);
        const record = { ...account.record, muted: body.muted };
        await saveByline(tx, record);
        await tx.put(account.key, record);
        return reply(true);
      }
      if (body.action === "change-password") {
        if (!live.admins || !account || !isAdmin(account)) return fail("denied", 403);
        await logActivity(tx, user, "Changed admin password", target);
        await tx.put(account.key, replacePassword(account.record, password));
        await tx.delete(invalidate(target));
        return reply(true);
      }
      const grant = assignment(body);
      if (body.action !== "delete" && !grant) return fail("invalid");
      const title = typeof body.title === "string" ? body.title.trim() : "";
      if (title.length > 60) return fail("invalid");
      if (body.action === "create") {
        if (account) return fail("duplicate", 409);
        if (await tx.get("application:" + target)) return fail("pending", 409);
        if (body.role !== "admin") return fail("invalid");
        const name = typeof body.english === "string" && body.english.trim();
        if (!name || name.length > 80) return fail("invalid");
        await tx.put("account:" + target, {
          ...password,
          ...grant,
          verified: true,
          role: "admin",
          profile: { english: name },
          title,
        });
      } else {
        if (!account) return fail("missing", 404);
        if (body.action === "delete") {
          if (seatChanged(account.record, null) && !live.publish) return fail("publish", 403);
          await syncSeat(tx, user, target, account.record, null);
          if (account.record.forumId) {
            await tx.delete("byline:" + account.record.forumId);
            await queueSync(tx, "erase", { member: account.record.forumId });
          }
          if (account.record.forumPhoto) await tx.delete("forum-photo:" + account.record.forumPhoto);
          await tx.delete([account.key, "draft:" + target, "avatar:" + target, "banner:" + target]);
        } else if (body.action === "enroll") {
          if (admin) return fail("duplicate", 409);
          if (!account.verified || account.record.disabled) return fail("unverified");
          if (account.record.pendingAdmin !== body.pendingAdmin) return fail("stale", 409);
          const next = { ...account.record };
          delete next.pendingAdmin;
          delete next.adminPassword;
          await tx.put(account.key, {
            ...next,
            ...grant,
            role: "admin",
            memberTitle: account.record.title || "",
            title,
          });
        } else if (body.action === "update") {
          if (typeof body.disabled !== "boolean") return fail("invalid");
          if (body.role === "admin" && !account.verified) return fail("unverified");
          const record = {
            ...account.record,
            ...grant,
            role: body.role,
            title,
            disabled: body.disabled,
          };
          if (grant.level !== "manager" || !grant.upload || !grant.publish) delete record.adminManagement;
          await tx.put(account.key, record);
        } else return fail("invalid");
      }
      await queueSync(tx, "profile", target);
      if (body.action === "delete") await queueSync(tx, "draft", target);
      if (body.action === "delete") await logActivity(tx, user, "Deleted account", target);
      else
        await logActivity(
          tx,
          user,
          body.action === "update" ? "Changed admin access" : "Added admin",
          [
            target,
            grant.level,
            grant.upload && "upload",
            grant.publish && "publish",
            body.action === "update" && body.disabled && "suspended",
          ]
            .filter(Boolean)
            .join(" · "),
        );
      await tx.delete([...invalidate(target), "verify:" + target]);
    } else if (path === "/api/password") {
      if (!account) return fail("denied", 403);
      await tx.put(account.key, replacePassword(account.record, password));
      await tx.delete(invalidate(user));
    } else {
      if (!account) return fail("denied", 403);
      if (body.action === "forum-settings") {
        if (credentials.portal !== "student") return fail("denied", 403);
        const { mode, webName } = body;
        if (!["real", "web"].includes(mode) || typeof webName !== "string" || webName.length > 40 ||
            (webName.trim() && !publicName(webName))) return fail("forumName");
        const allowed = nameAllowed(webName);
        if (mode === "web" && !allowed) return fail("webName");
        const { profile = {}, muted } = account.record;
        if (mode === "real" && (!publicName(profile.english) || (profile.chinese && !publicName(profile.chinese))))
          return fail("realName");
        // A muted member can always turn off their real name.
        if (muted && (mode !== "web" || webName.trim())) return fail("muted", 403);
        const record = { ...account.record, forumId: account.record.forumId || crypto.randomUUID(),
          forumSettings: { mode, webName: allowed ? webName.trim() : "" } };
        await saveByline(tx, record);
        await tx.put(account.key, record);
        await queueSync(tx, "profile", user);
        return reply(true);
      }
      if (account.record.muted) return fail("muted", 403);
      const profile = profileData(body, credentials.portal === "student");
      if (!profile || !profile.english) return fail("profile");
      const saved = account.record.profile || {};
      if (credentials.portal === "student" && lockedFields.some((key) => saved[key] && saved[key] !== profile[key]))
        return fail("locked");
      if (account.record.forumSettings?.mode === "real" &&
          (!publicName(profile.english) || (profile.chinese && !publicName(profile.chinese))))
        return fail("realName");
      for (const field of ["avatar", "banner"]) {
        if (!(field in body)) continue;
        const value = body[field];
        if (value === "") await tx.delete(field + ":" + user);
        else if (
          typeof value === "string" &&
          value.length <= 110000 &&
          /^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(value)
        )
          await tx.put(field + ":" + user, value);
        else return fail("image");
      }
      await queueSync(tx, "profile", user);
      const record = { ...account.record, profile };
      await saveByline(tx, record);
      await tx.put(account.key, record);
    }
    return reply(true);
  });
}
