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
import { editorResetLink, showEditorAuth, showProfileSetup } from "./editor-auth.js";
import { profileComplete } from "./member-fields.js";
import { layoutFor, pageUrl, previewChannel, sitePages } from "./layout.js";
import { findPage, publicRoute, searchHead } from "./search-settings.js";
import { showEvent, showSite, updateAnchor } from "./site-view.js";

const main = document.querySelector("main");
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
const builder = /\/admin\/editor\/?$/.test(location.pathname) && location.hash !== "#history";
const mediaPage = /\/admin\/media(?:\/videos)?\/?$/.test(location.pathname);
const adminProfile = /\/admin\/profile\/?$/.test(location.pathname);
const requestPage = /^\/(?:(?:en|zh)\/)?account\/request\/?$/.test(
  location.pathname,
);
const postMatch = /^\/(?:(en|zh)\/)?posts\/([a-z0-9-]{1,80})\/?$/.exec(location.pathname);
const accountPage =
  admin ||
  requestPage ||
  /^\/(?:(?:en|zh)\/)?account\/?$/.test(location.pathname);
// The Student Hub while its page is open.
let hub;
let lang = /^\/zh(?:\/|$)/.test(location.pathname) ||
  (accountPage && !/^\/en(?:\/|$)/.test(location.pathname) && localStorage.lang === "zh")
  ? "zh" : "en";
let me;
let activeTransition;
// Muted members can't edit their profile, so an unfinished one doesn't hold them up.
const ready = () => Boolean(me && (me.muted || profileComplete(me.profile)));
const t = (en, zh) => (lang === "zh" ? zh : en);
// Parts of a page ask for the sign-in window with this event; detail runs once the member is ready.
let signIn;
document.addEventListener("ufcsa:sign-in", ({ detail }) => signIn?.(detail));

const isPreview =
  window.parent !== window &&
  new URLSearchParams(location.search).has("builder-preview");

let boardPhotos;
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
    // Drafts don't hold the Board folder's pictures.
    boardPhotos ??= fetch("/api/site?event-media=1").then((response) => response.json()).then(({ data }) => data.boardPhotos).catch(() => []);
    message.data.boardPhotos = await boardPhotos;
    const page = layoutFor(message.data).pages.find(
      (item) => item.id === message.pageId,
    );
    const previousScroll = scrollY;
    showSite(message.data, {
      page,
      lang: message.lang,
      selected: message.selected,
      images: message.images,
      preview: true,
      slide: message.slide,
      onLanguage: () => toBuilder({ type: "language" }),
    });
    if (page?.slug === "forum") {
      const { mountHub } = await import("./hub.js");
      mountHub(main, { lang: message.lang, me: () => null, data: message.data });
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
    const item = event.target.closest("[data-builder-item]");
    const area = event.target.closest("[data-builder-page]");
    if (area && cell?.contains(area)) toBuilder({ type: "select", id: "page" });
    else if (cell && !event.target.closest(item ? "dialog" : "button,input,summary,dialog"))
      toBuilder({ type: "select", id: cell.dataset.builderSection, item: item?.dataset.builderItem, dialog: Boolean(item?.closest("button")) });
    else if (area && !event.target.closest("button")) toBuilder({ type: "select", id: "page" });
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
    greet();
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
    if (!accountPage && route && (!route.slug || findPage(site.data, route.slug))) {
      enableNavigation(site.data);
      watchPublications(site);
    }
  } else
    main.textContent = t(
      "The site could not load. Please try again.",
      "无法加载网站，请重试。",
    );
  window.addEventListener("hashchange", async () => {
    if (accountPage && editorResetLink()) location.reload();
    else if (accountPage && me) profileAnchor();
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
    const response = await fetch(builder ? "/api/site" : "/api/site?event-media=1", { cache: "no-store" });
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
  activeTransition = change;
  change.finished.finally(() => {
    if (activeTransition === change) activeTransition = undefined;
  }).catch(() => {});
  // Fast follow-up clicks can cancel the visual effect while the render succeeds.
  change.ready.catch(() => {});
  await change.updateCallbackDone;
}

// Never push an editor draft into a visitor's tab. Check the published version
// on return and when another tab publishes, without blocking navigation.
function watchPublications(site) {
  let checking = false;
  async function refresh() {
    if (document.hidden || checking) return;
    const route = publicRoute(location.pathname);
    if (!route || (route.slug && route.slug !== "events")) return;
    checking = true;
    try {
      const latest = await loadSite(false);
      if (!latest || latest.version < site.version || document.hidden) return;
      if (latest.version === site.version && JSON.stringify(latest.data) === JSON.stringify(site.data)) return;
      if (publicRoute(location.pathname)?.slug !== route.slug || document.querySelector("dialog[open]")) return;
      if (main.querySelector("input:focus, textarea:focus, .ask-launcher[aria-expanded=true]")) return;
      // Navigation and language switching both hold a reference to this object.
      for (const key of Object.keys(site.data)) delete site.data[key];
      Object.assign(site.data, latest.data);
      site.version = latest.version;
      await render(site.data);
    } finally {
      checking = false;
    }
  }
  window.addEventListener("storage", event => {
    if (event.key === "ufcsa-published-version") refresh();
  });
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", event => { if (event.persisted) refresh(); });
  setInterval(refresh, 60000);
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

    // Links inside the Student Hub only change what it shows.
    if (hub?.root.isConnected && url.pathname === location.pathname && !url.searchParams.has("show")) {
      event.intercept({ scroll: "manual", focusReset: "manual", handler: async () => hub.go(event.navigationType === "traverse") });
      return;
    }

    // Let the browser own URLs, keyboard focus, history and scroll restoration.
    event.intercept({
      scroll: "manual",
      handler: () => {
        const update = async () => {
          if (event.signal.aborted) return;
          lang = route.language;
          document.querySelector("dialog[open]")?.close();
          await render(data);
          if (event.signal.aborted) return;
          event.scroll();
          if (event.navigationType !== "traverse") showEvent();
        };
        // Restore history immediately, even if a forward animation is still running.
        if (event.navigationType === "traverse") {
          activeTransition?.skipTransition();
          return update();
        }
        return transition(update);
      },
    });
  });
}

