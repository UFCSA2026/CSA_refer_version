import { eventTerm } from "./event-calendar.js";
import { mediaOrderLimit, mediaShelves, mediaSorter, videoSizeLimit } from "./layout.js";
import { api, auth } from "./members.js";
import { optimizeImage } from "./photo-upload.js";

export async function resolvePhoto(name) {
  const photo = await api("library?name=" + encodeURIComponent(name));
  if (!photo.type.startsWith("image/")) throw Error("image-required");
  return photo;
}
const address = (row) => location.origin + row.url;

function el(parent, tag, cls, text) {
  const item = document.createElement(tag);
  if (cls) item.className = cls;
  if (text) item.textContent = text;
  parent.append(item);
  return item;
}
function action(parent, text, fn, cls = "") {
  const item = el(parent, "button", cls, text);
  item.type = "button";
  item.onclick = fn;
  return item;
}
function modal(title, t) {
  const dialog = el(document.body, "dialog", "media-modal");
  dialog.setAttribute("aria-label", title);
  const top = el(dialog, "div", "media-heading");
  el(top, "h2", "", title);
  action(top, t("Close", "关闭"), () => dialog.close(), "media-close");
  dialog.addEventListener("close", () => dialog.remove());
  dialog.showModal();
  return dialog;
}

export function confirmDeletion(title, message, t, label = t("Delete", "删除")) {
  const dialog = el(document.body, "dialog", "media-delete-dialog");
  dialog.setAttribute("aria-label", title);
  el(dialog, "h2", "", title);
  el(dialog, "p", "", message);
  const controls = el(dialog, "div", "media-delete-actions");
  const cancel = action(controls, t("Cancel", "取消"), () => dialog.close());
  cancel.autofocus = true;
  action(controls, label, () => dialog.close("delete"), "media-delete-confirm");
  return new Promise(resolve => {
    dialog.addEventListener("close", () => {
      const confirmed = dialog.returnValue === "delete";
      dialog.remove();
      resolve(confirmed);
    }, { once: true });
    dialog.showModal();
  });
}

export function pickPhoto(access, t, onSelect) {
  const dialog = modal(t("Choose a photo", "选择图片"), t);
  mountLibrary(dialog, access, t, async (photo) => {
    await onSelect(photo);
    dialog.close();
  });
}

async function upload(blob, slug, publish, folder) {
  const params = new URLSearchParams({
    library: "1",
    folder,
    slug,
    publish: publish ? "1" : "0",
  });
  const res = await fetch("/api/media?" + params, {
    method: "POST",
    headers: { ...auth(), "Content-Type": blob.type },
    body: blob,
  });
  if (!res.ok)
    throw Error(
      res.status === 409 ? "taken" : res.status === 400 ? "invalid" : "upload",
    );
  return res.json();
}

// Every category, in the order the library shows them. A category with a `shelf` holds
// files directly: `shelf` is the start of their URLs and its address in the library.
function categoriesOf(folders, t) {
  const looks = {
    "past-events": ["🎞️", t("Pictures and videos of events that are over", "已结束活动的图片和视频")],
    "event-posters": ["🎨", t("Posters for events", "活动宣传海报")],
    "event-misc": ["🎈", t("Other pictures and files for events", "活动的其他图片与文件")],
    "post-covers": ["📰", t("Cover pictures of posts", "文章封面图片")],
    organizations: ["🏛️", t("Student groups, schools and associations", "学生组织、学校与协会")],
    sponsors: ["🤝", t("Sponsor and partner logos", "赞助商与合作伙伴标志")],
    components: ["🧩", t("Icons, badges and other pieces of the website", "图标、徽章等网站组件")],
  };
  return [
    { id: "events", name: t("Events", "活动"), icon: "📅", note: t("Photos and videos, one folder per event", "按活动分文件夹的图片和视频") },
    ...mediaShelves.map(([id, name]) => ({ id, name: t(...name), icon: looks[id][0], note: looks[id][1], shelf: id })),
    { id: "board", name: t("Board", "理事会"), icon: "👥", note: t("Board and member photos", "理事会与成员照片") },
    ...folders.filter((folder) => folder.isCategory).map((folder) => ({
      id: folder.id, name: t(folder.name, folder.nameZh || folder.name), icon: "🏷️", note: "", shelf: folder.segment || folder.id, custom: true,
    })),
    { id: "general", name: t("Others", "其他"), icon: "🗂️", note: t("Everything else", "其他所有文件") },
  ];
}
function categoryIn(categories, folder) {
  const id = folder.isCategory ? folder.id : folder.category || (folder.id === "board" ? "board" : "general");
  return categories.find((item) => item.id === id) || categories.at(-1);
}

