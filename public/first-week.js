import { showNewStudentPreview } from "./new-student-preview.js";
import { throwConfetti } from "./confetti.js";
import { cardIcon, squares } from "./student-resources.js";
import { cardsOf, guideParts, resolveLink, siteOnlyActions, textOf } from "./site-content.js";
import { previewChannel, questionLimits } from "./layout.js";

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
  const all = tasks.length > 0 && finished === tasks.length;
  $("checklist").classList.toggle("is-done", all);
  $("count").textContent = all ? t("All done!", "全部完成！") : t(`${finished} of ${tasks.length} complete`, `已完成 ${finished} / ${tasks.length} 项`);
  return all;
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
const esc = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const lines = (text) => text.split(/\n+/).filter((line) => line.trim());

// The letter: blank lines part the paragraphs, **stars** make bold words, and lines that open with a quotation mark become notes.
const letter = (text) => {
  const bold = (line) => esc(line).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"), asks = (line) => /^[“"]/.test(line);
  const verses = text.trim().split(/\n\s*\n/).map((verse) => verse.split("\n").map((line) => line.trim()).filter(Boolean)).filter(({ length }) => length);
  return verses.map((verse, index) => {
    const said = verse.filter((line) => !asks(line)), notes = verse.filter(asks);
    // Lines run on to fill the page; Chinese needs no space between them.
    return (said.length ? `<p${index && index === verses.length - 1 ? ' class="letter-end"' : ""}>${bold(said.join(t(" ", "")))}</p>` : "")
      + (notes.length ? `<ul class="letter-notes">${notes.map((line) => `<li>${bold(line)}</li>`).join("")}</ul>` : "");
  }).join("");
};
// Each letter of the large words hops in on its own; screen readers get the whole line.
const hopping = (text) => `<span class="sr-only">${esc(text)}</span>` + text.split(" ").map((word) => `<span aria-hidden="true">${[...word].map((letter) => `<b>${esc(letter)}</b>`).join("")}</span>`).join(" ");

// Entries that open one at a time. One that is open stays open when the page is drawn again.
function drawers(box, entries, group, mark, content, first) {
  const open = box.childElementCount ? box.querySelector("details[open]")?.dataset.entry : first;
  box.replaceChildren(...entries.map((entry, index) => {
    const row = document.createElement("details");
    row.name = group;
    row.dataset.entry = entry.id || index;
    row.open = row.dataset.entry === open;
    if (!entry.id) row.dataset.builderItem = group + "-" + index;
    row.innerHTML = `<summary><i${mark ? ' aria-hidden="true"' : ""}>${mark || index + 1}</i><span>${esc(t(...entry.title))}</span></summary><div>${content(t(...(entry.body || ["", ""])))}</div>`;
    const links = (entry.links || []).map(action).filter(Boolean);
    if (links.length) {
      const list = document.createElement("div");
      list.className = "step-links";
      list.append(...links);
      row.lastElementChild.append(list);
    }
    return row;
  }));
}
const points = (text) => lines(text).length > 1 ? `<ul>${lines(text).map((line) => `<li>${esc(line)}</li>`).join("")}</ul>` : paragraphs(text);
const paragraphs = (text) => lines(text).map((line) => `<p>${esc(line)}</p>`).join("");

// Answers UFCSA published to questions students sent; they follow the ones from the website editor.
let answered = [];
function drawFaq() { drawers($("faq").querySelector(".new-steps"), [...cardsOf(data, "guideFaq"), ...answered], "guideFaq", "Q", paragraphs); }

