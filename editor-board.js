import { reply, checkSession } from "./editor-auth.js";
import { logActivity } from "./editor-activity.js";
import { commitSite } from "./editor-backups.js";
import { assignMembership } from "./editor-management.js";
import { publishImages } from "./editor-media.js";
import { queueSync } from "./editor-sync.js";
import { bundledPhotos, mediaId } from "./public/layout.js";
import { aboutPageFor, boardPositions, boardSeat, namesPerson, personName, seatOnBoard } from "./public/organization-page.js";
import model from "./public/content.json";

// The dashboard's UFCSA Board and the About page show the same eight positions. An account
// keeps its position, and the About page keeps the name and photo shown for it.
const empty = { name: "", image: "" };
const seatOf = (record) =>
  record?.membership === "board" && Object.hasOwn(boardPositions, record.position ?? "") ? record.position : "";
const liveSite = async (tx) => (await tx.get("site")) ?? { version: 0, data: model };

export const seatChanged = (before, after) => seatOf(before) !== seatOf(after);

async function holders(tx, position, except) {
  const found = [];
  for (const prefix of ["account:", "member:"])
    for (const [key, record] of await tx.list({ prefix }))
      if (key.slice(prefix.length) !== except && seatOf(record) === position) found.push([key, record, key.slice(prefix.length)]);
  return found;
}

// Publishes the seats and copies them into drafts of the current version, so publishing
// a draft later doesn't bring an earlier board back. False when a photo is unavailable.
async function publishSeats(tx, actor, seats) {
  const previous = await liveSite(tx);
  const data = structuredClone(previous.data);
  for (const [position, seat] of seats) {
    // A photo already on the page needs no check. A new one is published with the site.
    if (seat.image && seat.image !== boardSeat(aboutPageFor(data), position)?.image && !(await publishImages(tx, { image: seat.image }, actor))) return false;
    seatOnBoard(data, position, seat);
  }
  if (JSON.stringify(data) === JSON.stringify(previous.data)) return true;
  const site = await commitSite(tx, previous, data, actor, ["board"]);
  for (const [key, draft] of await tx.list({ prefix: "draft:" })) {
    if (draft.version !== previous.version) continue;
    for (const [position, seat] of seats) seatOnBoard(draft.data, position, seat);
    // A new revision asks an editor that is still open to reload before saving.
    await tx.put(key, { ...draft, version: site.version, revision: crypto.randomUUID() });
    await queueSync(tx, "draft", key.slice("draft:".length));
  }
  return true;
}

// One person holds each position. Whoever had it stays on the board without one.
async function vacate(tx, position, except) {
  for (const [key, record, user] of await holders(tx, position, except)) {
    await tx.put(key, { ...record, position: "officer" });
    await queueSync(tx, "profile", user);
  }
}

// After a membership change or an account deletion. The caller checks the publish permission first.
export async function syncSeat(tx, actor, user, before, after) {
  const from = seatOf(before), to = seatOf(after);
  if (from === to) return;
  const about = aboutPageFor((await liveSite(tx)).data);
  const seats = new Map();
  if (from) seats.set(from, empty);
  if (to) {
    const current = boardSeat(about, to), last = from && boardSeat(about, from);
    // Keep the name and photo already shown for this person.
    const shown = last || (namesPerson(current?.name, after.profile) ? current : null);
    seats.set(to, { name: shown?.name || personName(after.profile) || user.split("@")[0], image: shown?.image || "", alt: shown?.alt });
    await vacate(tx, to, user);
  }
  if (!(await publishSeats(tx, actor, seats))) throw new Error("A published photo is unavailable");
}

// POST /api/board { position, user, name, image }: user is empty for someone without an
// account, and an empty name leaves the position open.
export async function boardRequest(request, db, credentials) {
  const fail = (error, status = 400) => reply({ error }, status);
  if (request.method !== "POST") return fail("method", 405);
  const body = await request.json().catch(() => null);
  return db.transaction(async (tx) => {
    const access = await checkSession(tx, credentials);
    if (!access?.students) return fail("denied", 403);
    if (!access.publish) return fail("publish", 403);
    const { position, user, name, image } = body ?? {};
    if (![position, user, name, image].every((value) => typeof value === "string") || !Object.hasOwn(boardPositions, position) ||
        name.length > 100 || (user && !name.trim()) || (image && !name.trim())) return fail("invalid");
    const about = aboutPageFor((await liveSite(tx)).data);
    const current = boardSeat(about, position);
    if (image && image !== current?.image && !mediaId(image) && !bundledPhotos.includes(image)) return fail("image");
    const seats = new Map([[position, { name: name.trim(), image }]]);
    let account;
    if (user) {
      for (const key of ["account:" + user, "member:" + user]) {
        const record = await tx.get(key);
        if (record) { account = { key, record }; break; }
      }
      if (!account || !["member", "board"].includes(account.record.membership)) return fail("person");
      const last = seatOf(account.record);
      if (last && last !== position) seats.set(last, empty);
    }
    const next = account && { ...account.record, membership: "board" };
    if (next && seatOf(account.record) !== position && !(await assignMembership(tx, next, { position }))) return fail("invalid");
    if (!(await publishSeats(tx, credentials.user, seats))) return fail("image");
    await vacate(tx, position, user);
    if (account) {
      await tx.put(account.key, next);
      await queueSync(tx, "profile", user);
    }
    await logActivity(tx, credentials.user, "Updated board", boardPositions[position][0] + " · " + (name.trim() || "Open"));
    return reply(true);
  });
}
