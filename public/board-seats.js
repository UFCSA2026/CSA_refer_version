import { api, auth } from "./members.js";
import { pickPhoto } from "./media-library.js";
import { aboutPageFor, boardPositions, boardSeat, namesPerson, personName } from "./organization-page.js";
import { optimizeImage } from "./photo-upload.js";

const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const person = `<svg viewBox="0 0 80 80" fill="currentColor" aria-hidden="true"><circle cx="40" cy="32" r="14"/><path d="M12 80c2-19 13-28 28-28s26 9 28 28z"/></svg>`;
const face = (src) => `<span class="seat-photo">${src ? `<img src="${esc(src)}" alt="">` : person}</span>`;

// The eight board positions shown on the About page. Saving one publishes it.
export async function mountSeats(root, { rows, access, t, changed }) {
  const response = await fetch("/api/site", { cache: "no-store" });
  if (!response.ok) throw Error("site");
  const about = aboutPageFor((await response.json()).data);
  if (!root.isConnected) return;
  const roster = rows.filter((row) => row.role === "student" && ["member", "board"].includes(row.membership));
  const holder = (position) => roster.find((row) => row.membership === "board" && row.position === position);
  const twins = (row) => roster.some((other) => other !== row && nameOf(other) === nameOf(row));
  const nameOf = (row) => personName(row.profile) || row.user;

  root.innerHTML = `<div class="seat-heading"><p>${access.publish
    ? t("Choose who holds each position and add a photo. Saving updates the About page right away.", "选择各职位的成员并添加照片，保存后立即显示在“关于我们”页面。")
    : t("Changing these positions needs permission to publish the website.", "修改职位需要网站发布权限。")}</p>
    <a href="/${t("en", "zh")}/about#about" target="_blank" rel="noopener">${t("View the About page", "查看关于我们页面")} ↗</a></div>
    <ul class="seats">${Object.entries(boardPositions).map(([position, label]) => {
      const shown = boardSeat(about, position);
      return `<li>${face(shown?.image)}<h3>${t(...label)}</h3><p>${esc(shown?.name) || t("Open", "空缺")}</p>
        <button type="button" class="outlined" data-seat="${position}" ${access.publish ? "" : "disabled"} aria-label="${(shown?.name ? t("Edit", "编辑") : t("Assign", "指定")) + " · " + t(...label)}">${shown?.name ? t("Edit", "编辑") : t("Assign", "指定")}</button></li>`;
    }).join("")}</ul>`;
  for (const button of root.querySelectorAll("[data-seat]")) button.onclick = () => edit(button.dataset.seat);

  function edit(position) {
    const shown = boardSeat(about, position);
    const holding = holder(position);
    let image = shown?.image || "", preview = image, busy = 0, local;
    const dialog = document.createElement("dialog");
    dialog.className = "member account-action seat-dialog";
    dialog.setAttribute("aria-labelledby", "seat-title");
    const options = (membership, label) => {
      const people = roster.filter((row) => row.membership === membership).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
      return people.length ? `<optgroup label="${label}">${people.map((row) => {
        const other = row.membership === "board" && row.position !== position && boardPositions[row.position];
        return `<option value="${esc(row.user)}">${esc(nameOf(row) + (twins(row) ? " (" + row.user + ")" : ""))}${other ? " · " + t(...other) : ""}</option>`;
      }).join("")}</optgroup>` : "";
    };
    dialog.innerHTML = `<button type="button" aria-label="${t("Close", "关闭")}">×</button>
      <form class="sheet"><h3 id="seat-title">${t(...boardPositions[position])}</h3>
      <label>${t("Person", "成员")}<select name="user">
        <option value="open">${t("Open: nobody yet", "空缺：暂无人选")}</option>
        <option value="">${t("Someone without an account", "没有账号的成员")}</option>
        ${options("board", t("UFCSA Board", "UFCSA 理事会"))}${options("member", t("UFCSA Members", "UFCSA 会员"))}</select></label>
      <p>${t("Not listed? Make them a UFCSA Member first, under All users → Manage → Membership.", "名单中没有？请先在“所有用户 → 管理 → 会员身份”中设为 UFCSA 会员。")}</p>
      <fieldset class="board-fields"><label>${t("Name on the About page", "“关于我们”页面显示的姓名")}<input name="name" maxlength="100" required></label>
      <div class="seat-picture">${face(preview)}<div class="row-actions">
        <label class="btn seat-upload">${t("Upload photo", "上传照片")}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" ${access.upload ? "" : "disabled"}></label>
        <button type="button" class="outlined" data-library>${t("Media library", "媒体库")}</button>
        <button type="button" class="remove" data-remove>${t("Remove photo", "移除照片")}</button></div></div></fieldset>
      <p class="seat-note" role="status"></p>
      <div class="row-actions"><button class="btn">${t("Save and publish", "保存并发布")}</button></div><output></output></form>`;
    root.append(dialog);
    const form = dialog.querySelector("form"), output = dialog.querySelector("output"), note = dialog.querySelector(".seat-note");
    const { user, name } = form.elements, fields = dialog.querySelector("fieldset"), submit = form.querySelector(".row-actions .btn:not(.seat-upload)");
    const picture = (path, src = path) => {
      image = path;
      preview = src;
      dialog.querySelector(".seat-photo").outerHTML = face(preview);
      dialog.querySelector("[data-remove]").hidden = !image;
    };
    const working = async (work) => {
      busy++;
      submit.disabled = true;
      output.textContent = t("Loading photo…", "正在加载照片…");
      try {
        await work();
        output.textContent = "";
      } catch (error) {
        output.textContent = error.name === "AbortError" ? "" : error.message || t("Couldn’t add this photo.", "无法添加此照片。");
      }
      submit.disabled = --busy > 0;
    };
    const show = (blob) => {
      URL.revokeObjectURL(local);
      return local = URL.createObjectURL(blob);
    };
    const chosen = () => roster.find((row) => row.user === user.value);
    const describe = () => {
      const row = chosen(), open = user.value === "open";
      fields.hidden = fields.disabled = open;
      const replaced = shown?.name && (holding ? holding !== row : open || (row && !namesPerson(shown.name, row.profile)));
      const from = row?.membership === "board" && row.position !== position && boardPositions[row.position];
      note.textContent = [
        replaced && (holding ? t(`${shown.name} will leave this position and stay on the board.`, `${shown.name}将卸任此职位，仍保留理事会成员身份。`)
          : t(`This replaces ${shown.name} on the About page.`, `“关于我们”页面上的${shown.name}将被替换。`)),
        from && t(`${nameOf(row)} moves here from ${from[0]}, which becomes open.`, `${nameOf(row)}将从${from[1]}调任至此，原职位空缺。`),
        row?.membership === "member" && t(`${nameOf(row)} will be added to the board.`, `${nameOf(row)}将加入理事会。`),
      ].filter(Boolean).join(" ");
    };
    user.onchange = () => {
      const row = chosen();
      // Bring along what the About page already shows for this person.
      const current = row && (row === holding || (!holding && namesPerson(shown?.name, row.profile)) ? shown
        : row.membership === "board" && boardPositions[row.position] && boardSeat(about, row.position));
      name.value = current?.name || (row ? nameOf(row) : "");
      picture(current?.image || "");
      describe();
    };
    user.value = holding?.user ?? (shown?.name ? "" : "open");
    name.value = shown?.name || "";
    picture(image);
    describe();

    dialog.querySelector("[type=file]").onchange = ({ target }) => {
      const file = target.files[0];
      target.value = "";
      if (file) working(async () => {
        const photo = await optimizeImage(file, { t, aspect: 1 });
        const result = await fetch("/api/media", { method: "POST", headers: { ...auth(), "Content-Type": photo.type }, body: photo });
        if (!result.ok) throw Error(t("Upload failed. Try a smaller photo.", "上传失败，请选择较小的照片。"));
        picture((await result.json()).path, show(photo));
      });
    };
    dialog.querySelector("[data-library]").onclick = () => pickPhoto(access, t, async (photo) => {
      if (photo.published) return picture(photo.path);
      const result = await fetch("/api/media/" + photo.id, { headers: auth() });
      if (!result.ok) throw Error(t("Photo unavailable", "图片不可用"));
      picture(photo.path, show(await result.blob()));
    });
    dialog.querySelector("[data-remove]").onclick = () => picture("");
    dialog.querySelector("button").onclick = () => dialog.close();
    dialog.onclose = () => {
      URL.revokeObjectURL(local);
      dialog.remove();
    };
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (busy) return;
      const open = user.value === "open";
      submit.disabled = true;
      output.textContent = t("Saving…", "保存中…");
      try {
        await api("board", { position, user: open ? "" : user.value, name: open ? "" : name.value.trim(), image: open ? "" : image });
        dialog.close();
        await changed(t(...boardPositions[position]));
      } catch (error) {
        submit.disabled = false;
        output.textContent = {
          image: t("This photo is no longer available. Choose another one.", "此照片已不可用，请重新选择。"),
          person: t("This person is no longer a UFCSA member. Reload the list.", "此人已不是 UFCSA 会员，请刷新列表。"),
          publish: t("You need permission to publish the website.", "您没有网站发布权限。"),
          denied: t("Sign in again to continue.", "请重新登录。"),
          limit: t("Wait a minute before trying again.", "请稍等一分钟。"),
        }[error.message] || t("Could not save. Try again.", "保存失败，请重试。");
      }
    };
    dialog.showModal();
  }
}
