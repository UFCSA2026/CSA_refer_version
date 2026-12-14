import {
  api,
  profile,
  directory,
  logout,
  avatar,
  sessionKey,
  adminPortal as admin,
} from "./members.js";
import { editorResetLink, showEditorAuth } from "./editor-auth.js";
import { layoutFor, pageUrl, previewChannel } from "./layout.js";
import { showSite, updateAnchor } from "./site-view.js";

const main = document.querySelector("main");
let lang =
  /^\/zh(?:\/|$)/.test(location.pathname) ||
  (!/^\/en(?:\/|$)/.test(location.pathname) && localStorage.lang === "zh")
    ? "zh"
    : "en";
const builder = /\/admin\/editor\/?$/.test(location.pathname) && location.hash !== "#history";
const mediaPage = /\/admin\/media(?:\/videos)?\/?$/.test(location.pathname);
const adminProfile = /\/admin\/profile\/?$/.test(location.pathname);
const requestPage = /^\/(?:(?:en|zh)\/)?account\/request\/?$/.test(
  location.pathname,
);
const accountPage =
  admin ||
  requestPage ||
  /^\/(?:(?:en|zh)\/)?account\/?$/.test(location.pathname);
let me;
const publicPath = location.pathname.replace(/^\/(en|zh)(?=\/|$)/, "");
const slug = accountPage ? undefined : /^\/(?:page\/)?([a-z0-9-]+)\/?$/.exec(publicPath)?.[1];
const t = (en, zh) => (lang === "zh" ? zh : en);
const isPreview =
  window.parent !== window &&
  new URLSearchParams(location.search).has("builder-preview");

if (isPreview) {
  document.body.classList.add("site-preview");
  window.addEventListener("message", async (event) => {
    const message = event.data;
    if (
      event.origin !== location.origin ||
      event.source !== parent ||
      message?.channel !== previewChannel ||
      message.type !== "render"
    )
      return;
    const page = layoutFor(message.data).pages.find(
      (item) => item.id === message.pageId,
    );
    const previousScroll = scrollY;
    showSite(message.data, {
      page,
      lang: message.lang,
      selected: message.selected,
      images: message.images,
      onLanguage: () => toBuilder({ type: "language" }),
    });
    if (page?.slug === "forum") {
      const { mountForum } = await import("./forum.js");
      const root = main.querySelector(".forum");
      if (root) mountForum(root, message.lang, null, null);
    }
    if (message.focus === "top") scrollTo(0, 0);
    else if (message.focus === "footer")
      document.querySelector("footer").scrollIntoView();
    else if (message.focus)
      (main.querySelector("[data-selected]") || main).scrollIntoView({
        block: "start",
      });
    else scrollTo(0, previousScroll);
  });
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (link) event.preventDefault();
    const cell = event.target.closest("[data-builder-section]");
    if (cell && !event.target.closest("button,input,summary,dialog"))
      toBuilder({ type: "select", id: cell.dataset.builderSection });
  });
  toBuilder({ type: "ready" });
} else {
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) location.reload();
  });
  if (sessionStorage.getItem(sessionKey) && !editorResetLink()) {
    try {
      me = await api("me");
    } catch {
      sessionStorage.removeItem(sessionKey);
    }
  }
  const site = await loadSite();
  if (site) render(site.data);
  else
    main.textContent = t(
      "The site could not load. Please try again.",
      "无法加载网站，请重试。",
    );
  window.addEventListener("hashchange", async () => {
    if (accountPage && editorResetLink()) location.reload();
    else if (!accountPage) updateAnchor();
  });
}

function toBuilder(message) {
  parent.postMessage({ ...message, channel: previewChannel }, location.origin);
}

async function loadSite(useSeed = true) {
  try {
    const response = await fetch("/api/site", { cache: "no-store" });
    if (response.ok) return await response.json();
  } catch {}
  if (!useSeed) return null;
  return fetch("/content.json")
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => (data ? { version: 0, data } : null))
    .catch(() => null);
}

