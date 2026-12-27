import { boardPositions, leadDepartments } from "./organization-page.js";

// Board appointments and portal permissions have separate data and controls.
// Accounts saved before the named positions keep these until someone picks a new one.
const earlier = { executive: ["Executive board", "主席团"], lead: ["Department lead", "部门负责人"] };
export const positions = { ...boardPositions, ...earlier, officer: ["Board member", "理事会成员"] };

const esc = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const nameOf = row => row.profile.english || row.profile.chinese || row.user;
export const departmentLabel = (item, t) => t(item.name, item.nameZh || item.name);

export function boardFields(form, row, departments, t, rows = []) {
  const { membership, board } = form.elements;
  const fields = form.querySelector(".board-fields");
  fields.innerHTML = `<label>${t("Board position","理事会职务")}
    <select name="position">${Object.entries(positions).filter(([key]) => !earlier[key] || key === row.position).map(([key, label]) =>
      `<option value="${key}">${t(...label)}</option>`).join("")}</select></label>
    <p class="position-note"></p>
    <label>${t("Department","部门")}
    <select name="department"><option value="">${t("No department","未分配部门")}</option>
      ${departments.map(d => `<option value="${d.id}">${esc(departmentLabel(d, t))}</option>`).join("")}</select></label>`;
  const { position, department } = form.elements;
  position.value = row.position;
  department.value = row.department;
  function update() {
    const isBoard = board ? board.checked : membership.value === "board";
    fields.hidden = fields.disabled = !board && membership.value === "student";
    position.disabled = position.closest("label").hidden = !isBoard;
    department.required = isBoard && position.value === "lead";
    const holder = rows.find(other => other.role === "student" && other.membership === "board" && other.user !== row.user && other.position === position.value);
    const note = fields.querySelector(".position-note");
    note.hidden = !isBoard || !boardPositions[position.value];
    note.textContent = t("Shown on the About page. Add a photo in UFCSA Board.", "显示在“关于我们”页面，可在“UFCSA 理事会”中添加照片。") +
      (holder ? " " + t(`${nameOf(holder)} will leave this position.`, `${nameOf(holder)}将卸任此职位。`) : "");
  }
  (board || membership).addEventListener("change", update);
  position.onchange = () => {
    const own = leadDepartments[position.value];
    if (departments.some(d => d.id === own)) department.value = own;
    update();
  };
  update();
}

