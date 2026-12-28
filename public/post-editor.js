import { auth } from "./members.js";
import { mediaSizeLimit } from "./layout.js";
import { optimizeImage, reviewImage } from "./photo-upload.js";
import { localizedPost } from "./post-language.js";
import { externalUrl, postBodyLimit, postFieldLimits } from "./post-policy.js";
import { articleCss, embedFrame, postCard, postDate, postUrl, renderArticle, sanitizeHtml } from "./post-render.js";

const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const localInput = (time) => {
  const date = new Date(time - new Date(time).getTimezoneOffset() * 60000);
  return date.toISOString().slice(0, 16);
};

async function request(path, payload) {
  let response;
  try {
    response = await fetch("/api/" + path, {
      method: payload ? "POST" : "GET",
      headers: { ...auth(), "Content-Type": "application/json" },
      body: payload ? JSON.stringify(payload) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new Error("network");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(result?.error || (response.status === 413 ? "too-large" : response.status === 403 ? "publish" : "request"));
    error.field = result?.field;
    throw error;
  }
  return result;
}

// `folder` is the media library folder the picture is filed in.
export async function uploadImage(blob, t, folder = "") {
  const reviewed = await reviewImage(blob, { t });
  const file = reviewed.type === "image/gif" && reviewed.size <= mediaSizeLimit ? reviewed :
    await optimizeImage(reviewed, { review: false });
  const response = await fetch("/api/media?library=1&publish=0&folder=" + folder, {
    method: "POST",
    headers: { ...auth(), "Content-Type": file.type },
    body: file,
  });
  if (!response.ok) throw new Error(response.status === 403 ? "upload-permission" : "upload");
  return (await response.json()).path;
}

// New uploads stay private until the post is published, so a plain <img> can't load them.
// For display only, the editor fetches them with the admin session and shows a blob URL.
// Saved HTML always keeps the /media/<id> path: see storedHtml().
const privateMedia = new Map();
const blobPaths = new Map();
const mediaPattern = /\/media\/([0-9a-f]{32})(?![0-9a-f])/g;
export function displayUrl(id) {
  if (!privateMedia.has(id)) privateMedia.set(id, fetch("/api/media/" + id, { headers: auth() })
    .then((response) => (response.ok ? response.blob() : null))
    .then((blob) => {
      if (!blob) return null;
      const url = URL.createObjectURL(blob);
      blobPaths.set(url, "/media/" + id);
      return url;
    })
    .catch(() => null));
  return privateMedia.get(id);
}
async function displayHtml(value) {
  const ids = [...new Set([...String(value).matchAll(mediaPattern)].map((match) => match[1]))];
  let html = String(value);
  for (const id of ids) {
    const url = await displayUrl(id);
    if (url) html = html.replace(new RegExp("/media/" + id + "(?![0-9a-f])", "g"), url);
  }
  return html;
}
function storedHtml(value) {
  let html = String(value);
  for (const [url, path] of blobPaths) if (html.includes(url)) html = html.split(url).join(path);
  return html;
}
// Swap /media/ paths in src, href and style attributes for displayable URLs.
async function showMedia(root) {
  for (const node of root.querySelectorAll("[src*='/media/'], [href*='/media/'], [style*='/media/']")) {
    for (const name of ["src", "href", "style"]) {
      const value = node.getAttribute(name);
      if (!value || !value.includes("/media/")) continue;
      const shown = await displayHtml(value);
      if (shown !== value && node.getAttribute(name) === value) node.setAttribute(name, shown);
    }
  }
}

function ensureStyles() {
  if (document.querySelector('link[href="/post-editor.css"]')) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "/post-editor.css";
  document.head.append(link);
}

export function mountPosts(panel, { access, t, lang }) {
  ensureStyles();
  let leave = () => true;
  let cleanup = () => {};
  const errors = {
    network: t("Couldn’t reach the server. Your changes are still here; try again.", "无法连接服务器。修改仍保留，请重试。"),
    stale: t("Someone else saved this post after you opened it. Copy your changes, then reload the post.", "有人在您打开后保存了这篇文章。请先复制您的修改，再重新打开。"),
    "slug-taken": t("That web address is already used by another post.", "该网址已被其他文章使用。"),
    "image-unavailable": t("An uploaded image is private to another editor. Upload it again from your account.", "某张图片是其他编辑的私有上传，请用您的账号重新上传。"),
    publish: t("You can save drafts, but you don’t have permission to publish.", "您可以保存草稿，但没有发布权限。"),
    "too-large": t("This post is too large to save. Remove some content or split it into two posts.", "文章内容过大，请删减内容或拆分为两篇。"),
    missing: t("This post no longer exists.", "该文章已不存在。"),
    invalid: t("Check the highlighted field.", "请检查标出的字段。"),
    "pin-limit": t("Two posts are already pinned. Unpin one first.", "已有两篇置顶文章，请先取消一篇置顶。"),
  };
  const message = (error) => errors[error.message] || t("Could not save. Please try again.", "保存失败，请重试。");

  function statusLabel(post, now = Date.now()) {
    if (post.status === "draft") return { key: "draft", text: t("Draft", "草稿") };
    if (post.publishAt > now) return { key: "scheduled", text: t("Scheduled · ", "定时 · ") + new Date(post.publishAt).toLocaleString() };
    return { key: "published", text: t("Published · ", "已发布 · ") + postDate(post.publishAt, lang) };
  }

  async function showList(notice = "") {
    if (!leave()) return;
    leave = () => true;
    panel.className = "posts-admin";
    panel.innerHTML = `<div class="posts-heading"><div><h2>${t("Posts", "文章")}</h2>
      <p>${t("Posts appear on the home page below Upcoming Events: pinned posts first (up to 2), then the newest.", "文章显示在首页“近期活动”下方：置顶文章（最多 2 篇）在最左边，其余按最新排列。")}</p></div>
      <button type="button" class="btn" data-new>${t("New post", "新建文章")}</button></div>
      <p role="status" class="posts-notice">${esc(notice)}</p>
      <div class="posts-list" aria-busy="true">${t("Loading posts…", "正在加载文章…")}</div>`;
    panel.querySelector("[data-new]").onclick = () => showEditor(null);
    const list = panel.querySelector(".posts-list");
    let data;
    try {
      data = await request("posts?admin=1");
    } catch {
      list.textContent = t("Unable to load posts. Please reload.", "文章加载失败，请刷新。");
      return;
    }
    list.removeAttribute("aria-busy");
    if (!data.items.length) {
      list.innerHTML = `<p class="posts-empty">${t("No posts yet. Create one, or paste an article from Xiumi or a WeChat Official Account.", "还没有文章。新建一篇，或从秀米、微信公众号粘贴文章。")}</p>`;
      return;
    }
    const pinnedCount = data.items.filter((item) => item.pinned).length;
    list.innerHTML = data.items.map((post) => {
      const state = statusLabel(post, data.now);
      const pinBlocked = !access.publish || (!post.pinned && pinnedCount >= 2);
      const live = state.key === "published";
      return `<article class="posts-row" data-id="${post.id}">
        <div class="posts-thumb">${post.cover ? `<img src="${esc(post.cover)}" alt="" loading="lazy">` : ""}</div>
        <div class="posts-info"><h3>${post.pinned ? `<span class="posts-pin" title="${t("Pinned", "置顶")}">📌</span> ` : ""}${esc(post.title)}</h3>${post.subtitle ? `<p>${esc(post.subtitle)}</p>` : ""}
          ${post.pinned ? `<span class="posts-chip pinned">${t("Pinned", "置顶")}${live ? "" : t(" · not shown until published", " · 发布后才显示")}</span>` : ""}
          <span class="posts-chip ${state.key}">${esc(state.text)}</span>
          ${post.externalImages ? `<span class="posts-chip warning">${t(`${post.externalImages} external images`, `${post.externalImages} 张外链图片`)}</span>` : ""}
          ${post.embedUrl ? `<span class="posts-chip">H5</span>` : ""}</div>
        <div class="posts-actions">
          <button type="button" data-edit>${t("Edit", "编辑")}</button>
          <button type="button" data-pin aria-pressed="${post.pinned}" ${pinBlocked ? "disabled" : ""}
            title="${!access.publish ? t("Needs publish permission", "需要发布权限") : pinBlocked ? t("Two posts are already pinned", "已有两篇置顶文章") : ""}">${post.pinned ? t("Unpin", "取消置顶") : t("Pin", "置顶")}</button>
          <button type="button" data-copy>${t("Duplicate", "复制")}</button>
          ${live ? `<a href="${postUrl(lang, post.slug)}" target="_blank" rel="noopener">${t("View", "查看")} ↗</a>` : ""}
          <button type="button" data-delete ${post.status === "published" && !access.publish ? "disabled" : ""}>${t("Delete", "删除")}</button>
        </div></article>`;
    }).join("");
    for (const row of list.querySelectorAll(".posts-row")) {
      const post = data.items.find((item) => item.id === row.dataset.id);
      const status = panel.querySelector(".posts-notice");
      row.querySelector("[data-edit]").onclick = () => showEditor(post.id);
      row.querySelector("[data-pin]").onclick = async (event) => {
        event.target.disabled = true;
        try {
          await request("posts", { action: "pin", id: post.id, pinned: !post.pinned });
          showList(post.pinned ? t("Post unpinned.", "已取消置顶。") : t("Post pinned to the front of the home page.", "文章已置顶到首页最前面。"));
        } catch (error) {
          status.textContent = message(error);
          event.target.disabled = false;
        }
      };
      row.querySelector("[data-copy]").onclick = async (event) => {
        event.target.disabled = true;
        status.textContent = t("Duplicating…", "正在复制…");
        try {
          const copy = await request("posts", { action: "duplicate", id: post.id });
          showEditor(copy.id, t("Duplicated as a draft.", "已复制为草稿。"));
        } catch (error) {
          status.textContent = message(error);
          event.target.disabled = false;
        }
      };
      row.querySelector("[data-delete]").onclick = async (event) => {
        if (!confirm(t(`Delete “${post.title}”? This cannot be undone.`, `删除“${post.title}”？此操作无法撤销。`))) return;
        event.target.disabled = true;
        try {
          await request("posts", { action: "delete", id: post.id });
          showList(t("Post deleted.", "文章已删除。"));
        } catch (error) {
          status.textContent = message(error);
          event.target.disabled = false;
        }
      };
    }
  }

  async function showEditor(id, notice = "") {
    if (!leave()) return;
    panel.className = "posts-admin";
    panel.innerHTML = `<p aria-busy="true">${t("Loading post…", "正在加载文章…")}</p>`;
    let post = { title: "", subtitle: "", summary: "", cover: "", coverAlt: "", slug: "", embedUrl: "", status: "draft", publishAt: null, body: "" };
    if (id) {
      try {
        post = await request("posts/" + id + "?admin=1");
      } catch {
        panel.innerHTML = `<p>${t("Unable to load this post.", "无法加载该文章。")}</p><button type="button">${t("Back to posts", "返回文章列表")}</button>`;
        panel.querySelector("button").onclick = () => showList();
        return;
      }
    }
    editor(post, notice);
  }

  function editor(post, notice) {
    cleanup();
    let dirty = false;
    let busy = false;
    const wasPublished = post.status === "published";
    const initialMode = post.status === "draft" ? "draft" : post.publishAt > Date.now() ? "schedule" : "published";
    panel.innerHTML = `<form class="post-editor" novalidate>
      <div class="post-editor-bar">
        <button type="button" data-back>← ${t("All posts", "所有文章")}</button>
        <span class="post-save-state" role="status">${esc(notice)}</span>
        <button type="button" data-preview>${t("Preview", "预览")}</button>
        <button type="submit" class="btn" data-save></button>
      </div>
      <div class="post-editor-grid">
        <div class="post-editor-main">
          <label class="post-title-field">${t("Chinese / original title", "中文／原文标题")}<input name="title" required maxlength="${postFieldLimits.title}" value="${esc(post.title)}" placeholder="${t("Post title", "文章标题")}"></label>
          <label>${t("Chinese / original subtitle", "中文／原文副标题")}<input name="subtitle" maxlength="${postFieldLimits.subtitle}" value="${esc(post.subtitle)}" placeholder="${t("Shown under the title on the card", "显示在卡片标题下方")}"></label>
          <fieldset><legend>${t("English appearance", "英文展示")}</legend>
            <label>${t("English title", "英文标题")}<input name="englishTitle" maxlength="${postFieldLimits.title}" value="${esc(post.english?.title)}"></label>
            <label>${t("English card description", "英文卡片简介")}<input name="englishSubtitle" maxlength="${postFieldLimits.subtitle}" value="${esc(post.english?.subtitle)}"></label>
            <label>${t("English link preview summary", "英文链接预览摘要")}<textarea name="englishSummary" rows="2" maxlength="${postFieldLimits.summary}">${esc(post.english?.summary)}</textarea></label>
            <label>${t("English image description", "英文图片描述")}<input name="englishCoverAlt" maxlength="${postFieldLimits.coverAlt}" value="${esc(post.english?.coverAlt)}"></label>
          </fieldset>
          <div class="post-editor-side">
            <fieldset><legend>${t("Publishing", "发布")}</legend>
              <label><input type="radio" name="mode" value="draft"> ${t("Draft (not public)", "草稿（不公开）")}</label>
              <label><input type="radio" name="mode" value="published"> ${t("Published", "已发布")}</label>
              <label><input type="radio" name="mode" value="schedule"> ${t("Schedule", "定时发布")}</label>
              <label class="post-schedule" hidden>${t("Publish at", "发布时间")}<input type="datetime-local" name="publishAt">
                <small>${t("Your computer’s time zone", "您电脑的时区")}: ${esc(zone)}</small></label>
              ${access.publish ? "" : `<p class="post-hint">${t("You can save drafts. Someone with publish permission must publish them.", "您可以保存草稿，需由有发布权限的人发布。")}</p>`}
            </fieldset>
            <fieldset><legend>${t("Cover image", "封面图片")}</legend>
              <div class="post-cover-preview"></div>
              <div class="post-cover-actions">
                <label class="post-file">${t("Upload", "上传")}<input type="file" accept="image/*" data-cover-file ${access.upload ? "" : "disabled"}></label>
                <button type="button" data-first-image>${t("Use first article image", "使用文章第一张图")}</button>
              </div>
              <label>${t("Image address", "图片地址")}<input name="cover" value="${esc(post.cover)}" placeholder="/media/… or https://…"></label>
              <label>${t("Alt text", "替代文字")}<input name="coverAlt" maxlength="${postFieldLimits.coverAlt}" value="${esc(post.coverAlt)}"></label>
            </fieldset>
            <fieldset><legend>${t("Details", "详细信息")}</legend>
              <label>${t("Summary for link previews", "链接预览摘要")}<textarea name="summary" rows="3" maxlength="${postFieldLimits.summary}">${esc(post.summary)}</textarea></label>
              <label>${t("Web address", "网址")}<span class="post-slug"><span>/${lang}/posts/</span><input name="slug" maxlength="${postFieldLimits.slug}" value="${esc(post.slug)}" placeholder="${t("automatic", "自动生成")}" pattern="[a-z0-9]+(-[a-z0-9]+)*"></span></label>
              <label>${t("Xiumi H5 page (optional)", "秀米 H5 页面（可选）")}<input name="embedUrl" type="url" value="${esc(post.embedUrl)}" placeholder="https://…xiumi.us/…">
                <small>${t("For animated H5 pages. The post page embeds it above the article body.", "用于带动画的 H5 页面，文章页会在正文上方嵌入该页面。")}</small></label>
            </fieldset>
            <fieldset class="post-images"><legend>${t("Images", "图片")}</legend><div class="post-image-report"></div></fieldset>
          </div>
          <div class="post-toolbar" role="toolbar" aria-label="${t("Formatting", "格式")}"></div>
          <div class="post-paste-help">${t("Paste from Xiumi: in Xiumi choose “Copy” (复制) on the finished article, click in the box below and press Ctrl/⌘+V. Layout, colors and images are kept.",
            "从秀米粘贴：在秀米中对排版好的文章点击“复制”，再点击下方编辑区按 Ctrl/⌘+V。排版、颜色和图片会被保留。")}</div>
          <div class="post-paste-report" role="status" hidden></div>
          <div class="post-surface">
            <iframe class="post-frame" title="${t("Article content", "文章内容")}" sandbox="allow-same-origin"></iframe>
            <div class="post-source" hidden>
              <textarea spellcheck="false" aria-label="${t("HTML source", "HTML 源码")}"></textarea>
              <div><button type="button" data-copy-html>${t("Copy HTML", "复制 HTML")}</button>
                <button type="button" data-download>${t("Download .html", "下载 .html")}</button>
                <span>${t("Changes here are cleaned when you return to the visual editor or save.", "此处的修改会在返回可视化编辑或保存时自动清理。")}</span></div>
            </div>
          </div>
        </div>
      </div>
      <dialog class="post-preview" aria-label="${t("Preview", "预览")}"></dialog>
    </form>`;
    const form = panel.querySelector("form");
    const $ = (selector) => form.querySelector(selector);
    const field = (name) => form.elements[name];
    const state = $(".post-save-state");
    const frame = $(".post-frame");
    const source = $(".post-source textarea");
    const report = $(".post-paste-report");
    let doc, editable, sourceMode = false;

    field("mode").value = initialMode;
    if (post.publishAt) field("publishAt").value = localInput(post.publishAt);
    if (!access.publish) for (const radio of form.querySelectorAll("[name=mode]")) radio.disabled = radio.value !== "draft" && !wasPublished;
    function syncMode() {
      const mode = field("mode").value;
      $(".post-schedule").hidden = mode !== "schedule";
      field("publishAt").required = mode === "schedule";
      $("[data-save]").textContent = mode === "draft"
        ? (wasPublished ? t("Unpublish & save draft", "取消发布并存为草稿") : t("Save draft", "保存草稿"))
        : mode === "schedule" ? t("Schedule", "定时发布") : wasPublished ? t("Update", "更新") : t("Publish", "发布");
    }
    form.addEventListener("change", (event) => {
      if (event.target.name === "mode") syncMode();
    });
    syncMode();
    function markDirty() {
      dirty = true;
      state.textContent = t("Unsaved changes", "有未保存的修改");
    }
    form.addEventListener("input", (event) => {
      if (!event.target.closest(".post-preview")) markDirty();
      if (event.target.name === "cover") coverPreview();
    });
    leave = () => !dirty || confirm(t("Leave without saving your changes?", "放弃未保存的修改并离开？"));
    const unload = (event) => {
      if (dirty && panel.isConnected) event.preventDefault();
    };
    addEventListener("beforeunload", unload);
    cleanup = () => {
      removeEventListener("beforeunload", unload);
      removeEventListener("keydown", shortcuts);
      leave = () => true;
    };

    function coverPreview() {
      const value = field("cover").value.trim();
      const box = $(".post-cover-preview");
      box.innerHTML = value ? `<img src="${esc(value)}" alt="">` : `<span>${t("No cover", "无封面")}</span>`;
      showMedia(box);
    }
    coverPreview();

    // The article edits in an isolated document with the same styles visitors see.
    frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><style>${articleCss("body")}
      html{background:#f1f3f7}body{margin:0;padding:22px 16px 60px;min-height:calc(100vh - 82px)}
      .post-body{min-height:360px;outline:none;background:#fff;box-shadow:0 0 0 16px #fff,0 0 0 17px #dde2ea}.post-body:empty::before{content:attr(data-placeholder);color:#9aa5b4}
      .post-body img.post-uploading{opacity:.5}</style></head><body><div class="post-body" contenteditable="true"></div></body></html>`;
    frame.onload = () => {
      doc = frame.contentDocument;
      editable = doc.querySelector(".post-body");
      editable.dataset.placeholder = t("Write here, or paste an article from Xiumi or WeChat…", "在这里输入，或粘贴秀米/微信公众号文章…");
      editable.innerHTML = post.body;
      showMedia(editable);
      // Paste, import, upload and source mode all add /media/ paths; show each one as it appears.
      new MutationObserver(() => showMedia(editable)).observe(editable, { subtree: true, childList: true, attributes: true, attributeFilter: ["src", "href", "style"] });
      doc.execCommand("styleWithCSS", false, true);
      doc.execCommand("defaultParagraphSeparator", false, "p");
      editable.addEventListener("input", markDirty);
      editable.addEventListener("paste", onPaste);
      editable.addEventListener("drop", onDrop);
      doc.addEventListener("keydown", shortcuts);
      fitFrame();
      new ResizeObserver(fitFrame).observe(editable);
      imageReport();
    };
    function fitFrame() {
      if (doc) frame.style.height = Math.max(480, doc.documentElement.scrollHeight) + "px";
    }
    function shortcuts(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        form.requestSubmit();
      }
    }
    addEventListener("keydown", shortcuts);

    // Toolbar: document.execCommand keeps the browser's own undo history for typing and formatting.
    const tools = [
      ["block", t("Paragraph style", "段落样式")], ["bold", "B", t("Bold", "加粗")], ["italic", "I", t("Italic", "斜体")],
      ["underline", "U", t("Underline", "下划线")], ["strikeThrough", "S", t("Strikethrough", "删除线")],
      ["foreColor", "A", t("Text color", "文字颜色"), "color"], ["hiliteColor", "▮", t("Highlight", "背景色"), "color"],
      ["justifyLeft", "⇤", t("Align left", "左对齐")], ["justifyCenter", "↔", t("Center", "居中")],
      ["justifyRight", "⇥", t("Align right", "右对齐")], ["justifyFull", "☰", t("Justify", "两端对齐")],
      ["insertUnorderedList", "•", t("Bulleted list", "无序列表")], ["insertOrderedList", "1.", t("Numbered list", "有序列表")],
      ["createLink", "🔗", t("Link", "链接")], ["unlink", "⛓", t("Remove link", "取消链接")],
      ["image", "🖼", t("Insert image", "插入图片")], ["insertHorizontalRule", "—", t("Divider", "分隔线")],
      ["removeFormat", "⌫", t("Clear formatting", "清除格式")], ["undo", "↶", t("Undo", "撤销")], ["redo", "↷", t("Redo", "重做")],
      ["source", "</>", t("HTML source", "HTML 源码")],
    ];
    const toolbar = $(".post-toolbar");
    for (const [command, label, title, kind] of tools) {
      if (command === "block") {
        const select = document.createElement("select");
        select.setAttribute("aria-label", label);
        select.innerHTML = [["p", t("Paragraph", "正文")], ["h2", t("Heading", "标题")], ["h3", t("Subheading", "小标题")],
          ["blockquote", t("Quote", "引用")]].map(([value, name]) => `<option value="${value}">${name}</option>`).join("");
        select.onchange = () => run("formatBlock", "<" + select.value + ">");
        toolbar.append(select);
        continue;
      }
      if (kind === "color") {
        const wrap = document.createElement("label");
        wrap.className = "post-color";
        wrap.title = title;
        wrap.innerHTML = `<span aria-hidden="true">${label}</span><input type="color" aria-label="${esc(title)}" value="${command === "foreColor" ? "#ab1942" : "#fff3b0"}">`;
        wrap.querySelector("input").onchange = (event) => run(command, event.target.value);
        toolbar.append(wrap);
        continue;
      }
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.title = title;
      button.setAttribute("aria-label", title);
      button.dataset.command = command;
      if (command === "image" && !access.upload) button.disabled = true;
      button.onclick = () => {
        if (command === "createLink") {
          const url = prompt(t("Link address (https://…)", "链接地址（https://…）"), "https://");
          if (url && /^(https?:|mailto:|#|\/)/.test(url.trim())) run("createLink", url.trim());
        } else if (command === "image") imagePicker.click();
        else if (command === "source") toggleSource();
        else run(command);
      };
      toolbar.append(button);
    }
    const imagePicker = Object.assign(document.createElement("input"), { type: "file", accept: "image/*", multiple: true, hidden: true });
    imagePicker.onchange = () => insertFiles([...imagePicker.files]).finally(() => { imagePicker.value = ""; });
    toolbar.append(imagePicker);

    function run(command, value = null) {
      if (sourceMode || !editable) return;
      editable.focus();
      doc.execCommand(command, false, value);
      markDirty();
    }

    async function toggleSource() {
      if (!editable) return;
      sourceMode = !sourceMode;
      toolbar.querySelectorAll("button, select, input").forEach((control) => {
        if (control.dataset.command !== "source") control.disabled = sourceMode || (control.dataset.command === "image" && !access.upload);
      });
      toolbar.querySelector('[data-command="source"]').setAttribute("aria-pressed", String(sourceMode));
      if (sourceMode) {
        source.value = storedHtml(editable.innerHTML);
        frame.hidden = true;
        $(".post-source").hidden = false;
        source.focus();
      } else {
        const { html, removed } = await sanitizeHtml(source.value);
        editable.innerHTML = html;
        $(".post-source").hidden = true;
        frame.hidden = false;
        fitFrame();
        imageReport();
        if (Object.keys(removed).length) showReport(t("Removed unsupported or unsafe code: ", "已移除不支持或不安全的代码：") + describe(removed));
      }
    }
    source.addEventListener("input", markDirty);
    $("[data-copy-html]").onclick = async () => {
      await navigator.clipboard.writeText(source.value);
      state.textContent = t("HTML copied.", "HTML 已复制。");
    };
    $("[data-download]").onclick = () => {
      const blob = new Blob([`<!doctype html><meta charset="utf-8"><title>${esc(field("title").value)}</title>\n` + source.value], { type: "text/html" });
      const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: (field("slug").value || "post") + ".html" });
      link.click();
      URL.revokeObjectURL(link.href);
    };

    const describe = (removed) => Object.entries(removed).map(([name, count]) => `${name}${count > 1 ? " ×" + count : ""}`).join(", ");
    function showReport(html, actions = []) {
      report.hidden = false;
      report.innerHTML = `<p>${html}</p>`;
      if (actions.length) {
        const row = document.createElement("div");
        for (const [label, action] of actions) {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = label;
          button.onclick = action;
          row.append(button);
        }
        report.append(row);
      }
      const close = document.createElement("button");
      close.type = "button";
      close.className = "post-report-close";
      close.setAttribute("aria-label", t("Dismiss", "关闭"));
      close.textContent = "×";
      close.onclick = () => { report.hidden = true; };
      report.prepend(close);
    }

    async function onPaste(event) {
      const data = event.clipboardData;
      const html = data.getData("text/html");
      const files = [...data.files].filter((file) => file.type.startsWith("image/"));
      if (!html && !files.length) return;
      event.preventDefault();
      if (!html) return insertFiles(files);
      const selection = doc.getSelection();
      const range = selection.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
      const before = editable.innerHTML;
      showReport(t("Cleaning pasted content…", "正在清理粘贴的内容…"));
      try {
        const prepared = await uploadInlineImages(html);
        const { html: clean, removed } = await sanitizeHtml(prepared.html);
        const fragment = doc.createRange().createContextualFragment(clean);
        const stats = { images: fragment.querySelectorAll("img").length, tables: fragment.querySelectorAll("table").length,
          blocks: fragment.querySelectorAll("p, section, h1, h2, h3, li").length };
        if (range && editable.contains(range.commonAncestorContainer)) {
          range.deleteContents();
          range.insertNode(fragment);
          selection.collapseToEnd?.();
        } else editable.append(fragment);
        markDirty();
        fitFrame();
        const external = imageReport();
        const parts = [t(`Pasted ${stats.blocks} blocks, ${stats.images} images and ${stats.tables} tables.`,
          `已粘贴 ${stats.blocks} 个段落/模块、${stats.images} 张图片、${stats.tables} 个表格。`)];
        if (prepared.uploaded) parts.push(t(`Uploaded ${prepared.uploaded} embedded images.`, `已上传 ${prepared.uploaded} 张内嵌图片。`));
        if (prepared.dropped) parts.push(t(`${prepared.dropped} embedded images couldn’t be uploaded and were left out.`, `${prepared.dropped} 张内嵌图片无法上传，已略过。`));
        if (Object.keys(removed).length) parts.push(t("Removed unsupported or unsafe code: ", "已移除不支持或不安全的代码：") + esc(describe(removed)) + ".");
        if (external.length) parts.push(`<strong>${t(`${external.length} images are hosted outside UFCSA and may expire or stop loading.`,
          `${external.length} 张图片存放在外部网站，可能过期或无法显示。`)}</strong>`);
        showReport(parts.join(" "), [
          ...(external.length && access.upload ? [[t("Import images to UFCSA", "将图片导入 UFCSA"), importImages]] : []),
          [t("Undo paste", "撤销粘贴"), () => {
            editable.innerHTML = before;
            report.hidden = true;
            fitFrame();
            imageReport();
          }],
        ]);
      } catch {
        showReport(t("This content couldn’t be pasted. Try copying it again.", "无法粘贴该内容，请重新复制。"));
      }
    }

    // Images pasted inline as data: URLs are uploaded before cleaning, which would remove them.
    async function uploadInlineImages(html) {
      const parsed = new DOMParser().parseFromString(html, "text/html");
      let uploaded = 0, dropped = 0;
      for (const img of parsed.querySelectorAll('img[src^="data:image/"]')) {
        try {
          if (!access.upload) throw new Error();
          const blob = await (await fetch(img.src)).blob();
          img.src = await uploadImage(blob, t);
          uploaded++;
        } catch {
          img.remove();
          dropped++;
        }
      }
      return { html: parsed.body.innerHTML, uploaded, dropped };
    }

    function onDrop(event) {
      const files = [...(event.dataTransfer?.files || [])].filter((file) => file.type.startsWith("image/"));
      if (!files.length) return;
      event.preventDefault();
      insertFiles(files);
    }

    async function insertFiles(files) {
      if (!files.length || !editable) return;
      if (!access.upload) return showReport(t("You don’t have permission to upload images.", "您没有上传图片的权限。"));
      editable.focus();
      for (const [index, file] of files.entries()) {
        const selection = doc.getSelection();
        const range = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
        showReport(t(`Uploading image ${index + 1} of ${files.length}…`, `正在上传第 ${index + 1}/${files.length} 张图片…`));
        try {
          const path = await uploadImage(file, t);
          editable.focus();
          if (range && editable.contains(range.commonAncestorContainer)) {
            selection.removeAllRanges();
            selection.addRange(range);
          }
          doc.execCommand("insertHTML", false, `<p><img src="${esc(path)}" alt="" style="width: 100%;"></p>`);
        } catch (error) {
          return showReport(esc(error.message.startsWith("Choose") || error.message.startsWith("This photo") ? error.message
            : t("An image couldn’t be uploaded. Try a smaller JPEG or PNG.", "图片上传失败，请尝试较小的 JPEG 或 PNG。")));
        }
      }
      report.hidden = true;
      markDirty();
      imageReport();
    }

    // External images: <img>, SVG <image> and CSS backgrounds that don't live on this site.
    function externalList() {
      if (!editable) return [];
      const found = new Set();
      for (const img of editable.querySelectorAll("img[src], image[href]")) {
        const src = img.getAttribute("src") || img.getAttribute("href");
        if (externalUrl(src)) found.add(src);
      }
      for (const node of editable.querySelectorAll("[style*='url(']")) {
        for (const match of node.getAttribute("style").matchAll(/url\(\s*["']?(https:\/\/[^"')]+)["']?\s*\)/gi)) found.add(match[1]);
      }
      return [...found];
    }
    function imageReport() {
      const external = externalList();
      const hosts = [...new Set(external.map((url) => new URL(url).hostname))];
      const box = $(".post-image-report");
      box.innerHTML = external.length
        ? `<p class="post-warning">${t(`${external.length} images load from other websites (${esc(hosts.join(", "))}). They may expire, be blocked by hotlink protection, or stop loading. Import them to keep copies on UFCSA.`,
            `${external.length} 张图片来自其他网站（${esc(hosts.join("、"))}），可能过期、被防盗链拦截或无法显示。导入后会在 UFCSA 保存副本。`)}</p>
          <button type="button" data-import ${access.upload ? "" : "disabled"}>${t("Import images to UFCSA", "将图片导入 UFCSA")}</button>`
        : `<p>${t("All images are stored on UFCSA.", "所有图片都已存放在 UFCSA。")}</p>`;
      box.querySelector("[data-import]")?.addEventListener("click", importImages);
      return external;
    }

    async function importImages() {
      if (busy) return;
      const external = externalList();
      if (!external.length) return;
      busy = true;
      let done = 0, failed = [];
      for (const url of external) {
        showReport(t(`Importing image ${done + failed.length + 1} of ${external.length}…`, `正在导入第 ${done + failed.length + 1}/${external.length} 张图片…`));
        try {
          const response = await fetch("/api/posts/image?url=" + encodeURIComponent(url), { headers: auth() });
          if (!response.ok) throw new Error();
          const path = await uploadImage(await response.blob(), t);
          replaceImage(url, path);
          done++;
        } catch {
          failed.push(url);
        }
      }
      busy = false;
      markDirty();
      imageReport();
      showReport(failed.length
        ? t(`Imported ${done} of ${external.length} images. ${failed.length} couldn’t be downloaded and still load from the original website. Save those images and upload them with 🖼, or check that the links still work.`,
            `已导入 ${done}/${external.length} 张图片，${failed.length} 张无法下载，仍从原网站加载。请保存这些图片后用 🖼 上传，或确认链接仍然有效。`)
        : t(`Imported all ${done} images to UFCSA. Save the post to keep the change.`, `已将全部 ${done} 张图片导入 UFCSA，请保存文章。`));
    }
    function replaceImage(url, path) {
      for (const img of editable.querySelectorAll("img, image")) {
        for (const name of ["src", "href"]) if (img.getAttribute(name) === url) img.setAttribute(name, path);
      }
      for (const node of editable.querySelectorAll("[style*='url(']")) {
        const style = node.getAttribute("style");
        if (style.includes(url)) node.setAttribute("style", style.split(url).join(path));
      }
      if (field("cover").value === url) {
        field("cover").value = path;
        coverPreview();
      }
    }

    $("[data-cover-file]").onchange = async (event) => {
      const [file] = event.target.files;
      if (!file) return;
      state.textContent = t("Uploading cover…", "正在上传封面…");
      try {
        field("cover").value = await uploadImage(file, t, "post-covers");
        coverPreview();
        markDirty();
      } catch (error) {
        state.textContent = error.message.startsWith("Choose") ? error.message : t("The cover couldn’t be uploaded.", "封面上传失败。");
      }
      event.target.value = "";
    };
    $("[data-first-image]").onclick = () => {
      const first = editable?.querySelector("img[src]");
      if (!first) return (state.textContent = t("The article has no images yet.", "文章中还没有图片。"));
      field("cover").value = storedHtml(first.getAttribute("src"));
      coverPreview();
      markDirty();
    };

    async function currentBody() {
      if (sourceMode) await toggleSource();
      return editable ? storedHtml(editable.innerHTML) : post.body;
    }

    function values(body) {
      const mode = field("mode").value;
      const scheduled = mode === "schedule" ? new Date(field("publishAt").value).getTime() : null;
      return {
        action: "save", id: post.id, updated: post.updated, body,
        title: field("title").value.trim(), subtitle: field("subtitle").value.trim(), summary: field("summary").value.trim(),
        english: { title: field("englishTitle").value.trim(), subtitle: field("englishSubtitle").value.trim(),
          summary: field("englishSummary").value.trim(), coverAlt: field("englishCoverAlt").value.trim() },
        cover: field("cover").value.trim(), coverAlt: field("coverAlt").value.trim(),
        slug: field("slug").value.trim().toLowerCase(), embedUrl: field("embedUrl").value.trim(),
        status: mode === "draft" ? "draft" : "published",
        publishAt: mode === "schedule" ? scheduled : mode === "published" ? (wasPublished && post.publishAt <= Date.now() ? post.publishAt : null) : post.publishAt ?? null,
      };
    }

    form.onsubmit = async (event) => {
      event.preventDefault();
      if (busy) return;
      form.querySelectorAll("[aria-invalid]").forEach((input) => input.removeAttribute("aria-invalid"));
      const body = await currentBody();
      const payload = values(body);
      const problem = !payload.title ? "title"
        : payload.status === "published" && /\p{Script=Han}/u.test(payload.title) && !payload.english.title ? "englishTitle"
        : payload.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(payload.slug) ? "slug"
        : field("mode").value === "schedule" && !(payload.publishAt > Date.now()) ? "publishAt" : null;
      if (problem) {
        field(problem).setAttribute("aria-invalid", "true");
        field(problem).focus();
        state.textContent = ({ title: t("Add a title.", "请填写标题。"),
          englishTitle: t("Add an English title before publishing.", "发布前请填写英文标题。"),
          slug: t("Use lowercase letters, numbers and single hyphens in the web address.", "网址只能使用小写字母、数字和单个连字符。"),
          publishAt: t("Choose a future time for scheduled posts.", "定时发布请选择将来的时间。") })[problem];
        return;
      }
      if (new Blob([body]).size > postBodyLimit) {
        state.textContent = errors["too-large"];
        return;
      }
      const external = externalList();
      if (payload.status === "published" && external.length && !confirm(t(
        `${external.length} images still load from other websites and may stop working. Publish anyway? Choose Cancel to import them first.`,
        `仍有 ${external.length} 张图片来自其他网站，可能无法显示。仍要发布吗？选择“取消”可先导入图片。`))) return;
      busy = true;
      const button = $("[data-save]");
      button.disabled = true;
      state.textContent = payload.status === "draft" ? t("Saving…", "正在保存…") : t("Publishing…", "正在发布…");
      try {
        const result = await request("posts", payload);
        post = result.post;
        dirty = false;
        field("slug").value = post.slug;
        const when = post.publishAt ? new Date(post.publishAt).toLocaleString() : "";
        state.innerHTML = post.status === "draft" ? t("Draft saved.", "草稿已保存。")
          : post.publishAt > Date.now() ? esc(t(`Scheduled for ${when}.`, `已定时于 ${when} 发布。`))
          : `${t("Published.", "已发布。")} <a href="${postUrl(lang, post.slug)}" target="_blank" rel="noopener">${t("View post", "查看文章")} ↗</a>`;
        if (Object.keys(result.removed || {}).length)
          showReport(t("The server removed unsupported code: ", "服务器移除了不支持的代码：") + esc(describe(result.removed)));
        if (wasPublished !== (post.status === "published")) {
          // The save button's label depends on the stored state.
          editor(post, state.textContent);
          return;
        }
      } catch (error) {
        state.textContent = message(error);
        if (error.field && field(error.field)) field(error.field).setAttribute("aria-invalid", "true");
      } finally {
        busy = false;
        button.disabled = false;
      }
    };

    $("[data-back]").onclick = () => {
      if (!leave()) return;
      cleanup();
      showList();
    };

    // Desktop and mobile previews render exactly as the public post page does.
    $("[data-preview]").onclick = async () => {
      const dialog = $(".post-preview");
      const body = await currentBody();
      const value = localizedPost(values(body), lang);
      dialog.innerHTML = `<div class="post-preview-bar">
          <div role="group" aria-label="${t("Device", "设备")}">
            <button type="button" data-device="desktop" aria-pressed="true">${t("Desktop", "电脑")}</button>
            <button type="button" data-device="mobile" aria-pressed="false">${t("Mobile", "手机")}</button>
            <button type="button" data-device="card" aria-pressed="false">${t("Home card", "首页卡片")}</button>
          </div>
          <button type="button" data-close>${t("Close", "关闭")}</button></div>
        <div class="post-preview-stage desktop" aria-busy="true"><div class="post-preview-page">
          <header class="post-head"><h1>${esc(value.title || t("Untitled", "无标题"))}</h1>${value.subtitle ? `<p class="post-subtitle">${esc(value.subtitle)}</p>` : ""}
          <p class="post-meta">${postDate(value.publishAt || Date.now(), lang)} · UFCSA</p></header>
          ${value.embedUrl ? embedFrame(value.embedUrl, lang) : ""}<div class="post-content"></div></div>
          <div class="post-preview-card">${postCard({ ...value, slug: value.slug || "preview" }, lang)}</div></div>`;
      const stage = dialog.querySelector(".post-preview-stage");
      dialog.querySelector("[data-close]").onclick = () => dialog.close();
      for (const button of dialog.querySelectorAll("[data-device]")) button.onclick = () => {
        stage.className = "post-preview-stage " + button.dataset.device;
        dialog.querySelectorAll("[data-device]").forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
      };
      dialog.querySelector(".post-preview-card a").onclick = (event) => event.preventDefault();
      dialog.showModal();
      const article = await renderArticle(dialog.querySelector(".post-content"), body);
      await Promise.all([showMedia(article), showMedia(dialog.querySelector(".post-preview-card"))]);
      stage.removeAttribute("aria-busy");
    };
  }

  showList();
  return () => cleanup();
}