async function render(data) {
  const page = slug && layoutFor(data).pages.find((item) => item.slug === slug);
  showSite(data, {
    lang,
    page,
    missing: Boolean(slug && !page),
    admin: accountPage,
    me,
    onLanguage: () => {
      lang = t("zh", "en");
      localStorage.lang = lang;
      history.replaceState(
        null,
        "",
        (accountPage
          ? location.pathname
          : pageUrl(lang, page || (slug && { slug }))) + location.search + location.hash,
      );
      render(data);
    },
  });
  const icon = document.querySelector(".account-link");
  if (admin) {
    if (me) icon.href = "/admin/profile";
    else icon.remove();
  } else if (!accountPage) {
    let refresh;
    const login = () => studentDialog(icon, refresh);
    if (!me) icon.onclick = (event) => {
      event.preventDefault();
      login();
    };
    if (page?.slug === "forum") {
      const root = main.querySelector(".forum");
      const { mountForum } = await import("./forum.js");
      refresh = () => mountForum(root, lang, me, login);
      if (root.isConnected) refresh();
    }
  }
  if (!accountPage) return;
  document.title =
    (admin ? t("Admin", "管理后台") : t("My account", "我的账号")) +
    " | UF CSA";
  if (!me) {
    main.innerHTML =
      '<section class="wrap edit signin"><h2></h2><form></form></section>';
    showEditorAuth(
      main.querySelector("form"),
      main.querySelector("h2"),
      t,
      async ({ token }) => {
        if (admin) {
          openDashboard(token);
        } else {
          sessionStorage.setItem(sessionKey, token);
          if (requestPage) location.replace("/account");
          else location.reload();
        }
        return true;
      },
      "",
      requestPage ? { mode: "signup", external: true } : {},
    );
    return;
  }
  if (!admin || adminProfile) {
    document.title = t("My profile", "我的资料") + " | UF CSA";
    profile(main, me, t);
  } else if (!builder || !me.access.edit) {
    try {
      const mediaType =
        mediaPage && me.access.edit
          ? /\/videos\/?$/.test(location.pathname)
            ? "videos"
            : "images"
          : null;
      if (mediaType)
        document.title = t("Media library", "媒体库") + " | UF CSA";
      await directory(main, me, t, mediaType);
    } catch {
      main.textContent = t(
        "Unable to load accounts. Please reload.",
        "账号加载失败，请刷新。",
      );
    }
  } else {
    const { mountBuilder } = await import("./admin-builder.js");
    const site = await loadSite(false);
    if (!site) {
      main.textContent = t(
        "Could not load the editor. Please reload.",
        "无法加载编辑器，请刷新。",
      );
      return;
    }
    document.body.classList.add("builder-active");
    mountBuilder(main, {
      site,
      token: sessionStorage.getItem(sessionKey),
      lang,
      access: me.access,
      signOut: logout,
    });
  }
}

function studentDialog(icon, onLogin) {
  const modal = document.createElement("dialog");
  modal.className = "student-login";
  modal.setAttribute("aria-labelledby", "student-heading");
  modal.innerHTML = `<button aria-label="${t("Close", "关闭")}">×</button><section class="edit signin"><h2 id="student-heading"></h2><form></form></section>`;
  document.body.append(modal);
  modal.querySelector("button").onclick = () => modal.close();
  modal.onclose = () => modal.remove();
  showEditorAuth(
    modal.querySelector("form"),
    modal.querySelector("h2"),
    t,
    async ({ token }) => {
      sessionStorage.setItem(sessionKey, token);
      me = await api("me");
      icon.innerHTML = avatar(me);
      icon.setAttribute("aria-label", t("My profile", "我的资料"));
      icon.onclick = null;
      modal.close();
      icon.focus({ preventScroll: true });
      onLogin?.();
      return true;
    },
  );
  modal.showModal();
}

// Pass the token directly to a new same-origin tab. No credentials go in a URL.
function openDashboard(token) {
  const destination = mediaPage
    ? location.pathname
    : builder
      ? "/admin/editor"
      : adminProfile
        ? "/admin/profile"
        : "/admin/dashboard" + location.hash;
  const form = main.querySelector("form");
  form.replaceChildren();
  const message = document.createElement("p");
  const retry = document.createElement("button");
  retry.type = "button";
  retry.className = "btn";
  retry.textContent = t("Open admin portal ↗", "打开管理后台 ↗");
  form.append(message, retry);
  function launch() {
    const tab = window.open("about:blank", "_blank");
    if (!tab || tab.closed) {
      message.textContent = t(
        "Your browser blocked the new tab. Use the button below to open it.",
        "浏览器阻止了新标签页。请点击下方按钮。",
      );
      return;
    }
    tab.opener = null;
    tab.sessionStorage.removeItem("ufcsa.student");
    tab.sessionStorage.setItem(sessionKey, token);
    tab.location.replace(destination);
    retry.remove();
    message.textContent = t(
      "The admin portal opened in a new tab.",
      "管理后台已在新标签页打开。",
    );
    const home = document.createElement("a");
    home.href = pageUrl(lang);
    home.textContent = t("Return to website", "返回网站");
    form.append(home);
  }
  retry.onclick = launch;
  launch();
}
