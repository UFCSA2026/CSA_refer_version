import {avatar} from "./members.js";
import { layoutFor, pageUrl } from "./layout.js";

const $ = (selector) => document.querySelector(selector);
const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const logo = `<img src="/csa.svg" alt="" />
  <svg viewBox="0 0 1200 310" aria-hidden="true" fill="#175b9b">
    <path stroke="#d9212b" stroke-width="9" d="M6 0v272"/>
    <text x="64" y="107" textLength="830" lengthAdjust="spacingAndGlyphs" font-family="Kaiti SC, KaiTi, STKaiti, Noto Serif CJK SC, serif" font-weight="bold" font-size="99" lang="zh-Hans">佛大中国学生会</text>
    <g transform="skewX(-8)" font-family="Arial, sans-serif">
      <text x="100" y="214" textLength="1100" lengthAdjust="spacingAndGlyphs" font-size="78" font-weight="bold" letter-spacing="3">CHINESE STUDENT ASSOCIATION</text>
      <text x="118" y="289" textLength="720" lengthAdjust="spacingAndGlyphs" font-size="49" letter-spacing="5">UNIVERSITY OF FLORIDA</text>
    </g>
  </svg>`;

const validHttps = (value) => typeof value === "string" && /^https:\/\//i.test(value);

export function showSite(data, { lang, page, missing, admin, me, images = {}, selected, onLanguage }) {
  const zh = lang === "zh";
  const t = (en, cn) => zh ? cn : en;
  const tr = (pair) => esc(pair?.[+zh]);
  const home = pageUrl(lang);
  const layout = layoutFor(data);
  const visible = new Set(layout.home.filter((section) => section.type === "builtin" && !section.hidden).map((section) => section.id));
  const nav = [
    ["top", "Home", "首页"],
    ["about", "About Us", "关于我们", "about"],
    ["events", "Events", "活动", "events"],
    ["programs", "Programs", "项目", "directory"],
    ["resources", "Resources", "资源", "directory"],
    ["partners", "Sponsors", "合作赞助", "partners"],
    ["contact", "Contact", "联系"],
  ];
  const customLinks = layout.pages.filter((entry) => entry.nav).map((entry) =>
    `<a href="${esc(pageUrl(lang, entry))}"${page?.id === entry.id ? ' aria-current="page"' : ""}>${tr(entry.title)}</a>`);
  const homeHref = (id) => `${page || missing || admin ? home : ""}#${id}`;
  const showJoin = welcomeButton();
  const navLinks = nav.filter(([id, , , section]) => (!section || visible.has(section)) && (id !== "resources" || data.directory.resources));
  document.documentElement.lang = t("en", "zh-Hans");
  document.title = (admin ? t("Admin", "管理后台") : page?.title?.[+zh] || data.hero.title[+zh]) + " | UF CSA";
  $("header").innerHTML = `<div class="wrap bar${customLinks.length ? " bar-with-pages" : ""}">
    <a class="brand" aria-label="${t("UF Chinese Student Association home", "佛大中国学生会首页")}" href="${homeHref("top")}">${logo}</a>
    <nav>${navLinks.map(([id, en, cn]) => `<a href="${homeHref(id)}">${t(en, cn)}</a>`).join("")}${customLinks.length ? `<details class="site-pages"><summary>${t("Pages", "其他页面")}</summary><div>${customLinks.join("")}</div></details>` : ""}</nav>
    <button id="lang"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12H22"/></svg>${t("中文", "English")}</button>
    ${showJoin}<button id="menu" aria-label="${t("Menu", "菜单")}" aria-expanded="false">☰</button>
    <a class="account-link" href="/account" aria-label="${me?t('My profile','我的资料'):t('Sign in','登录')}">${me?avatar(me):`<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 22v-2a8 6 0 0 1 16 0v2"/></svg><span>${t('Login','登录')}</span>`}</a></div>`;
  $("#lang").onclick = onLanguage;
  $("#menu").onclick = () => {
    const open = $("nav").classList.toggle("open");
    $("#menu").setAttribute("aria-expanded", open);
  };
  $("nav").onclick = (event) => {
    if (!event.target.closest("a")) return;
    $("nav").classList.remove("open");
    $("#menu").setAttribute("aria-expanded", "false");
  };
  $("footer").innerHTML = `<div class="wrap" id="contact"><strong>UF CSA</strong><a href="mailto:${esc(data.email)}">${esc(data.email)}</a>
    <a href="${esc(data.instagram)}">Instagram <span class="arrow" aria-hidden="true">→</span></a>
    <a href="${esc(data.links)}">${t("All links", "更多链接")} <span class="arrow" aria-hidden="true">→</span></a><a href="/admin">${t("Admin", "管理后台")}</a></div>`;
  if (admin) return;

  const main = $("main");
  if (missing) {
    main.innerHTML = `<section class="wrap block"><h1>${t("Page not found", "页面不存在")}</h1><a class="btn" href="${home}">${t("Go to homepage", "返回首页")}</a></section>`;
    return;
  }
  const eventLists = new Map([["events", data.events]]);
  const blocks = (page ? page.sections : layout.home).filter((section) => !section.hidden);
  main.innerHTML = (page ? `<div class="page-heading"><div class="wrap"><h1>${tr(page.title)}</h1></div></div>` : visible.has("hero") ? "" : '<div id="top" class="top-anchor"></div>') +
    blocks.map((block) => block.type === "builtin" ? builtinBlock(block) : contentBlock(block)).join("");

  main.querySelectorAll("[data-event]").forEach((button) => {
    button.onclick = () => detail(eventLists.get(button.dataset.collection)[Number(button.dataset.event)]);
  });
  $("#search")?.addEventListener("input", filterDirectory);
  renderHero();
  if (selected) {
    const marked = [...main.querySelectorAll("[data-builder-section]")].find((node) => node.dataset.builderSection === selected);
    if (marked) marked.dataset.selected = "true";
  }
  updateAnchor();

  function welcomeButton() {
    return visible.has("join") ? `<a class="btn" href="${homeHref("join")}">${t("Join Us", "加入我们")} <span class="arrow" aria-hidden="true">→</span></a>` : "";
  }

  function photo(item, eager = false) {
    const source = images[item.image] || item.image;
    if (!source || !(validHttps(source) || /^\/[a-z0-9/.:-]+$/i.test(source) || source.startsWith("blob:"))) return "";
    return `<img src="${esc(source)}" alt="${tr(item.alt)}"${eager ? "" : ' loading="lazy"'}>`;
  }

  function imageCards(collection, items) {
    return `<div class="cards">${items.map((event, i) => `<button data-collection="${esc(collection)}" data-event="${i}">${photo(event)}<small>${tr(event.date)}</small><strong>${tr(event.title)} <span class="arrow" aria-hidden="true">→</span></strong></button>`).join("") || t("Check back for new events.", "敬请期待新活动。")}</div>`;
  }

  function builtinBlock(block) {
    const id = block.id;
    const marker = `data-builder-section="${id}"`;
    if (id === "hero") return `<section id="top" ${marker}></section>`;
    if (id === "events") return `<section class="wrap block" id="events" ${marker}>
      <div class="label">${t("Campus life", "校园生活")}</div>
      <div class="row"><h2>${block.title ? tr(block.title) : t("Signature Events", "特色活动")}</h2><a href="${esc(data.instagram)}">${t("Event updates", "活动动态")} <span class="arrow" aria-hidden="true">→</span></a></div>${imageCards(id, data.events)}</section>`;
    if (id === "directory") return directory(block, marker);
    const item = data[id];
    const joinLink = id === "about" && visible.has("join");
    const link = joinLink ? "#join" : "mailto:" + esc(data.email) + "?subject=" + encodeURIComponent(item.title[+zh]);
    return `<section id="${id}" ${marker}><div class="wrap block split">${photo(item)}<div><h2>${tr(item.title)}</h2><p>${tr(item.body)}</p>
      <a class="btn" href="${link}">${joinLink ? t("Get involved", "参与活动") : t("Email us", "发送邮件")} <span class="arrow" aria-hidden="true">→</span></a></div></div></section>`;
  }

  function directory(block, marker) {
    return `<section class="wrap directory" id="programs" ${marker}>
      <div class="row"><h2>${block.title ? tr(block.title) : t("Explore UF CSA", "探索学生会")}</h2>
      <input type="search" id="search" aria-label="${t("Search directory", "搜索目录")}" placeholder="${t("Search programs and resources", "搜索项目和资源")}"></div>
      <p hidden id="empty">${t("No matching entries", "暂无匹配结果")}</p>
      <div class="entries">${Object.entries(data.directory).map(([id, item]) =>
        `<details id="${esc(id)}"><summary>${tr(item.title)}</summary>${photo(item)}<p>${tr(item.body)}</p>
        <a href="${validHttps(item.link) ? esc(item.link) : "mailto:" + esc(data.email) + "?subject=" + encodeURIComponent(item.title[+zh])}">${validHttps(item.link) ? t("Visit website", "访问网站") : t("Email us", "联系我们")} →</a></details>`).join("")}</div></section>`;
  }

  function contentBlock(block) {
    const body = tr(block.body) ? `<p>${tr(block.body)}</p>` : "";
    const heading = `<h2>${tr(block.title)}</h2>${body}`;
    let content;
    switch (block.type) {
      case "story": {
        const link = validHttps(block.link) ? `<a class="btn" href="${esc(block.link)}">${tr(block.linkLabel) || t("Learn more", "了解更多")} →</a>` : "";
        const image = photo(block);
        content = image ? `<div class="split">${image}<div>${heading}${link}</div></div>` : `${heading}${link}`;
        break;
      }
      case "events":
        eventLists.set(block.id, block.items);
        content = heading + imageCards(block.id, block.items);
        break;
      case "gallery":
        content = `${heading}<div class="content-gallery">${block.items.filter((item) => item.image).map((item) =>
          `<figure>${photo(item)}${tr(item.caption) ? `<figcaption>${tr(item.caption)}</figcaption>` : ""}</figure>`).join("")}</div>`;
        break;
      case "resources":
        content = `${heading}<div class="content-resources">${block.items.map((item) => {
          const text = `<strong>${tr(item.title)}</strong>${tr(item.body) ? `<span>${tr(item.body)}</span>` : ""}`;
          return validHttps(item.link) ? `<a href="${esc(item.link)}">${text}<b aria-hidden="true">↗</b></a>` : `<div>${text}</div>`;
        }).join("")}</div>`;
        break;
    }
    return `<section id="${esc(block.id)}" class="wrap block content-block" data-builder-section="${esc(block.id)}">${content || ""}</section>`;
  }

  function detail(event) {
    const dialog = $("dialog");
    const link = validHttps(event.link) ? event.link : data.instagram;
    dialog.innerHTML = `<button aria-label="${t("Close", "关闭")}">×</button>${photo(event)}<article><small>${tr(event.date)}</small><h2>${tr(event.title)}</h2><p>${tr(event.body)}</p><a class="btn" href="${esc(link)}">${t("Event information", "活动信息")} <span class="arrow" aria-hidden="true">→</span></a></article>`;
    dialog.querySelector("button").onclick = () => dialog.close();
    if (!dialog.open) dialog.showModal();
  }

  function renderHero(slide = 0) {
    const root = $('#top[data-builder-section="hero"]');
    if (!root) return;
    const items = [data.hero, ...(visible.has("events") ? data.events.slice(0, 2) : [])];
    const item = items[slide];
    const explore = visible.has("events") ? `<a class="btn" href="#events">${t("Explore Events", "浏览活动")} →</a>` : "";
    const about = visible.has("about") ? `<a class="btn outline" href="#about">${t("About Us", "关于我们")}</a>` : "";
    root.innerHTML = `${photo(item, true) || photo(data.hero, true)}<div class="wrap intro"><div class="label">${slide ? tr(item.date) : t("University of Florida", "佛罗里达大学")}</div>
      <h1>${tr(item.title)}</h1><p>${tr(item.body)}</p><div class="actions">${slide ? `<button class="btn" id="more">${t("View details", "查看详情")} →</button>` : explore + about}</div></div>
      ${items.length > 1 ? `<div class="wrap controls">${items.map((_, i) => `<button aria-label="${t("Slide", "幻灯片")} ${i + 1}" class="${i === slide ? "on" : ""}"></button>`).join("")}<button aria-label="${t("Previous", "上一张")}">←</button><button aria-label="${t("Next", "下一张")}">→</button></div>` : ""}`;
    if (slide) $("#more").onclick = () => detail(item);
    root.querySelectorAll(".controls button").forEach((button, i) => {
      button.onclick = () => {
        const next = i < items.length ? i : (slide + (i === items.length ? -1 : 1) + items.length) % items.length;
        renderHero(next);
        root.querySelectorAll(".controls button")[i]?.focus({ preventScroll: true });
      };
    });
  }
}

function filterDirectory() {
  const query = $("#search").value.trim().toLowerCase();
  for (const item of document.querySelectorAll(".entries details")) {
    item.hidden = !item.textContent.toLowerCase().includes(query);
  }
  $("#empty").hidden = !!$(".entries details:not([hidden])");
}

export function updateAnchor() {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.matches(".entries details") && $("#search")) {
    $("#search").value = "";
    filterDirectory();
    target.open = true;
    target.scrollIntoView();
  }
  if (location.hash === "#home") scrollTo(0, 0);
  if (location.hash === "#sponsors") $("#partners")?.scrollIntoView();
  document.querySelectorAll("nav a").forEach((link) => {
    link.classList.toggle("active", link.getAttribute("aria-current") === "page" || (link.pathname === location.pathname && link.hash === (location.hash || "#top")));
  });
}
