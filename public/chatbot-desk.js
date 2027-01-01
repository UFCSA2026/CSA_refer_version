// Dashboard → Chatbot: one box of text that the website's chatbot answers from.
import { botLimit } from "./member-fields.js";
import { api } from "./members.js";
import { busy, el, errorText } from "./hub-ui.js";

// What was typed but not saved, kept while the person looks at another tab of the dashboard.
let unsaved = null;
addEventListener("beforeunload", (event) => { if (unsaved !== null) event.preventDefault(); });

export async function mountChatbot(root, { access, t, zh }) {
  let current = await api("chatbot");
  const box = el("textarea", { name: "body", rows: 18, maxlength: botLimit, dir: "auto", readonly: !access.publish, "aria-label": t("Information for the chatbot", "聊天机器人资料"),
    placeholder: t("For example:\n\nMembership is $10 a year. Pay at any event.\nThe office is open Monday to Friday, 2–5 PM.\nLost something at an event? Write to us on Instagram.", "例如：\n\n会员费每年 10 美元，可在任意活动现场缴纳。\n办公室开放时间：周一至周五下午 2 点到 5 点。\n在活动上丢了东西？请通过 Instagram 联系我们。") });
  const status = el("output", {}), count = el("span", {}), save = el("button", { type: "button", class: "btn" }, t("Save", "保存"));
  const show = () => {
    const number = (n) => n.toLocaleString(zh ? "zh-CN" : "en-US");
    count.textContent = [t(`${number(box.value.length)} of ${number(botLimit)} characters`, `${number(box.value.length)} / ${number(botLimit)} 字`),
      unsaved !== null ? t("Not saved yet", "尚未保存") : current.updated && t("Saved ", "保存于 ") + new Date(current.updated).toLocaleString(zh ? "zh-CN" : "en-US", { dateStyle: "medium", timeStyle: "short" })].filter(Boolean).join(" · ");
    save.disabled = unsaved === null;
  };
  box.value = unsaved ?? current.body;
  box.oninput = () => { unsaved = box.value === current.body ? null : box.value; status.textContent = ""; show(); };
  save.onclick = async () => {
    const body = box.value;
    await busy(save, async () => {
      try {
        current = await api("chatbot", { body, updated: current.updated });
        unsaved = box.value === body ? null : box.value;
        status.textContent = t("Saved. The chatbot can use it now.", "已保存，聊天机器人现在可以使用。");
      } catch (error) { status.textContent = error.message === "stale" ? t("Someone else saved this in the meantime. Copy your text, reload the page and add it again.", "其他人刚刚保存了新内容。请先复制您的文字，刷新页面后重新添加。") : errorText(error, t); }
    });
    show();
  };
  root.replaceChildren(el("div", { class: "hub-desk chatbot-desk" },
    el("p", {}, t("The chatbot already reads the website. Type anything else it should know here, in any order, in English or Chinese. It answers in the visitor’s language.", "聊天机器人会自动读取网站内容。其他需要它知道的信息请直接写在这里，顺序不限，中英文均可，它会用访客的语言回答。")),
    el("p", { class: "chatbot-warning" }, t("Only Web Managers and the President can see or edit this box, but the chatbot can tell any visitor what it says. Don’t add passwords, private contacts or anyone’s personal details.", "只有网站主管和会长可以查看和编辑，但聊天机器人可能把其中的内容告诉任何访客。请勿填写密码、私人联系方式或他人的个人信息。")),
    box, el("div", { class: "hub-actions" }, access.publish && save, count, status)));
  show();
}
