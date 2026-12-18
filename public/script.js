import { mountAskUfcsa } from "./ask-ufcsa.js";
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
import { layoutFor, pageUrl, previewChannel, sitePages } from "./layout.js";
import { findPage, publicRoute, searchHead } from "./search-settings.js";
import { showSite, updateAnchor } from "./site-view.js";

const main = document.querySelector("main");
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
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
let lang = /^\/zh(?:\/|$)/.test(location.pathname) ||
  (accountPage && !/^\/en(?:\/|$)/.test(location.pathname) && localStorage.lang === "zh")
  ? "zh" : "en";
let me;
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
  const initialSite = document.getElementById("site-state");
  const [site, viewer] = await Promise.all([
    initialSite ? JSON.parse(initialSite.textContent) : loadSite(!builder),
    currentViewer(),
  ]);
  me = viewer;
  if (site) {
    await render(site.data, Boolean(initialSite), site);
    window.addEventListener("pageshow", async (event) => {
      if (!event.persisted) return;
      // Recheck private pages, but keep the browser's public page and scroll cache.
      if (accountPage) return location.reload();
      if (!me && !sessionStorage.getItem(sessionKey)) return;
      const viewer = await currentViewer();
      if (JSON.stringify(viewer) !== JSON.stringify(me)) {
        me = viewer;
        await render(site.data);
      }
    });
    const route = publicRoute(location.pathname);
    if (!accountPage && route && (!route.slug || findPage(site.data, route.slug))) enableNavigation(site.data);
  } else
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

async function currentViewer() {
  if (!sessionStorage.getItem(sessionKey) || editorResetLink()) return;
  try {
    return await api("me");
  } catch {
    sessionStorage.removeItem(sessionKey);
  }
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

function enterPage() {
  if (motionQuery.matches) return;
  main.animate?.(
    [{ opacity: 0.5, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }],
    { duration: 175, easing: "cubic-bezier(.2,.75,.3,1)" },
  );
}

async function transition(update) {
  if (motionQuery.matches) return update();
  if (!document.startViewTransition) {
    await update();
    enterPage();
    return;
  }
  const change = document.startViewTransition(update);
  // Fast follow-up clicks can cancel the visual effect while the render succeeds.
  change.ready.catch(() => {});
  await change.updateCallbackDone;
}

function enableNavigation(data) {
  // Older browsers keep ordinary document navigation with a short entrance.
  if (!window.navigation) {
    if (document.referrer.startsWith(location.origin + "/")) enterPage();
    return;
  }
  window.navigation.addEventListener("navigate", (event) => {
    if (!event.canIntercept || event.hashChange || event.formData ||
        event.downloadRequest != null || ["reload", "replace"].includes(event.navigationType)) return;
    const url = new URL(event.destination.url);
    const route = publicRoute(url.pathname);
    if (url.origin !== location.origin || !route ||
        (route.slug && !sitePages.some(([key]) => key === route.slug))) return;

    // Let the browser own URLs, keyboard focus, history and scroll restoration.
    event.intercept({
      scroll: "manual",
      handler: () => transition(async () => {
        if (event.signal.aborted) return;
        lang = route.language;
        document.querySelector("dialog[open]")?.close();
        await render(data);
        if (!event.signal.aborted) event.scroll();
      }),
    });
  });
}

async function render(data, hydrate = false, site) {
  const route = publicRoute(location.pathname);
  const slug = route?.slug;
  const page = accountPage ? undefined : findPage(data, slug);
  const missing = !accountPage && (!route || Boolean(slug && !page));
  showSite(data, {
    lang,
    page,
    missing,
    admin: accountPage,
    hydrate,
    userAvatar: me && avatar(me),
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
      if (accountPage) render(data, false, site);
      else transition(async () => {
        await render(data);
        document.querySelector("#lang").focus({ preventScroll: true });
      });
    },
  });
  if (!accountPage && !missing) {
    if (!hydrate) updateSearchHead(data, page);
    if (!isPreview) mountAskUfcsa(main, lang);
  }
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
      // Load forum data outside the view transition so the header stays responsive.
      import("./forum.js").then(({ mountForum }) => {
        refresh = () => mountForum(root, lang, me, login);
        if (root.isConnected) refresh();
      }).catch(() => {
        if (root.isConnected) root.textContent = t("Unable to load the forum. Please reload.", "论坛加载失败，请刷新。");
      });
    }
  }
  if (!accountPage) return;
  document.title = "UFCSA | " + (admin ? t("Admin", "管理后台") : t("My account", "我的账号"));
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
    document.title = "UFCSA | " + t("My profile", "我的资料");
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
        document.title = "UFCSA | " + t("Media library", "媒体库");
      await directory(main, me, t, mediaType);
    } catch {
      main.textContent = t(
        "Unable to load accounts. Please reload.",
        "账号加载失败，请刷新。",
      );
    }
  } else {
    const { mountBuilder } = await import("./admin-builder.js");
    document.title = "UFCSA | " + t("Website editor", "网站编辑器");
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

function updateSearchHead(data, page) {
  const canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) return;
  const meta = searchHead(data, page, lang, new URL(canonical.href).origin);
  canonical.href = meta.canonical;
  for (const [tag, href] of Object.entries(meta.alternates))
    document.querySelector(`link[hreflang="${tag}"]`).href = href;
  for (const [property, value] of Object.entries(meta.properties))
    document.querySelector(`meta[property="${property}"]`).content = value;
  document.querySelector('meta[name="description"]').content = meta.description;
  document.querySelector('meta[name="robots"]').content = meta.indexed ? "index,follow" : "noindex,follow";
  document.getElementById("site-schema")?.remove();
  if (meta.website) {
    const schema = document.createElement("script");
    schema.id = "site-schema";
    schema.type = "application/ld+json";
    schema.textContent = JSON.stringify(meta.website);
    document.head.append(schema);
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
