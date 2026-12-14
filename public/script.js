import { api, profile, directory, logout } from "./members.js";
import { editorResetLink, showEditorAuth } from "./editor-auth.js";
import { layoutFor, pageUrl, previewChannel } from "./layout.js";
import { showSite, updateAnchor } from "./site-view.js";

const main = document.querySelector("main");
let lang =
  /^\/zh(?:\/|$)/.test(location.pathname) ||
  (!/^\/en(?:\/|$)/.test(location.pathname) && localStorage.lang === "zh")
    ? "zh"
    : "en";
const builder = /\/admin\/editor\/?$/.test(location.pathname);
const admin = builder || /^\/(?:(?:en|zh)\/)?admin\/?$/.test(location.pathname);
const accountPage =
  admin || /^\/(?:(?:en|zh)\/)?account\/?$/.test(location.pathname);
let me;
const slug = /^\/(?:(?:en|zh)\/)?page\/([a-z0-9-]+)\/?$/.exec(
  location.pathname,
)?.[1];
const t = (en, zh) => (lang === "zh" ? zh : en);
const isPreview =
  window.parent !== window &&
  new URLSearchParams(location.search).has("builder-preview");

if (isPreview) {
  document.body.classList.add("site-preview");
  window.addEventListener("message", (event) => {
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
  if (sessionStorage.csa && !editorResetLink()) {
    try {
      me = await api("me");
    } catch {
      sessionStorage.removeItem("csa");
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
          : pageUrl(lang, page || (slug && { slug }))) + location.hash,
      );
      render(data);
    },
  });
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
      async (result) => {
        sessionStorage.csa = result.token;
        location.replace(
          admin && result.canPublish ? location.pathname : "/account",
        );
        return true;
      },
    );
    return;
  }
  if (!admin || me.role !== "admin") {
    document.title = t("My profile", "我的资料") + " | UF CSA";
    profile(main, me, t);
  } else if (!builder) {
    try {
      await directory(main, me, t);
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
      token: sessionStorage.csa,
      lang,
      signOut: logout,
    });
  }
}
