import { choices } from "./member-fields.js";
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const input = (label, name, value = "", attrs = "") =>
  `<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
const current = (t) =>
  input(
    t("Your current password", "您的当前密码"),
    "current",
    "",
    "required type=password autocomplete=current-password",
  );
const passwords = (t) =>
  input(
    t("New password (12–128 characters)", "新密码（12–128 位）"),
    "password",
    "",
    "required minlength=12 maxlength=128 type=password autocomplete=new-password",
  ) +
  input(
    t("Confirm password", "确认密码"),
    "confirmation",
    "",
    "required minlength=12 maxlength=128 type=password autocomplete=new-password",
  );
export function fields(t, p = {}, optional = false) {
  const select = (label, key) =>
    `<label>${label}<select name="${key}" ${optional ? "" : "required"}><option value="">${t("Select", "请选择")}</option>${choices[key].map((pair) => `<option value="${pair[0]}" ${pair[0] === p[key] ? "selected" : ""}>${t(...pair)}</option>`).join("")}</select></label>`;
  return `<div class="pair">${input(t("English name", "英文名"), "english", p.english, "required maxlength=80 autocomplete=name")}${input(t("Chinese name (optional)", "中文名（选填）"), "chinese", p.chinese, "maxlength=80")}${select(t("Degree / affiliation", "学位 / 身份"), "degree")}${select(t("Class year", "毕业年份"), "year")}${input(t("Major", "专业"), "major", p.major, "maxlength=120 " + (optional ? "" : "required"))}${select(t("Gender", "性别"), "gender")}</div>`;
}
export const adminPortal = /^\/(?:(?:en|zh)\/)?admin(?:\/|$)/.test(
  location.pathname,
);
export const sessionKey = adminPortal ? "ufcsa.admin" : "ufcsa.student";
export const auth = () => ({
  Authorization: "Bearer " + sessionStorage.getItem(sessionKey),
});
export async function api(route, payload) {
  const res = await fetch("/api/" + route, {
    headers: { ...auth(), "Content-Type": "application/json" },
    method: payload ? "POST" : "GET",
    body: JSON.stringify(payload),
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result?.error || "request");
  return result;
}
export async function logout() {
  try {
    await api("logout", {});
  } finally {
    sessionStorage.removeItem(sessionKey);
    location.replace(adminPortal ? "/admin" : "/account");
  }
}
export const avatar = (me) =>
  me?.avatar
    ? `<img class="portrait" alt="" src="${esc(me.avatar)}">`
    : `<span class="portrait">${esc((me?.profile.english || me?.user || "U")[0].toUpperCase())}</span>`;
const roles = {
  president: ["President", "会长"],
  manager: ["Web Manager", "网站主管"],
  editor: ["Web Editor", "网站编辑"],
  viewer: ["Viewer", "只读用户"],
  student: ["Student", "学生"],
};
const role = (row, t) => t(...roles[row.access.level]);
function accessFields(form, t, access, create = false) {
  const box = form.querySelector(".access-choice");
  const options = create
    ? ["viewer", "editor", "manager"]
    : ["student", "viewer", "editor", "manager"];
  box.innerHTML = `<label>${t("Access role", "权限角色")}<select name="level">${options.map((k) => `<option value="${k}">${t(...roles[k])}</option>`).join("")}</select></label>
 <p></p><div class="pair"><label><input type="checkbox" name="upload">${t("Upload site photos", "上传网站图片")}</label><label><input type="checkbox" name="publish">${t("Publish website changes", "发布网站变更")}</label></div>`;
  const { level, upload, publish } = form.elements;
  level.value = access.level;
  function update(initial) {
    const editable = ["manager", "editor"].includes(level.value);
    box.querySelector(".pair").hidden = !editable;
    upload.checked = editable && (initial ? access.upload : true);
    publish.checked = editable && (initial ? access.publish : true);
    box.querySelector("p").textContent = {
      manager: t(
        "Manage students and edit site drafts.",
        "管理学生账号并编辑网站草稿。",
      ),
      editor: t(
        "Edit site drafts without account access.",
        "编辑网站草稿，无账号管理权限。",
      ),
      viewer: t("View the website only.", "仅浏览网站。"),
      student: t(
        "Student sign-in only. No admin access.",
        "仅限学生登录，无管理权限。",
      ),
    }[level.value];
  }
  level.onchange = () => update(false);
  update(true);
}
function bind(form, t, fn) {
  form.onsubmit = async (e) => {
    e.preventDefault();
    const status = form.querySelector("output");
    const submit = e.submitter;
    if (submit) submit.disabled = true;
    status.textContent = t("Saving…", "保存中…");
    try {
      const ok = await fn(
        Object.fromEntries(new FormData(form)),
        submit?.value,
      );
      status.textContent = ok === false ? "" : t("Saved", "已保存");
    } catch (error) {
      const errors = {
        current: t("Check your current password.", "请检查当前密码。"),
        password: t(
          "Use 12–128 characters and match both passwords.",
          "请使用 12–128 位密码并确认两次输入一致。",
        ),
        duplicate: t(
          "Account already exists. Use the directory to change access.",
          "该账号已存在，请在账号列表中更改权限。",
        ),
        denied: t("Sign in again to continue.", "请重新登录。"),
        limit: t("Wait a minute before trying again.", "请稍等一分钟。"),
        image: t(
          "Choose a smaller JPG, PNG or WebP.",
          "请选择较小的 JPG、PNG 或 WebP 图片。",
        ),
        unverified: t("Verify this email before promoting.", "请先验证邮箱。"),
      };
      status.textContent =
        errors[error.message] ||
        t(
          "Could not save. Check the fields and try again.",
          "无法保存，请检查填写内容并重试。",
        );
    } finally {
      if (submit) submit.disabled = false;
    }
  };
}
async function compress(file, banner) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 10000000
  )
    throw Error("image");
  const img = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = banner ? 1080 : 360;
  canvas.height = banner ? 324 : 360;
  const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
  const w = img.width * scale,
    h = img.height * scale;
  canvas
    .getContext("2d")
    .drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  img.close();
  for (const q of [0.88, 0.74, 0.56, 0.38, 0.2]) {
    const jpeg = canvas.toDataURL("image/jpeg", q);
    if (jpeg.length <= 110000) return jpeg;
  }
  throw Error("image");
}
export function profile(root, me, t) {
  const p = me.profile;
  const photo = (name, label) =>
    `<label class="pick">${label}<input type=file data-image="${name}" accept="image/jpeg,image/png,image/webp"></label><button type=button data-remove="${name}">${t("Remove", "移除")}</button>`;
  root.innerHTML = `<section class="member wrap">
 <div class="member-top"><h2>${t("My profile", "我的资料")}</h2>${me.role === "admin" ? `<a href="/admin/dashboard">${t("Admin portal", "管理后台")} ↗</a>` : ""}<button id="exit">${t("Sign out", "退出")}</button></div>
 <form id="personal" class="sheet">
 <div class="cover"></div><div class="face"></div>
 <h3>${esc(p.english || me.user)} ${esc(p.chinese)}</h3>
 <div>${esc(me.user)} · ${role(me, t)} ${esc(me.title)}</div>
 <p>${esc(p.bio)}</p>
 <div class="picks">${photo("avatar", t("Upload photo", "更换头像"))}${photo("banner", t("Change banner", "更换背景"))}</div>
 ${fields(t, p, me.role === "admin")}
 <label>${t("About me", "个人简介")}<textarea name="bio" maxlength=600 rows=4>${esc(p.bio)}</textarea></label>
 <button class="btn">${t("Save profile", "保存资料")}</button> <output></output>
 </form>
 <details class="sheet"><summary>${t("Change password", "修改密码")}</summary><form id="password">${current(t) + passwords(t)}<button class="btn">${t("Update and sign out", "更新并退出")}</button> <output></output></form></details></section>`;
  root.querySelector("#exit").onclick = logout;
  const form = root.querySelector("#personal"),
    images = {};
  let pending = 0;
  function paint() {
    const copy = { ...me, ...images };
    form.querySelector(".face").innerHTML = avatar(copy);
    form.querySelector(".cover").innerHTML = copy.banner
      ? `<img alt="" src="${esc(copy.banner)}">`
      : "";
  }
  paint();
  for (const file of form.querySelectorAll("[data-image]")) {
    const key = file.dataset.image;
    file.onchange = async () => {
      if (!file.files.length) return;
      const output = form.querySelector("output");
      pending++;
      form.querySelector(".btn").disabled = true;
      try {
        images[key] = await compress(file.files[0], key === "banner");
        paint();
        output.textContent = t("Save to apply photos.", "保存后图片生效。");
      } catch {
        output.textContent = t(
          "Choose JPG, PNG or WebP under 10 MB.",
          "请选择小于 10 MB 的 JPG、PNG 或 WebP。",
        );
      } finally {
        pending--;
        form.querySelector(".btn").disabled = pending > 0;
      }
    };
    form.querySelector("[data-remove=" + key + "]").onclick = () => {
      images[key] = "";
      file.value = "";
      paint();
    };
  }
  bind(form, t, async (values) => {
    await api("me", { ...values, ...images });
    location.reload();
  });
  bind(root.querySelector("#password"), t, async (values) => {
    await api("password", values);
    sessionStorage.removeItem(sessionKey);
    location.replace(adminPortal ? "/admin" : "/account");
  });
}
export async function directory(root, me, t) {
  const access = me.access;
  const rows = access.students ? await api("accounts") : [];
  const heading = access.admins
    ? t("Accounts", "账号管理")
    : access.students
      ? t("Students", "学生管理")
      : t("Admin portal", "管理后台");
  const editor = access.edit
    ? `<a class="btn" href="/admin/editor">${t("Edit website", "编辑网站")} →</a>`
    : "";
  const title = (value) =>
    input(
      t("Organization title (optional)", "社团职务（选填）"),
      "title",
      value,
      "maxlength=60",
    );
  root.innerHTML = `<section class="member wide wrap"><div class="member-top"><h2>${heading}${access.students ? " · " + rows.length : ""}</h2>${editor}<button id="exit">${t("Sign out", "退出")}</button></div>
 <div class="sheet"><strong>${role(me, t)}</strong> · ${esc(me.user)}<p>${[access.admins && t("Admin management", "管理员管理"), access.students && t("Student management", "学生管理"), access.edit && t("Edit drafts", "编辑草稿"), access.upload && t("Upload photos", "上传图片"), access.publish && t("Publish", "发布")].filter(Boolean).join(" · ") || t("Read-only website access", "仅限浏览网站")}</p><a href="/${t("en", "zh")}" target="_blank" rel="noopener">${t("View website", "浏览网站")} ↗</a></div>
 ${
   access.admins
     ? `<details class="sheet"><summary>＋ ${t("Add administrator", "添加管理员")}</summary><form id="createAdmin"><div class="access-choice"></div>
 <div class="pair">${input(t("Admin email", "管理员邮箱"), "email", "", "type=email required maxlength=254")}${input(t("English name", "英文名"), "english", "", "required maxlength=80")}${title("")}</div>
 <p>${t("Confirm the address with the recipient first. Share the new password privately.", "请先核实对方邮箱，通过安全渠道传递新密码。")}</p>
 <div class="pair">${passwords(t)}</div>${current(t)}
 <button class="btn">${t("Create admin", "创建管理员")}</button> <output></output></form></details>`
     : ""
 }
 ${
   access.students
     ? `<input type=search aria-label="${t("Search accounts", "搜索账号")}" placeholder="${t("Search names, emails or titles", "搜索姓名、邮箱或职务")}">
 <div id="people"></div>`
     : ""
 }</section>`;
  root.querySelector("#exit").onclick = logout;
  if (!access.students) return;
  const list = root.querySelector("#people"),
    search = root.querySelector("[type=search]");
  async function save(data) {
    const level = data.level || "student";
    await api("accounts", {
      ...data,
      level,
      role: level === "student" ? "student" : "admin",
      upload: !!data.upload,
      publish: !!data.publish,
    });
    await directory(root, me, t);
  }
  if (access.admins) {
    const create = root.querySelector("#createAdmin");
    accessFields(create, t, { level: "viewer" }, true);
    bind(create, t, (v) => save({ ...v, action: "create" }));
  }
  function filter() {
    list.replaceChildren();
    for (const row of rows) {
      const p = row.profile;
      if (
        ![row.user, row.role, role(row, t), row.title, p.english, p.chinese]
          .join(" ")
          .toLowerCase()
          .includes(search.value.toLowerCase().trim())
      )
        continue;
      const el = document.createElement("details");
      el.className = "sheet";
      el.innerHTML = `<summary>${esc(p.english || row.user)} · ${role(row, t)} ${esc(row.title)} ${row.disabled ? t("Suspended", "已停用") : ""}<small>${esc(row.user)}</small></summary><p>${[p.chinese, p.degree, p.year, p.major].filter(Boolean).map(esc).join(" · ")}</p>`;
      if (!row.owner && row.user !== me.user) {
        const f = document.createElement("form");
        f.innerHTML = `<div class="access-choice"></div>${title(row.title)}
 <label><input type=checkbox name="disabled" ${row.disabled ? "checked" : ""}>${t("Suspend account", "停用账号")}</label>${current(t)}
 <button class="btn" value="update">${t("Save access", "保存权限")}</button> <button value="delete">${t("Delete account", "删除账号")}</button> <output></output>`;
        if (access.admins) accessFields(f, t, row.access);
        bind(f, t, async (v, action = "update") => {
          if (
            action === "delete" &&
            !confirm(t("Permanently delete ", "确定永久删除 ") + row.user + "?")
          )
            return false;
          await save({ ...v, action, email: row.user, disabled: !!v.disabled });
        });
        el.append(f);
      } else
        el.append(
          t(
            "Protected account. Edit your own details under My profile.",
            "受保护的账号。请在我的资料中修改个人信息。",
          ),
        );
      list.append(el);
    }
    if (!list.childElementCount)
      list.textContent = t("No matching accounts.", "找不到匹配的账号。");
  }
  search.oninput = filter;
  filter();
}
