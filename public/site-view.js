import { annualTitle, contactLink, homeBlocks, homeSections, mapLink, partnerBackground, sponsorDefaults, partnerList, partnerStats, newSponsors, layoutFor, menuPages, pageUrl, sharedSection, rednoteUrl, socialName } from "./layout.js";
import { aboutHtml, bindAbout } from "./organization-page.js";
import { groupedResources } from "./resource-groups.js";
import { openPartnerForm } from "./partner-form.js";
import { campusShortcuts, studentIcon } from "./student-resources.js";
import { searchSettings, siteName } from "./search-settings.js";
import { csaEventsUrl, namedEvent } from "./event-calendar.js";
import { bindCalendar, calendarHtml } from "./calendar-view.js";
import { articleShell, mountArticle, mountPostFeed, postFeedHtml } from "./post-render.js";

const $ = (selector) => document.querySelector(selector);
const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const logo = `<img src="/csa.svg" alt="" />
  <svg viewBox="0 0 1200 310" aria-hidden="true" fill="#175b9b">
    <path stroke="#d9212b" stroke-width="9" d="M6 0v272"/>
    <text x="64" y="107" textLength="830" lengthAdjust="spacingAndGlyphs" font-family="Huiwen ZhengKai, Kaiti SC, KaiTi, STKaiti, Noto Serif CJK SC, serif" font-weight="bold" font-size="99" lang="zh-Hans">佛大中国学生会</text>
    <g transform="skewX(-8)" font-family="Arial, sans-serif">
      <text x="100" y="214" textLength="1100" lengthAdjust="spacingAndGlyphs" font-size="78" font-weight="bold" letter-spacing="3">CHINESE STUDENT ASSOCIATION</text>
      <text x="118" y="289" textLength="720" lengthAdjust="spacingAndGlyphs" font-size="49" letter-spacing="5">UNIVERSITY OF FLORIDA</text>
    </g>
  </svg>`;

