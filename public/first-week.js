import { showNewStudentPreview } from "./new-student-preview.js";
import { cardIcon } from "./student-resources.js";
import { cardsOf, resolveLink, siteOnlyActions, textOf } from "./site-content.js";
import { previewChannel } from "./layout.js";

const key = "ufcsa-first-week-v1";
// The server adds the published checklist to the page. The website editor sends its draft instead.
let data = JSON.parse(document.getElementById("guide-content")?.textContent || "{}");
let tasks = cardsOf(data, "firstWeek");
const isPreview = parent !== window && new URLSearchParams(location.search).has("builder-preview");
const $ = id => document.getElementById(id);
let lang = new URLSearchParams(location.search).get("lang") === "en" ? "en" : "zh";
const t = (en, zh) => lang === "zh" ? zh : en;
let saved, canSave = true;
try { saved = localStorage.getItem(key); } catch { canSave = false; }
const done = new Set();
try {
  const list = JSON.parse(saved || "[]");
  if (Array.isArray(list)) {
    // The first version of this list saved numbers. The original tasks still have those ids.
    for (const id of list) if (Number.isInteger(id) || typeof id === "string") done.add(String(id));
  }
} catch { /* Ignore a damaged entry. The next check will replace it. */ }

function updateProgress() {
  const finished = tasks.filter(({ id }) => done.has(id)).length;
  $("progress").max = tasks.length || 1;
  $("progress").value = finished;
  $("count").textContent = t(`${finished} of ${tasks.length} complete`, `已完成 ${finished} / ${tasks.length} 项`);
  $("storage-note").textContent = canSave
    ? t("Check off each task as you go. Your progress stays in this browser.", "完成一项，勾选一项。进度保存在当前浏览器。")
    : t("Storage is unavailable. Your checks will last until you leave this page.", "浏览器无法保存进度，离开此页后勾选将丢失。");
}

function action({ title, link: target }) {
  const to = resolveLink(target, { lang, data, subject: t(...title) });
  if (!to || siteOnlyActions.includes(to.open)) return "";
  const link = document.createElement(to.href ? "a" : "button");
  if (to.external) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  if (to.href) link.href = to.href;
  else {
    link.type = "button";
    link.setAttribute("aria-haspopup", "dialog");
    if (!isPreview) link.onclick = () => showNewStudentPreview(lang, { inGuide: true });
  }
  const arrow = document.createElement("span");
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = to.external ? "↗" : "→";
  link.append(t(...title), arrow);
  return link;
}

const words = (name) => t(...textOf(data, name));

function render() {
  document.documentElement.lang = t("en", "zh-Hans");
  $("language").lang = t("zh-Hans", "en");
  $("language").textContent = t("中文", "English");
  $("home").href = "/" + lang;
  $("resources-link").href = "/" + lang + "/resources";
  $("resources-link").textContent = words("guideResources");
  $("guide-label").textContent = words("guideLabel");
  $("heading").textContent = words("guideTitle");
  document.title = $("heading").textContent + " | UFCSA";
  $("intro").textContent = words("guideIntro");
  $("progress-title").textContent = words("guideList");
  $("tasks").replaceChildren(...tasks.map((task, index) => {
    const row = document.createElement("li");
    row.dataset.builderItem = "firstWeek-" + index;
    row.innerHTML = `<label>${cardIcon(task.icon)}<strong></strong><input type="checkbox"></label><p></p><div></div>`;
    const input = row.querySelector("input");
    row.querySelector("strong").textContent = t(...task.title);
    row.querySelector("p").textContent = t(...(task.body || ["", ""]));
    row.querySelector("div").append(...task.links.map(action));
    input.checked = done.has(task.id);
    input.onchange = () => {
      if (input.checked) done.add(task.id);
      else done.delete(task.id);
      try {
        localStorage.setItem(key, JSON.stringify([...done]));
        canSave = true;
      } catch { canSave = false; }
      updateProgress();
    };
    return row;
  }));
  updateProgress();
}

$("language").onclick = () => {
  lang = t("zh", "en");
  const url = new URL(location.href);
  url.searchParams.set("lang", lang);
  history.replaceState(null, "", url);
  render();
};
render();

if (isPreview) {
  const send = (message) => parent.postMessage({ ...message, channel: previewChannel }, location.origin);
  document.querySelector("main").dataset.builderSection = "guide";
  document.querySelector(".campus-banner").dataset.builderItem = "guide-texts";
  window.addEventListener("message", ({ data: message, origin, source }) => {
    if (origin !== location.origin || source !== parent || message?.channel !== previewChannel || message.type !== "render") return;
    data = message.data;
    tasks = cardsOf(data, "firstWeek");
    lang = message.lang;
    render();
    if (message.focus === "top") scrollTo(0, 0);
  });
  document.addEventListener("click", (event) => {
    if (event.target.closest("a")) event.preventDefault();
    if (event.target.closest("header")) return;
    send({ type: "select", id: "guide", item: event.target.closest("[data-builder-item]")?.dataset.builderItem });
  });
  $("language").onclick = () => send({ type: "language" });
  send({ type: "ready" });
}
