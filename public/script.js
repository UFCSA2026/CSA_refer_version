import { editorResetLink, showEditorAuth } from "./editor-auth.js";
import { layoutFor, pageUrl, previewChannel } from "./layout.js";
import { showSite, updateAnchor } from "./site-view.js";

const main = document.querySelector("main");
let lang = /^\/zh(?:\/|$)/.test(location.pathname) ||
  (!/^\/en(?:\/|$)/.test(location.pathname) && localStorage.lang === "zh") ? "zh" : "en";
const admin = /^\/(?:(?:en|zh)\/)?admin\/?$/.test(location.pathname);
const slug = /^\/(?:(?:en|zh)\/)?page\/([a-z0-9-]+)\/?$/.exec(location.pathname)?.[1];
const t = (en, zh) => lang === "zh" ? zh : en;
const isPreview = window.parent !== window && new URLSearchParams(location.search).has("builder-preview");
let signOut;

if (isPreview) {
  document.body.classList.add("site-preview");
  window.addEventListener("message", (event) => {
    const message = event.data;
    if (event.origin !== location.origin || event.source !== parent || message?.channel !== previewChannel || message.type !== "render") return;
    const page = layoutFor(message.data).pages.find((item) => item.id === message.pageId);
    const previousScroll = scrollY;
    showSite(message.data, {
      page,
      lang: message.lang,
      selected: message.selected,
      images: message.images,
      onLanguage: () => toBuilder({ type: "language" }),
    });
    if (message.focus === "top") scrollTo(0, 0);
    else if (message.focus === "footer") document.querySelector("footer").scrollIntoView();
    else if (message.focus) (main.querySelector("[data-selected]") || main).scrollIntoView({ block: "start" });
    else scrollTo(0, previousScroll);
  });
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (link) event.preventDefault();
    const cell = event.target.closest("[data-builder-section]");
    if (cell && !event.target.closest("button,input,summary,dialog")) toBuilder({ type: "select", id: cell.dataset.builderSection });
  });
  toBuilder({ type: "ready" });
} else {
  const site = await loadSite();
  if (site) render(site.data);
  else main.textContent = t("The site could not load. Please try again.", "无法加载网站，请重试。");
  window.addEventListener("hashchange", async () => {
    if (admin && editorResetLink()) {
      if (signOut) await signOut();
      else if (site) render(site.data);
    } else if (!admin) {
      updateAnchor();
    }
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
  return fetch("/content.json").then((response) => response.ok ? response.json() : null)
    .then((data) => data ? { version: 0, data } : null).catch(() => null);
}

function render(data) {
  const page = slug && layoutFor(data).pages.find((item) => item.slug === slug);
  showSite(data, {
    lang,
    page,
    missing: Boolean(slug && !page),
    admin,
    onLanguage: () => {
      lang = t("zh", "en");
      localStorage.lang = lang;
      history.replaceState(null, "", (admin ? "/admin" : pageUrl(lang, page || (slug && { slug }))) + location.hash);
      render(data);
    },
  });
  if (!admin) return;
  if (signOut) {
    const title = main.querySelector("h2");
    if (title) title.textContent = t("Member account", "会员账号");
    const message = main.querySelector("p");
    if (message) message.textContent = t("You’re signed in. A UFCSA site manager can grant editing access.", "您已登录。UFCSA 网站管理员可以授予编辑权限。");
    const button = main.querySelector("button");
    if (button) button.textContent = t("Sign out", "退出登录");
    return;
  }
  main.innerHTML = '<section class="wrap edit signin"><h2></h2><form></form></section>';
  showEditorAuth(main.querySelector("form"), main.querySelector("h2"), t, signedIn);

  async function signedIn({ token, canPublish }) {
    const auth = { Authorization: "Bearer " + token };
    if (!canPublish) {
      main.innerHTML = '<section class="wrap edit signin"><h2></h2><p></p><button type="button" class="btn"></button></section>';
      signOut = logout;
      main.querySelector("button").onclick = logout;
      render(data);
      return true;
    }
    const current = await loadSite(false);
    if (!current?.data) return false;
    const { mountBuilder } = await import("./admin-builder.js");
    document.body.classList.add("builder-active");
    document.title = "Website editor | UF CSA";
    const unmount = mountBuilder(main, { site: current, token, lang, signOut: logout });
    signOut = logout;
    return true;

    async function logout() {
      if (canPublish) unmount();
      signOut = null;
      document.body.classList.remove("builder-active");
      await fetch("/api/logout", { method: "POST", headers: auth }).catch(() => null);
      render((await loadSite())?.data || data);
    }
  }
}
