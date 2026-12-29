import { api, auth, forumFace } from "./members.js";
import { forumFiles, forumImageLimit, forumImages, forumVideoLimit, forumVideos, videoFits, videoInfo } from "./forum-fields.js";
import { forumByline } from "./member-fields.js";
import { forumSections } from "./forum-sections.js";

const drawings = {
  resources: "M3 5q4-2 9 1 5-3 9-1v14q-4-2-9 1-5-3-9-1ZM12 6v14",
  interests: "M15 20v-2a6 6 0 0 0-12 0v2M9 4a3.5 3.5 0 1 0 .1 0ZM16 5a3 3 0 0 1 0 6m1 2q5 1 4 7",
  trending: "M2 18 10 10l4 4 8-9m-7 0h7v7",
  confessions: "M12 21 4 13C-3 5 7 0 12 7c5-7 15-2 8 6Z",
  message: "M21 13a5 5 0 0 1-5 5h-6l-6 4v-5a5 5 0 0 1-2-4V8a5 5 0 0 1 5-5h9a5 5 0 0 1 5 5ZM7 9h9M7 13h5",
  photo: "M4 5h16v14H4ZM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01",
  heart: "M12 20.5 4.2 12.8C-.4 7.6 7 .9 12 7c5-6.1 12.4.6 7.8 5.8Z",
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
  const errorText = (error, replying = thread) => ({
    invalid: replying ? t("Write a message or add a picture.", "请填写内容或添加图片。") : t("Add a title, and a message or a picture.", "请填写标题，并填写内容或添加图片。"),
    missing: t("This discussion is no longer available.", "该讨论已不存在。"),
    muted: t("Posting is disabled for your account.", "您的账号已被禁言。"),
    limit: t("Please wait a minute and try again.", "请稍候一分钟再试。"),
    language: t("Not posted. Please remove this wording and try again: ", "未能发布，请删除以下不当用语后重试：") + (error.result?.words || []).join(lang === "zh" ? "、" : ", "),
    files: t("Some of the files are no longer available. Remove them and add them again.", "部分文件已失效，请移除后重新添加。"),
    format: t("Choose JPEG, PNG or WebP pictures, or an MP4, MOV or WebM video.", "请选择 JPEG、PNG、WebP 图片，或 MP4、MOV、WebM 视频。"),
    broken: t("This file couldn’t be opened. Try another one.", "无法打开此文件，请换一个。"),
    size: t("This video is over 50 MB. Choose a shorter or smaller one.", "视频超过 50 MB，请选择更短或更小的视频。"),
    long: t("Videos can be up to 15 seconds. Trim this one and try again.", "视频不能超过 15 秒，请剪辑后重试。"),
    length: t("This video doesn’t say how long it is. Save it as an MP4 and try again.", "无法读取视频时长，请另存为 MP4 后重试。"),
    many: t(`A post can have up to ${forumFiles} files.`, `每条最多添加 ${forumFiles} 个文件。`),
    "one-video": t("A post can have one video.", "每条只能添加一个视频。"),
    daily: t("You’ve reached today’s limit for pictures and videos.", "您今天上传的图片和视频已达上限。"),
    upload: t("The upload stopped. Check your connection and try again.", "上传中断，请检查网络后重试。"),
  })[error.message] || t("Something went wrong. Please try again.", "操作失败，请重试。");
  const fail = (name) => Object.assign(new Error(name), { result: null });
  const address = (file) => "/api/forum-media/" + file.id;

  /* Pictures and videos */
  // A smaller JPEG without the place and phone details a camera adds.
  async function smaller(file) {
    const image = await createImageBitmap(file).catch(() => null);
    if (!image) throw fail("broken");
    try {
      const canvas = document.createElement("canvas"), context = canvas.getContext("2d");
      for (const [side, quality] of [[1920, .84], [1440, .76], [1080, .68], [800, .6]]) {
        const scale = Math.min(1, side / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        context.fillStyle = "white";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise((done) => canvas.toBlob(done, "image/jpeg", quality));
        if (blob && blob.size <= forumImageLimit) return { blob, width: canvas.width, height: canvas.height };
      }
    } finally {
      image.close();
    }
    throw fail("broken");
  }
  async function clip(file) {
    if (file.size > forumVideoLimit) throw fail("size");
    const info = await videoInfo(async (at, length) => new Uint8Array(await file.slice(at, at + length).arrayBuffer()), file.size).catch(() => null);
    if (!info) throw fail("format");
    if (!(info.seconds > 0)) throw fail("length");
    if (!videoFits(info.seconds)) throw fail("long");
    // Renaming a box "free" keeps every other byte in place, and players skip it. It held where the clip was filmed.
    const parts = [];
    let from = 0;
    for (const at of info.personal.sort((a, b) => a - b)) {
      parts.push(file.slice(from, at), "free");
      from = at + 4;
    }
    const blob = new Blob([...parts, file.slice(from)], { type: info.type });
    const probe = document.createElement("video");
    probe.muted = true;
    const size = await new Promise((done) => {
      probe.onloadedmetadata = () => done({ width: probe.videoWidth, height: probe.videoHeight });
      probe.onerror = () => done({ width: 0, height: 0 });
      setTimeout(probe.onerror, 4000);
      probe.preload = "metadata";
      probe.src = URL.createObjectURL(blob);
    });
    URL.revokeObjectURL(probe.src);
    return { blob, ...size, video: true };
  }
  function send(item, progress) {
    return new Promise((done, stop) => {
      const call = new XMLHttpRequest();
      call.open("POST", `/api/forum-media?w=${item.width}&h=${item.height}`);
      call.setRequestHeader("Authorization", auth().Authorization);
      call.setRequestHeader("Content-Type", item.blob.type);
      call.upload.onprogress = (event) => event.lengthComputable && progress(event.loaded / event.total);
      call.onerror = () => stop(fail("upload"));
      call.onload = () => {
        let result = null;
        try { result = JSON.parse(call.responseText); } catch {}
        if (call.status === 201 && result?.id) return done(result.id);
        stop(fail(result?.error || (call.status === 413 ? "size" : "upload")));
      };
      call.send(item.blob);
    });
  }
  function player(src, file) {
    const video = document.createElement("video");
    video.controls = video.playsInline = true;
    video.preload = "metadata";
    // Starting just after zero makes phones show a frame instead of a blank box.
    video.src = src + "#t=0.05";
    if (file.width && file.height) video.style.aspectRatio = file.width + " / " + file.height;
    video.onerror = () => {
      const note = document.createElement("a");
      note.className = "forum-unplayable";
      note.href = src;
      note.target = "_blank";
      note.textContent = t("This browser can’t play the video. Open it ↗", "此浏览器无法播放该视频，点击打开 ↗");
      video.replaceWith(note);
    };
    return video;
  }
  function gallery(files) {
    const box = document.createElement("div"), pictures = files.filter((file) => file.type.startsWith("image/"));
    box.className = "forum-files";
    box.dataset.count = Math.min(pictures.length, 5);
    // Pictures first, so a wide video doesn't break up their grid.
    for (const file of [...pictures, ...files.filter((file) => !pictures.includes(file))]) {
      if (!pictures.includes(file)) { box.append(player(address(file), file)); continue; }
      const button = document.createElement("button"), image = document.createElement("img"), at = pictures.indexOf(file);
      button.type = "button";
      button.setAttribute("aria-label", t(`Open picture ${at + 1} of ${pictures.length}`, `查看第 ${at + 1} 张图片，共 ${pictures.length} 张`));
      image.src = address(file);
      image.alt = "";
      image.loading = "lazy";
      if (file.width && file.height) {
        image.width = file.width;
        image.height = file.height;
        // A picture on its own keeps its shape, inside a small box.
        if (pictures.length === 1) button.style.width = Math.max(60, Math.round(file.width * Math.min(1, 200 / file.width, 180 / file.height))) + "px";
      }
      button.append(image);
      button.onclick = () => enlarge(pictures, at);
      box.append(button);
    }
    return box;
  }
  function enlarge(pictures, at) {
    const dialog = document.createElement("dialog");
    dialog.className = "forum-viewer";
    dialog.setAttribute("aria-label", t("Picture", "图片"));
    dialog.innerHTML = `<button type="button" class="is-close" aria-label="${t("Close", "关闭")}">×</button><img alt="">
      ${pictures.length > 1 ? `<button type="button" class="is-back" aria-label="${t("Previous picture", "上一张")}">‹</button><button type="button" class="is-next" aria-label="${t("Next picture", "下一张")}">›</button><span aria-live="polite"></span>` : ""}`;
    const show = (step) => {
      at = (at + step + pictures.length) % pictures.length;
      dialog.querySelector("img").src = address(pictures[at]);
      if (pictures.length > 1) dialog.querySelector("span").textContent = at + 1 + " / " + pictures.length;
    };
    show(0);
    if (pictures.length > 1) {
      dialog.querySelector(".is-back").onclick = () => show(-1);
      dialog.querySelector(".is-next").onclick = () => show(1);
      dialog.onkeydown = (event) => {
        if (event.key === "ArrowLeft") show(-1);
        if (event.key === "ArrowRight") show(1);
      };
    }
    dialog.onclick = (event) => { if (event.target === dialog || event.target.closest(".is-close")) dialog.close(); };
    dialog.onclose = () => dialog.remove();
    root.append(dialog);
    dialog.showModal();
  }

  /* Posts and comments */
  function heart(item) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "forum-heart";
    button.disabled = Boolean(me?.muted);
    button.innerHTML = icon("heart") + "<span></span>";
    const draw = () => {
      button.setAttribute("aria-pressed", item.hearted);
      button.setAttribute("aria-label", t(`Like, ${item.hearts} so far`, `点赞，已有 ${item.hearts} 个`));
      button.lastChild.textContent = item.hearts || "";
    };
    draw();
    let sending = false;
    button.onclick = async () => {
      if (sending) return;
      sending = true;
      const before = { hearts: item.hearts, hearted: item.hearted };
      Object.assign(item, { hearted: !item.hearted, hearts: item.hearts + (item.hearted ? -1 : 1) });
      draw();
      button.classList.toggle("is-new", item.hearted);
      try {
        Object.assign(item, await api("forum", { action: "heart", id: item.id, on: item.hearted }));
        status.textContent = "";
      } catch (error) {
        Object.assign(item, before);
        if (error.message === "login") return login();
        status.textContent = errorText(error);
      } finally {
        sending = false;
        draw();
      }
    };
    return button;
  }

  // `kind` is "topic" at the top of its own page, "post" in a board's list, "comment" or "nested" in a thread.
  // `within` is the thread a comment belongs to: its post, how to reload it, and how to count its replies.
  const page = { topic: thread, reload: () => load(), count() {} };
  function card(item, kind, within = page) {
    const node = document.createElement(kind === "nested" ? "div" : "article");
    const link = kind === "post", inThread = kind === "comment" || kind === "nested";
    if (kind === "nested") node.className = "forum-nested";
    node.innerHTML = `<div class="byline"><div class="forum-author"><b dir="auto"></b><span class="class-tag"></span></div><time></time></div>
      ${item.title ? `<h3>${link ? `<a href="${url(section, item.id)}"></a>` : ""}</h3>` : ""}
      ${item.answers ? `<p class="forum-answers" dir="auto"></p>` : ""}
      ${item.body ? `<p dir="auto"></p>` : ""}<div class="post-actions">
      ${link ? `<button type="button" class="forum-count" aria-expanded="false">${icon("message")}<span></span></button>` : ""}
      ${link && !me?.muted ? `<form class="forum-quick"><input name="body" maxlength="3000" autocomplete="off" required placeholder="${t("Write a comment…", "写评论…")}" aria-label="${t("Write a comment", "写评论")}"><button>${t("Send", "发送")}</button></form>` : ""}
      ${inThread && !me?.muted ? `<button type="button" class="forum-answer">${icon("message")}${t("Reply", "回复")}</button>` : ""}
      ${item.mine ? `<button type="button" class="forum-delete">${t("Delete", "删除")}</button>` : ""}</div>`;
    node.querySelector("b").textContent = item.author + (item.mine ? t(" (you)", "（我）") : "");
    node.querySelector(".class-tag").textContent = item.classLabel || "";
    const face = forumFace(item.author, item.photo && "/api/forum-avatar/" + item.photo);
    if (item.mine) {
      const change = document.createElement("a");
      change.href = "/account#forum-settings";
      change.className = "forum-face-link";
      change.title = t("Change your picture", "更换头像");
      change.setAttribute("aria-label", change.title);
      change.append(face);
      node.querySelector(".forum-author").prepend(change);
    } else node.querySelector(".forum-author").prepend(face);
    const time = node.querySelector("time");
    time.textContent = date.format(item.created);
    time.dateTime = new Date(item.created).toISOString();
    if (item.title) node.querySelector(link ? "h3 a" : "h3").textContent = item.title;
    if (item.answers) node.querySelector(".forum-answers").textContent = "↪ " + item.answers;
    if (item.body) node.querySelector("p:not(.forum-answers)").textContent = item.body;
    const actions = node.querySelector(".post-actions");
    if (item.files?.length) actions.before(gallery(item.files));
    actions.prepend(heart(item));
    if (item.mine) node.querySelector(".forum-delete").onclick = async (event) => {
      if (!confirm(kind === "comment" ? t("Delete your comment and all replies to it?", "删除这条评论及其所有回复？") : kind === "nested" ? t("Delete your reply?", "删除这条回复？") :
        t("Delete your post and all its replies?", "删除此帖及其所有回复？"))) return;
      const button = event.currentTarget;
      button.disabled = true;
      try {
        await api("forum", { action: "delete", id: item.id });
        if (kind === "topic") location.assign(url(section));
        else if (kind === "nested") { within.count(-1); await node.closest("article").refresh(); }
        else { within.count(-1 - (item.replies || 0)); await within.reload(); }
      } catch (error) {
        button.disabled = false;
        if (error.message === "login") return login();
        status.textContent = errorText(error);
      }
    };
    if (inThread) {
      const answer = node.querySelector(".forum-answer"), place = document.createElement("div");
      actions.after(place);
      if (answer) answer.onclick = () => composer(place, { topic: within.topic, to: item, back: answer, done: () => {
        if (kind === "comment") item.replies += 1;
        within.count(1);
        return (kind === "nested" ? node.closest("article") : node).refresh();
      } });
    }
    if (kind === "comment") branch(node, item, within);
    if (link) comments(node, item);
    return node;
  }

  // Comments on a post in a board's list: read and written there, without opening the post's own page.
  function comments(node, item) {
    const box = document.createElement("div"), toggle = node.querySelector(".forum-count"), form = node.querySelector(".forum-quick");
    box.className = "forum-comments";
    box.hidden = true;
    node.append(box);
    const count = (by) => {
      item.replies = Math.max(0, item.replies + by);
      toggle.lastChild.textContent = t(item.replies === 1 ? "1 reply" : item.replies + " replies", item.replies + " 条回复");
    };
    count(0);
    const show = async () => {
      const result = await api("forum" + url(section, item.id) + "&lang=" + lang);
      box.replaceChildren(...result.items.map((entry) => card(entry, "comment", { topic: item.id, reload: show, count })));
      if (result.before) box.insertAdjacentHTML("beforeend", `<a class="forum-rest" href="${url(section, item.id)}">${t("See all replies", "查看全部回复")}</a>`);
      box.hidden = !result.items.length;
      toggle.setAttribute("aria-expanded", !box.hidden);
    };
    const problem = (error) => {
      if (error.message === "login") return login();
      node.querySelector(".forum-problem")?.remove();
      const note = document.createElement("div");
      note.className = "forum-problem";
      note.setAttribute("role", "alert");
      note.textContent = errorText(error, true);
      box.before(note);
    };
    toggle.onclick = async () => {
      node.querySelector(".forum-problem")?.remove();
      if (!item.replies) return form?.elements.body.focus();
      if (!box.hidden) {
        box.hidden = true;
        return toggle.setAttribute("aria-expanded", "false");
      }
      toggle.disabled = true;
      try { await show(); } catch (error) { problem(error); } finally { toggle.disabled = false; }
    };
    if (form) form.onsubmit = async (event) => {
      event.preventDefault();
      const field = form.elements.body, button = form.querySelector("button");
      if (button.disabled) return;
      node.querySelector(".forum-problem")?.remove();
      button.disabled = field.readOnly = true;
      try {
        await api("forum", { action: "post", section, parent: item.id, body: field.value });
        field.value = "";
        count(1);
        await show();
      } catch (error) {
        problem(error);
      } finally {
        button.disabled = field.readOnly = false;
      }
    };
  }

  // The replies under one comment: the first few, then the rest when asked.
  function branch(node, item, within) {
    const box = document.createElement("div"), rest = document.createElement("button");
    box.className = "forum-branch";
    rest.type = "button";
    rest.className = "forum-rest";
    node.append(box, rest);
    const read = (after) => api("forum" + url(section, within.topic) + "&branch=" + item.id + "&lang=" + lang + (after ? "&after=" + after : ""));
    const left = (count, open) => {
      rest.hidden = !count;
      rest.textContent = count === true ? t("Show more replies", "查看更多回复") : t(count === 1 ? "Show 1 more reply" : `Show ${count} more replies`, `查看另外 ${count} 条回复`);
      rest.onclick = async () => {
        rest.disabled = true;
        try { await open(); } catch (error) {
          if (error.message === "login") return login();
          status.textContent = errorText(error);
        } finally { rest.disabled = false; }
      };
    };
    const inside = { ...within, count: (by) => { item.replies += by; within.count(by); } };
    const add = ({ items, after }) => {
      box.append(...items.map((entry) => card(entry, "nested", inside)));
      left(Boolean(after), async () => add(await read(after)));
    };
    node.refresh = async () => {
      const result = await read();
      box.replaceChildren();
      add(result);
    };
    box.append(...(item.under || []).map((entry) => card(entry, "nested", inside)));
    left(item.replies - (item.under?.length || 0), node.refresh);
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
      if (result.topic) find(".topic").replaceChildren(card(result.topic, "topic"));
      for (const item of result.items) posts.append(card(item, thread ? "comment" : "post"));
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

  // One form for posts, comments and replies to a comment (`to`).
  function composer(place, { topic = thread, to, back, done }) {
    if (!me) return login();
    if (place.firstChild) return place.querySelector("input, textarea").focus();
    place.innerHTML = `<form>
      ${to ? `<p class="forum-answers" dir="auto"></p>` : ""}
      ${topic ? "" : `<label>${t("Title", "标题")}<input name="title" maxlength="120" required></label>`}
      <label>${t("Message", "内容")}<textarea name="body" rows="${to ? 3 : 5}" maxlength="3000"></textarea></label>
      <div class="forum-picked"></div>
      <div class="forum-add"><button type="button">${icon("photo")}${t("Add photos or a video", "添加照片或视频")}</button>
        <small>${t(`Choose up to ${forumFiles} at once. One can be a video of up to 15 seconds.`, `可一次选择多张，最多 ${forumFiles} 张，其中可含一个 15 秒以内的视频。`)}</small>
        <input type="file" multiple hidden accept="${[...forumImages, ...forumVideos].join(",")}"></div>
      <div class="forum-author">${t("Posting as", "发帖身份")} <b dir="auto"></b><span class="class-tag"></span>
        <a href="/account#forum-settings">${t("Change", "修改")}</a></div>
      <p>${t("Every signed-in member can see this. Keep personal details private.", "所有登录会员都能看到。请勿发布个人隐私信息。")}</p>
      <div class="actions"><button class="btn">${topic ? t("Reply", "回复") : t("Publish post", "发布帖子")}</button>
      <button type="button" class="forum-cancel">${t("Cancel", "取消")}</button></div><div role="status"></div><div role="alert"></div>
    </form>`;
    const form = place.querySelector("form"), tray = form.querySelector(".forum-picked"), input = form.querySelector('[type="file"]');
    const alert = form.querySelector('[role="alert"]'), note = form.querySelector('[role="status"]'), message = form.elements.body;
    const line = forumByline(me.profile, me.forumSettings, me.forumSettings?.alias || "Gator …")[lang === "zh" ? 1 : 0];
    let picked = [], preparing = Promise.resolve();
    if (to) form.querySelector(".forum-answers").textContent = t("Replying to ", "回复 ") + to.author;
    form.querySelector(".forum-author b").textContent = line.author;
    form.querySelector(".class-tag").textContent = line.classLabel;
    form.querySelector(".forum-author b").before(forumFace(line.author, me.forumSettings?.photo && me.avatar));
    form.querySelector("input,textarea").focus();
    const close = () => {
      for (const item of picked) URL.revokeObjectURL(item.shown);
      picked = [];
      place.replaceChildren();
    };
    form.querySelector(".forum-cancel").onclick = () => {
      close();
      back.focus();
    };
    const choose = form.querySelector(".forum-add button");
    choose.onclick = () => input.click();
    const draw = () => {
      tray.replaceChildren(...picked.map(thumb));
      choose.hidden = picked.length > 0;
      if (!picked.length || picked.length >= forumFiles) return;
      // The next square of the grid adds more.
      const next = document.createElement("button");
      next.type = "button";
      next.className = "forum-next";
      next.setAttribute("aria-label", t("Add photos or a video", "添加照片或视频"));
      next.innerHTML = `<span aria-hidden="true">＋</span><small>${picked.length}/${forumFiles}</small>`;
      next.onclick = () => input.click();
      tray.append(next);
    };
    const thumb = (item, at) => {
      const box = document.createElement("div"), view = document.createElement(item.video ? "video" : "img"), remove = document.createElement("button");
      view.src = item.shown + (item.video ? "#t=0.05" : "");
      if (item.video) { view.muted = view.playsInline = true; view.preload = "metadata"; }
      else view.alt = "";
      remove.type = "button";
      remove.textContent = "×";
      remove.setAttribute("aria-label", t(`Remove file ${at + 1}`, `移除第 ${at + 1} 个文件`));
      remove.onclick = () => {
        URL.revokeObjectURL(item.shown);
        picked = picked.filter((other) => other !== item);
        alert.textContent = "";
        draw();
      };
      box.append(view, remove);
      if (item.video) box.append(Object.assign(document.createElement("span"), { textContent: "▶" }));
      return box;
    };
    const add = async (files) => {
      alert.textContent = "";
      note.textContent = t("Preparing…", "处理中…");
      for (const file of files) try {
        if (picked.length >= forumFiles) throw fail("many");
        const video = forumVideos.includes(file.type);
        if (!video && !forumImages.includes(file.type)) throw fail("format");
        if (video && picked.some((item) => item.video)) throw fail("one-video");
        const item = await (video ? clip : smaller)(file);
        if (!form.isConnected) return;
        picked.push({ ...item, shown: URL.createObjectURL(item.blob) });
        draw();
      } catch (error) {
        alert.textContent = errorText(error, topic);
      }
      note.textContent = "";
    };
    // Files are prepared one batch at a time, so the limits hold and posting waits for all of them.
    const queue = (files) => { preparing = preparing.then(() => add(files)); };
    input.onchange = () => {
      queue([...input.files]);
      input.value = "";
    };
    message.onpaste = (event) => {
      const files = [...(event.clipboardData?.files || [])];
      if (!files.length) return;
      event.preventDefault();
      queue(files);
    };
    form.onsubmit = async (event) => {
      event.preventDefault();
      const buttons = form.querySelectorAll("button");
      for (const b of buttons) b.disabled = true;
      await preparing;
      alert.textContent = "";
      try {
        const text = { title: form.elements.title?.value, body: message.value };
        if (!message.value.trim() && !picked.length) {
          message.focus();
          throw fail("invalid");
        }
        const base = { section, parent: topic, ...(to && { to: to.id }), ...text };
        // The wording is checked before anything is uploaded, and again when it is posted.
        if (picked.some((item) => !item.id)) await api("forum", { ...base, action: "check" });
        for (const [at, item] of picked.entries()) if (!item.id) {
          const say = (part) => { note.textContent = t(`Uploading ${at + 1} of ${picked.length}… ${Math.round(part * 100)}%`, `正在上传 ${at + 1}/${picked.length}… ${Math.round(part * 100)}%`); };
          say(0);
          item.id = await send(item, say);
        }
        note.textContent = t("Posting…", "发布中…");
        await api("forum", { ...base, action: "post", files: picked.map((item) => item.id) });
        close();
        status.textContent = "";
        await done();
      } catch (error) {
        for (const b of form.querySelectorAll("button")) b.disabled = false;
        note.textContent = "";
        if (error.message === "login") return login();
        if (error.message === "files") for (const item of picked) delete item.id;
        alert.textContent = errorText(error, topic);
      }
    };
  }
  compose.onclick = () => composer(find(".editor"), { back: compose, done: () => load() });
  load();
}
