import { api } from "./members.js";
import { forumByline } from "./member-fields.js";
import { forumSections } from "./forum-sections.js";

const drawings = {
  resources: "M3 5q4-2 9 1 5-3 9-1v14q-4-2-9 1-5-3-9-1ZM12 6v14",
  interests: "M15 20v-2a6 6 0 0 0-12 0v2M9 4a3.5 3.5 0 1 0 .1 0ZM16 5a3 3 0 0 1 0 6m1 2q5 1 4 7",
  trending: "M2 18 10 10l4 4 8-9m-7 0h7v7",
  confessions: "M12 21 4 13C-3 5 7 0 12 7c5-7 15-2 8 6Z",
  message: "M21 13a5 5 0 0 1-5 5h-6l-6 4v-5a5 5 0 0 1-2-4V8a5 5 0 0 1 5-5h9a5 5 0 0 1 5 5ZM7 9h9M7 13h5",
};
function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${drawings[name]}"/></svg>`;
}

export function mountForum(root, lang, me, login) {
  const t = (en, zh) => lang === "zh" ? zh : en;
  const params = new URLSearchParams(location.search);
  const preview = !login;
  const active = forumSections.find(([key]) => key === params.get("section")) || forumSections[0];
  const [section, en, zh, description, chinese] = active;
  const thread = Number(params.get("thread")) || null;
  const url = (key, id) => "?section=" + key + (id ? "&thread=" + id : "");
  const action = thread ? t("Reply", "回复") : t("New post", "发帖");
  const date = new Intl.DateTimeFormat(lang === "zh" ? "zh-CN" : "en-US", {
    dateStyle: "medium", timeStyle: "short",
  });
  root.innerHTML = `<aside aria-label="${t("Forum sections", "论坛版块")}">
    ${forumSections.map(([key, name, cn]) =>
      `<a href="${url(key)}"${section === key ? ' aria-current="true"' : ""}>${icon(key)}${t(name, cn)}</a>`).join("")}
    </aside><div class="discussions">
      ${thread ? `<a class="forum-back" href="${url(section)}">← ${t(en, zh)}</a>` : ""}
      <div class="topic"></div>
      <div class="forum-toolbar">
        <div><h2>${thread ? t("Replies", "回复") : t(en, zh)}</h2>
        ${thread ? "" : `<p>${t(description, chinese)}</p>`}</div>
        <button class="btn compose" type="button" ${preview || me?.muted ? "disabled" : ""}>
        ${me || preview ? "＋ " + action : thread ? t("Log in to reply", "登录后回复") : t("Log in to post", "登录后发帖")}</button>
      </div>
      ${me?.muted ? `<p>${t("Posting is disabled for your account.", "您的账号已被禁言。")}</p>` : ""}
      <div class="editor"></div>
      <div class="posts"></div>
      <p role="status" aria-live="polite"></p>
      <button class="load-more" hidden>${t("Load older", "加载更多")}</button>
    </div>`;
  const find = (selector) => root.querySelector(selector);
  const posts = find(".posts");
  const status = find('[role="status"]');
  const compose = find(".compose");
  const more = find(".load-more");
  if (preview) {
    status.textContent = t("Live discussions are hidden in previews.", "预览模式下不显示实时讨论。");
    return;
  }
  const errorText = (error) => ({
    invalid: t("Check the title and message.", "请检查标题和内容。"),
    missing: t("This discussion is no longer available.", "该讨论已不存在。"),
    muted: t("Posting is disabled for your account.", "您的账号已被禁言。"),
    limit: t("Please wait a minute and try again.", "请稍候一分钟再试。"),
  })[error.message] || t("Something went wrong. Please try again.", "操作失败，请重试。");

  function card(item, original = false) {
    const node = document.createElement("article");
    const link = !thread && !original;
    node.innerHTML = `<div class="byline"><div class="forum-author"><b dir="auto"></b><span class="class-tag"></span></div><time></time></div>
      ${item.title ? `<h3>${link ? `<a href="${url(section, item.id)}"></a>` : ""}</h3>` : ""}
      <p dir="auto"></p><div class="post-actions">
      ${link ? `<a href="${url(section, item.id)}">${icon("message")}${t(item.replies === 1 ? "1 reply" : item.replies + " replies", item.replies + " 条回复")}</a>` : ""}
      ${item.mine ? `<button>${t("Delete", "删除")}</button>` : ""}</div>`;
    node.querySelector("b").textContent = item.author + (item.mine ? t(" (you)", "（我）") : "");
    node.querySelector(".class-tag").textContent = item.classLabel || "";
    const time = node.querySelector("time");
    time.textContent = date.format(item.created);
    time.dateTime = new Date(item.created).toISOString();
    if (item.title) node.querySelector(link ? "h3 a" : "h3").textContent = item.title;
    node.querySelector("p").textContent = item.body;
    if (item.mine) node.querySelector("button").onclick = async (event) => {
      if (!confirm(item.parent ? t("Delete your reply?", "删除这条回复？") :
        t("Delete your post and all its replies?", "删除此帖及其所有回复？"))) return;
      const button = event.currentTarget;
      button.disabled = true;
      try {
        await api("forum", { action: "delete", id: item.id });
        if (original) location.assign(url(section));
        else load();
      } catch (error) {
        button.disabled = false;
        if (error.message === "login") return login();
        status.textContent = errorText(error);
      }
    };
    return node;
  }

  let request = 0;
  async function load(before) {
    const current = ++request;
    if (!before) posts.replaceChildren();
    more.hidden = true;
    status.textContent = t("Loading…", "加载中…");
    try {
      const result = await api("forum" + url(section, thread) + "&lang=" + lang + (before ? "&before=" + before : ""));
      if (current !== request) return;
      if (result.topic) find(".topic").replaceChildren(card(result.topic, true));
      for (const item of result.items) posts.append(card(item));
      if (!posts.childElementCount) {
        posts.innerHTML = `<div class="forum-empty">${icon("message")}<strong>${thread ? t("No replies yet", "暂无回复") : t("No posts yet", "暂无帖子")}</strong>
          ${t("Be the first to join the conversation.", "来聊聊吧，分享你的想法。")}</div>`;
      }
      status.textContent = "";
      more.textContent = t("Load older", "加载更多");
      more.hidden = !result.before;
      more.onclick = () => load(result.before);
    } catch (error) {
      if (current !== request) return;
      status.textContent = errorText(error);
      if (error.message === "missing") compose.disabled = true;
      else {
        more.hidden = false;
        more.textContent = t("Retry", "重试");
        more.onclick = () => load(before);
      }
    }
  }

  compose.onclick = () => {
    if (!me) return login();
    const editor = find(".editor");
    if (editor.firstChild) return editor.querySelector("input, textarea").focus();
    editor.innerHTML = `<form>
      ${thread ? "" : `<label>${t("Title", "标题")}<input name="title" maxlength="120" required></label>`}
      <label>${t("Message", "内容")}<textarea name="body" rows="5" required maxlength="3000"></textarea></label>
      <div class="forum-author">${t("Posting as", "发帖身份")} <b dir="auto"></b><span class="class-tag"></span>
        <a href="/account#forum-settings">${t("Change", "修改")}</a></div>
      <p>${t("Posts and replies are public. Keep personal details private.", "帖子和回复公开可见。请勿发布个人隐私信息。")}</p>
      <div class="actions"><button class="btn">${thread ? t("Reply", "回复") : t("Publish post", "发布帖子")}</button>
      <button type="button">${t("Cancel", "取消")}</button></div><div role="alert"></div>
    </form>`;
    const form = editor.querySelector("form");
    const line = forumByline(me.profile, me.forumSettings, me.forumSettings?.alias || "Gator …")[lang === "zh" ? 1 : 0];
    form.querySelector(".forum-author b").textContent = line.author;
    form.querySelector(".class-tag").textContent = line.classLabel;
    form.querySelector("input,textarea").focus();
    form.querySelector('[type="button"]').onclick = () => {
      editor.replaceChildren();
      compose.focus();
    };
    form.onsubmit = async (event) => {
      event.preventDefault();
      const payload = Object.fromEntries(new FormData(form));
      for (const b of form.querySelectorAll("button")) b.disabled = true;
      try {
        await api("forum", { action: "post", section, parent: thread, ...payload });
        editor.replaceChildren();
        await load();
      } catch (error) {
        for (const b of form.querySelectorAll("button")) b.disabled = false;
        if (error.message === "login") return login();
        form.querySelector('[role="alert"]').textContent = errorText(error);
      }
    };
  };
  load();
}