async function render(data, hydrate = false, site) {
  const route = publicRoute(location.pathname);
  const slug = route?.slug;
  const page = accountPage ? undefined : findPage(data, slug);
  const post = !accountPage && !isPreview ? postMatch?.[2] : undefined;
  const missing = !accountPage && !post && (!route || Boolean(slug && !page));
  showSite(data, {
    lang,
    page,
    missing,
    admin: accountPage,
    post,
    hydrate,
    onLanguage: () => {
      lang = t("zh", "en");
      localStorage.lang = lang;
      history.replaceState(
        null,
        "",
        (accountPage
          ? location.pathname.replace(/^\/(en|zh)\//, "/" + lang + "/")
          : post ? `/${lang}/posts/${post}`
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
    if (!hydrate && !post) updateSearchHead(data, page);
    if (!isPreview) mountAskUfcsa(main, lang, data);
  }
  const icon = document.querySelector(".account-link");
  if (me) profileMenu(icon);
  if (admin && !me) icon.remove();
  if (!accountPage) {
    let refresh;
    const login = () => studentDialog(icon, refresh);
    signIn = (after, options) => studentDialog(icon, after ?? refresh, options);
    if (!me) icon.onclick = (event) => {
      event.preventDefault();
      login();
    };
    if (page?.slug === "resources" && !isPreview) import("./handbook.js").then(({ mountHandbook }) => mountHandbook(main, lang)).catch(() => {});
    if (page?.slug === "forum") {
      const root = main.querySelector(".hub");
      // The page's own script does this when the server renders it.
      if (/[?&](stall|section|thread)=/.test(location.search)) root.dataset.view = "stall";
      else if (/[?&]view=board/.test(location.search)) root.dataset.view = "board";
      // Load the hub outside the view transition so the header stays responsive.
      const mount = () => import("./hub.js").then(({ mountHub }) => {
        if (!root.isConnected) return;
        hub = mountHub(main, { data, lang, me: () => me, login, calendar: layoutFor(data).pages.find((item) => item.slug === "events")?.calendar });
        refresh = () => hub.refresh();
      }).catch(() => {
        if (root.isConnected) root.querySelector(".hub-stall").textContent = t("Unable to load the Student Hub. Please reload.", "学生中心加载失败，请刷新。");
      });
      // The hub is for members. The big screen at events (?show=) needs no account.
      delete root.dataset.locked;
      if (isPreview || ready() || /[?&]show=/.test(location.search)) mount();
      else lockHub(root, icon, mount);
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
  if (!admin && !ready()) {
    main.innerHTML = '<section class="wrap edit signin"><h2></h2><form></form></section>';
    showProfileSetup(main.querySelector("form"), main.querySelector("h2"), t, me, () => location.reload());
    return;
  }
  if (!admin || adminProfile) {
    document.title = "UFCSA | " + t("My profile", "我的资料");
    profile(main, me, t);
    profileAnchor();
  } else if (!builder || !me.access.edit) {
    try {
      const mediaType =
        mediaPage && me.access.edit
          ? "library"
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

function profileAnchor() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target?.matches("#forum-settings, #security")) return;
  if (target.id === "security") target.open = true;
  target.scrollIntoView({ block: "start" });
}

function profileMenu(icon) {
  const name = me.profile?.english?.trim().split(/\s+/)[0] || me.profile?.chinese ||
    (admin && me.owner ? t("President", "会长") : t("Profile", "个人资料"));
  const wrap = document.createElement("div");
  wrap.className = "profile-menu";
  const path = admin ? "/admin/profile" : "/" + lang + "/account";
  wrap.innerHTML = `<button class="account-link" aria-expanded="false" aria-controls="profile-options">
      ${avatar(me)}<span class="first-name"></span><svg width="13" height="8" viewBox="0 0 14 8" fill="none" aria-hidden="true"><path d="M1 1l6 6 6-6" stroke="currentColor" stroke-width="1.8"/></svg>
    </button>
    <div id="profile-options" hidden>
      <a href="${path}">${t("My profile", "我的资料")}</a>
      ${admin ? `<a href="/admin/dashboard">${t("Admin dashboard", "管理后台")}</a>` :
        `<a href="${path}#forum-settings">${t("Student Hub name", "学生中心名称")}</a>`}
      <a href="${path}#security">${t("Change password", "修改密码")}</a>
      <button type="button">${t("Sign out", "退出登录")}</button>
    </div>`;
  wrap.querySelector(".first-name").textContent = name;
  const toggle = wrap.querySelector("button");
  const options = wrap.querySelector("#profile-options");
  function setOpen(open) {
    options.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) {
      document.querySelector("nav").classList.remove("open");
      document.querySelector("#menu").setAttribute("aria-expanded", "false");
    }
  }
  toggle.onclick = () => setOpen(options.hidden);
  options.querySelector("button").onclick = logout;
  options.onclick = () => setOpen(false);
  wrap.onfocusout = (event) => {
    if (event.relatedTarget && !wrap.contains(event.relatedTarget)) setOpen(false);
  };
  wrap.onkeydown = (event) => {
    if (event.key === "Escape") {
      setOpen(false);
      toggle.focus();
    }
  };
  icon.replaceWith(wrap);
  return toggle;
}

document.addEventListener("pointerdown", (event) => {
  const menu = document.querySelector(".profile-menu");
  if (menu && !menu.contains(event.target)) menu.querySelector('[aria-expanded="true"]')?.click();
});

// Covers the hub, and pops up the sign-in form, until a member with a finished profile is signed in.
function lockHub(root, icon, open) {
  const parts = [...root.children];
  const card = document.createElement("div");
  card.className = "hub-lock";
  const button = (label, style, mode) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = style;
    el.textContent = label;
    el.onclick = () => ask(mode);
    return el;
  };
  const words = () => me ? t("Complete your profile to access the Student Hub.", "请先完善个人资料，再进入学生中心。")
    : t("Sign in or sign up to access the Student Hub.", "请登录或注册后访问学生中心。");
  function draw() {
    const text = document.createElement("p");
    text.textContent = words();
    const box = document.createElement("div");
    box.append(text, ...(me ? [button(t("Complete profile", "完善资料"), "btn")]
      : [button(t("Sign in", "登录"), "btn", "login"), button(t("Sign Up", "注册"), "hub-quiet", "signup")]));
    card.replaceChildren(box);
  }
  const ask = (mode) => studentDialog(icon, unlock, { mode, intro: words(), onClose: draw });
  function unlock() {
    if (!root.isConnected) return;
    card.remove();
    for (const part of parts) part.inert = false;
    delete root.dataset.locked;
    open();
  }
  root.dataset.locked = "";
  for (const part of parts) part.inert = true;
  draw();
  root.append(card);
  // After the page transition, which closes any open dialog first.
  requestAnimationFrame(() => { if (root.isConnected && !document.querySelector("dialog[open]")) ask(); });
}

// Visitors who aren't signed in get the sign-in window once per visit, and can close it to look around.
function greet() {
  const seen = "ufcsa.greeted";
  if (me || accountPage || !signIn || sessionStorage.getItem(seen) || sessionStorage.getItem("ufcsa.admin") || /[?&]show=/.test(location.search)) return;
  sessionStorage.setItem(seen, "1");
  // The Student Hub asks for itself, and an event opened by its link stays in front.
  if (main.querySelector(".hub") || document.querySelector("dialog[open]")) return;
  signIn(undefined, { intro: t("Welcome! Sign in or sign up, or close this to look around.", "欢迎！请登录或注册，也可以关闭窗口先逛逛。") });
}

function studentDialog(icon, onLogin, { mode, intro, onClose } = {}) {
  const modal = document.createElement("dialog");
  modal.className = "student-login";
  modal.setAttribute("aria-labelledby", "student-heading");
  modal.innerHTML = `<button aria-label="${t("Close", "关闭")}">×</button><section class="edit signin"><h2 id="student-heading" tabindex="-1" autofocus></h2><form></form></section>`;
  document.body.append(modal);
  modal.querySelector("button").onclick = () => modal.close();
  modal.onclose = () => {
    modal.remove();
    onClose?.();
  };
  const form = modal.querySelector("form"), title = modal.querySelector("h2");
  // The header changes to the account's own menu once.
  const menu = () => {
    if (icon.isConnected) profileMenu(icon);
    return document.querySelector(".profile-menu button");
  };
  const finish = () => {
    modal.close();
    document.querySelector(".profile-menu")?.replaceWith(icon);
    menu()?.focus({ preventScroll: true });
    onLogin?.();
  };
  const setup = () => showProfileSetup(form, title, t, me, async () => {
    me = await api("me");
    finish();
  });
  if (me) setup();
  else showEditorAuth(form, title, t, async ({ token }) => {
    sessionStorage.setItem(sessionKey, token);
    me = await api("me");
    if (ready()) finish();
    else {
      menu();
      setup();
    }
    return true;
  }, "", { mode, intro });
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
