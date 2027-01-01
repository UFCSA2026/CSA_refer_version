import { choices, majorKey, memberFits, forumByline, lockedFields, publicName } from "./member-fields.js";
import { reviewImage } from "./photo-upload.js";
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
    t("New password (12 or more characters, with a letter and a number)", "新密码（至少 12 位，须含字母和数字）"),
    "password",
    "",
    "required minlength=12 maxlength=128 type=password autocomplete=new-password pattern='(?=.*[0-9])(?=.*\\p{L}).*'",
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
const lockedNames = { english: ["English name", "英文名"], chinese: ["Chinese name", "中文名"], degree: ["Degree / affiliation", "学位 / 身份"], year: ["Class year", "毕业年份"], gender: ["Gender", "性别"] };
// A member's own form. Details that are already saved can only be read.
export function memberFields(t, p = {}) {
  const box = document.createElement("div");
  box.innerHTML = fields(t, p);
  for (const key of lockedFields) if (p[key]) {
    const shown = choices[key]?.find(([value]) => value === p[key]);
    box.querySelector(`[name="${key}"]`).closest("label").outerHTML = `<label>${t(...lockedNames[key])}<input value="${esc(shown ? t(...shown) : p[key])}" readonly class="is-locked"></label>`;
  }
  if (!p.english) box.querySelector('[name="english"]').closest("label").outerHTML =
    input(t("First name", "名（英文 / 拼音）"), "first", "", "required maxlength=39 autocomplete=given-name") +
    input(t("Last name", "姓（英文 / 拼音）"), "last", "", "required maxlength=40 autocomplete=family-name");
  return box.innerHTML;
}
// For an administrator correcting a member's saved details.
function correctionFields(t, p = {}) {
  const box = document.createElement("div");
  box.innerHTML = fields(t, p, true);
  box.querySelector('[name="major"]').closest("label").remove();
  // Only the Chinese name can be cleared.
  for (const key of lockedFields)
    box.querySelector(`[name="${key}"]`).toggleAttribute("required", key !== "chinese" && !!p[key]);
  return box.innerHTML;
}
// The profile to save: what was typed, with the saved details that can't change.
export function memberValues({ first, last, ...values }, p = {}) {
  if (first !== undefined) values.english = `${first.trim()} ${last.trim()}`;
  for (const key of lockedFields) if (p[key]) values[key] = p[key];
  return values;
}
export const lockWarning = (t) => `<p class="lock-warning"><strong>${t("Please enter this carefully.", "请仔细填写。")}</strong> ${t("Your name, gender, class year and degree can’t be changed later.", "姓名、性别、毕业年份和学位保存后无法修改。")}</p>`;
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
  if (!res.ok) throw Object.assign(new Error(result?.error || "request"), { result });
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
// The round picture beside a forum name: made from the name.
const faceColours = ["#0c3980", "#a8430f", "#0b6b57", "#7a3b93", "#9c2f4a", "#2d6a9f", "#6b5a12", "#3f4f9e"];
export function forumFace(name) {
  const face = document.createElement("span"), sum = [...name].reduce((total, letter) => (total * 31 + letter.codePointAt(0)) >>> 0, 7);
  face.className = "forum-face";
  face.setAttribute("aria-hidden", "true");
  face.style.background = faceColours[sum % faceColours.length];
  // A nickname the site gave gets our mascot. Any other name gets its first letter.
  const mascot = /^(Anonymous Gator|匿名鳄鱼|Gator [0-9A-F]{8}$)/.test(name);
  face.classList.toggle("is-gator", mascot);
  face.append(mascot ? Object.assign(document.createElement("img"), { alt: "", src: "/ask-gator.webp" }) : [...name.trim()][0]?.toUpperCase() || "U");
  return face;
}
const roles = {
  president: ["President", "会长"],
  manager: ["Web Manager", "网站主管"],
  editor: ["Web Editor", "网站编辑"],
  viewer: ["Viewer", "只读用户"],
};
const groups = {
  student: ["Students", "学生"],
  board: ["UFCSA Board", "UFCSA 理事会"],
  member: ["UFCSA Member", "UFCSA 会员"],
};
const role = (row, t) =>
  row.role === "admin" && row.pendingAdmin
    ? t("Admin setup", "管理员设置")
    : row.role === "student"
      ? t(...(groups[row.membership] || groups.student))
      : t(...roles[row.access.level]);