// Used in the footer and in Join our community.
const socialIcons = {
  instagram: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="6"/>
      <circle cx="12" cy="12" r="4.6"/>
      <circle cx="17.7" cy="6.3" r="1.25" fill="currentColor" stroke="none"/>
    </svg>`,
  wechat: `<svg width="23" height="23" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M9.3 16.3a10 10 0 0 1-3.8-.7l-3.3 1.7.9-3A6.5 6.5 0 0 1 .4 9.1c0-4 4-7.2 8.9-7.2 4.5 0 8.2 2.7 8.8 6.2-5.1-.7-9.6 2.8-8.8 8.2Z"/>
      <path d="M23.7 15c0-3.3-3.1-6-6.9-6s-6.8 2.7-6.8 6 3 5.9 6.8 5.9c1 0 2-.2 2.9-.5l2.7 1.6-.7-2.6a5.7 5.7 0 0 0 2-4.4Z"/>
      <g fill="var(--blue)"><circle cx="6" cy="7" r="1.1"/><circle cx="12" cy="7" r="1.1"/><circle cx="14.5" cy="13.5" r=".9"/><circle cx="19.3" cy="13.5" r=".9"/></g>
    </svg>`,
  official: `<svg width="23" height="23" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="12" r="10.5"/>
      <path fill="var(--blue)" d="M5 12a4 4 0 0 1 4-4h2v2H9a2 2 0 1 0 2 2 4 4 0 1 1 4 4h-2v-2h2a2 2 0 1 0-2-2 4 4 0 0 1-8 0Z"/>
    </svg>`,
  rednote: `<svg width="23" height="23" viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="9" fill="#ff2442"/>
      <path fill="none" stroke="white" stroke-width="1.9" stroke-linejoin="round" d="M7 12v11H5M4 15l-1 6m7-6 1 6m5-9-3 5h3m1-2-4 6h4m-5 3 5-1m1-9h5m-2.5 0v9M17 23h7m0-9h6v4m-7 0h10v5h-3m-4-11v13m6-12v2"/>
    </svg>`,
};

// Student Hub: a two-tier Chinese gatehouse with its name on the plaque.
// While the link is pointed at, an alligator walks past from right to left and birds fly over.
function hubIcon(name, zh) {
  const width = [...name].reduce((sum, letter) => sum + (letter > "\u2e7f" ? 1 : .58), 0);
  const size = Math.min(zh ? 14 : 11.8, 75 / width).toFixed(1);
  const bird = (n) => `<g class="hub-bird hub-bird-${n}"><path class="hub-wing" d="M6-.2Q5-5.5 9.5-7.5 9-3 8.5-.2Z"/><path d="M0 .6 2.3-.8Q6-1.5 9-.4L15-2 11.5.3 15 2 8.5 1.7Q4 2.4 2.3.7Z"/></g>`;
  const lantern = (x) => `<g><path stroke="#d9a441" d="M${x} 33v13.5"/><ellipse cx="${x}" cy="39" rx="3" ry="3.4" fill="#d8321f"/><path stroke="#ffd36b" stroke-width=".8" d="M${x - 1.5} 35.8h3m-3 6.4h3"/></g>`;
  return `<svg class="hub-icon" viewBox="0 0 88 58" aria-hidden="true">
    <path fill="#c5cfdd" d="M10 53h68v2.5h4V58H6v-2.5h4z"/>
    <path fill="#fff4de" d="M15 32h58v21H15z"/>
    <path class="hub-window" d="M19.5 38h9v9.5h-9zM59.5 38h9v9.5h-9z"/>
    <path fill="none" stroke="#a92a17" stroke-width=".9" d="M19.5 38h9v9.5h-9zM59.5 38h9v9.5h-9zM22.5 38v9.5m3-9.5v9.5m-6-4.7h9M62.5 38v9.5m3-9.5v9.5m-6-4.7h9"/>
    <path fill="#8f1f12" d="M35 53V41.5a9 7 0 0 1 18 0V53z"/><path stroke="#ffd36b" stroke-width=".8" d="M44 35v18"/><path fill="#ffd36b" d="M41 45h1.7v1.7H41zM45.3 45H47v1.7h-1.7z"/>
    <path fill="#c4321d" d="M13 31h4v22h-4zM30.5 31h3.5v22h-3.5zM54 31h3.5v22H54zM71 31h4v22h-4z"/>
    ${lantern(6.5)}${lantern(81.5)}
    <path fill="#09285a" d="M12 26.5h64Q81 31 88 29.5 86 34.5 80 34.5H8Q2 34.5 0 29.5 7 31 12 26.5Z"/>
    <path stroke="#d9a441" stroke-width=".9" d="M8 33.2h72"/>
    <path fill="#c4321d" d="M18 12h52v15H18z"/>
    <path fill="#09285a" d="M31 3h26Q63 9 76 8.5 74 13.5 68 13.5H20Q14 13.5 12 8.5 25 9 31 3Z"/>
    <path fill="none" stroke="#d9a441" stroke-width=".9" d="M20 12.3h48M36 5l-4 6m9-6-2 6m8-6 2 6m3-6 4 6"/>
    <path fill="#d9a441" d="M30 1.2q2-.2 2.5 1h23q.5-1.2 2.5-1V4H30z"/><circle cx="44" cy="1" r="1.8" fill="#d8321f"/>
    <rect x="3" y="12.5" width="82" height="16" rx="2" fill="#09285a" stroke="#e2b04e" stroke-width="1.3"/>
    <text class="hub-name" x="44" y="${zh ? 21.6 : 20.8}" font-size="${size}">${esc(name)}</text>
    ${bird(1)}${bird(2)}
    <g class="hub-gator">
      <g class="hub-legs"><path d="M13-4v3.2h-2M23-4v3.2h-2"/></g><g class="hub-legs hub-legs-far"><path d="M16-4v3.2h-2M20-4v3.2h-2"/></g>
      <path fill="#3f9a3c" d="M21-9.5l1.5-1.7.8 2 2-1.2.3 2.2 2-.7v2q4 2.4 8 3.4-7 2.2-14.6.5z"/>
      <path fill="#123a78" d="M11-8.5Q17-12 24-8.5q2 3.5-1 6-6 1.5-12 0z"/>
      <path fill="#4fae45" d="M13-10Q12-13.5 9.3-12.2 8.3-10.5 6-10 2-9.7 0-8.7-1.2-7 .5-6L11-4Q15-6 13-10Z"/>
      <path fill="none" stroke="#1f5e27" stroke-width=".7" stroke-linecap="round" d="M.5-7.2Q5-6 9-7"/>
      <circle cx="10" cy="-11" r="1.5" fill="#fff"/><circle cx="9.6" cy="-11" r=".8" fill="#102c52"/>
    </g>
  </svg>`;
}

const validHttps = (value) => typeof value === "string" && /^https:\/\//i.test(value);

export function showSite(data, options) {
  const { lang, page, admin, missing, onLanguage, hydrate } = options;
  const t = (en, cn) => lang === "zh" ? cn : en;
  document.documentElement.lang = t("en", "zh-Hans");
  document.title = admin ? siteName + " | " + t("Admin", "管理后台")
    : missing ? siteName + " | " + t("Page not found", "页面不存在")
    : searchSettings(data, page, lang).browserTitle;
  statsObserver?.disconnect();
  const view = siteMarkup(data, options);
  // Keep server-rendered images, form values and scroll position on first load.
  if (!hydrate) $("header").innerHTML = view.header;
  if (!hydrate) $("footer").innerHTML = view.footer;
  $("#lang").onclick = onLanguage;
  $("#wechat-open")?.addEventListener("click", () => openSocialCard(
    t("Add UFCSA on WeChat", "添加 UFCSA 微信好友"),
    `<figure>
      <img src="/ufcsa-wechat-contact.jpg" width="888" height="1131" alt="${t("Scan to add UFCSA as a WeChat friend", "扫码添加 UFCSA 微信好友")}">
      <figcaption lang="zh-Hans">微信账号: <strong>UF_CSA</strong></figcaption>
    </figure>`,
  ));
  $("#wechat-official")?.addEventListener("click", () => openSocialCard(
    t("WeChat Official Account", "佛大 CSA 微信公众号"),
    `<p>${t("Scan with WeChat to follow our official account.", "请用微信扫一扫，关注我们的公众号。")}</p>
    <img src="/ufcsa-wechat.jpg" width="906" height="879" alt="${t("UFCSA WeChat official account QR code", "佛大 CSA 微信公众号二维码")}">`,
  ));
  $("#rednotes-open")?.addEventListener("click", () => openSocialCard(
    t("UFCSA on RedNote", "佛大 CSA 小红书"),
    `<figure class="rednotes-card">
      <div class="rednotes-image"><img src="/ufcsa-rednotes.jpg" width="988" height="1348" alt="${t("Scan to follow UFCSA on RedNote", "扫码关注佛大 CSA 小红书")}"></div>
      <figcaption>${t("RedNote ID", "小红书号")}: <strong>UFCSA2026</strong></figcaption>
    </figure>
    <div class="rednotes-actions">
      <button type="button" class="rednotes-zoom">${t("Enlarge QR code", "放大二维码")}</button>
      <a href="${esc(rednoteUrl(data))}" target="_blank" rel="noopener noreferrer">
        ${t("Open profile", "打开主页")} <span class="arrow" aria-hidden="true">→</span>
      </a>
    </div>`,
  ));

  function openSocialCard(title, content) {
    const modal = document.createElement("dialog");
    modal.className = "social-dialog";
    modal.setAttribute("aria-labelledby", "social-heading");
    modal.innerHTML = `<section>
      <button type="button" aria-label="${t("Close", "关闭")}" autofocus>×</button>
      <h2 id="social-heading">${title}</h2>
      ${content}
    </section>`;
    modal.querySelector("button").onclick = () => modal.close();
    const zoom = modal.querySelector(".rednotes-zoom");
    if (zoom) zoom.onclick = () => {
      const enlarged = modal.querySelector(".rednotes-image").classList.toggle("enlarged");
      zoom.textContent = enlarged ? t("Show card", "查看名片") : t("Enlarge QR code", "放大二维码");
    };
    modal.onclick = event => { if (event.target === modal) modal.close(); };
    modal.onclose = () => modal.remove();
    document.body.append(modal);
    modal.showModal();
  }
  $("#menu").onclick = () => {
    const open = $("nav").classList.toggle("open");
    $("#menu").setAttribute("aria-expanded", open);
  };
  $("nav").onclick = (event) => {
    if (!event.target.closest("a")) return;
    $("nav").classList.remove("open");
    $("#menu").setAttribute("aria-expanded", "false");
  };
  if (admin) return;
  const main = $("main");
  main.classList.toggle("about-page", page?.slug === "about");
  if (!hydrate) main.innerHTML = view.main;
  view.bind?.(main);
}

export function siteMarkup(data, { lang, page, missing, admin, images = {}, selected, post, posts }) {
  const zh = lang === "zh";
  const t = (en, cn) => zh ? cn : en;
  const tr = (pair) => esc(pair?.[+zh]);
  const home = pageUrl(lang);
  const layout = layoutFor(data);
  const visible = new Set(layout.home.filter((section) => section.type === "builtin" && !section.hidden).map((section) => section.id));
  const menu = menuPages(layout);
  const links = menu.map((entry) => {
    const current = page?.slug === entry.slug;
    const hub = entry.slug === "forum";
    return `<a href="${pageUrl(lang, entry)}"${hub ? ` aria-label="${tr(entry.title)}"` : ""}${hub || current ? ` class="${[hub && "nav-hub", current && "active"].filter(Boolean).join(" ")}"` : ""}${current ? ' aria-current="page"' : ""}>${hub ? hubIcon(entry.title[+zh], zh) : `<span>${tr(entry.title)}</span>`}<span class="nav-indicator" aria-hidden="true"></span></a>`;
  });
  const header = `<div class="wrap bar">
    <a class="brand" aria-label="${t("UF Chinese Student Association home", "佛大中国学生会首页")}" href="${home}">${logo}</a>
    <nav>${links.join("")}</nav>
    <div class="language-choice" role="group" aria-label="${t("Language", "语言")}">
      ${zh ? '<button id="lang" lang="en" aria-label="English">ENG</button><span lang="zh-Hans" aria-current="true">中</span>'
        : '<span lang="en" aria-current="true">ENG</span><button id="lang" lang="zh-Hans" aria-label="中文">中</button>'}
    </div>
    <button id="menu" aria-label="${t("Menu", "菜单")}" aria-expanded="false">☰</button>
    <a class="account-link" href="/account" aria-label="${t('Sign in','登录')}"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 22v-2a8 6 0 0 1 16 0v2"/></svg><span>${t('Login','登录')}</span></a></div>`;
  const footer = `<div class="wrap footer-grid" id="contact">
    <a class="footer-brand" href="${home}">
      <img src="/csa.svg" width="54" height="54" alt="">
      <span><strong>UFCSA</strong>${t("Chinese Student Association", "佛大中国学生会")}<br>${t("University of Florida", "佛罗里达大学")}</span>
    </a>
    <section><h2>${t("Explore", "探索")}</h2><div class="footer-links">${menu.map((entry) =>
      `<a href="${pageUrl(lang, entry)}">${tr(entry.title)}</a>`).join("")}</div></section>
    <section><h2>${t("Connect", "联系我们")}</h2>
      <a href="mailto:${esc(data.email)}">${esc(data.email)}</a>
      <a class="footer-instagram" href="${esc(data.instagram)}" target="_blank" rel="noopener noreferrer"
        aria-label="${t("UFCSA on Instagram (opens in a new tab)", "UFCSA 的 Instagram（在新标签页打开）")}">
        ${socialIcons.instagram}
        Instagram <span class="arrow" aria-hidden="true">→</span>
      </a>
      <button id="wechat-open" type="button" aria-haspopup="dialog" class="social-link">
        ${socialIcons.wechat}
        ${t("WeChat", "微信")}
      </button>
      <button id="wechat-official" type="button" aria-haspopup="dialog" class="social-link">
        ${socialIcons.official}
        ${t("WeChat Official Account", "微信公众号")}
      </button>
      <button id="rednotes-open" type="button" aria-haspopup="dialog" class="social-link">
        ${socialIcons.rednote}
        ${t("RedNote", "小红书")}
      </button>
    </section>
    <div class="footer-base"><span>© ${new Date().getFullYear()} UFCSA · ${t("Gainesville, Florida", "佛罗里达州盖恩斯维尔")}</span>
      <a href="/admin">${t("Admin portal", "管理后台")}</a></div>
  </div>`;
  if (admin) return { header, footer };
  if (missing) return { header, footer, main: `<section class="wrap block"><h1>${t("Page not found", "页面不存在")}</h1><a class="btn" href="${home}">${t("Go to homepage", "返回首页")}</a></section>` };
  if (post) return { header, footer, main: articleShell(lang), bind: (main) => mountArticle(main, post, lang) };
  const eventLists = new Map();
  const signature = data.events.filter(namedEvent);
  const builtIn = layout.home.find((item) => item.id === sharedSection(page?.slug));
  const sponsors = { ...sponsorDefaults, ...(data.sponsors || newSponsors()) };
  const partners = partnerList(sponsors);
  const blocks = page ? [builtIn, ...page.sections] : homeBlocks(layout.home);
  const calendar = page ? page.calendar : layout.pages.find(item => item.slug === "events").calendar;
  let heading = visible.has("hero") ? "" : '<div id="top" class="top-anchor"></div>';
  if (page) heading = `<div class="page-heading"><div class="wrap"><h1>${tr(page.title)}</h1></div></div>`;
  if (["sponsor", "about"].includes(page?.slug) && builtIn && !builtIn.hidden) heading = "";
  if (page?.calendar) heading += calendarHtml(page.calendar, lang, images);
  if (page?.slug === "resources") heading = `<section class="wrap first-week-entry">
    <div class="campus-banner">
      <h1>${tr(page.title)}</h1>
      <h2>${t("First Week at UF", "新生第一周指南")}</h2>
      <p>${t("Check in, find your classroom and meet other Gators.", "报到、找教室、认识同学，跟着清单熟悉校园。")}</p>
      <a href="/first-week?lang=${lang}">${studentIcon("book")}${t("Open the guide", "打开指南")} <span aria-hidden="true">→</span></a>
    </div>
    ${campusShortcuts(zh)}
  </section>`;
  if (page?.slug === "contact") heading += `<section class="wrap contact-links">
    <a href="mailto:${esc(data.email)}">${esc(data.email)} ↗</a>
    <a href="${esc(data.instagram)}">Instagram ↗</a>
    <a href="${esc(rednoteUrl(data))}">${t("RedNote", "小红书")} ↗</a></section>`;
  if (page?.slug === "forum") heading = `<div class="forum-banner"><div class="wrap">
    <div class="label">UF CSA</div><h1>${tr(page.title)}</h1>
    <p>${t("Share a resource, find a friend or start a conversation.", "分享实用资源，结识志同道合的朋友，聊聊校园生活。")}</p>
    </div></div><h2 class="wrap forum-title">${t("Forum", "论坛")}</h2><section class="wrap forum"></section>`;
  const slides = [data.hero, ...(visible.has("events") ? signature.slice(0, 2) : [])];
  // Older saved layouts use the directory slot on Home and Resources.
  // Keep the two sections' visibility and data independent.
  const main = heading + blocks.filter(block => {
    if (!block) return false;
    if (!page && block.id === "directory") return !sponsors.hidden;
    // On Home, Join our community sits between Posts and Gallery, inside the events section.
    if (!page && block.id === "join") return false;
    return !block.hidden || (!page && block.id === "events");
  }).map((block) => block.type === "builtin" ? builtinBlock(block) : contentBlock(block)).join("");

  return { header, footer, main, bind };

  function bind(main) {
    bindCalendar(main, calendar, lang, images);
    mountPostFeed(main, lang);
    animateStats(main);
    const about = main.querySelector(".about");
    if (about) bindAbout(about, data, { lang, tr, esc, photo });
    const showcase = main.querySelector(".sponsor-page, .partner-showcase");
    if (showcase) bindPartners(showcase);
    main.querySelectorAll("[data-event]").forEach((button) => {
      button.onclick = () => detail(eventLists.get(button.dataset.collection)[Number(button.dataset.event)]);
    });
    for (const link of main.querySelectorAll('.resource-action[href^="#"]')) {
      link.onclick = () => { document.getElementById(link.hash.slice(1)).open = true; };
    }
    const inquiry = main.querySelector("[data-partner-form]");
    if (inquiry) inquiry.onclick = () => openPartnerForm(inquiry, { lang, title: data.partners.title[+zh], body: data.partners.body[+zh], email: sponsors.email || data.email });
    for (const button of main.querySelectorAll("[data-social]")) {
      button.onclick = () => document.getElementById(button.dataset.social)?.click();
    }
    $("#search")?.addEventListener("input", filterDirectory);
    bindHero(0);
    if (selected) {
      const marked = [...main.querySelectorAll("[data-builder-section]")].find((node) => node.dataset.builderSection === selected);
      if (marked) marked.dataset.selected = "true";
    }
    updateAnchor();
  }

  function photo(item, eager = false) {
    const source = images[item.image] || item.image;
    if (!source || !(validHttps(source) || /^\/[a-z0-9/.:-]+$/i.test(source) || source.startsWith("blob:"))) return "";
    return `<img src="${esc(source)}" alt="${tr(item.alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
  }

  function imageCards(collection, items) {
    eventLists.set(collection, items);
    return `<div class="cards">${items.map((event, i) => `<button data-collection="${esc(collection)}" data-event="${i}">${photo(event)}<small>${tr(event.date)}</small><strong>${tr(event.title)} <span class="arrow" aria-hidden="true">→</span></strong></button>`).join("") || t("Check back for new events.", "敬请期待新活动。")}</div>`;
  }

  function builtinBlock(block) {
    const id = block.id;
    const marker = `data-builder-section="${id}"`;
    if (id === "hero") return `<section id="top" ${marker}>${hero(0)}</section>`;
    if (!page && id === "events") {
      const middle = postFeedHtml(lang, posts) + (visible.has("join") ? socialSection(data.join, 'data-builder-section="join"') : "");
      return calendarHtml(calendar, lang, images, undefined, true, middle) || middle;
    }
    if (id === "about") return aboutHtml(data, { lang, marker, heading: tr(page?.title), tr, esc, photo,
      contact: visible.has("join") ? pageUrl(lang, { slug: "contact" }) : "mailto:" + esc(data.email) });
    if (id === "events") return `<section class="wrap block" id="events" ${marker}>
      <div class="label">${t("Campus life", "校园生活")}</div>
      <div class="row"><h2>${block.title ? tr(block.title) : t("Signature Events", "特色活动")}</h2><a href="${page ? csaEventsUrl : pageUrl(lang, { slug: "events" })}">${t("Event updates", "活动动态")} <span class="arrow" aria-hidden="true">→</span></a></div>${imageCards(id, signature)}</section>`;
    if (id === "directory") return page ? directory(block, marker) : sponsorSection(marker);
    if (id === "involve") return involveSection(block, marker);
    const item = data[id];
    const link = "mailto:" + esc(data.email) + "?subject=" + encodeURIComponent(item.title[+zh]);
    const stats = id === "partners" ? `<dl class="wrap partner-stats">${partnerStats.map(({ value, label, unit }, i) => {
      const count = block.counts?.[i] ?? value;
      return `<div><dt>${tr(label)}</dt><dd><span data-count="${count}">${count}</span>${unit || ""}+</dd></div>`;
    }).join("")}</dl>` : "";
    if (id === "partners" && page?.slug === "sponsor") return sponsorPage(item, marker, stats);
    // On Home the title and introduction are in the pop-up.
    if (id === "partners") return `<section id="partners" class="home-partners" aria-label="${tr(item.title)}" ${marker}>${stats}
      <button type="button" class="btn" aria-haspopup="dialog" data-partner-form>${tr(item.title)} <span aria-hidden="true">→</span></button></section>`;
    return `<section id="${id}" ${marker}><div class="wrap block split">${photo(item)}<div><h2>${tr(item.title)}</h2><p>${tr(item.body)}</p>
      <a class="btn" href="${link}">${t("Email us", "发送邮件")} <span class="arrow" aria-hidden="true">→</span></a></div></div>${stats}</section>`;
  }

  function socialSection(item, marker) {
    const handle = /^https:\/\/(?:www\.)?instagram\.com\/([\w.]+)/i.exec(data.instagram)?.[1];
    const text = (icon, name, note) => `<span class="social-icon" aria-hidden="true">${socialIcons[icon]}</span>
      <strong>${name}</strong><small>${note}</small>`;
    // These open the same QR cards as the footer.
    const card = (target, icon, name, note) =>
      `<li><button type="button" aria-haspopup="dialog" data-social="${target}">${text(icon, name, note)}</button></li>`;
    return `<section id="join" ${marker}><div class="wrap block home-social">
      <h2>${tr(item.title)}</h2>
      <ul>
        <li><a href="${esc(data.instagram)}" target="_blank" rel="noopener noreferrer">${text("instagram", "Instagram", handle ? "@" + esc(handle) : t("Open profile", "打开主页"))}</a></li>
        ${card("wechat-open", "wechat", t("WeChat", "微信"), "UF_CSA")}
        ${card("wechat-official", "official", t("WeChat Official Account", "微信公众号"), t("Scan the QR code", "扫码关注"))}
        ${card("rednotes-open", "rednote", t("RedNote", "小红书"), "UFCSA2026")}
      </ul></div></section>`;
  }

  function involveSection(block, marker) {
    const cards = [
      ["book", t("New to UF?", "刚到佛大？"), t("Follow the checklist for your first week on campus.", "跟着清单，安排好开学第一周。"),
        t("Open the guide", "打开指南"), "/first-week?lang=" + lang],
      ["people", t("Find a mentor", "寻找导师"), t("Ask another student about classes and life in Gainesville.", "和学长学姐聊聊选课和在盖城的生活。"),
        t("See the program", "了解项目"), pageUrl(lang, { slug: "resources" }) + "#mentor-mentee"],
      ["checkin", t("Volunteer with us", "成为志愿者"), t("Perform, work backstage or help plan an event.", "上台表演、参与幕后，或一起策划活动。"),
        t("Email us", "发送邮件"), `mailto:${esc(data.email)}?subject=${encodeURIComponent(t("Volunteering with UFCSA", "UFCSA 志愿者"))}`],
      ["forum", t("Ask the community", "问问大家"), t("Post a question or share a resource in the Student Hub forum.", "在学生中心的论坛提问，或分享实用资源。"),
        t("Visit the forum", "前往论坛"), pageUrl(lang, { slug: "forum" })],
    ];
    return `<section id="involve" ${marker}><div class="wrap block home-involve">
      <h2>${tr(block.title || homeSections.involve)}</h2>
      <div class="involve-cards">${cards.map(([icon, title, body, action, href]) => `<a href="${href}">
        ${studentIcon(icon)}<h3>${title}</h3><p>${body}</p><span>${action} <span aria-hidden="true">→</span></span></a>`).join("")}</div>
    </div></section>`;
  }

  function sponsorPage(item, marker, stats) {
    const ways = [
      ["visibility", t("Brand visibility", "品牌展示"), "M3 9h4l13-6v18L7 15H3z M7 9v6l2 6h4l-2-4"],
      ["community", t("Student outreach", "走近学生"), "M15 21v-2a6 6 0 0 0-12 0v2 M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 4a4 4 0 0 1 0 7 M17 14q5 1 5 7"],
      ["events", t("Event support", "活动支持"), "M3 5h18v16H3z M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5"],
    ];
    const contact = `<button type="button" class="btn partner-contact" aria-haspopup="dialog" data-partner-form>${tr(sponsors.action)} <span aria-hidden="true">↗</span></button>`;
    return `<section id="partners" class="sponsor-page" ${marker}>
      <div class="sponsor-hero${item.image ? "" : " sponsor-portrait"}">
        ${photo(item.image ? item : { image: "/partner-cover.jpg" }, true)}
        <div class="wrap"><div class="sponsor-kicker">UFCSA · ${tr(page.title)}</div>
        <h1>${tr(item.title)}</h1><p>${tr(item.body)}</p>${contact}</div>
      </div>
      ${stats}
      ${sponsorSection("")}
      <div class="sponsor-ways"><div class="wrap">
        <h2>${t("Ways to partner with UFCSA", "如何与我们合作")}</h2>
        <div class="sponsor-options">${ways.map(([key, title, path]) => `<article>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg>
          <h3>${title}</h3><p>${tr(sponsors[key])}</p></article>`).join("")}</div>
        <div class="sponsor-invite"><p>${tr(sponsors.contact)}</p>
          <a class="btn" href="mailto:${esc(sponsors.email || data.email)}?subject=UFCSA%20Partnership">${t("Email us", "邮件联系")} ↗</a>
        </div>
      </div></div>
    </section>`;
  }

  function sponsorSection(marker) {
    // Annual Partners stay in place; More Partners scroll. A partner can be in both, or neither.
    function logos(tier) {
      return partners.map((item, i) => {
        if (!item[tier]) return "";
        // Without a logo (never added, or its photo was deleted) the name fills the box.
        const logo = photo(item) || `<span class="partner-wordmark">${tr(item.title)}</span>`;
        const name = tier === "annual" ? `<span class="partner-name">${tr(item.title)}</span>` : "";
        const dark = partnerBackground(item) === "black" ? " is-dark" : "";
        return `<button type="button" class="partner-box${dark}" data-tier="${tier}" data-partner="${i}" aria-haspopup="dialog" aria-label="${tr(item.title)}"><span class="partner-logo">${logo}</span>${name}</button>`;
      }).join("");
    }
    const annual = logos("annual");
    const more = logos("more");
    if (page && !annual && !more) return "";
    return `<section class="partner-showcase wrap" ${marker}>
      ${!page || annual ? `
      <h2>${tr(annualTitle(sponsors))}</h2>
      ${annual ? `<div class="platinum-logos annual-logos">${annual}</div>` : `<p>${t("Become an annual partner of UFCSA’s student programs.", "成为年度合作伙伴，支持佛大学生会的学生活动。")}</p>`}
      ` : ""}
      ${!page || more ? `
      <h2>${tr(sponsors.moreTitle)}</h2>
      ${more ? `<div class="partner-window"><div class="partner-track"><div class="partner-logos">${more}</div></div></div>`
        : `<p>${t("We welcome partnerships with local businesses and campus organizations.", "欢迎本地商家和校园组织与我们合作。")}</p>`}
      ` : ""}
    </section>`;
  }

  // The More Partners row scrolls right to left by itself, and can be dragged with the
  // mouse, swiped on touch screens or scrolled sideways on a trackpad. Both runs of
  // logos are the same, so the position wraps without a jump.
  function driveTrack(section, view, track, repeat, seconds) {
    if (!view || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    track.classList.add("is-driven");
    let offset = 0, last = 0, hover = false, holdUntil = 0, drag = null, moved = false;
    const span = () => repeat.offsetLeft || track.scrollWidth / 2;
    const wrap = () => {
      const width = span();
      if (width > 0) offset = ((offset % width) - width) % width;
    };
    const paint = () => { track.style.transform = `translate3d(${offset}px, 0, 0)`; };
    const stopped = () => hover || drag || performance.now() < holdUntil || view.matches(":focus-within") ||
      section.querySelector("dialog[open]") || track.matches(":has(:focus-visible)");
    function frame(time) {
      if (!view.isConnected) return;
      const step = last ? Math.min(time - last, 100) : 0;
      last = time;
      if (!stopped()) {
        offset -= (span() / seconds) * (step / 1000);
        wrap();
        paint();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    view.addEventListener("pointerenter", (event) => { if (event.pointerType === "mouse") hover = true; });
    view.addEventListener("pointerleave", (event) => { if (event.pointerType === "mouse") hover = false; });
    view.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      drag = { id: event.pointerId, x: event.clientX, from: offset };
      moved = false;
    });
    view.addEventListener("pointermove", (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const distance = event.clientX - drag.x;
      if (!moved && Math.abs(distance) < 6) return;
      if (!moved) {
        moved = true;
        view.setPointerCapture(event.pointerId);
        view.classList.add("is-dragging");
      }
      offset = drag.from + distance;
      wrap();
      paint();
    });
    const release = (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      drag = null;
      view.classList.remove("is-dragging");
      // On touch screens there is no hover, so wait a moment before moving again.
      if (moved) holdUntil = performance.now() + (event.pointerType === "mouse" ? 0 : 2000);
    };
    view.addEventListener("pointerup", release);
    view.addEventListener("pointercancel", release);
    // A drag that ends over a logo doesn't open its pop-up.
    view.addEventListener("click", (event) => {
      if (!moved) return;
      moved = false;
      event.preventDefault();
      event.stopPropagation();
    }, true);
    view.addEventListener("dragstart", (event) => event.preventDefault());
    // Sideways trackpad swipes (or Shift + wheel) move the row; up and down still scroll the page.
    view.addEventListener("wheel", (event) => {
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.shiftKey ? event.deltaY : 0;
      if (!sideways) return;
      event.preventDefault();
      offset -= sideways;
      wrap();
      paint();
      holdUntil = performance.now() + 1200;
    }, { passive: false });
  }

  function bindPartners(section) {
    const track = section.querySelector(".partner-track");
    if (track) {
      const group = track.firstElementChild;
      // Two equal runs loop seamlessly even when only one logo has been added.
      const originals = [...group.children];
      const duplicate = button => {
        const copy = button.cloneNode(true);
        copy.tabIndex = -1;
        copy.setAttribute("aria-hidden", "true");
        copy.classList.add("logo-copy");
        return copy;
      };
      while (group.children.length < 6) group.append(...originals.map(duplicate));
      const repeat = group.cloneNode(false);
      repeat.append(...[...group.children].map(duplicate));
      track.append(repeat);
      track.style.animationDuration = group.children.length * 4 + "s";
      driveTrack(section, section.querySelector(".partner-window"), track, repeat, group.children.length * 4);
    }
    section.addEventListener("click", event => {
      const button = event.target.closest("button[data-partner]");
      if (!button) return;
      const item = partners[button.dataset.partner];
      const dialog = document.createElement("dialog");
      dialog.className = "partner-dialog partner-profile";
      dialog.setAttribute("aria-labelledby", "partner-name");
      const links = [
        validHttps(item.link) && `<a class="btn" href="${esc(item.link)}" target="_blank" rel="noopener noreferrer">${t("Visit website", "访问网站")} <span aria-hidden="true">↗</span></a>`,
        validHttps(item.social) && `<a class="btn btn-quiet" href="${esc(item.social)}" target="_blank" rel="noopener noreferrer">${tr(socialName(item.social))} <span aria-hidden="true">↗</span></a>`,
      ].filter(Boolean).join("");
      const contact = (item.contact || "").trim(), address = (item.address || "").trim();
      const contactHref = contactLink(contact);
      const details = [
        contact && `<div><dt>${t("Contact", "联系方式")}</dt><dd>${contactHref ? `<a href="${esc(contactHref)}">${esc(contact)}</a>` : esc(contact)}</dd></div>`,
        address && `<div><dt>${t("Address", "地址")}</dt><dd><a href="${esc(mapLink(address))}" target="_blank" rel="noopener noreferrer">${esc(address)}</a></dd></div>`,
      ].filter(Boolean).join("");
      const tiers = [item.annual && tr(annualTitle(sponsors)), item.more && tr(sponsors.moreTitle)].filter(Boolean);
      // The description is usually several paragraphs: one per line or blank-line break.
      const paragraphs = String(item.body?.[+zh] || item.body?.[+!zh] || "").split(/\n+/).map((line) => line.trim()).filter(Boolean);
      const dark = partnerBackground(item) === "black" ? " is-dark" : "";
      dialog.innerHTML = `<button type="button" class="partner-close" aria-label="${t("Close", "关闭")}">×</button>
        <div class="partner-profile-grid">
          <aside class="partner-profile-side">
            <div class="partner-dialog-logo${dark}">${photo(item) || `<span class="partner-wordmark">${tr(item.title)}</span>`}</div>
            ${links ? `<div class="partner-dialog-links">${links}</div>` : ""}
            ${details ? `<dl class="partner-dialog-details">${details}</dl>` : ""}
          </aside>
          <article class="partner-profile-main">
            ${tiers.length ? `<p class="partner-dialog-tier">${tiers.join(" · ")}</p>` : ""}
            <h2 id="partner-name">${tr(item.title)}</h2>
            <div class="partner-profile-text" tabindex="0">${paragraphs.map((line) => `<p>${esc(line)}</p>`).join("") ||
              `<p class="partner-profile-empty">${t("More about this partner is coming soon.", "更多介绍即将更新。")}</p>`}</div>
          </article>
        </div>`;
      dialog.querySelector(".partner-close").onclick = () => dialog.close();
      dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
      dialog.onclose = () => dialog.remove();
      section.append(dialog);
      dialog.showModal();
    });
  }

  function directory(block, marker) {
    const entry = ([id, item]) => `<details id="${esc(id)}"><summary>${tr(item.title)}</summary>${photo(item)}<p>${tr(item.body)}</p>
      <a href="${validHttps(item.link) ? esc(item.link) : "mailto:" + esc(data.email) + "?subject=" + encodeURIComponent(item.title[+zh])}">${validHttps(item.link) ? t("Visit website", "访问网站") : t("Email us", "联系我们")} →</a></details>`;
    const entries = `<div class="resource-groups">${groupedResources(data.directory).map((group) => {
      const featured = group.entries.find(([id]) => id === group.featured);
      const [target, item] = featured || group.entries[0];
      const href = validHttps(item.link) ? esc(item.link) : "#" + esc(target);
      return `<section class="resource-group" aria-labelledby="resource-group-${group.id}">
        <h3 id="resource-group-${group.id}">${tr(group.title)}</h3><p>${tr(group.description)}</p>
        <a class="resource-action" href="${href}">${featured ? tr(group.action) : tr(item.title)} <span aria-hidden="true">→</span></a>
        <div class="entries">${group.entries.map(entry).join("")}</div>
      </section>`;
    }).join("")}</div>`;
    const heading = t("Find what you need", "查找所需资源");
    return `<section class="wrap directory" id="programs" ${marker}>
      <div class="row"><h2>${block.title ? tr(block.title) : heading}</h2>
      <input type="search" id="search" aria-label="${t("Search directory", "搜索目录")}" placeholder="${t("Search programs and resources", "搜索项目和资源")}"></div>
      <p ${Object.keys(data.directory).length ? "hidden" : ""} id="empty">${t("No matching entries", "暂无匹配结果")}</p>
      ${entries}</section>`;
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
        content = heading + imageCards(block.id, block.items.filter(namedEvent));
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
    const link = validHttps(event.link) ? event.link : csaEventsUrl;
    dialog.innerHTML = `<button aria-label="${t("Close", "关闭")}">×</button>${photo(event)}<article><small>${tr(event.date)}</small><h2>${tr(event.title)}</h2><p>${tr(event.body)}</p><a class="btn" href="${esc(link)}">${t("Event information", "活动信息")} <span class="arrow" aria-hidden="true">→</span></a></article>`;
    dialog.querySelector("button").onclick = () => dialog.close();
    if (!dialog.open) dialog.showModal();
  }

  // The Chinese name always reads 佛罗里达大学 / 中国学生会, one part per line.
  function heroTitle(title) {
    const school = "佛罗里达大学";
    if (!zh || !title.startsWith(school) || title.length === school.length) return title;
    return `<span class="hero-line">${school}</span><span class="hero-line">${title.slice(school.length)}</span>`;
  }

  function hero(slide) {
    const item = slides[slide];
    const explore = visible.has("events") ? `<a class="btn" href="${pageUrl(lang, { slug: "events" })}">${t("Explore Events", "浏览活动")} →</a>` : "";
    const about = visible.has("about") ? `<a class="btn outline" href="${pageUrl(lang, { slug: "about" })}">${t("About Us", "关于我们")}</a>` : "";
    const checkIn = `<button type="button" class="btn outline" data-check-in-preview>${t("New Student Check-In", "新生报到")}</button>`;
    const lead = slide ? `<div class="label">${tr(item.date)}</div>`
      : `<a class="guide-shortcut" href="/first-week?lang=${lang}">${studentIcon("book")}${t("New Student Guide", "新生第一周指南")} <span aria-hidden="true">→</span></a>`;
    return `${photo(item, true) || photo(data.hero, true)}<div class="wrap intro">${lead}
      <h1>${heroTitle(tr(item.title))}</h1><p>${tr(item.body)}</p><div class="actions">${slide ? `<button class="btn" id="more">${t("View details", "查看详情")} →</button>` : explore + about + checkIn}</div></div>
      ${slides.length > 1 ? `<div class="wrap controls">${slides.map((_, i) => `<button aria-label="${t("Slide", "幻灯片")} ${i + 1}" class="${i === slide ? "on" : ""}"></button>`).join("")}<button aria-label="${t("Previous", "上一张")}">←</button><button aria-label="${t("Next", "下一张")}">→</button></div>` : ""}`;
  }

  function bindHero(slide) {
    const root = $('#top[data-builder-section="hero"]');
    if (!root) return;
    if (slide) $("#more").onclick = () => detail(slides[slide]);
    const checkInButton = root.querySelector("[data-check-in-preview]");
    if (checkInButton) checkInButton.onclick = async () => {
      const { showNewStudentPreview } = await import("./new-student-preview.js");
      if (!document.querySelector(".check-in-preview")) showNewStudentPreview(lang);
    };
    root.querySelectorAll(".controls button").forEach((button, i) => {
      button.onclick = () => {
        const next = i < slides.length ? i : (slide + (i === slides.length ? -1 : 1) + slides.length) % slides.length;
        if (next === slide) return;
        root.innerHTML = hero(next);
        bindHero(next);
        root.querySelectorAll(".controls button")[i]?.focus({ preventScroll: true });
      };
    });
  }
}

function filterDirectory() {
  const query = $("#search").value.trim().toLowerCase();
  for (const item of document.querySelectorAll(".entries details")) {
    const groupName = item.closest(".resource-group")?.querySelector("h3").textContent || "";
    item.hidden = !`${groupName} ${item.textContent}`.toLowerCase().includes(query);
  }
  for (const group of document.querySelectorAll(".resource-group")) {
    group.hidden = !group.querySelector(".entries details:not([hidden])");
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

let statsObserver;
function animateStats(main) {
  const stats = main.querySelector(".partner-stats");
  if (!stats || !window.IntersectionObserver || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const counters = [...stats.querySelectorAll("[data-count]")];
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    const start = performance.now();
    function tick(now) {
      if (!stats.isConnected) return;
      const progress = Math.min(1, Math.max(0, (now - start) / 1400));
      for (const counter of counters) {
        counter.textContent = Math.round(Number(counter.dataset.count) * (1 - (1 - progress) ** 3));
      }
      if (progress < 1) requestAnimationFrame(tick);
    }
    tick(start);
  });
  observer.observe(stats);
  statsObserver = observer;
}
