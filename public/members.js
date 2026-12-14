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
const passwords = (t, admin = false) =>
  input(
    admin
      ? t("Admin password (12–128 characters)", "管理员密码（12–128 位）")
      : t("New password (12–128 characters)", "新密码（12–128 位）"),
    "password",
    "",
    "required minlength=12 maxlength=128 type=password autocomplete=new-password",
  ) +
  input(
    admin
      ? t("Confirm admin password", "确认管理员密码")
      : t("Confirm password", "确认密码"),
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
function accessFields(form, t, access) {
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
        muted: t(
          "Your profile is read-only while muted.",
          "禁言期间个人资料为只读。",
        ),
        current: t("Check your current password.", "请检查当前密码。"),
        password: t(
          "Use 12–128 characters and match both passwords.",
          "请使用 12–128 位密码并确认两次输入一致。",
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
  if (me.muted) {
    form.querySelector(".picks").remove();
    form.querySelector(".btn").remove();
    form
      .querySelectorAll("input,select,textarea")
      .forEach((field) => (field.disabled = true));
    form.querySelector("output").textContent = t(
      "Muted · Your profile is read-only. You can still change your password.",
      "已禁言 · 个人资料为只读，仍可修改密码。",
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
  if (!me.muted)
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
export async function directory(root, me, t, mediaType) {
  const { access } = me;
  const accounts = [
    {
      key: "student",
      name: t("User account", "用户账号"),
      allowed: access.students,
    },
    {
      key: "admin",
      name: t("Admin account", "管理员账号"),
      allowed: access.admins,
    },
  ].filter((s) => s.allowed);
  const memberships = access.students
    ? ["board", "member"].map((key) => ({ key, name: t(...groups[key]) }))
    : [];
  const sections = [...accounts, ...memberships];
  let rows = access.students && !mediaType ? await api("accounts") : [];
  let active =
    sections.find((s) => "#" + s.key === location.hash) || sections[0];
  const website = `<a href="/${t("en", "zh")}" target="_blank" rel="noopener">${t("View website", "浏览网站")} →</a>`;
  const menuGroup = (label, items) =>
    items.length
      ? `<div class="manage-group" role="group" aria-label="${label}"><h4>${label}</h4>${items.join("")}</div>`
      : "";
  const menuItem = ({ key, name }) =>
    mediaType
      ? `<a href="/admin/dashboard#${key}">${name}</a>`
      : `<button type="button" data-section="${key}">${name}<span></span></button>`;
  const menu = [
    menuGroup(t("Accounts", "账号"), accounts.map(menuItem)),
    menuGroup(t("Role", "角色"), memberships.map(menuItem)),
    access.edit
      ? menuGroup(t("Media Library", "媒体库"), [
          `<a href="/admin/media" ${mediaType === "images" ? 'aria-current="page"' : ""}>${t("Images", "图片")}</a>`,
          `<a href="/admin/media/videos" ${mediaType === "videos" ? 'aria-current="page"' : ""}>${t("Videos", "视频")}</a>`,
        ])
      : "",
  ].join("");
  root.innerHTML = `${access.edit ? `<div class="console-top wrap"><a href="/admin/dashboard">${t("Admin dashboard", "管理后台")}</a><a class="btn" href="/admin/editor">${t("Edit website", "编辑网站")} →</a></div>` : ""}<section class="console wrap">
    <aside>
      <div class="identity">${avatar(me)}<div><strong>${role(me, t)}</strong><span>${esc(me.user)}</span></div></div>
      ${menu ? `<h3>${t("Manage", "管理")}</h3><div class="switches">${menu}</div>` : ""}
      <div class="shortcuts">${access.admins ? `<a href="/admin/editor#history">${t("Version history", "版本历史")}</a><button id="storage">${t("Storage sync", "存储同步")}</button><button id="activity">${t("Activity log", "操作日志")}</button>` : ""}${website}<a href="/admin/profile">${t("My profile", "我的资料")}</a><button id="exit">${t("Sign out", "退出登录")}</button></div>
    </aside>
    <div class="workspace">
      <div class="list-heading"><h2></h2></div>
      <div role="status"></div>
      ${access.admins && !mediaType ? '<div class="registration-requests" hidden></div>' : ""}
      ${sections.length ? `<input type="search" aria-label="${t("Search accounts", "搜索账号")}" placeholder="${t("Search names, emails or titles", "搜索姓名、邮箱或职务")}"><div id="people"></div>` : ""}
    </div>
    <dialog class="member account-action" aria-labelledby="action-title"></dialog>
  </section>`;
  const $ = (s) => root.querySelector(s);
  $("#exit").onclick = logout;
  if (access.admins)
    $("#activity").onclick = async () => {
      const { activityDialog } = await import("./editor-history.js");
      activityDialog(root, auth());
    };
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
  if (mediaType) {
    const { mountLibrary } = await import("./media-library.js");
    mountLibrary($(".workspace"), access, t, null, mediaType);
    return;
  }
  const heading = $(".list-heading"),
    status = $("[role=status]");
  if (!sections.length) {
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
    membership: t("Membership", "会员身份"),
    "member-access": t("Manage", "管理"),
    activate: t("Set admin password", "设置管理员密码"),
    "cancel-setup": t("Cancel setup", "取消设置"),
    enroll: t("Add existing user", "添加已有用户"),
    approve: t("Approve", "通过"),
    reject: t("Reject", "拒绝"),
    revoke: t("Remove admin access", "移除管理权限"),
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
      <p>${t("Anyone with this link can apply with a non-UF email. The President reviews each verified request before sign-in is allowed.", "持有链接者可使用非佛大邮箱申请账号。验证邮箱后，须经会长审核通过方可登录。")}</p>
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
      search.value = "";
      status.textContent = "";
    }
    active = section;
    history.replaceState(null, "", location.pathname + "#" + active.key);
    for (const s of sections) {
      s.button.setAttribute("aria-pressed", String(active === s));
      s.button.querySelector("span").textContent = group(s).length;
    }
    $("h2").textContent = active.name;
    heading.querySelectorAll("button").forEach((el) => el.remove());
    if (inbox) {
      inbox.hidden = active.key !== "student";
      if (!inbox.hidden) refreshRequests();
    }
    if (active.key === "student") {
      if (access.admins)
        heading.append(
          button(actions.enroll, () => open("enroll"), "outlined"),
        );
      heading.append(button(share, shareLink, "btn"));
    }
    if (active.key === "admin" && access.admins)
      heading.append(
        button("+ " + actions.create, () => open("create"), "btn"),
      );
    filter();
  }
  for (const s of sections) {
    s.button = $(`[data-section="${s.key}"]`);
    s.button.onclick = () => show(s);
  }
  function filter() {
    const q = search.value.toLowerCase().trim();
    list.replaceChildren();
    const visible = group(active);
    if (active.key === "admin")
      visible.sort(
        (a, b) => Number(!!b.pendingAdmin) - Number(!!a.pendingAdmin),
      );
    for (const row of visible) {
      const p = row.profile;
      if (
        ![row.user, role(row, t), row.title, p.english, p.chinese]
          .join(" ")
          .toLowerCase()
          .includes(q)
      )
        continue;
      const card = document.createElement("div");
      card.className = "person";
      const name = row.owner ? "President" : p.english || row.user;
      const pending = row.role === "admin" && row.pendingAdmin;
      const state = pending
        ? t("Pending password", "待设置密码")
        : row.disabled
          ? t("Suspended", "已停用")
          : row.muted
            ? t("Muted", "已禁言")
            : t("Active", "正常");
      card.innerHTML = `<div class="identity">${avatar(row)}<div><strong>${esc(name)} ${esc(p.chinese)}</strong><span>${esc(row.user)}</span></div></div>
        <div class="designation">${role(row, t)}<span>${esc(row.title || [p.major, p.year].filter(Boolean).join(" · "))}</span></div>
        <span class="state ${pending || row.disabled || row.muted ? "limited" : ""}">${state}</span><div class="row-actions"></div>`;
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
          tools.append(
            rowButton(
              active.key === "student" ? "membership" : "member-access",
              "outlined",
            ),
          );
          if (!row.membershipOnly) {
            tools.append(rowButton("reset"), rowButton("more"));
          }
        } else if (pending && access.admins) {
          tools.append(
            rowButton("activate", "btn"),
            rowButton("cancel-setup", "remove"),
          );
        } else if (access.admins) {
          tools.append(
            rowButton("update", "outlined"),
            rowButton("change-password"),
          );
        }
      }
      list.append(card);
    }
    if (!list.childElementCount)
      list.textContent = q
        ? t("No matching accounts.", "找不到匹配的账号。")
        : t("No accounts yet.", "暂无账号。");
  }
  function memberSwitches(row) {
    const toggle = (name, label, checked, text) =>
      `<label class="member-switch"><span>${label}<small>${text}</small></span>
      <input type="checkbox" role="switch" name="${name}" aria-label="${label}" ${checked ? "checked" : ""}></label>`;
    const board = toggle(
      "board",
      t("Board", "理事会"),
      row.membership === "board",
      t(
        "List this member in both UFCSA Board and UFCSA Member.",
        "同时显示在 UFCSA 理事会和 UFCSA 会员名单中。",
      ),
    );
    if (!access.admins) return board;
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
              "Waiting for a password in Admin account. Turn off to cancel setup.",
              "请在管理员账号中设置密码。关闭可取消设置。",
            )
          : t(
              "Add to Admin account. Sign-in stays blocked until you set a separate admin password.",
              "添加到管理员账号。设置独立的管理员密码后方可登录后台。",
            ),
    );
    return (
      board +
      admin +
      (row.membershipOnly
        ? `<div class="revoke-confirm" hidden>${current(t)}</div>`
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
      reset = action === "reset",
      grant = create || enroll || activate || update,
      remove = action === "delete",
      password = action === "change-password";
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
      dialog.showModal();
      return;
    }
    const note = {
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
        "Grant a verified user admin access with a separate password for /admin.",
        "向已验证的用户授予管理权限，并为管理后台设置独立密码。",
      ),
      activate: t(
        "Choose a portal role and set a separate admin password. Their user password stays the same.",
        "请选择后台角色并设置独立的管理员密码。用户密码保持不变。",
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
        "This changes the admin password and signs the administrator out of the portal. Their user password stays the same.",
        "此操作将更改管理员密码并退出管理后台。用户密码保持不变。",
      ),
      mute: t(
        "Profile editing and photo uploads will be blocked. Sign-in and password changes stay available.",
        "暂停编辑个人资料及上传照片，仍可登录和修改密码。",
      ),
      unmute: t(
        "Restore profile editing and photo uploads.",
        "恢复编辑个人资料及上传照片。",
      ),
    }[action];
    dialog.innerHTML = `<button type="button" aria-label="${t("Close", "关闭")}">×</button>
      <form class="sheet"><h3 id="action-title">${actions[action]}</h3>
      ${row ? `<strong>${esc(row.user)}</strong>` : ""}
      ${note ? `<p>${note}</p>` : ""}
      ${switches ? memberSwitches(row) : ""}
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
      ${grant ? '<div class="access-choice"></div>' : ""}
      ${grant || membership || switches ? `${input(t("Organization title (optional)", "社团职务（选填）"), "title", row?.title, "maxlength=60")}` : ""}
      ${update ? `<label><input type="checkbox" name="disabled" ${row.disabled ? "checked" : ""}>${t("Suspend sign-in", "暂停登录")}</label>` : ""}
      ${create || enroll || activate || password ? `<div class="pair">${passwords(t, true)}</div>` : ""}
      ${membership || reset || switches || cancelSetup ? "" : current(t)}
      <div class="row-actions"><button class="btn ${remove ? "danger" : ""}">${update || membership || switches ? t("Save changes", "保存修改") : reset ? t("Send reset link", "发送重置链接") : actions[action]}</button></div><output></output>
      </form>`;
    dialog.querySelector("button").onclick = () => dialog.close();
    const form = dialog.querySelector("form");

    const revokeConfirm = form.querySelector(".revoke-confirm");
    if (revokeConfirm) {
      const toggle = form.elements.admin;
      const updateConfirm = () => {
        revokeConfirm.hidden = toggle.checked;
        form.elements.current.disabled = toggle.checked;
      };
      toggle.onchange = updateConfirm;
      updateConfirm();
    }
    if (access.admins && grant)
      accessFields(form, t, update ? row.access : { level: "viewer" });
    if (update && access.admins) {
      const tools = form.querySelector(".row-actions");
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
      const data = { ...v, action, email: row?.user || v.email };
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
            ? "stage"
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
          upload: !!v.upload,
          publish: !!v.publish,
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
        if (data.adminChange === "stage") {
          show(sections.find((s) => s.key === "admin"));
          status.textContent =
            t(
              "Set an admin password to enable portal access for ",
              "请设置管理员密码以开通后台权限 · ",
            ) + data.email;
          return;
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
  show(active);
}
