// Dashboard → Student Hub → Surveys: the survey editor. It works on one language at a time; each text may have both.
import { hasChoices, itemLimits as limits, questionTypes, say } from "./hub-fields.js";
import { busy, el, field, send } from "./hub-ui.js";
import { playSurvey } from "./survey-player.js";

const signs = { short: "—", text: "≡", one: "◉", many: "☑", menu: "▾", scale: "1–5", stars: "★", date: "▦" };
const blank = (type = "one") => ({ type, title: ["", ""], body: ["", ""], required: false, choices: [["", ""], ["", ""]], other: false, scale: { low: 1, high: 5, labels: [["", ""], ["", ""]] } });
const written = (pair) => pair.some((text) => text.trim());
const choicesOf = (question) => question.choices.filter(written);
// What is stored: only the parts the kind of question uses.
const cleaned = (question) => ({ type: question.type, title: question.title, required: question.required, body: question.body,
  ...(hasChoices(question.type) && { choices: choicesOf(question) }), ...(["one", "many"].includes(question.type) && { other: question.other }), ...(question.type === "scale" && { scale: question.scale }) });

export function editSurvey(root, item, { access, t, zh, words, saved, cancel }) {
  const data = item?.data || {}, survey = { title: [...data.title || ["", ""]], body: [...data.body || ["", ""]], each: data.each || 1,
    questions: (data.questions || [blank()]).map((question) => ({ ...blank(), ...structuredClone(question) })) };
  // Once somebody has answered, the questions stay as they were asked.
  const locked = Boolean(item && item.status !== "draft" && item.total);
  let side = Number(zh), active = 0, dirty = false;
  const tr = (pair) => say(pair, Boolean(side)), cards = el("div", { class: "quiz-cards" }), head = el("section", { class: "quiz-card quiz-head" }), tabs = el("div", { class: "quiz-sides", role: "group", "aria-label": t("Language you are writing in", "编辑语言") });
  const status = el("output", { role: "alert" });
  const touch = () => { dirty = true; status.textContent = ""; count(); };

  // A text in the language being edited. The other language shows through until this one is written.
  const line = (pair, label, max, { rows, ...more } = {}) => {
    const input = el(rows ? "textarea" : "input", { ...(rows ? { rows } : { type: "text" }), maxlength: max, "aria-label": label, placeholder: pair[1 - side] || label, lang: side ? "zh-Hans" : "en", ...more });
    input.value = pair[side];
    input.oninput = () => { pair[side] = input.value; touch(); };
    return input;
  };
  const icon = (sign, label, onclick, more = {}) => el("button", { type: "button", class: "quiz-icon", "aria-label": label, title: label, onclick, ...more }, sign);

  function count() {
    const texts = [survey.title, survey.body, ...survey.questions.flatMap((question) => [question.title, question.body, ...(hasChoices(question.type) ? question.choices : []), ...(question.type === "scale" ? question.scale.labels : [])])].filter(written);
    tabs.replaceChildren(...["English", "中文"].map((name, n) => {
      const missing = texts.filter((pair) => !pair[n].trim()).length;
      return el("button", { type: "button", "aria-pressed": String(side === n), onclick: () => { side = n; draw(); tabs.children[n].focus(); } }, name, missing > 0 && missing < texts.length && el("small", {}, t(`${missing} missing`, `缺 ${missing} 处`)));
    }));
  }
  const open = (i, pick) => { active = i; draw(); const card = cards.children[i]; card?.scrollIntoView({ block: "nearest" }); card?.querySelector(pick || ".quiz-title")?.focus({ preventScroll: true }); };

  function choices(question, i) {
    const box = el("div", { class: "quiz-choices" });
    const paint = (focus) => {
      box.replaceChildren(...question.choices.map((choice, n) => {
        const input = line(choice, t(`Option ${n + 1}`, `选项 ${n + 1}`), limits.option);
        input.onkeydown = (event) => {
          if (event.key === "Enter" && !event.isComposing) { event.preventDefault(); if (question.choices.length < limits.choices) { question.choices.splice(n + 1, 0, ["", ""]); touch(); paint(n + 1); } }
          if (event.key === "Backspace" && !written(choice) && question.choices.length > 2) { event.preventDefault(); question.choices.splice(n, 1); touch(); paint(Math.max(0, n - 1)); }
        };
        // A pasted list becomes one option for each line.
        input.onpaste = (event) => {
          const lines = event.clipboardData.getData("text").split(/\r?\n/).map((text) => text.trim().slice(0, limits.option)).filter(Boolean);
          if (lines.length < 2) return;
          event.preventDefault();
          const room = limits.choices - question.choices.length + 1;
          const [first, ...more] = lines.slice(0, room);
          choice[side] = first;
          question.choices.splice(n + 1, 0, ...more.map((text) => side ? ["", text] : [text, ""]));
          touch(); paint(n + more.length);
        };
        return el("div", { class: "quiz-choice" }, el("span", { "aria-hidden": "true", class: "is-" + question.type }, question.type === "menu" ? n + 1 + "." : ""), input,
          icon("×", t(`Remove option ${n + 1}`, `删除选项 ${n + 1}`), () => { question.choices.splice(n, 1); touch(); paint(Math.max(0, n - 1)); }, { disabled: question.choices.length < 3 }));
      }), question.other && question.type !== "menu" && el("div", { class: "quiz-choice" }, el("span", { "aria-hidden": "true", class: "is-" + question.type }), el("em", {}, t("Other… (people type their own)", "其他……（由作答者填写）")), icon("×", t("Remove “Other”", "删除“其他”"), () => { question.other = false; touch(); paint(); })) || "",
      el("div", { class: "quiz-more" }, question.choices.length < limits.choices && el("button", { type: "button", onclick: () => { question.choices.push(["", ""]); touch(); paint(question.choices.length - 1); } }, t("＋ Add option", "＋ 添加选项")),
        !question.other && question.type !== "menu" && el("button", { type: "button", onclick: () => { question.other = true; touch(); paint(); } }, t("＋ Add “Other”", "＋ 添加“其他”"))));
      if (focus !== undefined) box.querySelectorAll("input")[focus]?.focus();
    };
    paint();
    return box;
  }
  function scale({ scale: range }) {
    const pick = (key, from, to, label) => el("select", { "aria-label": label, onchange: ({ target }) => { range[key] = Number(target.value); touch(); } }, Array.from({ length: to - from + 1 }, (_, n) => el("option", { value: n + from, selected: range[key] === n + from }, n + from)));
    return el("div", { class: "quiz-scale" }, el("div", {}, pick("low", 0, 1, t("Lowest number", "最小值")), t("to", "到"), pick("high", 2, 10, t("Highest number", "最大值"))),
      line(range.labels[0], t("Label for the lowest (optional)", "最小值说明（选填）"), limits.option), line(range.labels[1], t("Label for the highest (optional)", "最大值说明（选填）"), limits.option));
  }
  const sample = (question) => hasChoices(question.type) ? el("ul", {}, choicesOf(question).map((choice) => el("li", { class: "is-" + question.type, dir: "auto" }, tr(choice))), question.other && question.type !== "menu" && el("li", { class: "is-" + question.type }, t("Other…", "其他……")))
    : el("p", { class: "quiz-sample" }, question.type === "stars" ? "★★★★★" : question.type === "scale" ? `${question.scale.low} – ${question.scale.high}` : t(...questionTypes[question.type]));

  function card(question, i) {
    const list = survey.questions, move = (to) => { list.splice(to, 0, ...list.splice(i, 1)); touch(); open(to, to < i ? ".is-up" : ".is-down"); if (document.activeElement?.disabled) cards.children[to].querySelector(".quiz-title").focus(); };
    if (locked || i !== active) {
      const inside = [el("small", {}, `${i + 1} · ${t(...questionTypes[question.type])}`), el("strong", { dir: "auto" }, tr(question.title) || t("Untitled question", "未命名题目"), question.required && el("i", {}, " *"))];
      return el("section", { class: "quiz-card", "data-question": i }, locked ? el("div", { class: "quiz-open" }, inside) : el("button", { type: "button", class: "quiz-open", "aria-label": t(`Edit question ${i + 1}`, `编辑第 ${i + 1} 题`), onclick: () => open(i) }, inside), sample(question));
    }
    const about = line(question.body, t("Description (optional)", "说明（选填）"), limits.detail, { class: "quiz-about" });
    const need = el("input", { type: "checkbox", role: "switch", checked: question.required, onchange: () => { question.required = need.checked; touch(); } });
    return el("section", { class: "quiz-card is-active", "data-question": i },
      el("div", { class: "quiz-row" }, line(question.title, t("Question", "题目") + " " + (i + 1), limits.detail, { class: "quiz-title" }),
        el("select", { "aria-label": t("Kind of question", "题型"), onchange: ({ target }) => { question.type = target.value; touch(); open(i, "select"); } }, Object.entries(questionTypes).map(([key, name]) => el("option", { value: key, selected: key === question.type }, `${signs[key]}  ${t(...name)}`)))),
      about, hasChoices(question.type) ? choices(question, i) : question.type === "scale" ? scale(question) : sample(question),
      el("footer", {}, icon("↑", t("Move up", "上移"), () => move(i - 1), { disabled: !i, class: "quiz-icon is-up" }), icon("↓", t("Move down", "下移"), () => move(i + 1), { disabled: i === list.length - 1, class: "quiz-icon is-down" }),
        el("button", { type: "button", class: "quiz-text", disabled: list.length >= limits.questions, onclick: () => { list.splice(i + 1, 0, structuredClone(question)); touch(); open(i + 1); } }, t("Duplicate", "复制")),
        el("button", { type: "button", class: "quiz-text is-danger", disabled: list.length < 2, onclick: () => { if (written(question.title) && !confirm(t("Delete this question?", "删除此题？"))) return; list.splice(i, 1); touch(); open(Math.min(i, list.length - 1)); } }, t("Delete", "删除")),
        el("label", { class: "quiz-need" }, t("Required", "必答"), need)));
  }
  const more = el("button", { type: "button", class: "quiz-add", onclick: () => { if (survey.questions.length >= limits.questions) return; survey.questions.push(blank(survey.questions.at(-1)?.type)); touch(); open(survey.questions.length - 1); } }, t("＋ Add question", "＋ 添加题目"));
  function draw() {
    count();
    head.replaceChildren(line(survey.title, t("Survey title", "问卷标题"), limits.title, { class: "quiz-title" }), line(survey.body, t("What is it about? (optional)", "问卷说明（选填）"), limits.body, { rows: 2, class: "quiz-about" }));
    cards.replaceChildren(...survey.questions.map(card));
    more.hidden = locked || survey.questions.length >= limits.questions;
  }

  // The first thing that still has to be written, or nothing.
  function problem() {
    if (!written(survey.title)) { head.querySelector("input").focus(); return t("Give the survey a title.", "请填写问卷标题。"); }
    const i = locked ? -1 : survey.questions.findIndex((question) => !written(question.title) || (hasChoices(question.type) && choicesOf(question).length < 2));
    if (i < 0) return "";
    const untitled = !written(survey.questions[i].title);
    open(i, untitled ? ".quiz-title" : ".quiz-choices input");
    return untitled ? t(`Write question ${i + 1}.`, `请填写第 ${i + 1} 题的题目。`) : t(`Question ${i + 1} needs at least two options.`, `第 ${i + 1} 题至少需要两个选项。`);
  }
  const result = () => ({ title: survey.title, body: survey.body, each: Number(settings.elements.each.value), questions: locked ? data.questions : survey.questions.map(cleaned) });
  const perScreen = [[1, t("One at a time", "每次一题")], ...[2, 3, 4, 5, 10].map((n) => [n, t(`${n} at a time`, `每次 ${n} 题`)]), [limits.questions, t("All on one page", "全部显示在一页")]];
  const settings = el("form", { class: "quiz-card quiz-settings", onsubmit: (event) => event.preventDefault(), oninput: () => touch() }, el("h3", {}, t("Settings", "设置")),
    field(t("Questions on each screen", "每页题数"), "each", { options: perScreen, value: survey.each }),
    field(t("Opens at (optional, UF time)", "开始时间（选填，UF 时间）"), "opens", { type: "datetime-local", value: item?.opens || "" }), field(t("Closes at (optional)", "截止时间（选填）"), "closes", { type: "datetime-local", value: item?.closes || "" }));
  const save = (to, label, main) => el("button", { type: "button", class: main ? "btn" : "hub-quiet", onclick: (event) => busy(event.currentTarget, async () => {
    status.textContent = problem();
    if (status.textContent) return;
    try {
      await send("save", { id: item?.id, updated: item?.updated, kind: "survey", status: to, opens: settings.elements.opens.value, closes: settings.elements.closes.value, data: result() });
      removeEventListener("beforeunload", leaving);
      await saved();
    } catch (error) {
      status.textContent = error.result?.field === "closes" ? t("The closing time must be after the opening time.", "截止时间必须晚于开始时间。") : words(error);
      if (error.result?.field) settings.elements[error.result.field]?.focus();
    }
  }) }, label);
  const now = item?.status || "draft", leaving = (event) => { if (!root.isConnected || !root.querySelector(".quiz")) removeEventListener("beforeunload", leaving); else if (dirty) event.preventDefault(); };
  addEventListener("beforeunload", leaving);
  root.replaceChildren(el("div", { class: "quiz" },
    el("div", { class: "quiz-top" }, tabs, el("button", { type: "button", class: "hub-quiet", onclick: () => { status.textContent = problem(); if (!status.textContent) playSurvey(result(), { t: (en, cn) => side ? cn : en, zh: Boolean(side) }); } }, t("Preview", "预览"))),
    head, locked && el("p", { class: "quiz-locked" }, t("People have already answered, so the questions can’t change. You can still change the title, description and settings.", "已有人作答，题目不能再改。标题、说明和设置仍可修改。")), cards, more, settings,
    el("div", { class: "quiz-save" }, now === "draft" ? [access.publish && save("open", t("Save and publish", "保存并发布"), true), save("draft", t("Save draft", "保存草稿"), !access.publish)] : save(now, t("Save changes", "保存修改"), true),
      el("button", { type: "button", class: "hub-quiet", onclick: () => { if (!dirty || confirm(t("Leave without saving?", "不保存就离开吗？"))) { removeEventListener("beforeunload", leaving); cancel(); } } }, t("Cancel", "取消")), status)));
  draw();
  head.querySelector("input").focus({ preventScroll: true });
}