const newFolder = "new";
function folderSelect(form, folders, current, t, canAdd = false) {
  const label = el(form, "label", "", t("Folder", "文件夹"));
  const select = el(label, "select");
  el(select, "option", "", t("Unfiled", "未归档")).value = "";
  if (canAdd) el(select, "option", "", "+ " + t("New folder…", "新建文件夹…")).value = newFolder;
  const categories = categoriesOf(folders, t);
  for (const category of categories) {
    const inside = folders.filter((folder) => categoryIn(categories, folder) === category);
    if (!inside.length) continue;
    const group = el(select, "optgroup");
    group.label = category.name;
    // The category itself comes before its folders.
    for (const folder of inside.sort((a, b) => (b.id === category.id) - (a.id === category.id)))
      el(group, "option", "", folder.id === category.id ? category.name : folder.name).value = folder.id;
  }
  select.value = current === "all" ? "" : current;
  return select;
}
function addPlace(folders, t, save, category, isCategory = false) {
  const dialog = modal(isCategory ? t("Add category", "添加分类") : t("Add folder", "添加文件夹"), t);
  dialog.classList.add("media-edit");
  const form = el(dialog, "form");
  const input = (text) => {
    const control = el(el(form, "label", "", text), "input");
    control.maxLength = 60;
    return control;
  };
  const name = input(isCategory ? t("English name", "英文名称") : t("Folder name", "文件夹名称"));
  name.required = !isCategory;
  const nameZh = isCategory ? input(t("Chinese name", "中文名称")) : null;
  if (isCategory) el(form, "p", "", t("One name is enough. The other language will show it too.", "填写一个即可，另一种语言会显示相同名称。"));
  const status = el(form, "output");
  const submit = el(form, "button", "btn", isCategory ? t("Create category", "创建分类") : t("Create folder", "创建文件夹"));
  name.focus();
  form.onsubmit = async (event) => {
    event.preventDefault();
    submit.disabled = true;
    try {
      save(await api("library", isCategory ? { action: "add-category", name: name.value, nameZh: nameZh.value }
        : { action: "add-folder", name: name.value, category: category || "general" }));
      dialog.close();
    } catch (error) {
      status.textContent = error.message === "taken" ? t("That name is already used.", "此名称已被使用。")
        : t("Check the name and try again. Names can't contain slashes.", "请检查名称后重试，名称不能包含斜杠。");
    } finally {
      submit.disabled = false;
    }
  };
}
// Moves one or more files, into a new folder if wanted.
function moveMedia(files, folders, t, category, onFolder, onMoved) {
  const dialog = modal(files.length === 1 ? t("Move to folder", "移动到文件夹") : t(`Move ${files.length} files`, `移动 ${files.length} 个文件`), t);
  dialog.classList.add("media-edit");
  const form = el(dialog, "form");
  const same = files.every((row) => row.folder === files[0].folder);
  const place = folderSelect(form, folders, same ? files[0].folder : "", t, true);
  const extra = el(form, "div", "media-new-folder");
  const name = el(el(extra, "label", "", t("Folder name", "文件夹名称")), "input");
  name.maxLength = 60;
  const parent = el(el(extra, "label", "", t("Category", "分类")), "select");
  for (const item of categoriesOf(folders, t)) el(parent, "option", "", item.name).value = item.id;
  parent.value = category || "general";
  const hint = el(form, "p", "", t("Public images in an event's folder show in that event's gallery.", "活动文件夹中已公开的图片会显示在该活动的相册中。"));
  place.onchange = () => {
    extra.hidden = place.value !== newFolder;
    name.required = !extra.hidden;
    hint.hidden = folders.find((folder) => folder.id === place.value)?.category !== "events";
    if (!extra.hidden) name.focus();
  };
  place.onchange();
  const status = el(form, "output");
  const submit = el(form, "button", "btn", t("Move", "移动"));
  place.focus();
  form.onsubmit = async (event) => {
    event.preventDefault();
    submit.disabled = true;
    try {
      let folder = place.value;
      if (folder === newFolder) {
        const added = await api("library", { action: "add-folder", name: name.value, category: parent.value });
        onFolder(added);
        // Kept as the choice, so another try doesn't make the folder twice.
        const option = el(place, "option", "", added.name);
        option.value = folder = added.id;
        place.value = folder;
        place.onchange();
      }
      const moved = [];
      for (let i = 0; i < files.length; i += 100) {
        const { items } = await api("library", { action: "move", ids: files.slice(i, i + 100).map((row) => row.id), folder });
        moved.push(...items);
      }
      onMoved(moved, place.selectedOptions[0].textContent);
      dialog.close();
    } catch (error) {
      status.textContent = error.message === "taken" ? t("That name is already used.", "此名称已被使用。")
        : t("Check the folder and try again.", "请检查文件夹后重试。");
    } finally {
      submit.disabled = false;
    }
  };
}
function editMedia(row, access, t, onSave, video, folders, current) {
  const dialog = modal(
    row
      ? t("Edit URL", "编辑网址")
      : video
        ? t("Upload video", "上传视频")
        : t("Upload photo", "上传图片"),
    t,
  );
  dialog.classList.add("media-edit");
  const form = el(dialog, "form");
  const preview = el(form, video ? "video" : "img", "media-preview");
  if (video) {
    preview.controls = true;
    preview.playsInline = true;
  }
  preview.alt = "";
  preview.hidden = true;
  const file = el(form, "input");
  file.type = "file";
  file.accept = video
    ? "video/mp4,video/webm"
    : "image/jpeg,image/png,image/webp,image/avif";
  file.hidden = !!row;
  file.required = !row;
  const eventUpload = !row && folders.some(folder =>
    folder.id === current && folder.category === "events");
  const batch = eventUpload && !video;
  file.multiple = batch;
  if (!row)
    el(
      form,
      "p",
      "",
      video
        ? t("MP4 or WebM · up to 90 MB", "MP4 或 WebM · 最大 90 MB")
        : t(
            "JPEG, PNG, WebP or AVIF · up to 25 MB",
            "JPEG、PNG、WebP 或 AVIF · 最大 25 MB",
          ),
    );
  const destination = row ? null : folderSelect(form, folders, current, t);
  if (eventUpload) destination.closest("label").hidden = true;
  const label = el(form, "label", "", t("Custom URL", "自定义网址"));
  label.hidden = batch;
  const url = el(label, "span", "media-address");
  el(url, "span", "", location.host + "/media/");
  const slug = el(url, "input");
  slug.placeholder = "spring-festival";
  slug.maxLength = 240;
  slug.required = !batch;
  slug.value = row?.slug || "";
  // Files in a category such as Sponsors get a URL that starts with the category.
  const categories = categoriesOf(folders, t);
  let route = "";
  const setRoute = () => {
    const folder = folders.find((item) => item.id === destination?.value);
    const shelf = folder && categoryIn(categories, folder).shelf;
    const next = shelf ? shelf + "/" : "";
    if (slug.value.startsWith(route)) slug.value = next + slug.value.slice(route.length);
    route = next;
  };
  if (destination) {
    destination.onchange = setRoute;
    setRoute();
  }
  slug.oninput = () => {
    slug.value = slug.value.toLowerCase().replace(/ /g, "-");
  };
  el(
    form,
    "p",
    "",
    t(
      "Use lowercase letters, numbers and hyphens. Separate path segments with slashes. Previous links keep working.",
      "请使用小写英文字母、数字和短横线，可用斜杠分隔路径。旧链接仍有效。",
    ),
  );
  let publish;
  if (!row) {
    if (access.publish) {
      const option = el(form, "label", "media-check");
      publish = el(option, "input");
      publish.type = "checkbox";
      el(
        option,
        "span",
        "",
        t("Make this URL public immediately", "立即公开此链接"),
      );
    }
    el(
      form,
      "p",
      "",
      t(
        "Website editors can see library uploads. Visitors can only see published files.",
        "网站编辑可查看媒体库中的文件，访客仅可查看已公开的文件。",
      ),
    );
  }
  const status = el(form, "output");
  const save = el(
    form,
    "button",
    "btn",
    row ? t("Save URL", "保存网址") : t("Upload", "上传"),
  );
  let previewURL;
  let prepared = new Map(), preparing = false;
  const adjust = action(form, t("Adjust crop", "调整裁剪"), () => file.onchange(), "outlined");
  adjust.hidden = !!row || video;
  adjust.disabled = true;
  file.onchange = async () => {
    const picked = file.files[0];
    prepared = new Map();
    if (previewURL) URL.revokeObjectURL(previewURL);
    preview.hidden = !picked;
    if (!picked) return;
    previewURL = URL.createObjectURL(picked);
    preview.src = previewURL;
    slug.value =
      route + (picked.name
        .replace(/\.[^.]+$/, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 80)
        .replace(/^-|-$/g, "") || "photo-" + Date.now());
    status.textContent = "";
    if (!video) {
      preparing = true;
      save.disabled = true;
      adjust.disabled = true;
      file.disabled = true;
      try {
        for (const selected of file.files) {
          const photo = await optimizeImage(selected, { t });
          if (!dialog.isConnected) return;
          prepared.set(selected, photo);
        }
        URL.revokeObjectURL(previewURL);
        previewURL = URL.createObjectURL(prepared.get(picked));
        preview.src = previewURL;
        status.textContent = t("Photo preview ready. Upload when you are happy with the crop.", "图片预览已准备好，确认裁剪后点击上传。");
      } catch (error) {
        prepared.clear();
        file.value = "";
        preview.hidden = true;
        status.textContent = error.name === "AbortError" ? t("Photo editing cancelled.", "已取消图片编辑。") :
          t("Could not prepare this image. Try another file.", "无法处理此图片，请尝试其他文件。");
      } finally {
        preparing = false;
        save.disabled = file.disabled = false;
        adjust.disabled = !file.files.length;
      }
    }
  };
  dialog.addEventListener("close", () => {
    if (previewURL) URL.revokeObjectURL(previewURL);
  });
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (save.disabled || preparing) return;
    const name = slug.value;
    const invalid = t(
      "Choose a short, unique URL using letters, numbers and single hyphens.",
      "请使用英文字母、数字和单个短横线设置唯一网址。",
    );
    if (!batch && (name.split("/").some(part => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(part) || /^[a-f0-9]{32}$/.test(part)))) {
      status.textContent = invalid;
      return;
    }
    if (
      video &&
      !row &&
      (file.files[0].size > videoSizeLimit ||
        !["video/mp4", "video/webm"].includes(file.files[0].type))
    ) {
      status.textContent = t(
        "Choose an MP4 or WebM up to 90 MB.",
        "请选择不超过 90 MB 的 MP4 或 WebM 文件。",
      );
      return;
    }
    const makePublic = !!publish?.checked;
    status.textContent = t("Saving…", "保存中…");
    dialog.inert = true;
    save.disabled = true;
    dialog.oncancel = (e) => e.preventDefault();
    try {
      if (batch) {
        let failed = 0;
        const files = [...file.files];
        for (const [index, selected] of files.entries()) {
          status.textContent = `${index + 1} / ${files.length}`;
          try {
            onSave(await upload(prepared.get(selected), "", makePublic, current));
          } catch (error) {
            if (error.name === "AbortError") throw error;
            failed++;
          }
        }
        file.value = "";
        if (!failed) dialog.close();
        else status.textContent = t(`${failed} of ${files.length} uploads failed. Select the failed files to retry.`,
          `${files.length} 张图片中有 ${failed} 张上传失败，请选择失败的文件重试。`);
        return;
      }
      const saved = row
        ? await api("library", { action: "rename", id: row.id, slug: name })
        : await upload(
            video ? file.files[0] : prepared.get(file.files[0]),
            name,
            makePublic,
            destination.value,
          );
      onSave(saved);
      dialog.close();
    } catch (error) {
      if (error.name === "AbortError") {
        status.textContent = t("Upload cancelled. You can choose another image or try again.", "已取消上传，可以重新选择图片或再次尝试。");
        return;
      }
      status.textContent =
        error.message === "taken"
          ? t("That URL is taken. Choose another.", "此网址已被使用，请更换。")
          : error.message === "invalid"
            ? invalid
            : t(
                "Could not save. Check the file and your permissions.",
                "保存失败，请检查文件与权限。",
              );
    } finally {
      dialog.inert = false;
      save.disabled = false;
      dialog.oncancel = null;
    }
  };
}

