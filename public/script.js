import { valid } from "./schema.js";
const $ = (s) => document.querySelector(s);
const model = await fetch("/content.json").then((r) => r.json());
let site = await fetch("/api/site")
  .then((r) => r.json())
  .catch(() => null);
let data = site?.data || model;
let zh =
  location.pathname.startsWith("/zh") ||
  (!location.pathname.startsWith("/en") && localStorage.lang === "zh");
const admin = /^\/(?:(?:en|zh)\/)?admin\/?$/.test(location.pathname);
const t = (en, cn) => (zh ? cn : en);
const esc = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const tr = (pair) => esc(pair[+zh]);
const photo = (item) => `<img src="${esc(item.image)}" alt="">`;
let slide = 0,
  token = "",
  draft,
  preview = false;
const logo = `<img src="/csa.svg" alt="" />
  <svg viewBox="0 0 1200 310" aria-hidden="true" fill="#175b9b">
    <path stroke="#d9212b" stroke-width="9" d="M6 0v272"/>
    <text x="64" y="107" textLength="830" lengthAdjust="spacingAndGlyphs" font-family="Kaiti SC, KaiTi, STKaiti, Noto Serif CJK SC, serif" font-weight="bold" font-size="99" lang="zh-Hans">佛大中国学生会</text>
    <g transform="skewX(-8)" font-family="Arial, sans-serif">
      <text x="100" y="214" textLength="1100" lengthAdjust="spacingAndGlyphs" font-size="78" font-weight="bold" letter-spacing="3">CHINESE STUDENT ASSOCIATION</text>
      <text x="118" y="289" textLength="720" lengthAdjust="spacingAndGlyphs" font-size="49" letter-spacing="5">UNIVERSITY OF FLORIDA</text>
    </g>
  </svg>`;
