// Dashboard → Questions: what students asked in the first-week guide, with a form to answer, email and publish each.
import { questionLimits as limits } from "./layout.js";
import { api } from "./members.js";
import { busy, el, errorText, field, showError } from "./hub-ui.js";

export async function mountQuestions(root, { access, t, zh, count }) {
  const lang = zh ? "zh" : "en", chips = el("div", { class: "hub-chips" }), list = el("div", { class: "hub-desk-list" }), status = el("output", {});
  let items = [], shown;
  root.replaceChildren(el("div", { class: "hub-desk" },
    el("p", {}, t("Questions from the First Week at UF guide. Publish an answer to add it to the FAQ there. A student’s email is only visible here.", "来自“新生第一周指南”的提问。公开回答后，会加入指南的常见问题。学生的邮箱只在这里显示。"), " ",
      el("a", { class: "hub-more", href: `/first-week?lang=${lang}#faq`, target: "_blank" }, t("Open the guide ↗", "打开指南 ↗"))), chips, status, list));
  const groups = { waiting: [t("Waiting", "待回复"), (item) => !item.answered], answered: [t("Answered", "已回复"), (item) => item.answered], published: [t("In the FAQ", "已公开"), (item) => item.published] };
  const words = (error) => ({
    both: t("Fill this in first. The FAQ needs the question and answer in both languages.", "请先填写此项。公开到常见问题需要中英文的问题和回答。"),
    delivery: t("The answer is saved, but the email couldn’t be sent. Try again later.", "回答已保存，但邮件未能发送，请稍后重试。"),
    publish: t("Your role can save answers. Ask someone who can publish to change this one.", "您的角色只能保存回答，请让有发布权限的成员修改。"),
  })[error.message] || errorText(error, t);
  const load = async () => { ({ items } = await api("questions?all")); count?.(items.filter(groups.waiting[1]).length); };
  const show = () => {
    chips.replaceChildren(...Object.entries(groups).map(([key, [name, test]]) => el("a", { href: "#questions", "aria-current": key === shown && "true", onclick: (event) => { event.preventDefault(); status.textContent = ""; shown = key; show(); } }, `${name} (${items.filter(test).length})`)));
    const rows = items.filter(groups[shown][1]);
    list.replaceChildren(...rows.length ? rows.map(row) : [el("p", { class: "hub-empty" }, shown === "waiting" ? t("No questions are waiting.", "暂无待回复的提问。") : t("Nothing here yet.", "暂无内容。"))]);
  };

  function row(item) {
    const may = access.publish || !item.published, box = el("div", { hidden: true });
    const open = el("button", { type: "button", class: "hub-quiet", "aria-expanded": "false", onclick: () => {
      box.hidden = !box.hidden;
      open.setAttribute("aria-expanded", String(!box.hidden));
      if (!box.hidden) box.replaceChildren(form(item));
    } }, item.answered ? t("Edit answer", "修改回答") : t("Answer", "回复"));
    const remove = el("button", { type: "button", class: "hub-quiet is-danger", onclick: () => {
      if (!confirm(t("Delete this question and its answer? This can’t be undone.", "删除此提问和回答？此操作无法撤销。"))) return;
      busy(remove, async () => { try { await api("questions", { action: "delete", id: item.id }); await load(); show(); } catch (error) { status.textContent = words(error); } });
    } }, t("Delete", "删除"));
    return el("article", { class: "hub-desk-item" },
      el("div", { class: "hub-card-top" }, el("span", { class: "hub-kind " + (item.published ? "is-open" : item.answered ? "is-draft" : "is-soon") }, item.published ? t("In the FAQ", "已公开") : item.answered ? t("Answered", "已回复") : t("Waiting", "待回复")),
        el("span", {}, [new Date(item.created).toLocaleString(zh ? "zh-CN" : "en-US", { dateStyle: "medium", timeStyle: "short" }), item.email || t("No email left", "未留邮箱"), item.emailed && t("Emailed", "已发邮件")].filter(Boolean).join(" · "))),
      el("h3", { dir: "auto", style: "white-space: pre-wrap; overflow-wrap: anywhere" }, item.asked),
      el("div", { class: "hub-actions" }, may && open, access.publish && remove), box);
  }

  function form(item) {
    const both = (name, label, max) => [0, 1].map((at) => field(label[at], name + at, { type: "textarea", value: item[name][at], maxlength: max, rows: name === "answer" ? 5 : 2, lang: at ? "zh-Hans" : "en" }));
    const node = el("form", { class: "hub-form", novalidate: true }, both("question", ["Question · English", "问题 · 中文"], limits.question), both("answer", ["Answer · English", "回答 · 中文"], limits.answer),
      access.publish && field(t("Show in the FAQ", "公开到常见问题"), "publish", { type: "checkbox", value: item.published, hint: t("Needs both languages. Take out names and private details.", "需填写中英文，请删去姓名等个人信息。") }),
      access.publish && item.email && field(t(`Email the answer to ${item.email}`, `将回答发送到 ${item.email}`), "email", { type: "checkbox", value: !item.emailed, hint: item.lang === "zh" ? t("Asked in Chinese, so the Chinese answer is sent.", "对方用中文提问，将发送中文回答。") : t("Asked in English, so the English answer is sent.", "对方用英文提问，将发送英文回答。") }),
      el("div", { class: "hub-actions" }, el("button", { type: "submit", class: "btn" }, t("Save", "保存")), el("output", {})));
    node.onsubmit = (event) => {
      event.preventDefault();
      busy(node.querySelector("[type=submit]"), async () => {
        const { elements } = node, texts = (name) => [0, 1].map((at) => elements[name + at].value);
        const emailing = Boolean(elements.email?.checked);
        try {
          await api("questions", { action: "save", id: item.id, question: texts("question"), answer: texts("answer"), publish: Boolean(elements.publish?.checked), email: emailing });
          await load();
          status.textContent = emailing ? t("Saved and emailed.", "已保存并发送邮件。") : t("Saved.", "已保存。");
          show();
        } catch (error) { showError(node, error, t, words(error)); }
      });
    };
    return node;
  }

  await load();
  shown = items.some(groups.waiting[1]) ? "waiting" : items.length ? "answered" : "waiting";
  show();
}
