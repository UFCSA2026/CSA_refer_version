import { logActivity } from "./editor-activity.js";
import { queueSync } from "./editor-sync.js";

const permissions = ["edit", "upload", "publish"];
export const defaultLimits = { edit: true, upload: true, publish: true };
export async function management(db) {
  return await db.get("management") ?? {
    revision: 0, departments: [], roles: { manager: { ...defaultLimits }, editor: { ...defaultLimits } },
  };
}

// Called inside a transaction after rechecking the administrator's live access.
export async function changeManagement(tx, actor, access, body) {
  const settings = await management(tx);
  if (body.revision !== settings.revision) return "stale";
  const { departments, roles } = settings;
  let detail;
  if (body.action === "role") {
    const { level, limits } = body;
    if (typeof level !== "string" || !Object.hasOwn(roles, level)) return "denied";
    if (access.level !== "president" && level !== "editor") return "denied";
    if (!limits || Object.keys(limits).length !== permissions.length ||
        !permissions.every(key => typeof limits[key] === "boolean") ||
        (!limits.edit && (limits.publish || limits.upload))) return "invalid";
    // A manager cannot enable permissions they do not personally have.
    if (permissions.some(key => limits[key] && !roles[level][key] && !access[key])) return "denied";
    roles[level] = limits;
    detail = [level, ...permissions.map(key => key + (limits[key] ? " on" : " off"))].join(" · ");
  } else {
    const { action, id } = body;
    const item = departments.find(entry => entry.id === id);
    if (action === "remove") {
      if (!item) return "stale";
      for (const prefix of ["member:", "account:"]) {
        for (const account of (await tx.list({ prefix })).values())
          if (account.department === id) return "assigned";
      }
      departments.splice(departments.indexOf(item), 1);
      detail = "Removed · " + item.name;
    } else {
      const name = typeof body.name === "string" && body.name.trim();
      if (!name || name.length > 60) return "invalid";
      if (departments.some(d => d !== item && d.name.toLowerCase() === name.toLowerCase())) return "duplicate";
      if (action === "rename" && item) {
        detail = item.name + " → " + name;
        item.name = name;
      } else if (action === "add" && id === undefined && departments.length < 64) {
        departments.push({ id: crypto.randomUUID(), name });
        detail = "Created · " + name;
      } else return "invalid";
    }
  }
  settings.revision++;
  await tx.put("management", settings);
  await logActivity(tx, actor, body.action === "role" ? "Changed role permissions" : "Updated departments", detail);
  await queueSync(tx, "management", settings);
  return settings;
}

// Department IDs stay stable across renames. Old accounts have no assignment.
export async function assignBoard(tx, record, body) {
  if (record.membership !== "board") {
    delete record.position;
    delete record.department;
    return true;
  }
  const position = body.position ?? record.position ?? "officer";
  const department = body.department ?? record.department ?? "";
  if (!["executive", "lead", "officer"].includes(position)) return false;
  if (department !== "" && !(await management(tx)).departments.some(d => d.id === department)) return false;
  if (position === "lead" && !department) return false;
  record.position = position;
  record.department = department;
  return true;
}