function render() {
  document.documentElement.lang = t("en", "zh-Hans");
  document.title =
    (admin ? t("Admin", "管理后台") : tr(data.hero.title)) + " | UF CSA";
  const base = t("/en", "/zh");
  const home = admin && !preview ? base : "";
  const nav = [
    ["top", "Home", "首页"],
    ["about", "About Us", "关于我们"],
    ["events", "Events", "活动"],
    ["programs", "Programs", "项目"],
    ["resources", "Resources", "资源"],
    ["partners", "Sponsors", "合作赞助"],
    ["contact", "Contact", "联系"],
  ];
  $("header").innerHTML =
    `<div class="wrap bar"><a class="brand" aria-label="${t("UF Chinese Student Association home", "佛大中国学生会首页")}" href="${home}#top">${logo}</a>
  <nav>${nav.map(([id, a, b]) => `<a href="${home}#${id}">${t(a, b)}</a>`).join("")}</nav>
  <button id="lang"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12H22"/></svg>${t("中文", "English")}</button>
  <a class="btn" href="${home}#join">${t("Join Us", "加入我们")} <span class="arrow" aria-hidden="true">→</span></a><button id="menu" aria-label="${t("Menu", "菜单")}">☰</button></div>`;
  $("#lang").onclick = () => {
    zh = !zh;
    localStorage.lang = t("en", "zh");
    history.replaceState(
      null,
      "",
      (admin ? "/admin" : t("/en", "/zh")) + location.hash,
    );
    render();
  };
  $("#menu").onclick = () => $("nav").classList.toggle("open");
  $("nav").onclick = () => $("nav").classList.remove("open");
  $("footer").innerHTML =
    `<div class="wrap" id="contact"><strong>UF CSA</strong><a href="mailto:${data.email}">${data.email}</a><a href="${esc(data.instagram)}">Instagram <span class="arrow" aria-hidden="true">→</span></a><a href="${esc(data.links)}">${t("All links", "更多链接")} <span class="arrow" aria-hidden="true">→</span></a><a href="/admin">${t("Admin", "管理后台")}</a></div>`;
  if (admin && !preview) return editor();
  $("main").innerHTML = `<section id="top"></section>
  <section class="wrap block" id="events">
  <div class="label">${t("Campus life", "校园生活")}</div>
  <div class="row"><h2>${t("Signature Events", "特色活动")}</h2><a href="${esc(data.instagram)}">${t("Event updates", "活动动态")} <span class="arrow" aria-hidden="true">→</span></a></div>
  <div class="cards">${data.events.map((e, i) => `<button data-event="${i}">${photo(e)}<small>${tr(e.date)}</small><strong>${tr(e.title)} <span class="arrow" aria-hidden="true">→</span></strong></button>`).join("") || t("Check back for new events.", "敬请期待新活动。")}</div></section>
  ${directory()}
  ${["about", "join", "partners"]
    .map((id, i) => {
      const item = data[id];
      return `<section id="${id}"><div class="wrap block split">${item.image ? photo(item) : ""}<div><h2>${tr(item.title)}</h2><p>${tr(item.body)}</p>
    <a class="btn" href="${i ? "mailto:" + data.email + "?subject=" + encodeURIComponent(item.title[+zh]) : "#join"}">${i ? t("Email us", "发送邮件") : t("Get involved", "参与活动")} <span class="arrow" aria-hidden="true">→</span></a></div></div></section>`;
    })
    .join(
      "",
    )}${preview ? `<button id="back" class="btn">${t("Return to editor", "返回编辑器")}</button>` : ""}`;
  if (preview)
    $("#back").onclick = () => {
      preview = false;
      data = site.data;
      render();
      scrollTo(0, 0);
    };
  document
    .querySelectorAll("[data-event]")
    .forEach((b) => (b.onclick = () => detail(data.events[b.dataset.event])));
  $("#search").oninput = () => {
    const query = $("#search").value.trim().toLowerCase();
    for (const el of document.querySelectorAll(".entries details")) {
      el.hidden = !el.textContent.toLowerCase().includes(query);
    }
    $("#empty").hidden = !!$(".entries details:not([hidden])");
  };
  hero();
  active();
}
function directory() {
  return `<section class="wrap directory" id="programs">
    <div class="row"><h2>${t("Explore UF CSA", "探索学生会")}</h2>
    <input type="search" id="search" aria-label="${t("Search directory", "搜索目录")}" placeholder="${t("Search programs and resources", "搜索项目和资源")}"></div>
    <p hidden id="empty">${t("No matching entries", "暂无匹配结果")}</p>
    <div class="entries">${Object.entries(data.directory)
      .map(
        ([id, item]) =>
          `<details id="${esc(id)}"><summary>${tr(item.title)}</summary><p>${tr(item.body)}</p>
    <a href="${item.link ? esc(item.link) : "mailto:" + data.email + "?subject=" + encodeURIComponent(item.title[+zh])}">${item.link ? t("Visit website", "访问网站") : t("Email us", "联系我们")} →</a></details>`,
      )
      .join("")}</div>
  </section>`;
}
function active() {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.matches(".entries details")) {
    $("#search").value = "";
    $("#search").oninput();
    target.open = true;
    target.scrollIntoView();
  }
  if (location.hash === "#home") scrollTo(0, 0);
  if (location.hash === "#sponsors") $("#partners")?.scrollIntoView();

  document
    .querySelectorAll("nav a")
    .forEach((a) =>
      a.classList.toggle("active", a.hash === (location.hash || "#top")),
    );
}
window.onhashchange = active;
function detail(e) {
  const d = $("dialog");
  d.innerHTML = `<button aria-label="${t("Close", "关闭")}">×</button>${photo(e)}<article><small>${tr(e.date)}</small><h2>${tr(e.title)}</h2><p>${tr(e.body)}</p><a class="btn" href="${esc(e.link || data.instagram)}">${t("Event information", "活动信息")} <span class="arrow" aria-hidden="true">→</span></a></article>`;
  d.querySelector("button").onclick = () => d.close();
  d.showModal();
}
function hero() {
  const list = [data.hero, ...data.events.slice(0, 2)];
  slide = slide % list.length;
  const item = list[slide];
  $("#top").innerHTML =
    `${photo(item)}<div class="wrap intro"><div class="label">${slide ? tr(item.date) : t("University of Florida", "佛罗里达大学")}</div>
  <h1>${tr(item.title)}</h1><p>${tr(item.body)}</p>
  <div class="actions">${slide ? `<button class="btn" id="more">${t("View details", "查看详情")} →</button>` : `<a class="btn" href="#events">${t("Explore Events", "浏览活动")} →</a><a class="btn outline" href="#about">${t("About Us", "关于我们")}</a>`}</div></div>
  ${list.length > 1 ? `<div class="wrap controls">${list.map((_, i) => `<button aria-label="${t("Slide", "幻灯片")} ${i + 1}" class="${i === slide ? "on" : ""}"></button>`).join("")}<button aria-label="${t("Previous", "上一张")}">←</button><button aria-label="${t("Next", "下一张")}">→</button></div>` : ""}`;
  if (slide) $("#more").onclick = () => detail(item);
  document.querySelectorAll(".controls button").forEach(
    (b, i) =>
      (b.onclick = () => {
        slide =
          i < list.length
            ? i
            : (slide + (i === list.length ? -1 : 1) + list.length) %
              list.length;
        hero();
        document
          .querySelectorAll(".controls button")
          [i].focus({ preventScroll: true });
      }),
  );
}
async function api(credentials) {
  try {
    const res = await fetch(credentials ? "/api/login" : "/api/site", {
      method: credentials ? "POST" : "PUT",
      headers: {
        ...(token ? { Authorization: "Bearer " + token } : {}),
        "Content-Type": "application/json",
      },
      body: credentials
        ? JSON.stringify(credentials)
        : JSON.stringify({ version: site.version, data: draft }),
    });
    if (res.ok) return await res.json();
    if (credentials && res.status === 401) {
      $(".signin [role=alert]").textContent = t(
        "Incorrect username or password.",
        "用户名或密码错误。",
      );
      return;
    }
    alert(
      {
        401: t(
          "Session ended. Copy your edits before signing in again.",
          "会话已结束，请复制修改内容后重新登录。",
        ),
        409: t(
          "Someone else published changes. Copy your edits and reload.",
          "其他人已发布更新，请复制修改内容后刷新。",
        ),
        413: t("Content too large. Shorten the text.", "内容过长，请精简。"),
        503: t("Editor service unavailable.", "编辑服务暂不可用。"),
      }[res.status] || t("Request failed.", "请求失败。"),
    );
  } catch {
    alert(t("Cannot reach the editor service.", "无法连接编辑服务。"));
  }
}
function editor() {
  $("main").innerHTML =
    `<section class="wrap block edit"><h2>${t("Site editor", "网站管理")}</h2><form></form></section>`;
  const f = $("form");
  if (!draft) {
    $(".edit").classList.add("signin");
    $(".edit h2").textContent = t("Manager sign in", "管理员登录");
    f.innerHTML = `<label>${t("Username", "用户名")}<input name="username" required autocomplete="username" autocapitalize="none"></label>
    <label>${t("Password", "密码")}<input name="password" type="password" required autocomplete="current-password"></label>
    <button class="btn">${t("Sign in", "登录")}</button><div role="alert"></div>`;
    f.onsubmit = async (e) => {
      e.preventDefault();
      const result = await api({
        username: f.username.value.trim().toLowerCase(),
        password: f.password.value,
      });
      if (!result?.token) return;
      site = await fetch("/api/site")
        .then((r) => r.json())
        .catch(() => null);
      if (!site?.data) {
        alert(t("Unable to load content.", "无法加载内容。"));
        return;
      }
      token = result.token;
      data = site.data;
      draft = structuredClone(data);
      editor();
    };
    return;
  }
  const labels = {
    hero: t("Home", "首页"),
    about: t("About", "简介"),
    join: t("Join", "加入"),
    partners: t("Sponsors", "合作"),
    title: t("Title", "标题"),
    body: t("Description", "内容"),
    date: t("Date & place", "时间与地点"),
    image: t("Image URL", "图片网址"),
    link: t("Optional URL", "网址（可选）"),
    email: t("Email", "邮箱"),
    instagram: "Instagram",
    links: t("More links URL", "更多链接网址"),
  };
  function field(parent, obj, k, label) {
    const l = document.createElement("label");
    l.textContent = label;
    const input = document.createElement("textarea");
    input.rows = label.startsWith(labels.body) ? 5 : 1;
    input.value = obj[k];
    input.oninput = () => (obj[k] = input.value);
    l.append(input);
    parent.append(l);
  }
  function group(name, obj, index) {
    const box = document.createElement("details");
    box.innerHTML = "<summary>" + esc(name) + "</summary>";
    for (const k in obj) {
      if (Array.isArray(obj[k]))
        ["English", "中文"].forEach((lang, i) =>
          field(box, obj[k], i, labels[k] + " · " + lang),
        );
      else field(box, obj, k, labels[k]);
    }
    if (index !== undefined) {
      const del = document.createElement("button");
      del.type = "button";
      del.textContent = t("Remove event", "移除活动");
      del.onclick = () => {
        if (confirm(t("Remove event from draft?", "从草稿删除活动？"))) {
          draft.events.splice(index, 1);
          editor();
        }
      };
      box.append(del);
    }
    f.append(box);
    return box;
  }
  f.innerHTML = `<p>${t("Fill in both languages. Use HTTPS links for photos and external pages. Drafts last until you leave or reload this page.", "请填写中英文内容。图片和外部链接请使用 HTTPS 网址。离开或刷新本页后草稿将丢失。")}</p>`;
  for (const key of ["hero", "about", "join", "partners"])
    group(labels[key], draft[key]);
  for (const key of ["email", "instagram", "links"])
    field(f, draft, key, labels[key]);
  for (const item of Object.values(draft.directory))
    group(item.title[+zh], item);
  draft.events.forEach((e, i) =>
    group(t("Event ", "活动 ") + (i + 1) + " · " + e.title[+zh], e, i),
  );
  f.insertAdjacentHTML(
    "beforeend",
    `<button id="add" type="button">＋ ${t("Add event", "添加活动")}</button><div class="actions"><button id="peek" type="button">${t("Preview", "预览")}</button><button class="btn">${t("Publish", "发布")}</button><button id="out" type="button">${t("Sign out", "退出")}</button><output></output></div>`,
  );
  $("#add").onclick = () => {
    draft.events.push({
      title: ["", ""],
      body: ["", ""],
      date: ["", ""],
      image: "/campus.jpg",
      link: "",
    });
    editor();
    const box = [...document.querySelectorAll("details")].pop();
    box.open = true;
    box.querySelector("textarea").focus();
  };
  $("#out").onclick = () => {
    fetch("/api/logout", {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
      body: "{}",
      keepalive: true,
    }).catch(() =>
      alert(
        t(
          "Sign in again to revoke your previous session.",
          "请重新登录以注销之前的会话。",
        ),
      ),
    );
    draft = null;
    token = "";
    editor();
  };
  function ready() {
    if (valid(draft, model)) return true;
    alert(
      t(
        "Check both languages, email and HTTPS URLs. Maximum 4,000 characters per field and 60 events.",
        "请检查双语内容、邮箱和 HTTPS 链接。每栏最多 4000 字，活动最多 60 个。",
      ),
    );
  }
  $("#peek").onclick = () => {
    if (ready()) {
      data = draft;
      preview = true;
      render();
      scrollTo(0, 0);
    }
  };
  f.oninput = () => ($("output").textContent = "");
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!ready()) return;
    const saved = structuredClone(draft);
    const result = await api(false);
    if (result) {
      site = { data: saved, version: result.version };
      data = saved;
      render();
      if ($("output")) $("output").textContent = t("Published", "已发布");
    }
  };
}
render();
if (location.hash)
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
