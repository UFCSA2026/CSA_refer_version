import { api, auth } from "./members.js";
import { optimizeImage } from "./photo-upload.js";

export const resolvePhoto = (name) =>
  api("library?name=" + encodeURIComponent(name));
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
  action(top, t("Close", "关闭"), () => dialog.close());
  dialog.addEventListener("close", () => dialog.remove());
  dialog.showModal();
  return dialog;
}

export function pickPhoto(access, t, onSelect) {
  const dialog = modal(t("Choose a photo", "选择图片"), t);
  mountLibrary(dialog, access, t, async (photo) => {
    await onSelect(photo);
    dialog.close();
  });
}

async function upload(blob, slug, publish) {
  const params = new URLSearchParams({
    library: "1",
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

function editPhoto(row, access, t, onSave) {
  const dialog = modal(
    row ? t("Edit URL", "编辑网址") : t("Upload photo", "上传图片"),
    t,
  );
  dialog.classList.add("media-edit");
  const form = el(dialog, "form");
  const preview = el(form, "img", "media-preview");
  preview.alt = "";
  preview.hidden = true;
  const file = el(form, "input");
  file.type = "file";
  file.accept = "image/jpeg,image/png,image/webp,image/avif";
  file.hidden = !!row;
  file.required = !row;
  if (!row)
    el(
      form,
      "p",
      "",
      t(
        "JPEG, PNG, WebP or AVIF · up to 25 MB",
        "JPEG、PNG、WebP 或 AVIF · 最大 25 MB",
      ),
    );
  const label = el(form, "label", "", t("Custom URL", "自定义网址"));
  const url = el(label, "span", "media-address");
  el(url, "span", "", location.host + "/media/");
  const slug = el(url, "input");
  slug.placeholder = "spring-festival";
  slug.maxLength = 80;
  slug.required = true;
  slug.value = row?.slug || "";
  slug.oninput = () => {
    slug.value = slug.value.toLowerCase().replace(/ /g, "-");
  };
  el(
    form,
    "p",
    "",
    t(
      "Use lowercase letters, numbers and hyphens. Previous links keep working.",
      "仅可使用小写英文字母、数字和短横线。旧链接仍有效。",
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
        t("Make this URL public immediately", "立即公开此图片链接"),
      );
    }
    el(
      form,
      "p",
      "",
      t(
        "Library photos are shared with website editors. Unpublished photos stay off the public site.",
        "媒体库图片与网站编辑共享，未发布的图片不会对外公开。",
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
  file.onchange = () => {
    const picked = file.files[0];
    if (previewURL) URL.revokeObjectURL(previewURL);
    preview.hidden = !picked;
    if (!picked) return;
    previewURL = URL.createObjectURL(picked);
    preview.src = previewURL;
    slug.value =
      picked.name
        .replace(/\.[^.]+$/, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 80)
        .replace(/^-|-$/g, "") || "photo-" + Date.now();
    status.textContent = "";
  };
  dialog.addEventListener("close", () => {
    if (previewURL) URL.revokeObjectURL(previewURL);
  });
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (save.disabled) return;
    const name = slug.value;
    const invalid = t(
      "Choose a short, unique URL using letters, numbers and single hyphens.",
      "请使用英文字母、数字和单个短横线设置唯一网址。",
    );
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || /^[a-f0-9]{32}$/.test(name)) {
      status.textContent = invalid;
      return;
    }
    const makePublic = !!publish?.checked;
    status.textContent = t("Saving…", "保存中…");
    dialog.inert = true;
    save.disabled = true;
    dialog.oncancel = (e) => e.preventDefault();
    try {
      const saved = row
        ? await api("library", { action: "rename", id: row.id, slug: name })
        : await upload(await optimizeImage(file.files[0]), name, makePublic);
      onSave(saved);
      dialog.close();
    } catch (error) {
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

export function mountLibrary(root, access, t, select) {
  if (!select) root.replaceChildren();
  const wrap = el(root, "div", select ? "media-library" : "media-library wrap");
  if (!select) {
    const nav = el(wrap, "div", "media-nav");
    el(nav, "a", "", "← " + t("Dashboard", "管理后台")).href =
      "/admin/dashboard";
    el(nav, "a", "", t("Edit website", "编辑网站") + " →").href =
      "/admin/editor";
  }
  const heading = el(wrap, "div", "media-heading");
  if (!select) el(heading, "h1", "", t("Media library", "媒体库"));
  if (access.upload)
    action(
      heading,
      "+ " + t("Upload photo", "上传图片"),
      () => editPhoto(null, access, t, saved),
      "btn",
    );
  const toolbar = el(wrap, "div", "media-toolbar");
  const search = el(toolbar, "input");
  search.type = "search";
  search.placeholder = t("Search photos by URL", "按网址搜索图片");
  search.setAttribute("aria-label", search.placeholder);
  const filter = el(toolbar, "select");
  filter.setAttribute("aria-label", t("Visibility", "可见范围"));
  for (const [value, label] of [
    ["all", t("All photos", "全部图片")],
    ["public", t("Public", "已公开")],
    ["draft", t("Unpublished", "未公开")],
  ])
    el(filter, "option", "", label).value = value;
  const count = el(toolbar, "span");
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
  let limit = 24;
  const rows = new Map();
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
  function saved(row) {
    search.value = "";
    filter.value = "all";
    rows.set(row.id, row);
    render();
    status.textContent = t("Saved · ", "已保存 · ") + row.url;
  }
  function render() {
    release();
    grid.replaceChildren();
    const q = search.value.trim().toLowerCase();
    const items = [...rows.values()]
      .filter(
        (row) =>
          (filter.value === "all" ||
            filter.value === (row.published ? "public" : "draft")) &&
          (address(row).includes(q) || row.id.includes(q)),
      )
      .sort((a, b) => b.created - a.created);
    count.textContent = t(
      items.length === 1 ? "1 photo" : items.length + " photos",
      items.length + " 张图片",
    );
    status.textContent = items.length
      ? ""
      : rows.size
        ? t("No matching photos.", "未找到图片。")
        : t(
            "No photos yet. Upload a photo to get started.",
            "暂无图片，请上传图片。",
          );
    more.hidden = items.length <= limit;
    for (const row of items.slice(0, limit)) {
      const card = el(grid, "div", "media-card");
      const thumb = el(card, "div", "media-thumb");
      const img = el(thumb, "img");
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
      const info = el(card, "div", "media-info");
      const link = el(
        info,
        row.published ? "a" : "strong",
        "media-path",
        row.url,
      );
      link.title = address(row);
      if (row.published) {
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
          row.size && Math.ceil(row.size / 1024) + " KB",
          row.created && new Date(row.created).toLocaleDateString(),
        ]
          .filter(Boolean)
          .join(" · "),
      );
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
      if (access.upload && (!row.published || access.publish))
        action(tools, t("Edit URL", "编辑网址"), () =>
          editPhoto(row, access, t, saved),
        );
      if (!row.published && access.publish)
        action(tools, t("Publish URL", "公开网址"), async () => {
          if (
            !confirm(
              t(
                "Anyone with the link will be able to view this photo. Publish now?",
                "任何人都可通过链接查看此图。确认公开？",
              ),
            )
          )
            return;
          try {
            saved(await api("library", { action: "publish", id: row.id }));
          } catch {
            feedback.textContent = t("Could not publish.", "发布失败。");
          }
        });
    }
  }
  search.oninput = filter.onchange = () => {
    limit = 24;
    render();
  };
  (async () => {
    let after = "";
    do {
      const result = await api("library" + (after ? "?after=" + after : ""));
      for (const row of result.items)
        if (!rows.has(row.id)) rows.set(row.id, row);
      after = result.after;
    } while (after && wrap.isConnected);
    if (wrap.isConnected) render();
  })().catch(() => {
    status.textContent = t(
      "Could not load the library. Reload to try again.",
      "无法加载媒体库，请刷新重试。",
    );
  });
}
