import { mediaReferences } from "./layout.js";
import { valid } from "./schema.js";

async function checked(url, options) {
  const response = await fetch(url, options);
  if (!response.ok)
    throw Error(
      "Could not read or save backup data. Check your connection and sign-in.",
    );
  return response;
}

function encode(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function download() {
  const site = await (await checked("/api/site")).json();
  const photos = {};
  for (const id of mediaReferences(site.data)) {
    const image = await (await checked("/media/" + id)).blob();
    if (!image.type.startsWith("image/"))
      throw Error("Missing photo. Backup cancelled.");
    photos[id] = await encode(image);
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify({ ...site, photos })], {
      type: "application/json",
    }),
  );
  link.download = "ufcsa-v" + site.version + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

async function recover(data, auth, source) {
  if (!valid(data))
    throw Error("Incompatible site content. This backup cannot be loaded.");
  const paths = new Map();
  for (const id of mediaReferences(data)) {
    const path = "/media/" + id;
    const response = await fetch(path, { method: "HEAD" });
    if (
      response.ok &&
      response.headers.get("Content-Type")?.startsWith("image/")
    )
      continue;
    const image = await source(id);
    const upload = await checked("/api/media", {
      method: "POST",
      headers: { ...auth, "Content-Type": image.type },
      body: image,
    });
    paths.set(path, (await upload.json()).path);
  }
  return JSON.parse(
    JSON.stringify(data, (key, value) =>
      key === "image" && paths.has(value) ? paths.get(value) : value,
    ),
  );
}

export async function historyDialog(root, auth, admin, restore) {
  const dialog = document.createElement("dialog");
  dialog.className = "editor-history";
  dialog.innerHTML = `<form method="dialog"><button>Close</button></form>
  <h2>Version history · 版本历史</h2><p>Load a copy into the editor to review it. The live site changes only when you publish.</p>
  <p>恢复后请先预览，发布才会更新网站。</p><div></div><output role="status"></output>`;
  root.append(dialog);
  dialog.onclose = () => dialog.remove();
  dialog.showModal();
  const list = dialog.querySelector("div"),
    status = dialog.querySelector("output");
  async function run(fn) {
    list.inert = true;
    status.textContent = "Working…";
    try {
      await fn();
      status.textContent = "";
    } catch (e) {
      status.textContent = e.message;
    } finally {
      list.inert = false;
    }
  }
  function add(label, fn, parent = list) {
    const button = document.createElement("button");
    button.textContent = label;
    button.onclick = () => run(fn);
    parent.append(button);
  }
  async function load(data, source) {
    if (
      !confirm(
        "Replace the current draft? Your live site will stay unchanged. 覆盖当前草稿？",
      )
    )
      return;
    await restore(source ? await recover(data, auth, source) : data);
    dialog.close();
  }
  await run(async () => {
    if (admin) {
      add("Download live site · 下载网站备份", download);
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".json";
      input.hidden = true;
      input.onchange = () =>
        run(async () => {
          if (!input.files.length) return;
          const { data, photos } = JSON.parse(await input.files[0].text());
          await load(data, async (id) => {
            const url = photos?.[id];
            if (
              typeof url !== "string" ||
              !/^data:image\/(jpeg|webp|png);base64,/.test(url)
            )
              throw Error("Missing or invalid backup photo.");
            return (await checked(url)).blob();
          });
        });
      list.append(input);
      add("Open backup file · 导入备份", () => input.click());
    }
    const draft = await (await checked("/api/draft", { headers: auth })).json();
    if (draft)
      add(
        "My cloud draft · 我的云端草稿 · " +
          new Date(draft.saved).toLocaleString(),
        () => load(draft.data),
      );
    if (!admin) {
      if (!draft) list.textContent = "No cloud draft yet. 暂无草稿。";
      return;
    }
    const { versions, pending } = await (
      await checked("/api/backups", { headers: auth })
    ).json();
    const heading = document.createElement("h3");
    heading.textContent = pending
      ? "Backing up… Reopen to refresh. 备份中…"
      : "Published versions · 已发布版本";
    list.append(heading);
    const records = searchable(list);
    for (const [index, item] of versions.entries()) {
      const url = "/api/backups?id=" + item.id;
      const card = element(records, "article");
      const name = element(card, "strong");
      function updateName() {
        name.textContent =
          "v" + item.version + (item.label ? " · " + item.label : "");
      }
      updateName();
      element(
        card,
        "small",
        (item.actor || "Starting snapshot · 初始备份") +
          " · " +
          stamp(item.saved),
      );
      if (item.actor)
        element(card, "p", item.changes?.join(", ") || "No changes · 无更改");
      const controls = element(card, "section");
      const differences = element(card, "div");
      const previous = versions[index + 1];
      if (previous && previous.version === item.version - 1)
        add(
          "Compare · 对比",
          async () => {
            if (differences.childElementCount) {
              differences.replaceChildren();
              return;
            }
            const [before, after] = await Promise.all(
              [previous.id, item.id].map(async (id) =>
                (
                  await checked("/api/backups?id=" + id, { headers: auth })
                ).json(),
              ),
            );
            compare(differences, before, after);
          },
          controls,
        );
      add(
        "Restore draft · 恢复草稿",
        async () => {
          const data = await (await checked(url, { headers: auth })).json();
          await load(data, async (id) =>
            (await checked(url + "&photo=" + id, { headers: auth })).blob(),
          );
        },
        controls,
      );
      add(
        "Name · 命名",
        async () => {
          const label = prompt(
            "Checkpoint name (up to 80 characters) · 版本名称",
            item.label || "",
          );
          if (label === null) return;
          if (label.length > 80) throw Error("Use up to 80 characters.");
          await checked("/api/backups", {
            method: "POST",
            headers: { ...auth, "Content-Type": "application/json" },
            body: JSON.stringify({ id: item.id, label }),
          });
          item.label = label.trim();
          updateName();
        },
        controls,
      );
    }
  });
}

