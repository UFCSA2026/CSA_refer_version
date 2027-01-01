// Answering a survey: a full screen with one question at a time (or as many as the board chose), how far along
// you are at the top, and what was typed kept in this tab until it is sent. The editor uses it for its preview.
import { answerEmpty, answerFits, itemLimits, say } from "./hub-fields.js";
import { busy, el } from "./hub-ui.js";

const blank = ({ type }) => type === "many" ? [] : ["short", "text"].includes(type) ? "" : null;
const drafts = { get: (key) => { try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; } },
  set: (key, value) => { try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* Answers then last only while the survey is open. */ } } };
const matches = (questions, answers) => Array.isArray(answers) && answers.length === questions.length &&
  questions.every((question, i) => answerEmpty(answers[i]) || answerFits({ ...question, required: false }, answers[i]));

export const surveyDraft = (item, key) => key && matches(item.questions, drafts.get(key)) ? drafts.get(key) : null;

// `send` gives the answers to the server. Without it this is a preview. `done` runs when a sent survey is closed.
export function playSurvey(item, { t, zh, key, send, failed, done }) {
  const { questions } = item, total = questions.length, each = Math.min(item.each || 1, total), tr = (pair) => say(pair, zh);
  const answers = surveyDraft(item, key) || (matches(questions, item.answers) ? structuredClone(item.answers) : questions.map(blank));
  let at = 0, sent = false;
  const bar = el("div", { class: "survey-bar", role: "progressbar", "aria-label": t("Progress", "进度"), "aria-valuemin": 0, "aria-valuemax": total }, el("i"));
  const where = el("b"), left = el("span"), form = el("form", { class: "survey-page", novalidate: true });
  const dialog = el("dialog", { class: "survey", "aria-label": tr(item.title) || t("Survey", "问卷") },
    el("header", {}, el("div", { class: "survey-top" }, el("strong", { dir: "auto" }, tr(item.title)), !send && el("em", {}, t("Preview", "预览")),
      el("button", { type: "button", class: "survey-close", "aria-label": t("Close", "关闭"), onclick: () => dialog.close() }, "×")),
      bar, el("div", { class: "survey-count", "aria-live": "polite" }, where, left)), form);
  const keep = () => key && drafts.set(key, answers);
  const progress = (finished, place, rest) => {
    bar.firstChild.style.width = `${finished / total * 100}%`;
    bar.setAttribute("aria-valuenow", finished);
    where.textContent = place;
    left.textContent = rest;
  };

  // One question, and what it currently holds.
  function ask(question, i) {
    const { type, choices = [], other, scale, required } = question, name = "q" + i, title = tr(question.title), status = el("output", { role: "alert" });
    const set = (value) => { answers[i] = value; status.textContent = ""; box.classList.remove("is-wrong"); keep(); label(); };
    const common = { name, "aria-label": title, "aria-required": required && "true" };
    const pill = (value, shown, more = {}) => el("label", {}, el("input", { type: "radio", name, value, checked: answers[i] === value, onchange: () => set(value), ...more }), el("span", {}, shown));
    const field = {
      short: () => el("input", { type: "text", class: "survey-line", ...common, maxlength: itemLimits.short, placeholder: t("Your answer", "您的回答"), oninput: ({ target }) => set(target.value) }),
      text: () => el("textarea", { class: "survey-line", ...common, rows: 5, maxlength: itemLimits.answer, placeholder: t("Your answer", "您的回答"), oninput: ({ target }) => set(target.value) }),
      date: () => el("input", { type: "date", class: "survey-line is-short", ...common, oninput: ({ target }) => set(target.value || null) }),
      menu: () => el("select", { class: "survey-line", ...common, onchange: ({ target }) => set(target.value === "" ? null : Number(target.value)) }, el("option", { value: "" }, t("Choose", "请选择")), choices.map((choice, n) => el("option", { value: n }, tr(choice)))),
      stars: () => el("div", { class: "survey-stars" }, [1, 2, 3, 4, 5].map((n) => pill(n, "★", { "aria-label": t(n === 1 ? "1 star" : n + " stars", n + " 星") }))),
      scale: () => el("div", { class: "survey-scale" }, el("small", {}, tr(scale.labels[0])), el("div", {}, Array.from({ length: scale.high - scale.low + 1 }, (_, n) => pill(n + scale.low, n + scale.low))), el("small", {}, tr(scale.labels[1]))),
    }[type] || (() => {
      const many = type === "many", typed = (many ? answers[i] : [answers[i]]).find((value) => typeof value === "string");
      const words = other && el("input", { type: "text", class: "survey-other", maxlength: itemLimits.option, value: typed || "", placeholder: t("Type it here", "请填写"), "aria-label": t("Other: your answer", "其他：您的回答"), oninput: () => { tick.checked = true; read(); } });
      const tick = other && el("input", { type: many ? "checkbox" : "radio", name, value: "other", checked: typed !== undefined, onchange: () => { if (tick.checked) words.focus(); read(); } });
      const list = el("div", { class: "survey-choices" }, choices.map((choice, n) => el("label", {}, el("input", { type: many ? "checkbox" : "radio", name, value: n, checked: many ? answers[i].includes(n) : answers[i] === n, onchange: () => read() }), el("span", { dir: "auto" }, tr(choice)))),
        other && el("div", { class: "survey-else" }, el("label", {}, tick, el("span", {}, t("Other", "其他"))), words));
      const read = () => {
        const picked = [...list.querySelectorAll("input:checked")].map((input) => input === tick ? words.value.trim() : Number(input.value)).filter((value) => value !== "");
        set(many ? picked : picked[0] ?? null);
      };
      return list;
    });
    const node = field();
    if (["short", "text", "date"].includes(type)) node.value = answers[i] ?? "";
    if (type === "menu") node.value = answers[i] ?? "";
    const box = el("fieldset", { "data-question": i }, el("legend", { tabindex: "-1" }, each > 1 && el("small", {}, i + 1), el("span", { dir: "auto" }, title, required && el("i", { title: t("Required", "必答") }, " *"))),
      tr(question.body) && el("p", { dir: "auto" }, tr(question.body)), type === "many" && el("p", { class: "survey-hint" }, t("Pick any that apply", "可多选")), node, status);
    return box;
  }

  const back = el("button", { type: "button", class: "survey-back", onclick: () => show(Math.max(0, at - each), true) }, t("Back", "上一题"));
  const next = el("button", { type: "submit", class: "survey-next" }), problem = el("output", { role: "alert" });
  const range = () => questions.slice(at, at + each).map((_, n) => at + n), last = () => at + each >= total;
  const label = () => {
    next.textContent = last() ? (send ? t("Submit", "提交") : t("Finish preview", "结束预览")) : range().every((i) => answerEmpty(answers[i]) && !questions[i].required) ? t("Skip", "跳过") : t("Next", "下一题");
  };
  function show(to, backwards, focus) {
    at = to;
    const shown = range(), end = shown.at(-1) + 1, rest = total - end;
    progress(at, each > 1 && shown.length > 1 ? t(`Questions ${at + 1}–${end} of ${total}`, `第 ${at + 1}–${end} 题，共 ${total} 题`) : t(`Question ${end} of ${total}`, `第 ${end} 题，共 ${total} 题`),
      rest ? t(`${rest} ${rest === 1 ? "question" : "questions"} left`, `还剩 ${rest} 题`) : total > shown.length ? shown.length > 1 ? t("Last questions", "最后几题") : t("Last question", "最后一题") : "");
    back.hidden = !at;
    problem.textContent = "";
    label();
    form.replaceChildren(el("div", { class: "survey-questions" + (backwards ? " is-back" : "") }, shown.map((i) => ask(questions[i], i))), el("footer", {}, el("div", {}, back, problem, next)));
    form.scrollTop = 0;
    const box = form.querySelector(`[data-question="${focus ?? at}"]`), line = box.querySelector("input.survey-line:not([type=date]), textarea");
    // With a keyboard at hand, typing can start right away. On a phone it would cover the question.
    (line && matchMedia("(hover: hover)").matches ? line : box.querySelector("legend")).focus({ preventScroll: focus === undefined });
  }
  const wrong = (i) => {
    const box = form.querySelector(`[data-question="${i}"]`);
    box.classList.remove("is-wrong");
    void box.offsetWidth;
    box.classList.add("is-wrong");
    box.querySelector("output").textContent = answerEmpty(answers[i]) ? t("Please answer this one.", "此题必答。") : t("Please check this answer.", "请检查此答案。");
    (box.querySelector("input, select, textarea") || box).focus();
  };
  function thanks() {
    sent = true;
    progress(total, t("All done", "已完成"), "");
    form.replaceChildren(el("div", { class: "survey-thanks" }, el("span", { "aria-hidden": "true" }, "✓"), el("h2", { tabindex: "-1" }, send ? t("Thank you!", "谢谢！") : t("That’s the end of your survey", "问卷到此结束")),
      el("p", {}, send ? t("Your answers are in. The board sees them without your name.", "您的回答已提交，理事会看到的答案不带姓名。") : t("Nothing was saved in this preview.", "预览中的回答不会保存。")),
      el("button", { type: "button", class: "survey-next", onclick: () => dialog.close() }, t("Close", "关闭"))));
    form.querySelector("h2").focus();
  }
  form.onsubmit = (event) => {
    event.preventDefault();
    if (sent) return;
    for (const i of range()) if (["short", "text"].includes(questions[i].type)) answers[i] = answers[i].trim();
    const bad = range().find((i) => !answerFits(questions[i], answers[i]));
    if (bad !== undefined) return wrong(bad);
    if (!last()) return show(at + each);
    if (!send) return thanks();
    busy(next, async () => {
      back.disabled = true;
      try {
        await send(answers);
        if (key) sessionStorage.removeItem(key);
        thanks();
      } catch (error) {
        const i = error.result?.question;
        if (questions[i]) { show(Math.floor(i / each) * each, true, i); wrong(i); } else problem.textContent = failed(error);
      } finally { back.disabled = false; }
    });
  };
  const opener = document.activeElement;
  dialog.onclose = () => { dialog.remove(); if (sent && send) done?.(); else if (opener?.isConnected) opener.focus(); if (!sent) done?.(true); };
  document.body.append(dialog);
  dialog.showModal();
  show(0);
}
