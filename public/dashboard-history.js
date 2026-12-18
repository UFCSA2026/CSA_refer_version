import { api, auth } from "./members.js";
import { homeName } from "./search-settings.js";
import { layoutFor, previewChannel } from "./layout.js";

function add(parent, tag, text, cls) {
  const item = document.createElement(tag);
  if (text != null) item.textContent = text;
  if (cls) item.className = cls;
  parent.append(item);
  return item;
}

export async function mountHistory(root, t) {
  root.className = "timeline";
  const stamp = (ms) =>
    new Date(ms).toLocaleString(t("en-US", "zh-CN"), {
      dateStyle: "medium",
      timeStyle: "short",
    });
  const byline = (item) =>
    [
      item.actor || t("Initial snapshot", "初始备份"),
      stamp(item.saved ?? item.time),
    ].join(" · ");
  const title = (item) =>
    item.id
      ? ["v" + item.version, item.label].filter(Boolean).join(" · ")
      : item.action;
  const details = (item) =>
    item.id ? (item.changes || []).join(", ") : item.detail;
  root.replaceChildren();
  const heading = add(root, "div", null, "timeline-bar");
  add(heading, "h2", t("Version history", "版本历史"));
  const refresh = add(heading, "button", t("Refresh", "刷新"), "outlined");
  const status = add(root, "p");
  status.setAttribute("role", "status");
  const index = add(root, "div");
  const filters = add(index, "div", null, "timeline-bar");
  const search = add(filters, "input");
  search.type = "search";
  search.placeholder = t(
    "Search by admin, version or change",
    "搜索管理员、版本或更改内容",
  );
  search.setAttribute("aria-label", search.placeholder);
  const type = add(filters, "select");
  type.setAttribute("aria-label", t("Record type", "记录类型"));
  [
    t("All activity", "全部记录"),
    t("Published versions", "已发布版本"),
    t("Other activity", "其他操作"),
  ].forEach((label) => add(type, "option", label));
  const list = add(index, "div");
  const older = add(
    index,
    "button",
    t("Load older records", "加载更早记录"),
    "outlined",
  );
  older.hidden = true;
  const view = add(root, "div");
  let entries = [],
    before,
    version,
    busy = false;

  function draw() {
    list.replaceChildren();
    const q = search.value.trim().toLowerCase();
    const published = new Set(
      entries.filter((e) => e.id).map((e) => "Published v" + e.version),
    );
    for (const item of entries) {
      if (!item.id && published.has(item.action)) continue;
      if (
        (type.selectedIndex === 1 && !item.id) ||
        (type.selectedIndex === 2 && item.id)
      )
        continue;
      if (
        ![title(item), byline(item), details(item)]
          .join(" ")
          .toLowerCase()
          .includes(q)
      )
        continue;
      const row = add(
        list,
        item.id ? "button" : "article",
        null,
        "timeline-item",
      );
      const info = add(row, "div");
      add(info, "strong", title(item));
      if (item.id && item.version === version)
        add(info, "span", t("Live", "当前版本"), "state");
      add(info, "div", byline(item), "timeline-meta");
      if (details(item)) add(info, "div", details(item), "timeline-detail");
      if (item.id) {
        add(row, "span", t("Preview →", "预览 →"));
        row.onclick = () => preview(item, row);
      }
    }
    if (!list.childElementCount)
      add(
        list,
        "p",
        t("No matches in loaded records.", "已加载的记录中没有匹配项。"),
      );
  }

  async function load(reset, notice = "") {
    if (busy) return;
    busy = refresh.disabled = older.disabled = true;
    status.textContent = t("Loading…", "加载中…");
    try {
      const page = await api(
        "backups?timeline=1" +
          (reset ? "" : "&before=" + encodeURIComponent(before)),
      );
      if (!reset && page.version !== version) {
        status.textContent = t(
          "A newer version is live. Refresh the list.",
          "已有新版本，请刷新列表。",
        );
        return;
      }
      entries = reset ? page.entries : entries.concat(page.entries);
      before = page.before;
      version = page.version;
      older.hidden = !before;
      status.textContent =
        notice ||
        (page.pending
          ? t(
              "Archiving a publication. Refresh shortly.",
              "正在备份，请稍后刷新。",
            )
          : "");
      draw();
    } catch {
      status.textContent = t(
        "Could not load history. Refresh to try again.",
        "加载失败，请刷新重试。",
      );
    } finally {
      busy = refresh.disabled = older.disabled = false;
    }
  }
  async function preview(item, row) {
    if (busy) return;
    const expectedVersion = version;
    index.hidden = refresh.hidden = true;
    const back = add(
      view,
      "button",
      t("← All activity", "← 全部记录"),
      "outlined",
    );
    back.onclick = () => {
      view.replaceChildren();
      index.hidden = refresh.hidden = false;
      status.textContent = "";
      row.focus();
    };
    const meta = add(view, "div", null, "timeline-caption");
    add(meta, "strong", title(item));
    add(meta, "div", byline(item), "timeline-meta");
    add(meta, "div", details(item), "timeline-detail");
    status.textContent = t("Loading preview…", "正在加载预览…");
    let data;
    try {
      data = await api("backups?id=" + item.id);
    } catch {
      if (meta.isConnected)
        status.textContent = t("Preview unavailable.", "暂时无法预览。");
      return;
    }
    if (!meta.isConnected) return;
    status.textContent = "";
    const controls = add(view, "div", null, "timeline-bar");
    const pages = add(controls, "select");
    pages.setAttribute("aria-label", t("Preview page", "预览页面"));
    const layout = layoutFor(data);
    const language = add(controls, "button", null, "outlined");
    const restore = add(
      controls,
      "button",
      item.version === version
        ? t("Live version", "当前版本")
        : t("Revert to this version", "恢复到此版本"),
      "btn",
    );
    restore.disabled = true;
    const frame = add(view, "iframe");
    frame.title = t("Website preview", "网站预览") + " v" + item.version;
    let lang = t("en", "zh");
    function render() {
      frame.contentWindow.postMessage(
        {
          channel: previewChannel,
          type: "render",
          data,
          lang,
          pageId: pages.value,
          focus: "top",
        },
        location.origin,
      );
    }
    function labels() {
      const id = pages.value;
      language.textContent = lang === "en" ? "中文" : "English";
      pages.replaceChildren();
      add(pages, "option", (data.homePage?.title || homeName)[lang === "en" ? 0 : 1]).value = "";
      for (const page of layout.pages)
        add(
          pages,
          "option",
          page.title[lang === "en" ? 0 : 1] || page.slug,
        ).value = page.id;
      pages.value = id;
    }
    labels();
    pages.onchange = render;
    language.onclick = () => {
      lang = lang === "en" ? "zh" : "en";
      labels();
      render();
    };
    frame.onload = () => {
      if (!frame.isConnected) return;
      render();
      restore.disabled = item.version === version;
    };
    frame.src = "/" + lang + "?builder-preview=1";
    restore.onclick = async () => {
      if (
        !confirm(
          t(
            "Publish v" +
              item.version +
              " as a new live version? Existing versions and drafts will be kept.",
            "确认将版本 " +
              item.version +
              " 重新发布为新版本？历史记录和草稿将保留。",
          ),
        )
      )
        return;
      back.disabled = restore.disabled = true;
      status.textContent = t("Publishing…", "发布中…");
      try {
        const response = await fetch("/api/site", {
          method: "PUT",
          headers: { ...auth(), "Content-Type": "application/json" },
          body: JSON.stringify({
            version: expectedVersion,
            restoreId: item.id,
          }),
        });
        if (!response.ok) {
          status.textContent =
            response.status === 409
              ? t(
                  "The live version changed. Go back and refresh before reverting.",
                  "网站已更新，请返回并刷新后重试。",
                )
              : t(
                  "Restore failed. Check access and archived media.",
                  "恢复失败，请检查权限和备份媒体。",
                );
          return;
        }
        const result = await response.json();
        const message = t(
          "Restored v" + item.version + " as v" + result.version + ".",
          "已将版本 " + item.version + " 恢复为版本 " + result.version + "。",
        );
        view.replaceChildren();
        index.hidden = refresh.hidden = false;
        search.value = "";
        type.selectedIndex = 0;
        await load(true, message);
        // The archive is written asynchronously after the publication commits.
        if (
          version === result.version &&
          !entries.some((e) => e.version === version)
        )
          setTimeout(() => {
            if (root.isConnected && !index.hidden) load(true, message);
          }, 1600);
      } catch {
        status.textContent = t(
          "Check the live version before retrying.",
          "重试前请检查当前版本。",
        );
      } finally {
        back.disabled = false;
      }
    };
  }
  search.oninput = type.onchange = draw;
  refresh.onclick = () => load(true);
  older.onclick = () => load(false);
  await load(true);
}