const form = document.querySelector("#ask form"), note = form.querySelector("output");
function drawForm() {
  const [question, email] = form.querySelectorAll("label > span");
  question.textContent = t("Your question", "你的问题");
  email.textContent = t("Email (optional)", "邮箱（选填）");
  form.elements.question.maxLength = questionLimits.question;
  form.elements.email.placeholder = "name@example.com";
  form.querySelector("small").textContent = t("We use your email only to send you the answer. Your question may appear on this page with its answer, but never your email.", "邮箱只用来给你回信。问题和回答可能会公布在本页，但不会显示你的邮箱。");
  form.querySelector("button").textContent = t("Send question", "发送问题");
}
form.onsubmit = async (event) => {
  event.preventDefault();
  const button = form.querySelector("button"), { question, email } = form.elements;
  const fail = (text, input) => {
    note.className = "is-error";
    note.textContent = text;
    input?.setAttribute("aria-invalid", "true");
    input?.focus();
  };
  for (const input of [question, email]) input.removeAttribute("aria-invalid");
  if (question.value.trim().length < questionLimits.shortest) return fail(t("Write your question first.", "请先写下你的问题。"), question);
  if (!email.checkValidity()) return fail(t("Check your email address.", "请检查邮箱地址。"), email);
  if (isPreview || button.disabled) return;
  button.disabled = true;
  note.className = "";
  note.textContent = t("Sending…", "正在发送…");
  try {
    const response = await fetch("/api/questions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), lang }) });
    const result = await response.json().catch(() => null);
    if (response.ok) {
      note.className = "is-sent";
      note.textContent = words("guideAskThanks") + (email.value.trim() ? t(" We’ll email you the answer.", "我们会用邮件回复你。") : "");
      form.reset();
    } else if (result?.error === "language") fail(t("Please remove this wording and try again: ", "请删除以下不当用语后重试：") + result.words.join(t(", ", "、")), question);
    else if (response.status === 429) fail(t("Too many questions were sent recently. Please try again later.", "近期提问过多，请稍后再试。"));
    else if (result?.field === "email") fail(t("Check your email address.", "请检查邮箱地址。"), email);
    else fail(t("Your question couldn’t be sent. Please try again.", "问题未能发送，请重试。"));
  } catch {
    fail(t("Unable to connect. Please try again.", "连接失败，请重试。"));
  } finally {
    button.disabled = false;
  }
};

const heading = (id, name) => { $(id).innerHTML = `<span>${squares(esc(words(name)))}</span>`; };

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
  heading("progress-title", "guideList");
  $("contents").setAttribute("aria-label", t("On this page", "本页内容"));
  const shown = guideParts.filter(([id]) => id !== "letter" || words("newWelcome").trim());
  $("contents").firstElementChild.innerHTML = shown.map(([id, name]) => `<a href="#${id}">${esc(words(name))}</a>`).join("");
  $("letter").hidden = shown.length < guideParts.length;
  $("letter-title").textContent = words("guideLetter");
  const congrats = document.querySelector(".letter-congrats");
  congrats.hidden = !words("guideCongrats").trim();
  congrats.innerHTML = hopping(words("guideCongrats"));
  document.querySelector(".letter-text").innerHTML = letter(words("newWelcome"));
  heading("steps-title", "newStepsTitle");
  drawers($("steps").querySelector(".new-steps"), cardsOf(data, "newSteps"), "newSteps", "", points, "0");
  heading("faq-title", "guideFaqTitle");
  drawFaq();
  heading("ask-title", "guideAskTitle");
  $("ask-intro").textContent = words("guideAskIntro");
  drawForm();
  $("tasks").replaceChildren(...tasks.map((task, index) => {
    const row = document.createElement("li");
    row.dataset.builderItem = "firstWeek-" + index;
    row.innerHTML = `<label>${cardIcon(task.icon)}<strong></strong><input type="checkbox"></label><p></p><div></div>`;
    const input = row.querySelector("input");
    row.querySelector("strong").textContent = t(...task.title);
    row.querySelector("p").textContent = t(...(task.body || ["", ""]));
    row.querySelector("div").append(...(task.links || []).map(action));
    input.checked = done.has(task.id);
    input.onchange = () => {
      if (input.checked) done.add(task.id);
      else done.delete(task.id);
      try {
        localStorage.setItem(key, JSON.stringify([...done]));
        canSave = true;
      } catch { canSave = false; }
      if (updateProgress() && input.checked && !isPreview) throwConfetti($("checklist"));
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
  note.textContent = "";
  render();
};
render();
const go = () => document.getElementById(location.hash.slice(1))?.scrollIntoView();
// Confetti the first time the letter's large words come into view.
if (!isPreview) new IntersectionObserver(([entry], watch) => {
  if (!entry.isIntersecting) return;
  watch.disconnect();
  $("letter").classList.add("is-read");
  throwConfetti($("letter"));
}, { rootMargin: "0px 0px -18% 0px" }).observe(document.querySelector(".letter-sheet .letter-stamp"));
else $("letter").classList.add("is-read");
// The tab of the part being read is marked.
const spy = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    const tab = $("contents").querySelector(`[href="#${target.id}"]`);
    if (isIntersecting) tab?.setAttribute("aria-current", "true");
    else tab?.removeAttribute("aria-current");
  }
}, { rootMargin: "-32% 0px -67% 0px" });
for (const [id] of guideParts) spy.observe($(id));
if (!isPreview) {
  // The parts are drawn after the browser has looked for the one in the address.
  if (location.hash) document.fonts.ready.then(go);
  fetch("/api/questions").then((response) => response.ok ? response.json() : null).then((result) => {
    if (!result?.items?.length) return;
    answered = result.items;
    drawFaq();
  }).catch(() => { /* The questions from the website editor still show. */ });
}

if (isPreview) {
  const send = (message) => parent.postMessage({ ...message, channel: previewChannel }, location.origin);
  document.querySelector("main").dataset.builderSection = "guide";
  for (const part of document.querySelectorAll(".guide-cover, #contents, #letter, #ask")) part.dataset.builderItem = "guide-texts";
  window.addEventListener("message", ({ data: message, origin, source }) => {
    if (origin !== location.origin || source !== parent || message?.channel !== previewChannel || message.type !== "render") return;
    data = message.data;
    tasks = cardsOf(data, "firstWeek");
    lang = message.lang;
    render();
    if (message.focus === "top") scrollTo(0, 0);
  });
  document.addEventListener("click", (event) => {
    if (event.target.closest("a") && !event.target.closest("#contents")) event.preventDefault();
    if (event.target.closest("header")) return;
    send({ type: "select", id: "guide", item: event.target.closest("[data-builder-item]")?.dataset.builderItem });
  });
  $("language").onclick = () => send({ type: "language" });
  send({ type: "ready" });
}