export function mountLibrary(root, access, t, select, mediaType = "images") {
  if (!select) root.replaceChildren();
  const wrap = el(root, "div", "media-library");
  const video = mediaType === "videos";
  let folders = [],
    current = select ? "all" : null,
    category = null,
    eventType = null;
  const heading = el(wrap, "div", "media-heading");
  if (!select) {
    const titles = el(heading, "div", "media-title");
    el(titles, "h2", "", t("Media Library", "媒体库"));
    el(titles, "p", "", t("Photos and videos for the website. Files stay private until you publish their URL.", "网站使用的图片和视频。文件在公开网址前保持私密。"));
  }
  const actions = el(heading, "div", "media-actions");
  const folderList = () => folders.filter(folder => !folder.isCategory);
  const addFolder = (folder) => {
    folders.push(folder);
    render();
  };
  const add = action(
      actions,
      "+ " + t("Add folder", "添加文件夹"),
      () => addPlace(folders, t, addFolder, category, !category && !select),
      "outlined",
    );
  const uploadButton = action(
      actions,
      "+ " +
        (video ? t("Upload video", "上传视频") : t("Upload photo", "上传图片")),
      () => editMedia(null, access, t, saved, video, folders, current),
      "btn",
    );
  add.disabled = uploadButton.disabled = true;
  uploadButton.hidden = !select;
  const videoUpload = !select && !video ? action(actions, "+ " + t("Upload video", "上传视频"),
    () => editMedia(null, access, t, saved, true, folders, current), "outlined") : null;
  if (videoUpload) videoUpload.hidden = true;
  // A div with role="navigation": the site's own nav styles (hidden on small screens) don't apply.
  // The path (or the picker's folders) and the search stay in view while the pictures scroll.
  const pinned = el(wrap, "div", "media-pinned");
  const trail = select ? null : el(pinned, "div", "media-trail");
  if (trail) {
    trail.setAttribute("role", "navigation");
    trail.setAttribute("aria-label", t("Location in the media library", "媒体库位置"));
  }
  const bar = el(select ? pinned : wrap, "div", "folder-bar");
  let categories = categoriesOf(folders, t);
  // These categories open straight to their files; the others open to their folders.
  const openCategory = (item) => {
    category = item.id;
    chooseFolder(item.shelf ? item.id : null);
  };
  const atShelf = () => Boolean(category) && current === category && Boolean(categories.find((item) => item.id === category)?.shelf);
  const categoryOf = (folder) => categoryIn(categories, folder).id;
  const plural = (n, one, many, zh) => t(n === 1 ? one : n + " " + many, n + " " + zh);
  const fileCount = (n) => plural(n, "1 file", "files", "个文件");

  // The place in the library lives in the address (#library/events/<folder>/images), so a refresh keeps it.
  const hashKey = select ? null : location.hash.split("/")[0] || "#library";
  function saveLocation() {
    if (!hashKey || !location.hash.startsWith(hashKey)) return;
    const parts = [hashKey];
    if (category) parts.push(categories.find((item) => item.id === category)?.shelf || category);
    if (category && current !== null && !atShelf()) parts.push(current || "unfiled");
    if (eventType) parts.push(eventType === "image" ? "images" : "videos");
    history.replaceState(null, "", location.pathname + location.search + parts.join("/"));
  }
  function restoreLocation() {
    if (!hashKey) return;
    const [, cat, folder, type] = location.hash.split("/");
    const found = categories.find((item) => (item.shelf || item.id) === cat);
    if (!found) return;
    category = found.id;
    if (found.shelf) current = found.id;
    if (folder === undefined) return;
    const id = folder === "unfiled" ? "" : folder;
    if (id && !folderList().some((item) => item.id === id && categoryOf(item) === category)) return;
    current = id;
    if (cat === "events" && ["images", "videos"].includes(type)) eventType = type === "images" ? "image" : "video";
  }

  function chooseFolder(id) {
    current = id;
    eventType = null;
    picked = null;
    limit = 24;
    search.value = "";
    filter.value = "all";
    render();
  }
  function drawTrail() {
    if (!trail) return;
    trail.replaceChildren();
    trail.hidden = !category;
    const steps = [{ label: t("Media Library", "媒体库"), go: () => { category = null; chooseFolder(null); } }];
    const cat = categories.find((item) => item.id === category);
    if (cat) steps.push({ label: cat.name, go: () => openCategory(cat) });
    if (cat && current !== null && !atShelf()) steps.push({
      label: folders.find((folder) => folder.id === current)?.name || t("Unfiled", "未归档"),
      go: () => chooseFolder(current),
    });
    if (eventType) steps.push({ label: eventType === "image" ? t("Images", "图片") : t("Videos", "视频") });
    const list = el(trail, "ol");
    steps.forEach((step, i) => {
      const item = el(list, "li");
      if (i === steps.length - 1) el(item, "span", "", step.label).setAttribute("aria-current", "location");
      else action(item, step.label, step.go);
    });
  }
  function emptyNote(container, title, hint) {
    const note = el(container, "div", "media-empty");
    el(note, "strong", "", title);
    if (hint) el(note, "p", "", hint);
  }
  function card(container, { name, meta, icon, onClick, pressed }) {
    const button = action(container, "", onClick, "media-card-button");
    if (icon) el(button, "span", "media-card-icon", icon).setAttribute("aria-hidden", "true");
    const label = el(button, "span", "media-folder-label");
    el(label, "strong", "", name);
    for (const line of meta.filter(Boolean)) el(label, "small", "", line);
    if (pressed !== undefined) button.setAttribute("aria-pressed", String(pressed));
    return button;
  }
  // The × on a folder, or on a category made here. The files are kept.
  function deleteButton(cell, place, isCategory = false) {
    const label = isCategory ? t("Delete category", "删除分类") : t("Delete folder", "删除文件夹");
    const remove = action(cell, "×", async () => {
      if (!await confirmDeletion(
        t(`Delete “${place.name}”?`, `删除“${place.name}”？`),
        isCategory ? t("Its files will move to Unfiled and keep their URLs. Its folders will move to Others.", "其中的文件将移到“未归档”，网址保持有效；其中的文件夹将移到“其他”。")
          : t("Its files will move to Unfiled and keep their URLs.", "其中的文件将移到“未归档”，网址保持有效。"),
        t,
      )) return;
      remove.disabled = true;
      try {
        await api("library", { action: "delete-folder", id: place.id });
        folders = folders.filter(item => item.id !== place.id);
        for (const folder of folders) if (isCategory && folder.category === place.id) folder.category = "general";
        for (const row of rows.values()) if (row.folder === place.id) row.folder = "";
        render();
        status.textContent = isCategory ? t("Category deleted. Files moved to Unfiled.", "分类已删除，文件已移到未归档。")
          : t("Folder deleted. Files moved to Unfiled.", "文件夹已删除，文件已移到未归档。");
      } catch (error) {
        status.textContent = error.message === "folder-linked"
          ? t("This folder is linked to an event. Choose a different folder in the event editor and save or publish before deleting.",
            "该文件夹已关联活动。请在活动编辑器选择其他文件夹，保存或发布后再删除。")
          : t("Could not delete it. Try again.", "无法删除，请重试。");
        remove.disabled = false;
      }
    }, "media-folder-delete");
    remove.setAttribute("aria-label", label + t(": ", "：") + place.name);
    remove.title = label;
  }
  function drawFolders() {
    categories = categoriesOf(folders, t);
    bar.replaceChildren();
    drawTrail();
    bar.classList.toggle("is-chips", Boolean(select));
    const counts = new Map();
    for (const row of rows.values())
      counts.set(row.folder, (counts.get(row.folder) || 0) + 1);
    if (!select) {
      if (!category) {
        const cards = el(bar, "div", "media-folder-cards is-categories");
        for (const item of categories) {
          const inside = folders.filter((folder) => categoryOf(folder) === item.id);
          let files = inside.reduce((sum, folder) => sum + (counts.get(folder.id) || 0), 0);
          if (item.id === "general") files += counts.get("") || 0;
          const inner = inside.filter((folder) => folder.id !== item.id || !item.shelf).length;
          const cell = el(cards, "div", "media-folder-cell");
          card(cell, {
            name: item.name, icon: item.icon,
            meta: [item.note, (item.shelf && !inner ? "" : plural(inner, "1 folder", "folders", "个文件夹") + " · ") + fileCount(files)],
            onClick: () => openCategory(item),
          });
          if (item.custom && access.upload) deleteButton(cell, { id: item.id, name: item.name }, true);
        }
        return;
      }
      if (current !== null && !atShelf()) {
        if (category === "events" && !eventType) {
          const cards = el(bar, "div", "media-folder-cards is-types");
          const inFolder = [...rows.values()].filter((row) => row.folder === current);
          for (const [type, label, icon] of [["image", t("Images", "图片"), "🖼️"], ["video", t("Videos", "视频"), "🎬"]]) {
            card(cards, {
              name: label, icon,
              meta: [fileCount(inFolder.filter((row) => row.type.startsWith(type + "/")).length)],
              onClick: () => { eventType = type; picked = null; render(); },
            });
          }
        }
        return;
      }
    }
    // The picker leaves out categories without files.
    const options = (select ? folders.filter((folder) => !categories.some((item) => item.shelf && item.id === folder.id) || counts.get(folder.id)) : folderList())
      .filter((folder) => select || (categoryOf(folder) === category && !(atShelf() && folder.id === category)));
    if (select || category === "general") options.unshift({ id: "", name: t("Unfiled", "未归档") });
    if (select) options.unshift({ id: "all", name: t("All files", "全部文件") });

    function addCard(container, folder) {
      if (select) {
        const chip = action(container, folder.isCategory ? t(folder.name, folder.nameZh || folder.name) : folder.name, () => chooseFolder(folder.id), "media-chip");
        chip.setAttribute("aria-pressed", String(current === folder.id));
        el(chip, "span", "", String(folder.id === "all" ? rows.size : counts.get(folder.id) || 0));
        return;
      }
      const cell = el(container, "div", "media-folder-cell");
      card(cell, {
        name: folder.name, icon: "📁",
        meta: [folder.day, fileCount(counts.get(folder.id) || 0)],
        onClick: () => chooseFolder(folder.id),
      });
      if (folder.id && access.upload) deleteButton(cell, folder);
    }

    if (!options.length) {
      if (!atShelf()) emptyNote(bar, t("No folders yet", "还没有文件夹"),
        access.upload ? t("Choose “+ Add folder” to make one.", "点击“+ 添加文件夹”新建一个。") : "");
      return;
    }
    if (select || category !== "events") {
      const container = select ? bar : el(bar, "div", "media-folder-cards");
      for (const folder of options) addCard(container, folder);
      return;
    }

    const semesters = new Map();
    options.sort((a, b) => (b.day || "").localeCompare(a.day || "") || a.name.localeCompare(b.name));
    for (const folder of options) {
      const label = eventTerm(folder.day, t) || t("Undated folders", "未标注日期的文件夹");
      if (!semesters.has(label)) {
        const section = el(bar, "section", "media-semester");
        el(section, "h3", "", label);
        semesters.set(label, el(section, "div", "media-folder-cards"));
      }
      addCard(semesters.get(label), folder);
    }
  }
  const toolbar = el(pinned, "div", "media-toolbar");
  const search = el(toolbar, "input");
  search.type = "search";
  search.placeholder = t("Search by file name or URL", "按文件名或网址搜索");
  search.setAttribute("aria-label", search.placeholder);
  const filter = el(toolbar, "select");
  filter.setAttribute("aria-label", t("Visibility", "可见范围"));
  for (const [value, label] of [
    ["all", t("All visibility", "全部状态")],
    ["public", t("Public", "已公开")],
    ["draft", t("Unpublished", "未公开")],
  ])
    el(filter, "option", "", label).value = value;
  const count = el(toolbar, "span");
  // Ticked files, while several are being selected.
  let picked = null;
  const selectButton = select || !access.upload ? null : action(toolbar, "", () => {
    picked = picked ? null : new Set();
    render();
  }, "media-close");
  const orderHint = el(wrap, "p", "media-order-hint");
  const status = el(wrap, "div", "media-message", t("Loading…", "加载中…"));
  status.setAttribute("role", "status");
  const grid = el(wrap, "div", "media-grid");
  const more = action(
    wrap,
    t("Show more", "查看更多"),
    () => {
      limit += 24;
      render();
    },
    "media-more",
  );
  more.hidden = true;
  const bulk = el(wrap, "div", "media-bulk");
  bulk.setAttribute("role", "group");
  bulk.setAttribute("aria-label", t("Selected files", "已选文件"));
  bulk.hidden = true;
  const pickedRows = () => [...picked].map((id) => rows.get(id)).filter(Boolean);
  function drawBulk() {
    const shown = [...grid.querySelectorAll(".media-pick")];
    for (const box of shown) box.checked = picked.has(box.value);
    bulk.replaceChildren();
    const total = el(bulk, "strong", "", t(picked.size + " selected", "已选 " + picked.size + " 个"));
    total.setAttribute("aria-live", "polite");
    const all = shown.length > 0 && shown.every((box) => box.checked);
    action(bulk, all ? t("Clear", "取消全选") : t("Select all shown", "全选当前显示"), () => {
      for (const box of shown) picked[all ? "delete" : "add"](box.value);
      drawBulk();
    }, "media-close").disabled = !shown.length;
    action(bulk, t("Move or group", "移动或归组"), () => moveMedia(pickedRows(), folders, t, category, addFolder, moved), "media-close").disabled = !picked.size;
    action(bulk, t("Delete", "删除"), removeMany, "media-close media-bulk-delete").disabled = !picked.size;
  }
  let limit = 24;
  const rows = new Map();
  // Folder id → its file ids, as dragged.
  let orders = {};
  // Puts the shown cards' order into the folder's full order, then saves it.
  let saving = Promise.resolve();
  function saveOrder() {
    const folder = current;
    const shown = [...grid.querySelectorAll(".media-card")].map((card) => card.dataset.id);
    const moved = new Set(shown);
    const before = [...rows.values()].filter((row) => row.folder === folder).sort(mediaSorter(orders[folder])).map((row) => row.id);
    const ids = before.map((id) => moved.has(id) ? shown.shift() : id);
    if (ids.join() === before.join()) return;
    orders[folder] = ids;
    status.textContent = t("Saving order…", "正在保存顺序…");
    // One at a time, so the last order wins.
    saving = saving.then(async () => {
      try {
        await api("library", { action: "order", folder, ids });
        if (orders[folder] === ids && current === folder) status.textContent = category === "events" && eventType === "image"
          ? t("Order saved. The event's gallery plays in this order.", "顺序已保存，活动相册将按此顺序播放。") : t("Order saved.", "顺序已保存。");
      } catch {
        if (orders[folder] !== ids) return;
        orders[folder] = before;
        if (current !== folder) return;
        render();
        status.textContent = t("Could not save the order. Try again.", "无法保存顺序，请重试。");
      }
    });
  }
  // Drag a card by its picture (mouse) or its handle (mouse or touch). Arrow keys move it too.
  function sortable(card, thumb, name) {
    const handle = action(thumb, "⠿", () => {}, "media-grip");
    handle.setAttribute("aria-label", t("Reorder ", "调整顺序：") + name + t(". Drag, or use the arrow keys.", "。拖动，或使用方向键。"));
    handle.title = t("Drag to reorder", "拖动调整顺序");
    handle.onkeydown = (event) => {
      const back = ["ArrowLeft", "ArrowUp"].includes(event.key);
      if (!back && !["ArrowRight", "ArrowDown"].includes(event.key)) return;
      event.preventDefault();
      const other = back ? card.previousElementSibling : card.nextElementSibling;
      if (!other) return;
      other[back ? "before" : "after"](card);
      handle.focus();
      saveOrder();
    };
    card.classList.add("is-sortable");
    card.ondragstart = (event) => event.preventDefault();
    thumb.onpointerdown = (event) => {
      const grip = event.target === handle;
      if (event.button || !event.isPrimary || (!grip && (event.pointerType !== "mouse" || event.target.closest("button, video")))) return;
      const start = { x: event.clientX, y: event.clientY };
      const listeners = new AbortController();
      const original = [...grid.children];
      let ghost, point = start, frame;
      function begin() {
        const box = card.getBoundingClientRect();
        ghost = card.cloneNode(true);
        ghost.className = "media-card media-ghost";
        ghost.setAttribute("aria-hidden", "true");
        ghost.inert = true;
        ghost.style.cssText = `width:${box.width}px;height:${box.height}px;left:${box.left}px;top:${box.top}px`;
        wrap.append(ghost);
        card.classList.add("is-moving");
        frame = requestAnimationFrame(scroll);
      }
      function place() {
        ghost.style.translate = `${point.x - start.x}px ${point.y - start.y}px`;
        const over = document.elementFromPoint(point.x, point.y)?.closest(".media-card");
        if (!over || over === card || over.parentElement !== grid) return;
        const cards = [...grid.children];
        // The other cards move around this one: taking it off the page would end a touch.
        const from = cards.indexOf(card), to = cards.indexOf(over);
        if (to < from) card.after(...cards.slice(to, from));
        else card.before(...cards.slice(from + 1, to + 1));
      }
      // Near the top or bottom of the window, the page scrolls along.
      function scroll() {
        const edge = 90, top = Math.max(edge, pinned.getBoundingClientRect().bottom + 20), speed = point.y < top ? Math.max(-edge, point.y - top) : point.y > innerHeight - edge ? point.y - innerHeight + edge : 0;
        if (speed) {
          scrollBy({ top: speed / 5, behavior: "instant" });
          place();
        }
        frame = requestAnimationFrame(scroll);
      }
      function end(keep) {
        listeners.abort();
        cancelAnimationFrame(frame);
        if (!ghost) return;
        ghost.remove();
        card.classList.remove("is-moving");
        if (!grid.contains(card)) return;
        if (keep) saveOrder();
        else {
          const from = original.indexOf(card);
          card.before(...original.slice(0, from));
          card.after(...original.slice(from + 1));
        }
      }
      const on = (type, run) => addEventListener(type, run, { signal: listeners.signal, passive: false });
      on("pointermove", (move) => {
        if (move.pointerId !== event.pointerId) return;
        point = { x: move.clientX, y: move.clientY };
        if (!ghost && Math.hypot(point.x - start.x, point.y - start.y) < 6) return;
        if (!grid.contains(card)) return end(false);
        if (!ghost) begin();
        place();
      });
      on("pointerup", (up) => { if (up.pointerId === event.pointerId) end(true); });
      on("pointercancel", (up) => { if (up.pointerId === event.pointerId) end(false); });
      on("keydown", (key) => { if (key.key === "Escape") end(false); });
    };
  }
  const previews = new Set();
  function release() {
    previews.forEach((url) => URL.revokeObjectURL(url));
    previews.clear();
  }
  if (select) root.addEventListener("close", release);
  else {
    const observer = new MutationObserver(() => {
      if (!wrap.isConnected) {
        release();
        observer.disconnect();
      }
    });
    observer.observe(root, { childList: true });
  }
  async function image(img, row) {
    if (row.published) {
      img.src = row.path;
      return;
    }
    if (row.type.startsWith("video/")) {
      img.hidden = true;
      const play = action(
        img.parentElement,
        t("Preview video", "预览视频"),
        () => {
          play.disabled = true;
          fetch("/api/media/" + row.id, { headers: auth() })
            .then((res) => {
              if (!res.ok) throw Error();
              return res.blob();
            })
            .then((blob) => {
              if (!img.isConnected) return;
              img.src = URL.createObjectURL(blob);
              previews.add(img.src);
              play.remove();
              img.hidden = false;
              img.play().catch(() => {});
            })
            .catch(() => {
              play.disabled = false;
              play.textContent = t("Retry", "重试");
            });
        },
        "media-preview-button",
      );
      return;
    }
    try {
      const res = await fetch("/api/media/" + row.id, { headers: auth() });
      if (!res.ok) throw Error();
      const blob = await res.blob();
      if (!img.isConnected) return;
      img.src = URL.createObjectURL(blob);
      previews.add(img.src);
    } catch {
      img.alt = t("Preview unavailable", "预览不可用");
    }
  }
  const usedPlaces = (where) => where.map((place) =>
    place === "live" ? t("the published website", "已发布的网站")
      : place === "draft" ? t("the website draft", "网站草稿")
        : (place.startsWith("vote:") ? t("the Student Hub vote “", "学生中心评选“") : place.startsWith("raffle:") ? t("the Student Hub raffle “", "学生中心抽奖“") : t("the post “", "文章“")) + place.slice(place.indexOf(":") + 1) + t("”", "”"))
    .join(t(", ", "、"));
  function moved(items, name) {
    const total = items.length;
    for (const row of items) rows.set(row.id, row);
    picked = null;
    render();
    status.textContent = t(`Moved ${total === 1 ? "1 file" : total + " files"} to ${name}`, `已将 ${total} 个文件移到“${name}”`);
  }
  // Removes the ticked files. Files still in use stay, ticked, and the message says where they are used.
  async function removeMany() {
    const files = pickedRows();
    const live = files.filter((row) => row.published).length;
    if (!await confirmDeletion(
      t(`Remove ${files.length === 1 ? "1 file" : files.length + " files"}?`, `删除 ${files.length} 个文件？`),
      (live ? t(`${live} ${live === 1 ? "is" : "are"} public: the URL will stop working and the file will disappear from the website. `, `其中 ${live} 个已公开：网址将失效，并从网站上消失。`) : "") +
        t("Files that a page or post still uses are kept, except partner logos: the partner stays and shows its name. This can't be undone here.",
          "仍被页面或文章使用的文件会保留；合作伙伴标志除外，删除后该合作伙伴将显示名称。此操作无法在这里撤销。"),
      t,
    )) return;
    wrap.inert = true;
    let removed = 0;
    const kept = [];
    for (const [i, row] of files.entries()) {
      status.textContent = t("Removing… ", "正在删除… ") + (i + 1) + " / " + files.length;
      try {
        await api("library", { action: "delete", id: row.id });
        forgetLocalLogo(row.id);
        rows.delete(row.id);
        removed++;
      } catch (error) {
        kept.push(row.url + " — " + (error.message === "media-in-use" ? t("used on ", "正用于") + usedPlaces(error.result?.where || [])
          : t("could not be removed", "无法删除")));
      }
    }
    wrap.inert = false;
    if (!wrap.isConnected) return;
    picked = kept.length ? new Set(files.filter((row) => rows.has(row.id)).map((row) => row.id)) : null;
    render();
    status.textContent = t(`Removed ${removed === 1 ? "1 file" : removed + " files"}.`, `已删除 ${removed} 个文件。`);
    if (kept.length) {
      el(status, "strong", "", t(` Kept ${kept.length}:`, `保留 ${kept.length} 个：`));
      const list = el(status, "ul");
      for (const line of kept) el(list, "li", "", line);
    }
  }
  // Removes a file for good. The server refuses while the website, a draft or a post still uses it.
  async function removeMedia(row, button, feedback) {
    const video = row.type.startsWith("video/");
    const confirmed = await confirmDeletion(
      video ? t("Remove this video?", "删除此视频？") : t("Remove this photo?", "删除此图片？"),
      t(
        `${row.url} will stop working and disappear from the website, including any event gallery. A partner using it as its logo keeps its place and shows its name instead. This can't be undone here.`,
        `${row.url} 将失效并从网站上消失（包括活动相册）。使用此图片作为标志的合作伙伴会保留，并改为显示名称。此操作无法在这里撤销。`,
      ),
      t,
    );
    if (!confirmed) return;
    button.disabled = true;
    feedback.textContent = t("Removing…", "正在删除…");
    try {
      const { partners = [] } = await api("library", { action: "delete", id: row.id });
      forgetLocalLogo(row.id);
      rows.delete(row.id);
      render();
      status.textContent = t("Removed · ", "已删除 · ") + row.url +
        (partners.length ? t(" · also removed from partner logos: ", " · 已同时从合作伙伴标志中移除：") + partners.join(", ") : "");
    } catch (error) {
      button.disabled = false;
      const where = error.result?.where || [];
      if (error.message === "media-in-use") {
        feedback.textContent = t(
          "Still used on " + usedPlaces(where) + ". Remove it there first (and publish), then try again.",
          "仍在" + usedPlaces(where) + "中使用。请先在那里移除（并发布），再删除。",
        );
      } else feedback.textContent = t("Could not remove this file. Try again.", "无法删除此文件，请重试。");
    }
  }
  // An unsaved website draft kept in this browser drops the deleted logo too.
  function forgetLocalLogo(id) {
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (!key?.startsWith("ufcsa-editor-draft:")) continue;
        const saved = JSON.parse(localStorage.getItem(key));
        const sponsors = saved?.data?.sponsors;
        let changed = false;
        for (const item of [sponsors?.partners, sponsors?.platinum, sponsors?.more].filter(Array.isArray).flat())
          if (item?.image === "/media/" + id) { item.image = ""; changed = true; }
        if (changed) localStorage.setItem(key, JSON.stringify(saved));
      }
    } catch {}
  }
  function saved(row) {
    search.value = "";
    filter.value = "all";
    rows.set(row.id, row);
    if (select && current !== "all") current = row.folder;
    render();
    status.textContent = t("Saved · ", "已保存 · ") + row.url;
  }
  function render() {
    release();
    grid.replaceChildren();
    drawFolders();
    const browsing = !select && (current === null || (category === "events" && !eventType));
    toolbar.hidden = grid.hidden = browsing;
    bar.hidden = !select && !browsing && !(atShelf() && bar.childElementCount);
    saveLocation();
    uploadButton.hidden = browsing || eventType === "video";
    if (videoUpload) videoUpload.hidden = browsing || eventType === "image";
    add.hidden = !select && current !== null && !atShelf();
    add.textContent = !category && !select ? "+ " + t("Add category", "添加分类") : "+ " + t("Add folder", "添加文件夹");
    if (browsing) picked = null;
    bulk.hidden = !picked;
    grid.classList.toggle("is-picking", Boolean(picked));
    if (selectButton) {
      selectButton.textContent = picked ? t("Done", "完成") : t("Select", "选择");
      selectButton.setAttribute("aria-pressed", String(Boolean(picked)));
    }
    if (browsing) {
      status.textContent = "";
      more.hidden = orderHint.hidden = true;
      return;
    }
    const q = search.value.trim().toLowerCase();
    const items = [...rows.values()]
      .filter(
        (row) =>
          (current === "all" || row.folder === current) &&
          (!eventType || row.type.startsWith(eventType + "/")) &&
          (filter.value === "all" ||
            filter.value === (row.published ? "public" : "draft")) &&
          (address(row).includes(q) || row.id.includes(q)),
      )
      .sort(mediaSorter(orders[current]));
    count.textContent = !select && !video ? fileCount(items.length) : video
      ? t(
          items.length === 1 ? "1 video" : items.length + " videos",
          items.length + " 个视频",
        )
      : t(
          items.length === 1 ? "1 photo" : items.length + " photos",
          items.length + " 张图片",
        );
    status.textContent = "";
    const canOrder = !select && !picked && access.upload && !q && filter.value === "all" && items.length > 1 && items.length <= mediaOrderLimit;
    orderHint.hidden = !canOrder;
    orderHint.textContent = category === "events"
      ? eventType === "image" ? t("Drag pictures to reorder them. The event's gallery plays from the first one.", "拖动图片调整顺序，活动相册从第一张开始播放。") : t("Drag videos to reorder them.", "拖动视频调整顺序。")
      : t("Drag files to reorder them.", "拖动文件调整顺序。");
    if (!items.length) {
      const filtered = q || filter.value !== "all";
      emptyNote(grid, filtered ? t("No matches", "没有匹配项") : t("No files here yet", "这里还没有文件"),
        filtered ? t("Try another search or visibility.", "请换个关键词或可见范围。")
          : access.upload ? t("Use the upload button above to add one.", "点击上方的上传按钮添加文件。") : "");
    }
    more.hidden = items.length <= limit;
    for (const row of items.slice(0, limit)) {
      // While selecting, the whole card is the tick box's label.
      const card = el(grid, picked ? "label" : "div", "media-card");
      const isVideo = row.type.startsWith("video/");
      const thumb = el(card, "div", "media-thumb" + (!isVideo && !/jpe?g/.test(row.type) ? " is-graphic" : ""));
      const img = el(thumb, isVideo ? "video" : "img");
      if (isVideo) {
        img.controls = true;
        img.preload = "metadata";
        img.playsInline = true;
      }
      img.loading = "lazy";
      img.alt = row.slug || t("Website photo", "网站图片");
      image(img, row);
      el(
        thumb,
        "span",
        row.published ? "is-live" : "",
        row.published
          ? t("Public", "已公开")
          : row.shared
            ? t("Unpublished", "未公开")
            : t("My draft", "我的草稿"),
      );
      if (picked) {
        const box = el(thumb, "input", "media-pick");
        box.type = "checkbox";
        box.value = row.id;
        box.setAttribute("aria-label", t("Select ", "选择 ") + row.url);
        box.onchange = () => {
          picked[box.checked ? "add" : "delete"](row.id);
          drawBulk();
        };
      }
      card.dataset.id = row.id;
      if (canOrder) sortable(card, thumb, row.url);
      const canDelete = !select && !picked && access.upload && (!row.published || access.publish);
      if (canDelete) {
        const remove = action(thumb, "×", () => removeMedia(row, remove, feedback), "media-delete");
        const name = row.slug || t("this file", "此文件");
        remove.setAttribute("aria-label", t("Remove from the website: ", "从网站删除：") + name);
        remove.title = t("Remove from the website", "从网站删除");
      }
      const info = el(card, "div", "media-info");
      const link = el(
        info,
        row.published && !picked ? "a" : "strong",
        "media-path",
        row.url,
      );
      link.title = address(row);
      if (row.published && !picked) {
        link.href = row.url;
        link.target = "_blank";
        link.rel = "noopener";
      }
      el(
        info,
        "small",
        "",
        [
          row.type.split("/")[1].toUpperCase(),
          row.folder
            ? categories.find((item) => item.id === row.folder)?.name || folders.find((f) => f.id === row.folder)?.name
            : t("Unfiled", "未归档"),
          row.size &&
            (row.size > 1000000
              ? (row.size / 1000000).toFixed(1) + " MB"
              : Math.ceil(row.size / 1024) + " KB"),
          row.created && new Date(row.created).toLocaleDateString(),
        ]
          .filter(Boolean)
          .join(" · "),
      );
      if (picked) continue;
      const tools = el(info, "div", "media-tools");
      const feedback = el(info, "output");
      if (select)
        action(
          tools,
          t("Use photo", "使用图片"),
          async () => {
            try {
              await select(row);
            } catch {
              feedback.textContent = t(
                "Could not load photo.",
                "无法加载图片。",
              );
            }
          },
          "media-use",
        );
      action(tools, t("Copy URL", "复制网址"), async () => {
        try {
          await navigator.clipboard.writeText(address(row));
          feedback.textContent = row.published
            ? t("Copied", "已复制")
            : t("Copied. Private until published.", "已复制，发布后公开。");
        } catch {
          prompt(t("Copy this URL", "复制网址"), address(row));
        }
      });
      action(tools, t("Move", "移动"), () =>
        moveMedia([row], folders, t, category, addFolder, moved),
      ).disabled = !access.upload;
      action(tools, t("Edit URL", "编辑网址"), () =>
        editMedia(row, access, t, saved, isVideo, folders, current),
      ).disabled = !access.upload || (row.published && !access.publish);
      if (!row.published)
        action(tools, t("Publish URL", "公开网址"), async () => {
          if (
            !confirm(
              t(
                "Anyone with the link will be able to view this file. Publish now?",
                "任何人都可通过链接查看此文件。确认公开？",
              ),
            )
          )
            return;
          try {
            saved(await api("library", { action: "publish", id: row.id }));
          } catch {
            feedback.textContent = t("Could not publish.", "发布失败。");
          }
        }).disabled = !access.publish;
    }
    if (picked) drawBulk();
  }
  search.oninput = filter.onchange = () => {
    limit = 24;
    render();
  };
  (async () => {
    let after = "";
    do {
      const result = await api("library" + (after ? "?after=" + after : ""));
      if (!after) orders = result.orders || {};
      if (!after)
        folders = result.folders.map((folder) => ({
          ...folder,
          name:
            {
              events: t("Legacy event files", "旧活动文件"),
              board: t("Board", "理事会"),
              ...Object.fromEntries(mediaShelves.map(([id, name]) => [id, t(...name)])),
            }[folder.id] || folder.name,
        }));
      for (const row of result.items)
        if (
          (!select || row.type.startsWith("image/")) &&
          !rows.has(row.id)
        )
          rows.set(row.id, row);
      after = result.after;
    } while (after && wrap.isConnected);
    for (const button of actions.children) button.disabled = !access.upload;
    categories = categoriesOf(folders, t);
    restoreLocation();
    if (wrap.isConnected) render();
  })().catch(() => {
    status.textContent = t(
      "Could not load the library. Reload to try again.",
      "无法加载媒体库，请刷新重试。",
    );
  });
}