export function mountStructure(panel, { type, settings, rows, access, t, roles, save, manage }) {
  const roster = rows.filter(row => row.role === "student" && ["member", "board"].includes(row.membership));
  const departments = type === "departments";
  function paint(message = "") {
    panel.className = "structure";
    panel.innerHTML = `<div class="structure-kicker">${departments ? t("UFCSA Board", "UFCSA 理事会") : t("Admin portal", "管理后台")}</div>
      <h2>${departments ? t("Departments", "部门") : t("Role permissions", "角色权限")}</h2>
      <p>${departments
        ? t("Use Manage to assign members and board officers to departments.", "点击管理，为会员及理事会成员分配部门。")
        : t("The President sets role limits. Web Managers can adjust Web Editor permissions within their own access. Individual restrictions still apply.", "会长设置角色权限上限。网站主管可以在自己的权限内调整网站编辑权限。个人权限限制仍生效。")}</p>
      <div role="status">${message}</div>`;
    if (departments) drawDepartments();
    else drawPermissions();
  }

  async function submit(form, data) {
    const submit = form.querySelector("button[type=submit]");
    const output = form.querySelector("output");
    submit.disabled = true;
    output.textContent = t("Saving…", "保存中…");
    try {
      settings = await save({ ...data, revision: settings.revision });
      paint(t("Saved changes.", "修改已保存。"));
    } catch (error) {
      output.textContent = ({
        current: t("Check your current password.", "请检查当前密码。"),
        assigned: t("Reassign members before removing this department.", "请先调动该部门的成员。"),
        duplicate: t("That department already exists.", "该部门已存在。"),
        stale: t("Settings have changed. Reload before editing.", "设置已更新，请刷新后编辑。"),
        denied: t("You cannot grant these permissions.", "您无法授予这些权限。"),
        limit: t("Please retry in one minute.", "请在一分钟后重试。"),
      })[error.message] || t("Could not save changes.", "无法保存修改。");
      submit.disabled = false;
    }
  }

  function drawDepartments() {
    function departmentForm(parent, item, remove = false) {
      const form = document.createElement("form");
      const label = remove ? t("Confirm removal", "确认删除") : item ? t("Rename", "重命名") : t("Add department","添加部门");
      form.innerHTML = `${remove ? "" : `<input aria-label="${t("Department name (English)", "部门英文名称")}" name="name" maxlength="60" required placeholder="${t("English name", "英文名称")}" value="${esc(item?.name || "")}">
        <input aria-label="${t("Department name (Chinese)", "部门中文名称")}" name="nameZh" maxlength="60" placeholder="${t("Chinese name (optional)", "中文名称（选填）")}" value="${esc(item?.nameZh || "")}">`}
        <button type="submit" class="btn">${label}</button>
        ${item ? `<button type="button">${t("Cancel", "取消")}</button>` : ""}<output></output>`;
      form.onsubmit = event => {
        event.preventDefault();
        submit(form, { action: remove ? "remove" : item ? "rename" : "add", id: item?.id,
          name: form.elements.name?.value, nameZh: form.elements.nameZh?.value });
      };
      if (item) form.querySelector("button[type=button]").onclick = () => paint();
      parent.append(form);
      if (item) form.querySelector("input")?.focus();
    }
    departmentForm(panel);
    for (const item of [...settings.departments, { id: "", name: t("No department", "未分配部门") }]) {
      const members = roster.filter(row => row.department === item.id);
      if (!item.id && !members.length && settings.departments.length) continue;
      const section = document.createElement("section");
      section.innerHTML = `<div class="department-heading"><h3>${esc(departmentLabel(item, t))} · ${members.length}</h3>
        ${item.id ? `<button>${t("Rename", "重命名")}</button><button ${members.length ? "disabled" : ""}>${t("Remove", "删除")}</button>` : ""}</div>`;
      panel.append(section);
      section.querySelectorAll("button").forEach((button, i) => button.onclick = () => {
        const heading = section.firstElementChild;
        heading.replaceChildren();
        departmentForm(heading, item, i === 1);
      });
      if (!members.length) section.insertAdjacentHTML("beforeend", `<p>${t("No members assigned.", "暂无成员。")}</p>`);
      for (const [key, label] of Object.entries({ ...positions, member: ["UFCSA Member", "UFCSA 会员"] })) {
        for (const row of members.filter(member => (member.membership === "board" ? member.position : "member") === key)) {
          const line = document.createElement("div");
          line.className = "department-member";
          line.innerHTML = `<span>${esc(nameOf(row))}</span><span>${t(...label)}${row.title ? " · " + esc(row.title) : ""}</span>
            <button>${t("Manage", "管理")}</button>`;
          line.querySelector("button").onclick = () => manage(row);
          section.append(line);
        }
      }
    }
  }

  function drawPermissions() {
    const capabilities = {
      students: t("Users & board", "用户与理事会"),
      admins: t("Admin accounts", "管理员账号"),
      edit: t("Drafts & media", "草稿与媒体"),
      upload: t("Upload", "上传"),
      publish: t("Publish", "发布"),
    };
    const table = document.createElement("div");
    table.className = "permission-table";
    table.innerHTML = `<table><thead><tr><th>${t("Portal role","后台角色")}</th>${Object.values(capabilities).map(label => `<th>${label}</th>`).join("")}<th></th></tr></thead><tbody></tbody></table>`;
    panel.append(table);
    const controls = document.createElement("div");
    for (const [level, label] of Object.entries(roles)) {
      const limits = settings.roles[level];
      const tr = table.querySelector("tbody").insertRow();
      const president = level === "president";
      const allowed = { students: level === "manager", ...limits };
      tr.innerHTML = `<th scope="row">${t(...label)}</th>` + Object.keys(capabilities).map(key =>
        `<td>${president || allowed[key] ? `<span class="yes">${t("Yes", "是")}</span>` :
          level === "manager" && key === "admins" ? t("Delegated", "需授权") : t("No", "否")}</td>`).join("");
      const cell = tr.insertCell();
      if (limits && (level === "editor" || access.level === "president")) {
        const button = document.createElement("button");
        button.textContent = t("Edit", "编辑");
        button.setAttribute("aria-label", button.textContent + " " + t(...label));
        button.onclick = () => editRole(level, limits);
        cell.append(button);
      }
    }
    panel.append(controls);
    panel.insertAdjacentHTML("beforeend", `<p>${t("Viewers can read the public website. Admin accounts, version history and storage require the President or a delegated manager.", "只读用户可以浏览公开网站。管理员账号、版本历史和存储仅限会长或已获授权的网站主管。")}</p>`);

    function editRole(level, limits) {
      const form = document.createElement("form");
      form.innerHTML = `<h3>${t(...roles[level])}</h3>
        <p>${t("Changes affect every account with this role immediately.", "更改将立即影响所有拥有该角色的账号。")}</p>
        ${["edit","upload","publish"].map(key => `<label><input type="checkbox" name="${key}" ${limits[key] ? "checked" : ""}> ${capabilities[key]}</label>`).join("")}
        <input type="password" autocomplete="current-password" name="current" placeholder="${t("Your current password","您的当前密码")}" required aria-label="${t("Your current password","您的当前密码")}">
        <button type="submit" class="btn">${t("Save permissions","保存权限")}</button>
        <button type="button">${t("Cancel","取消")}</button><output></output>`;
      controls.replaceChildren(form);
      const { edit, upload, publish, current } = form.elements;
      const sync = () => {
        if (!edit.checked) upload.checked = publish.checked = false;
        for (const box of [edit, upload, publish])
          box.disabled = (box !== edit && !edit.checked) || (!access[box.name] && !limits[box.name]);
      };
      edit.onchange = sync;
      sync();
      form.querySelector('button[type=button]').onclick = () => controls.replaceChildren();
      form.onsubmit = event => {
        event.preventDefault();
        submit(form, { action: "role", level, current: current.value,
          limits: { edit: edit.checked, upload: upload.checked, publish: publish.checked } });
      };
      form.querySelector("input:enabled")?.focus();
    }
  }
  paint();
}