function accessFields(form, t, access, limits) {
  const box = form.querySelector(".access-choice");
  const options = ["viewer", "editor", "manager"];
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
        "Manage users and edit site drafts.",
        "管理用户账号并编辑网站草稿。",
      ),
      editor: t(
        "Edit site drafts without account access.",
        "编辑网站草稿，无账号管理权限。",
      ),
      viewer: t("View the website only.", "仅浏览网站。"),
    }[level.value];
    if (editable) {
      const cap = limits[level.value];
      const blocked = [!cap.edit && t("editing","编辑"), !cap.upload && t("uploads","上传"),
        !cap.publish && t("publishing","发布")].filter(Boolean);
      if (blocked.length) box.querySelector("p").textContent = t("Role permissions currently block ", "角色权限已禁用") + blocked.join(" · ");
      for (const control of [upload, publish]) {
        control.disabled = !cap[control.name];
        if (!initial && control.disabled) control.checked = false;
      }
    }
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
        locked: t("Your name, gender, class year and degree can’t be changed. If UFCSA just corrected them, reload the page.", "姓名、性别、毕业年份和学位无法修改。如学联刚刚更正过，请刷新页面。"),
        profile: t("Fill in every detail that isn’t optional.", "请填写所有必填资料。"),
        muted: t(
          "Your profile is read-only while muted.",
          "禁言期间个人资料为只读。",
        ),
        forumName: t("Enter a web name without an email address, or leave it blank.", "请填写不含邮箱地址的网名，或留空。"),
        webName: t("This web name can’t be used. Choose one without offensive words or a famous person’s name.", "这个网名无法使用。请勿使用不当用语或知名人物的姓名。"),
        realName: t("Check your saved English and Chinese names. Email addresses can’t be used as names.", "请检查已保存的中英文姓名。不能使用邮箱地址作为姓名。"),
        current: t("Check your current password.", "请检查当前密码。"),
        password: t(
          "Use at least 12 characters with a letter and a number, and match both passwords.",
          "密码至少 12 位，须含字母和数字，且两次输入一致。",
        ),
        duplicate: t(
          "Account already exists. Use the directory to change access.",
          "该账号已存在，请在账号列表中更改权限。",
        ),
        stale: t(
          "This request has changed. Refresh the list.",
          "申请已变更，请刷新列表。",
        ),
        pending: t(
          "Review the pending user request first.",
          "请先处理此用户的注册申请。",
        ),
        missing: t(
          "No user found for that address.",
          "未找到此邮箱对应的用户。",
        ),
        denied: t("Sign in again to continue.", "请重新登录。"),
        publish: t("This changes the About page, which needs permission to publish the website.", "此操作会更改“关于我们”页面，需要网站发布权限。"),
        ask: t("Board members, admins and muted members can’t delete their account here. Email UFCSA and we’ll help.", "理事会成员、管理员和被禁言的用户无法在此删除账号，请发邮件联系学联处理。"),
        limit: t("Wait a minute before trying again.", "请稍等一分钟。"),
        image: t(
          "Choose a smaller JPG, PNG or WebP.",
          "请选择较小的 JPG、PNG 或 WebP 图片。",
        ),
        unverified: t(
          "Choose a verified, active user.",
          "请选择已验证且未停用的用户。",
        ),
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
async function compress(file, banner, t) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 10000000
  )
    throw Error("image");
  if (adminPortal) file = await reviewImage(file, { aspect: banner ? 1080 / 324 : 1, t });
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
function forumSettings(form, me, t) {
  const settings = me.forumSettings || { mode: "web", webName: "" };
  const fallback = settings.alias || "Gator …";
  form.innerHTML = `<h3>${t("Student Hub name", "学生中心显示名称")}</h3>
    <p>${t("Your name and class appear when you post on a board, add a restaurant, win a raffle or make the game ranking. The Anonymous Forum only shows your class, such as “27 undergrad”. Your email stays private.", "发布搭子、拼车和市集信息、推荐餐厅、中奖或登上游戏排行榜时，会显示你选择的名字和年级。匿名论坛只显示年级，例如“27 本”。邮箱不会公开。")}</p>
    <fieldset><legend>${t("Display name", "显示名称")}</legend>
      <div class="name-modes">
        <label><input type="radio" name="mode" value="web">${t("Web name", "网名")}</label>
        <label><input type="radio" name="mode" value="real" ${me.muted ? "disabled" : ""}>${t("Real name", "真实姓名")}</label>
      </div>
    </fieldset>
    <div class="web-choice">
      ${input(t("Web name", "网名"), "webName", settings.webName, 'maxlength="40" autocomplete="off"')}
      <small>${t("Leave blank to use your assigned Gator nickname.", "留空将使用系统分配的 Gator 昵称。")} ${t("Offensive words and famous people’s names aren’t allowed.", "请勿使用不当用语或知名人物的姓名。")}</small>
    </div>
    <p class="real-choice">${t("Your saved English name appears in English. The Chinese site uses your Chinese name if available.", "英文版显示已保存的英文名。中文版优先显示中文名，如未填写则显示英文名。")}</p>
    <div class="name-preview" aria-live="polite">
      <small>${t("Public preview", "公开预览")}</small>
      <div lang="en"><span>EN</span><b dir="auto"></b><span class="class-tag"></span></div>
      <div lang="zh-Hans"><span>中文</span><b dir="auto"></b><span class="class-tag"></span></div>
    </div>
    <small>${t("Class comes from your saved degree and class year above.", "年级来自上方已保存的学位和毕业年份。")}</small>
    <button class="btn">${t("Save name", "保存名称")}</button><output></output>`;
  const { mode, webName } = form.elements;
  mode.value = settings.mode;
  const preview = () => {
    const real = mode.value === "real";
    form.querySelector(".web-choice").hidden = real;
    form.querySelector(".real-choice").hidden = !real;
    webName.setCustomValidity(!real && webName.value.trim() && !publicName(webName.value)
      ? t("Choose a name without an email address.", "网名不能包含电子邮箱。") : "");
    const lines = forumByline(me.profile, { mode: mode.value, webName: webName.value }, fallback);
    form.querySelectorAll(".name-preview div").forEach((line, index) => {
      line.querySelector("b").textContent = lines[index].author;
      line.querySelector(".class-tag").textContent = lines[index].classLabel;
    });
  };
  if (me.muted) {
    // Always allow opting out of a public name, even while posting is blocked.
    form.querySelector("fieldset").hidden = true;
    form.querySelector(".btn").textContent = t("Use assigned Gator nickname", "改用系统分配的 Gator 昵称");
    webName.readOnly = true;
  }
  form.oninput = preview;
  preview();
  bind(form, t, async (values) => {
    const next = me.muted ? { mode: "web", webName: "" } : values;
    if (next.mode === "real") next.webName = settings.webName;
    await api("me", { action: "forum-settings", ...next });
    location.reload();
  });
  if (location.hash === "#forum-settings") form.scrollIntoView();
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
 ${me.role === "admin" ? fields(t, p, true) : memberFields(t, p) + `<p>${t("Your name, gender, class year and degree can’t be changed. If something is wrong, contact UFCSA.", "姓名、性别、毕业年份和学位无法修改。如有错误，请联系学联。")}</p>`}
 <label>${t("About me", "个人简介")}<textarea name="bio" maxlength=600 rows=4>${esc(p.bio)}</textarea></label>
 <button class="btn">${t("Save profile", "保存资料")}</button> <output></output>
 </form>
 ${me.role === "student" ? '<form id="forum-settings" class="sheet"></form>' : ""}
 <details class="sheet" id="security"><summary>${t("Change password", "修改密码")}</summary><form id="password">${current(t) + passwords(t)}<button class="btn">${t("Update and sign out", "更新并退出")}</button> <output></output></form></details>
 ${me.role === "student" ? `<details class="sheet" id="your-data"><summary>${t("Your data and privacy", "你的数据与隐私")}</summary>
 <ul><li>${t("Your email, real name and profile can only be seen by the UFCSA managers who look after accounts. The Student Hub shows the name you chose above.", "你的邮箱、真实姓名和资料只有负责管理账号的学联成员能看到。学生中心显示的是你在上面选择的名字。")}</li>
 <li>${t("Forum posts show your class, such as “27 undergrad”, but not your name. Only those managers can look up the Student Hub name behind a post, to deal with abuse.", "论坛帖子会显示你的年级（如“27 本”），但不显示名字。只有账号管理员在处理违规内容时，才能查看发帖人在学生中心的名字。")}</li>
 <li>${t("Contact details in buddy, carpool and market posts are encrypted, shown only to the two sides, and deleted after the post ends.", "找搭子、拼车和跳蚤市场里的联系方式会加密保存，只有双方可见，并在帖子到期后删除。")}</li></ul>
 <form id="delete-account"><h3>${t("Delete my account", "删除我的账号")}</h3><p>${t("This erases your profile and everything you posted in the Student Hub and forum, including the replies under your posts. It can’t be undone.", "这会删除你的个人资料，以及你在学生中心和论坛发布的全部内容，包括你帖子下的回复，且无法恢复。")}</p>${current(t)}<button class="btn">${t("Delete my account", "删除我的账号")}</button> <output></output></form></details>` : ""}</section>`;
  root.querySelector("#exit").onclick = logout;
  if (me.role === "student") forumSettings(root.querySelector("#forum-settings"), me, t);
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
  if (me.muted) {
    form.querySelector(".picks").remove();
    form.querySelector(".btn").remove();
    form
      .querySelectorAll("input,select,textarea")
      .forEach((field) => (field.disabled = true));
    form.querySelector("output").textContent = t(
      "Muted · You can read the forum and change your password. Posting and profile editing are disabled.",
      "已禁言 · 无法发帖、回复或编辑个人资料，仍可浏览匿名论坛和修改密码。",
    );
    form.onsubmit = (e) => e.preventDefault();
  }
  for (const file of form.querySelectorAll("[data-image]")) {
    const key = file.dataset.image;
    file.onchange = async () => {
      if (!file.files.length) return;
      const output = form.querySelector("output");
      pending++;
      form.querySelector(".btn").disabled = true;
      try {
        images[key] = await compress(file.files[0], key === "banner", t);
        paint();
        output.textContent = t("Save to apply photos.", "保存后图片生效。");
      } catch (error) {
        output.textContent = error.name === "AbortError" ? "" : t(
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
  if (!me.muted)
    bind(form, t, async (values) => {
      await api("me", { ...(me.role === "admin" ? values : memberValues(values, p)), ...images });
      location.reload();
    });
  const leave = root.querySelector("#delete-account");
  if (leave) bind(leave, t, async (values) => {
    if (!confirm(t("Delete your account and everything you posted? This can’t be undone.", "确定删除账号和你发布的全部内容？此操作无法恢复。"))) return false;
    await api("me", { action: "delete-account", ...values });
    sessionStorage.removeItem(sessionKey);
    location.replace("/account");
  });
  bind(root.querySelector("#password"), t, async (values) => {
    await api("password", values);
    sessionStorage.removeItem(sessionKey);
    location.replace(adminPortal ? "/admin" : "/account");
  });
}
export async function directory(root, me, t, mediaType) {
  const { access } = me;
  const accounts = [
    {
      key: "student",
      name: t("All users", "所有用户"),
      allowed: access.students,
    },
    {
      key: "admin",
      name: t("Admin accounts", "管理员账号"),
      allowed: access.admins,
    },
  ];
  const memberships = ["member", "board"].map((key) => ({
    key,
    name: t(...groups[key]),
    allowed: access.students,
  }));
  const requests = { key: "requests", name: t("Signup requests", "注册申请"), allowed: access.admins };
  const sections = [...accounts, ...memberships, requests].filter((s) => s.allowed);
  let [rows, settings, structure] = access.students
    ? await Promise.all([api("accounts"), api("management"), import("./admin-structure.js")])
    : [[], null, null];
  // The media library adds its folder path after a slash (#library/events/…).
  const requested = location.hash.slice(1).split("/")[0] || mediaType;
  let active = sections.find((s) => s.key === requested) || sections[0];
  const denied = (allowed) =>
    allowed ? "" : `disabled title="${t("Access denied", "无访问权限")}"`;
  const website = `<a href="/${t("en", "zh")}" target="_blank" rel="noopener">${t("View website", "浏览网站")} →</a>`;
  const menuItem = ({ key, name, allowed }) =>
    allowed ? `<button type="button" data-section="${key}" aria-pressed="false">${name}</button>` : "";
  const tool = (key, name, allowed) =>
    allowed ? `<button type="button" data-tool="${key}" aria-pressed="false">${name}</button>` : "";
  const areas = [
    { key: "people", name: t("People", "人员"), items: [
      menuItem(accounts[0]), ...memberships.map(menuItem),
      tool("departments", t("Departments", "部门"), access.students), menuItem(requests),
    ] },
    { key: "access", name: t("Website access", "网站权限"), items: [
      menuItem(accounts[1]), tool("roles", t("Role permissions", "角色权限"), access.students),
    ] },
    { key: "events", name: t("Events", "活动"), items: [
      tool("events", t("All events", "所有活动"), access.edit),
    ] },
    { key: "partners", name: t("Partners", "合作伙伴"), items: [
      tool("partners", t("All partners", "所有合作伙伴"), access.edit),
    ] },
    { key: "posts", name: t("Posts", "文章"), items: [
      tool("posts", t("All posts", "所有文章"), access.edit),
    ] },
    { key: "questions", name: t("Questions", "新生提问"), items: [
      tool("questions", t("All questions", "所有提问"), access.edit),
    ] },
    { key: "chatbot", name: t("Chatbot", "聊天机器人"), items: [
      tool("chatbot", t("Chatbot data", "知识库"), access.students),
    ] },
    { key: "hub", name: t("Student Hub", "学生中心"), items: [
      tool("hub-news", t("News", "公告"), access.edit), tool("hub-survey", t("Surveys", "问卷"), access.edit), tool("hub-vote", t("Votes", "投票"), access.edit),
      tool("hub-raffle", t("Raffles", "抽奖"), access.edit), tool("hub-eats", t("Gator Eats", "美食榜"), access.edit), tool("hub-posts", t("Member posts", "用户帖子"), access.edit),
    ] },
    { key: "media", name: t("Media Library", "媒体库"), items: [
      tool("library", t("Categories", "分类"), access.edit),
    ] },
    { key: "advanced", name: t("Advanced", "高级"), items: [
      tool("history", t("Version history", "版本历史"), access.admins),
      access.admins ? `<button type="button" id="storage">${t("Storage sync", "存储同步")}</button>` : "",
    ] },
  ].filter(({ items }) => items.some(Boolean));
  const menu = areas.map(({ key, name }) =>
    `<button type="button" data-area="${key}" aria-pressed="false">${name}</button>`).join("");
  const tabs = areas.map(({ key, name, items }) =>
    `<div class="area-tabs" data-tabs="${key}" role="group" aria-label="${name}" hidden>${items.join("")}</div>`).join("");
  const editLabel = t("Edit website", "编辑网站") + " →";
  root.innerHTML = `<div class="console-top wrap"><a href="/admin/dashboard">${t("Admin dashboard", "管理后台")}</a>${access.edit ? `<a class="btn" href="/admin/editor">${editLabel}</a>` : ""}</div><section class="console wrap">
    <aside>
      <div class="identity">${avatar(me)}<div><strong>${role(me, t)}</strong><span>${esc(me.user)}</span></div></div>
      ${menu ? `<h3 id="manage-title">${t("Manage", "管理")}</h3><nav class="switches" aria-labelledby="manage-title">${menu}</nav>` : ""}
      <div class="shortcuts">${website}<a href="/admin/profile">${t("My profile", "我的资料")}</a><button id="exit">${t("Sign out", "退出登录")}</button></div>
    </aside>
    <div class="workspace">${tabs}<div class="account-panel">
      <div class="list-heading"><h2></h2></div>
      <div role="status"></div>
      ${access.admins ? '<div class="registration-requests" hidden></div>' : ""}
      ${access.students ? '<div class="board-seats" hidden></div>' : ""}
      ${sections.length ? `<input type="search" aria-label="${t("Search accounts", "搜索账号")}" placeholder="${t("Search names, emails or titles", "搜索姓名、邮箱或职务")}">${access.students ? '<div class="people-filters"></div>' : ""}<div id="people"></div>` : ""}
    </div><div class="tool-panel" hidden></div></div>
    <dialog class="member account-action" aria-labelledby="action-title"></dialog>
  </section>`;
  const $ = (s) => root.querySelector(s);
  $("#exit").onclick = logout;
  if (access.admins)
    $("#storage").onclick = () => {
      const panel = document.createElement("dialog");
      panel.className = "editor-history";
      panel.innerHTML = `<form method="dialog"><button>${t("Close", "关闭")}</button></form>
      <h2>${t("Storage sync", "存储同步")}</h2>
      <p role="status"></p><small></small>
      <section class="sync-counts"></section>
      <p>${t("R2 stores published images in ufcsa-media, profile images and draft uploads in ufcsa-private, and published site snapshots and photos in ufcsa-backups.", "已发布图片保存在 ufcsa-media，个人图片及草稿图片保存在 ufcsa-private，网站快照及已发布图片备份保存在 ufcsa-backups。")}</p>
      <section><button class="btn">${t("Refresh", "刷新")}</button></section>`;
      root.append(panel);
      panel.onclose = () => panel.remove();
      panel.showModal();
      const refresh = panel.querySelector(".btn");
      refresh.onclick = async () => {
        refresh.disabled = true;
        const status = panel.querySelector("[role=status]");
        const info = panel.querySelector(".sync-counts");
        info.replaceChildren();
        panel.querySelector("small").textContent = "";
        status.textContent = t("Checking…", "正在检查…");
        try {
          const { state, last, counts } = await api("storage");
          status.textContent = {
            complete: t("All queued changes synced", "所有更改已同步"),
            pending: t("Sync in progress", "正在同步"),
            retrying: t(
              "A storage write failed. Retrying automatically.",
              "写入失败，正在自动重试。",
            ),
            unavailable: t(
              "Storage unavailable. Check the Cloudflare bindings.",
              "存储不可用，请检查 Cloudflare 绑定。",
            ),
          }[state];
          if (last)
            panel.querySelector("small").textContent =
              t("Last completed · ", "上次完成 · ") +
              new Date(last).toLocaleString();
          const labels = {
            publications: t("Snapshots", "发布快照"),
            media: t("Media files", "媒体文件"),
            profiles: t("Profiles", "个人资料"),
            drafts: t("Cloud drafts", "云端草稿"),
          };
          for (const [key, value] of Object.entries(counts || {})) {
            const item = document.createElement("article");
            item.textContent = labels[key] + " · " + value;
            info.append(item);
          }
        } catch {
          status.textContent = t(
            "Could not check sync. Sign in and try again.",
            "无法检查同步状态，请重新登录。",
          );
        } finally {
          refresh.disabled = false;
        }
      };
      refresh.click();
    };
  const toolPanel = $(".tool-panel");
  const areaButtons = [...root.querySelectorAll("[data-area]")];
  const tabGroups = [...root.querySelectorAll("[data-tabs]")];
  const tabButtons = [...root.querySelectorAll("[data-section], [data-tool]")];
  for (const button of areaButtons) {
    const group = tabGroups.find(tabs => tabs.dataset.tabs === button.dataset.area);
    button.onclick = () => {
      if (group.hidden) group.querySelector("button").click();
    };
  }
  // How many questions wait for an answer, beside the name in the menu.
  const questionArea = areaButtons.find(({ dataset }) => dataset.area === "questions");
  const showWaiting = (total) => { questionArea.textContent = t("Questions", "新生提问") + (total ? ` (${total})` : ""); };
  if (questionArea) api("questions?all").then(({ items }) => showWaiting(items.filter((item) => !item.answered).length)).catch(() => {});
  let currentTool = null;
  let closeEditor;
  function selectPanel(tool) {
    closeEditor?.();
    closeEditor = undefined;
    currentTool = tool;
    $(".account-panel").hidden = !!tool;
    toolPanel.hidden = !tool;
    toolPanel.firstElementChild?.replaceChildren();
    toolPanel.replaceChildren();
    const selected = tool || active.button;
    const area = selected.closest("[data-tabs]").dataset.tabs;
    for (const button of areaButtons)
      button.setAttribute("aria-pressed", String(button.dataset.area === area));
    for (const group of tabGroups)
      group.hidden = group.dataset.tabs !== area;
    for (const tab of tabButtons)
      tab.setAttribute("aria-pressed", String(tab === selected));
    const key = tool ? tool.dataset.tool : active.key;
    if (location.hash.slice(1).split("/")[0] !== key) history.replaceState(null, "", "/admin/dashboard#" + key);
    document.title = "UFCSA | " + (tool ? tool.textContent : active.name);
  }
  async function showTool(tab) {
    if (tab.disabled || currentTool === tab) return;
    selectPanel(tab);
    const type = tab.dataset.tool;
    const panel = document.createElement("div");
    toolPanel.append(panel);
    panel.textContent = t("Loading…", "加载中…");
    try {
      if (type === "departments" || type === "roles") {
        structure.mountStructure(panel, {
          type, settings, rows, access, t, roles,
          manage: row => open("member-access", row),
          save: async payload => {
            settings = await api("management", payload);
            if (payload.action === "role") rows = await api("accounts");
            return settings;
          },
        });
      } else if (type === "events" || type === "partners") {
        const [{ mountBuilder }, response] = await Promise.all([
          import("./admin-builder.js"),
          fetch("/api/site", { cache: "no-store" }),
        ]);
        if (!response.ok) throw Error("Could not load " + type);
        const site = await response.json();
        if (!panel.isConnected) return;
        const dispose = await mountBuilder(panel, {
          site, access, lang: t("en", "zh"), token: sessionStorage.getItem(sessionKey),
          eventsOnly: type === "events", partnersOnly: type === "partners",
        });
        if (panel.isConnected) closeEditor = dispose;
        else dispose();
      } else if (type === "posts") {
        const { mountPosts } = await import("./post-editor.js");
        if (panel.isConnected) closeEditor = mountPosts(panel, { access, t, lang: t("en", "zh") });
      } else if (type.startsWith("hub-")) {
        const { mountHubDesk } = await import("./hub-manage.js");
        if (panel.isConnected) await mountHubDesk(panel, { tab: type.slice(4), access, t, zh: t(false, true) });
      } else if (type === "questions") {
        const { mountQuestions } = await import("./question-desk.js");
        if (panel.isConnected) await mountQuestions(panel, { access, t, zh: t(false, true), count: showWaiting });
      } else if (type === "chatbot") {
        const { mountChatbot } = await import("./chatbot-desk.js");
        if (panel.isConnected) await mountChatbot(panel, { access, t, zh: t(false, true) });
      } else if (type === "history") {
        const { mountHistory } = await import("./dashboard-history.js");
        if (panel.isConnected) await mountHistory(panel, t);
      } else {
        const { mountLibrary } = await import("./media-library.js");
        if (panel.isConnected) mountLibrary(panel, access, t, null, type);
      }
    } catch {
      panel.textContent = t(
        "Unable to load this tab. Please try again.",
        "无法加载此选项卡，请重试。",
      );
      currentTool = null;
    }
  }
  const tools = tabButtons.filter(tab => tab.hasAttribute("data-tool"));
  for (const tab of tools) tab.onclick = () => showTool(tab);
  const initialTool = tools.find((tab) => tab.dataset.tool === requested || tab.dataset.tool.startsWith(requested + "-"));
  const heading = $(".list-heading"),
    status = $("[role=status]");
  if (!sections.length) {
    if (tools.length) return showTool(initialTool || tools[0]);
    $("h2").textContent = t("Website access", "网站权限");
    status.textContent =
      [
        access.edit && t("Edit drafts", "编辑草稿"),
        access.upload && t("Upload photos", "上传图片"),
        access.publish && t("Publish", "发布"),
      ]
        .filter(Boolean)
        .join(" · ") || t("View only", "仅浏览");
    return;
  }
  const search = $("[type=search]"),
    list = $("#people"),
    dialog = $(".account-action");
  const actions = {
    create: t("Add admin", "添加管理员"),
    "manage-person": t("Manage", "管理"),
    membership: t("Membership", "会员身份"),
    "member-access": t("Board and portal access", "理事会与后台权限"),
    activate: t("Confirm admin access", "确认管理员权限"),
    "cancel-setup": t("Cancel setup", "取消设置"),
    enroll: t("Add existing user", "添加已有用户"),
    approve: t("Approve", "通过"),
    reject: t("Reject", "拒绝"),
    revoke: t("Remove admin access", "移除管理权限"),
    details: t("Correct details", "更正资料"),
    update: t("Portal access", "后台权限"),
    delete: t("Delete account", "删除账号"),
    mute: t("Mute", "禁言"),
    unmute: t("Unmute", "解除禁言"),
    "change-password": t("Change password", "修改密码"),
    reset: t("Reset password", "重置密码"),
    suspend: t("Suspend sign-in", "暂停登录"),
    restore: t("Restore sign-in", "恢复登录"),
    more: t("More", "更多"),
  };
  const button = (label, fn, style = "") => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = style;
    el.textContent = label;
    el.onclick = fn;
    return el;
  };
  const group = (section) =>
    rows.filter((row) => {
      if (section.key === "admin") return row.role === "admin";
      return (
        row.role === "student" &&
        (section.key === "student" ||
          row.membership === section.key ||
          (section.key === "member" && row.membership === "board"))
      );
    });
  const inbox = $(".registration-requests");
  const share = t("Non-UF signup link", "非佛大邮箱注册链接");
  function shareLink() {
    const url = new URL("/account/request", location.origin).href;
    dialog.innerHTML = `<button type="button" aria-label="${t("Close", "关闭")}">×</button>
      <div class="sheet"><h3 id="action-title">${share}</h3>
      <p>${t("Anyone with this link can apply with a non-UF email. A UFCSA administrator reviews each verified request before sign-in is allowed.", "持有链接者可使用非佛大邮箱申请账号。验证邮箱后，须经学生会管理员审核通过方可登录。")}</p>
      <input readonly aria-label="${share}" value="${esc(url)}">
      <div class="row-actions"><button type="button" class="btn">${t("Copy link", "复制链接")}</button>
      <a target="_blank" rel="noopener" href="${esc(url)}">${t("Open form", "打开表单")} ↗</a></div>
      <output></output></div>`;
    dialog.querySelector("button").onclick = () => dialog.close();
    dialog.querySelector(".btn").onclick = async () => {
      const result = dialog.querySelector("output");
      try {
        await navigator.clipboard.writeText(url);
        result.textContent = t("Link copied", "链接已复制");
      } catch {
        dialog.querySelector("input")?.select();
        result.textContent = t("Copy the selected link.", "请复制选中的链接。");
      }
    };
    dialog.showModal();
  }
  let requestVersion = 0;
  async function refreshRequests() {
    const version = ++requestVersion;
    const title = t("Pending requests", "待审核申请");
    const count = document.createElement("strong");
    count.textContent = title;
    const refresh = button(t("Refresh", "刷新"), refreshRequests);
    const top = document.createElement("div");
    top.className = "request-bar";
    top.append(count, refresh);
    const results = document.createElement("div");
    if (!inbox.childElementCount)
      inbox.textContent = t("Checking requests…", "正在查询申请…");
    try {
      const pending = await api("registration-requests");
      if (version !== requestVersion) return;
      count.textContent = title + " · " + pending.length;
      for (const item of pending.sort((a, b) => a.submitted - b.submitted)) {
        const card = document.createElement("div");
        card.className = "request-bar request-item";
        const identity = document.createElement("div");
        const name = document.createElement("strong");
        name.textContent = [item.english, item.chinese]
          .filter(Boolean)
          .join(" · ");
        const email = document.createElement("div");
        email.textContent = item.user;
        const detail = document.createElement("div");
        const degree = choices.degree.find(([key]) => key === item.degree);
        detail.textContent = [
          degree && t(...degree),
          item.year,
          item.major,
          new Date(item.submitted).toLocaleDateString(),
        ]
          .filter(Boolean)
          .join(" · ");
        identity.append(name, email, detail);
        const tools = document.createElement("div");
        tools.className = "row-actions";
        tools.append(
          button(actions.approve, () => open("approve", item), "btn"),
          button(actions.reject, () => open("reject", item), "remove"),
        );
        card.append(identity, tools);
        results.append(card);
      }
    } catch {
      if (version !== requestVersion) return;
      results.textContent = t(
        "Could not load requests. Refresh to try again.",
        "申请加载失败，请刷新重试。",
      );
    }
    inbox.replaceChildren(top, results);
  }
  if (inbox) {
    const timer = setInterval(() => {
      if (!inbox.isConnected) clearInterval(timer);
      else if (
        !currentTool &&
        !inbox.hidden &&
        !document.hidden &&
        !dialog.open &&
        !inbox.contains(document.activeElement)
      )
        refreshRequests();
    }, 60000);
  }
  function show(section) {
    if (active !== section) {
      if (section.key === "admin" || active.key === "admin") search.value = "";
      status.textContent = "";
    }
    active = section;
    selectPanel(null);
    $("h2").textContent = active.name;
    heading.querySelectorAll("button").forEach((el) => el.remove());
    const showingRequests = active.key === "requests";
    search.hidden = list.hidden = showingRequests;
    showFilters();
    if (inbox) {
      inbox.hidden = !showingRequests;
      if (!inbox.hidden) refreshRequests();
    }
    showSeats();
    if (showingRequests || (active.key === "student" && !access.admins)) {
      heading.append(button(share, shareLink, "btn"));
    }
    if (active.key === "admin" && access.admins)
      heading.append(
        button(actions.enroll, () => open("enroll"), "outlined"),
        button("+ " + actions.create, () => open("create"), "btn"),
      );
    if (!showingRequests) filter();
  }
  async function showSeats() {
    const box = $(".board-seats");
    if (!box) return;
    box.hidden = active.key !== "board";
    if (box.hidden) return box.replaceChildren();
    if (!box.childElementCount) box.textContent = t("Loading…", "加载中…");
    try {
      const { mountSeats } = await import("./board-seats.js");
      if (active.key === "board") await mountSeats(box, { rows, access, t, changed: async (position) => {
        rows = await api("accounts");
        show(active);
        status.textContent = t("Published to the About page · ", "已发布到“关于我们”页面 · ") + position;
      } });
    } catch {
      box.textContent = t("Could not load the board positions. Reload to try again.", "无法加载理事会职位，请刷新重试。");
    }
  }
  for (const s of sections) {
    s.button = $(`[data-section="${s.key}"]`);
    s.button.onclick = () => show(s);
  }
  // Narrows the members in view by membership, class, major and year. The choices stay while switching between the tabs.
  const filters = $(".people-filters"), chosen = { group: "", degree: "", major: "", year: "" };
  function showFilters() {
    if (!filters) return;
    filters.hidden = ["admin", "requests"].includes(active.key);
    if (filters.hidden) return;
    const people = group(active), majors = new Map();
    for (const { profile } of people) if (majorKey(profile.major) && !majors.has(majorKey(profile.major))) majors.set(majorKey(profile.major), profile.major.trim());
    const has = (key, value) => people.some(({ profile }) => profile[key] === value);
    const options = {
      group: active.key === "student" ? [[t("Membership", "会员身份"), t("All memberships", "全部身份")], [["member", t(...groups.member)], ["board", t(...groups.board)], ["none", t("Not a member", "非会员")]]] : null,
      degree: [[t("Class", "学历"), t("All classes", "全部学历")], choices.degree.filter(([key]) => has("degree", key)).map(([key, ...name]) => [key, t(key, ...name)])],
      major: [[t("Major", "专业"), t("All majors", "全部专业")], [...majors].sort((a, b) => a[0].localeCompare(b[0]))],
      year: [[t("Class year", "毕业年份"), t("All years", "全部年份")], choices.year.filter(([key]) => has("year", key)).map(([key, name]) => [key, t(key, name)])],
    };
    filters.replaceChildren();
    for (const [key, option] of Object.entries(options)) {
      if (!option?.[1].some(([value]) => value === chosen[key])) chosen[key] = "";
      if (!option) continue;
      const [[name, all], values] = option, label = document.createElement("label"), select = document.createElement("select");
      select.append(new Option(all, ""), ...values.map(([value, text]) => new Option(text, value)));
      select.name = key;
      select.value = chosen[key];
      select.onchange = () => { chosen[key] = select.value; filter(); };
      label.append(name, select);
      filters.append(label);
    }
    const count = document.createElement("output");
    filters.append(count, button(t("Clear filters", "清除筛选"), () => {
      for (const key in chosen) chosen[key] = "";
      search.value = "";
      showFilters();
      filter();
      filters.querySelector("select").focus();
    }, "outlined"));
  }
  function filter() {
    const q = search.value.toLowerCase().trim();
    list.replaceChildren();
    const narrowed = filters && !filters.hidden, everyone = group(active);
    const visible = narrowed ? everyone.filter((row) => memberFits(row, chosen)) : everyone;
    let total = 0;
    const boardView = active.key === "board";
    const adminView = active.key === "admin";
    const order = Object.keys(boardView ? structure.positions : roles);
    const key = row => boardView ? row.position : row.pendingAdmin ? "pending" : row.access.level;
    if (boardView || adminView) visible.sort((a, b) => order.indexOf(key(a)) - order.indexOf(key(b)));
    let last;
    for (const row of visible) {
      const p = row.profile;
      const department = settings.departments.find(item => item.id === row.department);
      const position = row.membership === "board" && row.role === "student"
        ? t(...structure.positions[row.position]) : "";
      const organization = row.role === "student" &&
        [position, department && structure.departmentLabel(department, t), row.title].filter(Boolean).join(" · ");
      if (
        ![row.user, role(row, t), row.title, organization, department?.name, department?.nameZh, p.english, p.chinese]
          .join(" ")
          .toLowerCase()
          .includes(q)
      )
        continue;
      if ((boardView || adminView) && last !== key(row)) {
        last = key(row);
        const label = document.createElement("h3");
        label.className = "roster-level";
        label.textContent = boardView ? t(...structure.positions[last]) : role(row, t);
        list.append(label);
      }
      total++;
      const card = document.createElement("div");
      card.className = "person";
      const name = row.owner ? "President" : p.english || row.user;
      const pending = row.role === "admin" && row.pendingAdmin;
      const state = pending
        ? t("Pending approval", "待确认")
        : row.disabled
          ? t("Suspended", "已停用")
          : row.muted
            ? t("Muted", "已禁言")
            : t("Active", "正常");
      card.innerHTML = `<div class="identity">${avatar(row)}<div><strong>${esc(name)} ${esc(p.chinese)}</strong><span>${esc(row.user)}</span></div></div>
        <div class="designation">${role(row, t)}<span>${esc(organization || row.title)}</span><span>${esc([forumByline(p)[t(0, 1)].classLabel, p.major].filter(Boolean).join(" · "))}</span></div>
        <span class="state ${pending || row.disabled || row.muted ? "limited" : ""}">${state}</span><div class="row-actions"></div>`;
      if (adminView && !pending) {
        const effective = document.createElement("span");
        effective.className = "effective-access";
        const a = row.access;
        effective.textContent = [
          a.admins && t("Admins","管理员"), a.students && t("Users","用户"),
          a.edit && t("Edit","编辑"), a.upload && t("Upload","上传"), a.publish && t("Publish","发布"),
        ].filter(Boolean).join(" · ") || t("View only","只读");
        card.querySelector(".designation").append(effective);
      }
      const tools = card.querySelector(".row-actions");
      if (row.owner || (row.role === "admin" && row.user === me.user)) {
        const link = document.createElement("a");
        link.href = "/admin/profile";
        link.textContent = t("My profile", "我的资料");
        tools.append(link);
      } else {
        const rowButton = (key, style = "") =>
          button(actions[key], () => open(key, row), style);
        if (row.role === "student") {
          tools.append(rowButton("manage-person", "outlined"));
        } else if (pending && access.admins) {
          tools.append(
            rowButton("activate", "btn"),
            rowButton("cancel-setup", "remove"),
          );
        } else if (access.admins) {
          tools.append(rowButton("update", "outlined"));
        }
      }
      list.append(card);
    }
    const filtering = narrowed && Object.values(chosen).some(Boolean);
    if (narrowed) {
      filters.querySelector("output").textContent = total === everyone.length ? t(`${total} people`, `共 ${total} 人`) : t(`${total} of ${everyone.length} people`, `${total} / ${everyone.length} 人`);
      filters.querySelector("button").hidden = !filtering && !q;
    }
    if (!list.childElementCount)
      list.textContent = q || filtering
        ? t("No matching accounts.", "找不到匹配的账号。")
        : t("No accounts yet.", "暂无账号。");
  }
  function memberSwitches(row) {
    const toggle = (name, label, checked, text, disabled = false) =>
      `<label class="member-switch"><span>${label}<small>${text}</small></span>
      <input type="checkbox" role="switch" ${denied(!disabled)} name="${name}" aria-label="${label}" ${checked ? "checked" : ""}></label>`;
    const board = toggle(
      "board",
      t("Board", "理事会"),
      row.membership === "board",
      t(
        "List this member in both UFCSA Board and UFCSA Member.",
        "同时显示在 UFCSA 理事会和 UFCSA 会员名单中。",
      ),
    );
    if (!access.admins)
      return (
        board +
        toggle(
          "admin",
          t("Admin", "管理员"),
          row.membershipOnly,
          t("Requires permission to manage admins", "需要管理员管理权限"),
          true,
        )
      );
    const admin = toggle(
      "admin",
      t("Admin", "管理员"),
      row.membershipOnly || row.pendingAdmin,
      row.membershipOnly
        ? t(
            "Turn off to remove portal access and keep the user account.",
            "关闭后移除后台权限，保留用户账号。",
          )
        : row.pendingAdmin
          ? t(
              "Confirm this previous request under Website access, or turn off to cancel.",
              "请在网站权限中确认旧申请，或关闭以取消。",
            )
          : t(
              "Grant Viewer access with this member’s existing login. Change the role under Website access.",
              "使用会员原有账号和密码授予只读权限，可在网站权限中更改角色。",
            ),
    );
    return (
      board +
      admin +
      (!row.pendingAdmin
        ? `<div class="access-confirm" hidden>${current(t)}</div>`
        : "")
    );
  }
  function open(action, row) {
    const create = action === "create",
      enroll = action === "enroll",
      membership = action === "membership",
      switches = action === "member-access",
      activate = action === "activate",
      cancelSetup = action === "cancel-setup",
      update = action === "update",
      details = action === "details",
      reset = action === "reset",
      grant = create || enroll || activate || update,
      remove = action === "delete",
      password = action === "change-password";
    if (action === "manage-person") {
      dialog.innerHTML = `<button type="button" aria-label="${t("Close", "关闭")}">×</button>
      <div class="sheet"><h3 id="action-title">${esc(row.profile.english || row.user)}</h3>
      <strong>${esc(row.user)}</strong><div class="row-actions"></div></div>`;
      dialog.querySelector("button").onclick = () => dialog.close();
      const controls = dialog.querySelector(".row-actions");
      controls.append(button(actions.membership, () => open("membership", row), "outlined"),
        button(actions.details, () => open("details", row), "outlined"));
      if (access.admins && row.membership !== "student")
        controls.append(button(actions["member-access"], () => open("member-access", row), "outlined"));
      if (!row.membershipOnly)
        controls.append(button(actions.reset, () => open("reset", row)), button(actions.more, () => open("more", row)));
      if (!dialog.open) dialog.showModal();
      controls.querySelector("button").focus();
      return;
    }
    if (action === "more") {
      dialog.innerHTML = `<button type="button" aria-label="${t("Close", "关闭")}">×</button>
      <div class="sheet"><h3 id="action-title">${t("Account actions", "账号操作")}</h3>
      <strong>${esc(row.user)}</strong><div class="row-actions"></div></div>`;
      dialog.querySelector("button").onclick = () => dialog.close();
      for (const key of [
        row.muted ? "unmute" : "mute",
        row.disabled ? "restore" : "suspend",
        "delete",
      ]) {
        dialog
          .querySelector(".row-actions")
          .append(
            button(
              actions[key],
              () => open(key, row),
              key === "delete" ? "remove" : "outlined",
            ),
          );
      }
      if (!dialog.open) dialog.showModal();
      return;
    }
    const note = {
      details: t(
        "Members can’t change these themselves. Saving updates their profile right away.",
        "会员无法自行修改以下资料，保存后立即更新其个人资料。",
      ) + (row?.membership === "board" ? " " + t(
        "The name on the About page is set separately under UFCSA Board.",
        "“关于我们”页面显示的姓名需在 UFCSA 理事会中另行修改。",
      ) : ""),
      approve: t(
        "Create a regular user account for this verified email? Admin access requires a separate grant.",
        "为此已验证邮箱创建普通用户账号？管理权限需另行授予。",
      ),
      reject: t(
        "Discard this request? The applicant can apply again.",
        "确定拒绝并删除此申请？申请人可以重新提交。",
      ),
      reset: t(
        "Send a one-time reset link to this user's registered email? They will choose their own password.",
        "向此用户的注册邮箱发送一次性重置链接？用户将自行设置密码。",
      ),
      suspend: t(
        "Sign this user out and prevent further sign-ins?",
        "退出此用户的会话并暂停登录？",
      ),
      restore: t("Allow this user to sign in again?", "恢复此用户的登录权限？"),
      enroll: t(
        "Grant a verified user access to /admin with their existing email and password.",
        "已验证用户可使用原邮箱和密码登录管理后台。",
      ),
      activate: t(
        "Choose a role. The member will use their existing email and password.",
        "请选择后台角色。会员将使用原邮箱和密码登录。",
      ),
      "cancel-setup": t(
        "Cancel this pending admin setup? The user keeps their membership.",
        "取消管理员设置？用户的会员身份将保留。",
      ),
      revoke: t(
        "Keep the user profile and membership and remove portal access?",
        "保留用户资料和会员身份并移除管理权限？",
      ),
      create: t(
        "Confirm the address before sharing a password privately.",
        "请先确认邮箱，再私下分享密码。",
      ),
      delete: t(
        "Permanently delete this account and its profile? This affects both sign-ins.",
        "永久删除此账号及其个人资料？用户及管理员登录均会失效。",
      ),
      "change-password": t(
        "This changes the shared password and signs the account out of both portals.",
        "此操作将更改共用密码，并退出两个门户的会话。",
      ),
      mute: t(
        "Forum posts, replies, profile editing and photo uploads will be blocked. Sign-in and password changes stay available.",
        "暂停发帖、回复、编辑个人资料及上传照片，仍可登录和修改密码。",
      ),
      unmute: t(
        "Restore forum posting, replies, profile editing and photo uploads.",
        "恢复发帖、回复、编辑个人资料及上传照片。",
      ),
    }[action];
    dialog.innerHTML = `<button type="button" aria-label="${t("Close", "关闭")}">×</button>
      <form class="sheet"><h3 id="action-title">${actions[action]}</h3>
      ${row ? `<strong>${esc(row.user)}</strong>` : ""}
      ${note ? `<p>${note}</p>` : ""}
      ${switches ? memberSwitches(row) : ""}
      ${details ? correctionFields(t, row.profile) : ""}
      ${create ? `<div class="pair">${input(t("Admin email", "管理员邮箱"), "email", "", "type=email required maxlength=254")}${input(t("English name", "英文名"), "english", "", "required maxlength=80")}</div>` : ""}
      ${
        membership
          ? `<label>${actions.membership}<select name="membership">${Object.keys(
              groups,
            )
              .map(
                (k) =>
                  `<option value="${k}" ${k === row.membership ? "selected" : ""}>${t(...groups[k])}</option>`,
              )
              .join("")}</select></label>`
          : ""
      }
      ${enroll ? input(t("User email", "用户邮箱"), "email", "", "type=email required maxlength=254") : ""}
      ${membership || switches ? '<fieldset class="board-fields"></fieldset>' : ""}
      ${grant ? '<div class="access-choice"></div>' : ""}
      ${grant || membership || switches ? `${input(grant ? t("Portal title (optional)", "后台职务（选填）") : t("Organization title (optional)", "社团职务（选填）"), "title", row?.title, "maxlength=60")}` : ""}
      ${update ? `<label><input type="checkbox" name="disabled" ${row.disabled ? "checked" : ""}>${t("Suspend sign-in", "暂停登录")}</label>` : ""}
      ${create || password ? `<div class="pair">${passwords(t)}</div>` : ""}
      ${membership || details || reset || switches || cancelSetup ? "" : current(t)}
      <div class="row-actions"><button class="btn ${remove ? "danger" : ""}">${update || membership || details || switches ? t("Save changes", "保存修改") : reset ? t("Send reset link", "发送重置链接") : actions[action]}</button></div><output></output>
      </form>`;
    dialog.querySelector("button").onclick = () => dialog.close();
    const form = dialog.querySelector("form");

    if (membership || switches) structure.boardFields(form, row, settings.departments, t, rows);
    const accessConfirm = form.querySelector(".access-confirm");
    if (accessConfirm) {
      const toggle = form.elements.admin;
      const updateConfirm = () => {
        accessConfirm.hidden = toggle.checked === !!row.membershipOnly;
        form.elements.current.disabled = accessConfirm.hidden;
      };
      toggle.onchange = updateConfirm;
      updateConfirm();
    }
    if (access.admins && grant)
      accessFields(form, t, update ? row.individual || row.access : { level: "viewer" }, settings.roles);
    if (update && access.admins) {
      const tools = form.querySelector(".row-actions");
      tools.append(button(actions["change-password"], () => open("change-password", row)));
      if (row.userLogin)
        tools.append(
          button(actions.revoke, () => open("revoke", row), "remove"),
        );
      tools.append(button(actions.delete, () => open("delete", row), "remove"));
    }
    bind(form, t, async (v) => {
      if (reset) {
        await api("forgot-password", { email: row.user, portal: "student" });
        dialog.close();
        status.textContent =
          t("Password reset requested for ", "已请求重置密码 · ") + row.user;
        return;
      }
      let data = { ...v, action, email: row?.user || v.email };
      if (details) {
        // Send only what changed, so another administrator's correction isn't undone.
        const changed = Object.entries(v).filter(([key, value]) => value.trim() !== (row.profile[key] || ""));
        if (!changed.length) return dialog.close();
        data = { action: "correct-details", email: row.user, profile: Object.fromEntries(changed) };
      }
      if (switches) {
        if (v.title === row.title) delete data.title;
        data.previous = row.membership;
        data.board = !!v.board;
        delete data.admin;
        if (
          access.admins &&
          !!v.admin !== !!(row.membershipOnly || row.pendingAdmin)
        )
          data.adminChange = v.admin
            ? "grant"
            : row.pendingAdmin
              ? "cancel"
              : "revoke";
      }
      if (cancelSetup) data.adminChange = "cancel";
      if (data.adminChange === "cancel" || activate)
        data.pendingAdmin = row.pendingAdmin;
      if (activate) data.action = "enroll";
      if (enroll)
        data.pendingAdmin = rows.find(
          (r) =>
            r.user === data.email.trim().toLowerCase() && r.role === "admin",
        )?.pendingAdmin;
      if (action === "approve" || action === "reject") data.id = row.id;
      if (grant)
        Object.assign(data, {
          role: "admin",
          upload: form.elements.upload.checked,
          publish: form.elements.publish.checked,
        });
      if (update) data.disabled = !!v.disabled;
      if (action === "mute" || action === "unmute")
        Object.assign(data, { action: "mute", muted: action === "mute" });
      await api("accounts", data);
      dialog.close();
      try {
        rows = await api("accounts");
        if (create || enroll || activate || action === "approve")
          search.value = "";
        if (data.adminChange === "grant") {
          show(sections.find((s) => s.key === "admin"));
          status.textContent =
            t(
              "Viewer access granted with the existing login · ",
              "已使用原账号授予只读权限 · ",
            ) + data.email;
          return;
        }
        if (currentTool?.dataset.tool === "departments") {
          const tab = currentTool;
          currentTool = null;
          return showTool(tab);
        }
        show(active);
        status.textContent =
          (action === "approve"
            ? t("Approved user account · ", "已通过用户申请 · ")
            : action === "reject"
              ? t("Rejected request · ", "已拒绝申请 · ")
              : enroll || activate
                ? t("Granted admin access · ", "已授予管理权限 · ")
                : t("Saved changes for ", "已保存修改 · ")) + data.email;
      } catch {
        status.textContent = t(
          "Saved. Reload to refresh the list.",
          "已保存，请刷新列表。",
        );
      }
    });
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    form
      .querySelector("input:not([type=checkbox]),select")
      ?.focus({ preventScroll: true });
  }
  dialog.onclose = () => dialog.replaceChildren();
  search.oninput = filter;
  if (initialTool) return showTool(initialTool);
  show(active);
}
