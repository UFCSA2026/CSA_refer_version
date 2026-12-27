import { logActivity } from "./editor-activity.js";
import { queueSync } from "./editor-sync.js";
import { boardPositions, leadDepartments } from "./public/organization-page.js";

const permissions = ["edit", "upload", "publish"];
const departmentDefaults = [
  [
    { id: "ufcsa-technology", name: "Technology", nameZh: "技术部" },
    { id: "ufcsa-external-relations", name: "External Relations", nameZh: "外联部" },
    { id: "ufcsa-events", name: "Events", nameZh: "活动部" },
    { id: "ufcsa-publicity", name: "Publicity", nameZh: "宣传部" },
  ],
  [{ id: "ufcsa-the-boss", name: "The Boss", nameZh: "老大" }],
];
const departmentNames = ({ name, nameZh }) =>
  [name, nameZh].filter(Boolean).map(value => value.trim().toLowerCase());

export const defaultLimits = { edit: true, upload: true, publish: true };
export async function management(db) {
  const settings = await db.get("management") ?? {
    revision: 0, departments: [], roles: { manager: { ...defaultLimits }, editor: { ...defaultLimits } },
  };
  const addedDefaults = departmentDefaults.slice(settings.departmentDefaultsVersion ?? 0).flat();
  if (!addedDefaults.length) return settings;

  const departments = settings.departments.map(item => ({ ...item }));
  for (const preset of addedDefaults) {
    const names = departmentNames(preset);
    const existing = departments.find(item => departmentNames(item).some(name => names.includes(name)));
    if (existing) {
      if (!existing.nameZh) {
        if (existing.name === preset.nameZh) existing.name = preset.name;
        existing.nameZh = preset.nameZh;
      }
    } else departments.push({ ...preset });
  }
  // Stable IDs expose the defaults immediately. The next settings write saves
  // this version so a later rename or removal does not reintroduce a preset.
  return { ...settings, departments, departmentDefaultsVersion: departmentDefaults.length };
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
      const nameZh = body.nameZh === undefined ? item?.nameZh || "" :
        typeof body.nameZh === "string" && body.nameZh.trim();
      if (!name || name.length > 60 || nameZh === false || nameZh.length > 60) return "invalid";
      const names = departmentNames({ name, nameZh });
      if (departments.some(d => d !== item && departmentNames(d).some(label => names.includes(label)))) return "duplicate";
      if (action === "rename" && item) {
        detail = [item.name, item.nameZh].filter(Boolean).join(" / ") + " → " +
          [name, nameZh].filter(Boolean).join(" / ");
        item.name = name;
        item.nameZh = nameZh;
      } else if (action === "add" && id === undefined && departments.length < 64) {
        departments.push({ id: crypto.randomUUID(), name, nameZh });
        detail = "Created · " + [name, nameZh].filter(Boolean).join(" / ");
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
export async function assignMembership(tx, record, body) {
  if (record.membership === "student") {
    delete record.position;
    delete record.department;
    return true;
  }
  const { departments } = await management(tx);
  const exists = id => departments.some(d => d.id === id);
  // A department lead joins that department unless another one was chosen.
  const own = leadDepartments[body.position];
  const department = body.department ?? (exists(own) ? own : record.department) ?? "";
  if (department !== "" && !exists(department)) return false;
  if (record.membership === "board") {
    const position = body.position ?? record.position ?? "officer";
    // "executive" and "lead" come from accounts saved before the named positions.
    if (!(Object.hasOwn(boardPositions, position) || ["executive", "lead", "officer"].includes(position)) || (position === "lead" && !department)) return false;
    record.position = position;
  } else delete record.position;
  record.department = department;
  return true;
}