function stamp(time) {
  return new Date(time).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "long",
  });
}
function element(parent, tag, text = "") {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
}
function searchable(list) {
  const input = element(list, "input");
  input.type = "search";
  input.placeholder = "Filter by admin, date or change · 搜索";
  input.setAttribute("aria-label", input.placeholder);
  const records = element(list, "div");
  input.oninput = () => {
    for (const row of records.children)
      row.hidden = !row.textContent
        .toLowerCase()
        .includes(input.value.toLowerCase().trim());
  };
  return records;
}

function compare(parent, before, after) {
  const changes = [];
  function visit(a, b, path) {
    if (a === b) return;
    if (a && b && typeof a === "object" && typeof b === "object") {
      const pair =
        Array.isArray(a) &&
        a.length === 2 &&
        a.every((v) => typeof v === "string");
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
        const label = pair
          ? ["English", "中文"][key]
          : Array.isArray(a)
            ? "#" + (Number(key) + 1)
            : key;
        visit(a[key], b[key], [...path, label]);
      }
    } else changes.push([path.join(" › "), a, b]);
  }
  visit(before, after, []);
  element(
    parent,
    "strong",
    changes.length +
      (changes.length === 1 ? " change" : " changes") +
      " · 修改",
  );
  const heading = element(parent, "div");
  heading.className = "version-diff";
  element(heading, "strong", "Before · 修改前");
  element(heading, "strong", "After · 修改后");
  for (const [field, a, b] of changes) {
    element(parent, "small", field);
    const row = element(parent, "div");
    row.className = "version-diff";
    for (const value of [a, b]) {
      const cell = element(
        row,
        "span",
        value === undefined
          ? "—"
          : typeof value === "object"
            ? JSON.stringify(value, null, 2)
            : String(value),
      );
      if (
        typeof value === "string" &&
        /^\/(media\/[0-9a-f]{32}|(?:campus|[123])\.jpg)$/.test(value)
      ) {
        const image = element(cell, "img");
        image.alt = "";
        image.loading = "lazy";
        image.src = value;
      }
    }
  }
}

export async function activityDialog(root, auth) {
  const dialog = element(root, "dialog");
  dialog.className = "editor-history";
  dialog.innerHTML =
    '<form method="dialog"><button>Close · 关闭</button></form><h2>Activity log · 操作日志</h2><p>Latest 200 actions · 最近 200 条记录</p>';
  dialog.onclose = () => dialog.remove();
  dialog.showModal();
  const records = searchable(dialog);
  records.textContent = "Loading…";
  try {
    const log = await (
      await checked("/api/activity", { headers: auth })
    ).json();
    records.textContent = log.length ? "" : "No activity yet.";
    for (const entry of log) {
      const row = element(records, "article");
      element(row, "strong", entry.action);
      element(row, "small", entry.actor + " · " + stamp(entry.time));
      if (entry.detail) element(row, "p", entry.detail);
    }
  } catch (e) {
    records.textContent = e.message;
  }
}
