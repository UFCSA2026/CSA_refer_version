// Dashboard → Chatbot: what admins write for the website's chatbot to answer from.
import { botLimits as limits, botTopics } from "./member-fields.js";
import { api } from "./members.js";
import { busy, el, errorText, field, showError } from "./hub-ui.js";

export async function mountChatbot(root, { access, t, zh }) {
  const status = el("output", {}), list = el("div", { class: "hub-desk-list" }), adding = el("div", { hidden: true }), chips = el("div", { class: "hub-chips" });
  const search = el("input", { type: "search", "aria-label": t("Search chatbot data", "搜索知识库"), placeholder: t("Search titles and information", "搜索标题或内容"), oninput: () => show() });
  const amount = el("p", { class: "chatbot-amount" });
  let items = [], shown = "";
  const name = (topic) => t(...botTopics[topic]);
  const words = (error) => ({
    publish: t("Your role can save entries that are off. Ask someone who can publish to change this.", "您的角色只能保存未启用的内容，请让有发布权限的成员操作。"),
    full: t("The chatbot’s data is full. Shorten, turn off or delete an entry first.", "知识库已满，请先精简、停用或删除部分内容。"),
  })[error.message] || (error.result?.field === "link" ? t("Use a web address that starts with https://, or a page on this site such as /en/events.", "请填写以 https:// 开头的网址，或本站页面，例如 /zh/events。") : errorText(error, t));
  const create = el("button", { type: "button", class: "btn", onclick: () => {
    adding.hidden = !adding.hidden;
    adding.replaceChildren(...adding.hidden ? [] : [form({ topic: shown || "general", title: "", body: "", link: "", members: false, active: access.publish }, () => { adding.hidden = true; adding.replaceChildren(); create.focus(); })]);
    adding.querySelector("[name=title]")?.focus();
  } }, t("＋ Add information", "＋ 添加内容"));
  root.replaceChildren(el("div", { class: "hub-desk chatbot-desk" },
    el("p", {}, t("The chatbot already reads the website. Add what isn’t on it here, in English or Chinese; it answers in the visitor’s language.", "聊天机器人会自动读取网站内容。网站上没有的信息可以加在这里，中英文均可，它会用访客的语言回答。")),
    el("p", { class: "chatbot-warning" }, t("Visitors can be told anything that is on. Don’t add passwords, private contacts or anyone’s personal details.", "已启用的内容都可能告诉访客，请勿填写密码、私人联系方式或他人的个人信息。")),
    el("div", { class: "hub-actions" }, create), adding, search, chips, amount, status, list));

  const show = () => {
    const count = (topic) => items.filter((item) => !topic || item.topic === topic).length, q = search.value.trim().toLowerCase();
    if (shown && !count(shown)) shown = "";
    chips.replaceChildren(...["", ...Object.keys(botTopics).filter(count)].map((topic) => el("a", { href: "#chatbot", "aria-current": topic === shown && "true", onclick: (event) => { event.preventDefault(); shown = topic; show(); } }, `${topic ? name(topic) : t("All", "全部")} (${count(topic)})`)));
    const used = items.filter((item) => item.active).reduce((sum, item) => sum + item.title.length + item.body.length, 0);
    amount.textContent = t(`${items.filter((item) => item.active).length} on · ${used.toLocaleString("en-US")} of ${limits.total.toLocaleString("en-US")} characters used`, `已启用 ${items.filter((item) => item.active).length} 条 · 已用 ${used.toLocaleString("zh-CN")} / ${limits.total.toLocaleString("zh-CN")} 字`);
    const rows = items.filter((item) => (!shown || item.topic === shown) && (item.title + "\n" + item.body).toLowerCase().includes(q));
    search.hidden = chips.hidden = amount.hidden = !items.length;
    list.replaceChildren(...rows.length ? rows.map(row) : [el("p", { class: "hub-empty" }, items.length ? t("Nothing matches.", "没有匹配的内容。") : t("Nothing added yet.", "还没有添加内容。"))]);
  };
  const save = async (body, done) => { ({ items } = await api("chatbot", body)); status.textContent = done; show(); };

  function row(item) {
    const may = access.publish || !item.active, box = el("div", { hidden: true });
    const act = (button, body, done) => busy(button, async () => { try { await save(body, done); } catch (error) { status.textContent = words(error); } });
    const edit = el("button", { type: "button", class: "hub-quiet", "aria-expanded": "false", onclick: () => {
      box.hidden = !box.hidden;
      edit.setAttribute("aria-expanded", String(!box.hidden));
      box.replaceChildren(...box.hidden ? [] : [form(item, () => edit.click())]);
    } }, t("Edit", "编辑"));
    const toggle = el("button", { type: "button", class: "hub-quiet", onclick: () => act(toggle, { ...item, action: "save", active: !item.active }, item.active ? t("Turned off. The chatbot no longer uses it.", "已停用，聊天机器人不再使用此内容。") : t("Turned on.", "已启用。")) }, item.active ? t("Turn off", "停用") : t("Turn on", "启用"));
    const remove = el("button", { type: "button", class: "hub-quiet is-danger", onclick: () => confirm(t("Delete this entry? This can’t be undone.", "删除此内容？此操作无法撤销。")) && act(remove, { action: "delete", id: item.id, updated: item.updated }, t("Deleted.", "已删除。")) }, t("Delete", "删除"));
    return el("article", { class: "hub-desk-item" },
      el("div", { class: "hub-card-top" }, el("span", { class: "hub-kind " + (item.active ? "is-open" : "is-draft") }, item.active ? t("On", "已启用") : t("Off", "未启用")),
        el("span", {}, [name(item.topic), item.members ? t("Signed-in students", "仅登录学生") : t("Everyone", "所有访客"), new Date(item.updated).toLocaleDateString(zh ? "zh-CN" : "en-US", { dateStyle: "medium" })].join(" · "))),
      el("h3", { dir: "auto" }, item.title), el("p", { class: "chatbot-text", dir: "auto" }, item.body), item.link && el("small", {}, item.link),
      el("div", { class: "hub-actions" }, may && edit, access.publish && toggle, access.publish && remove), box);
  }

  function form(item, close) {
    const node = el("form", { class: "hub-form", novalidate: true },
      field(t("Category", "分类"), "topic", { value: item.topic, options: Object.keys(botTopics).map((topic) => [topic, name(topic)]) }),
      field(t("Who can hear it", "适用对象"), "members", { value: item.members ? "1" : "", options: [["", t("Everyone", "所有访客")], ["1", t("Signed-in students only", "仅登录学生")]] }),
      el("div", { class: "is-wide" }, field(t("Question or title", "问题或标题"), "title", { value: item.title, maxlength: limits.title, placeholder: t("How much is membership?", "会员费是多少？") })),
      field(t("Information", "内容"), "body", { type: "textarea", value: item.body, maxlength: limits.body, rows: 6 }),
      el("div", { class: "is-wide" }, field(t("Link (optional)", "链接（选填）"), "link", { value: item.link, maxlength: limits.link, placeholder: "https://", hint: t("Shown as a button under the answer.", "会以按钮形式显示在回答下方。") })),
      access.publish && field(t("Chatbot can use this", "允许聊天机器人使用"), "active", { type: "checkbox", value: item.active }),
      el("div", { class: "hub-actions" }, el("button", { type: "submit", class: "btn" }, t("Save", "保存")), el("button", { type: "button", class: "hub-quiet", onclick: close }, t("Cancel", "取消")), el("output", {})));
    node.onsubmit = (event) => {
      event.preventDefault();
      busy(node.querySelector("[type=submit]"), async () => {
        const { topic, title, body, link, members, active } = node.elements;
        try {
          await save({ action: "save", id: item.id, updated: item.updated, topic: topic.value, title: title.value, body: body.value, link: link.value, members: Boolean(members.value), active: Boolean(active?.checked) },
            active?.checked ? t("Saved. The chatbot can use it now.", "已保存，聊天机器人现在可以使用。") : t("Saved. It is off.", "已保存，尚未启用。"));
          if (!item.id) close();
        } catch (error) { showError(node, error, t, words(error)); }
      });
    };
    return node;
  }

  ({ items } = await api("chatbot"));
  show();
}
