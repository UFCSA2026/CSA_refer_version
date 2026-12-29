import { annualTitle, contactLink, homeBlocks, homeSections, mapLink, partnerBackground, sponsorDefaults, partnerList, partnerStats, newSponsors, layoutFor, menuPages, pageUrl, sharedSection, rednoteUrl, socialName, withoutGatorConnect } from "./layout.js";
import { aboutHtml, bindAbout } from "./organization-page.js";
import { groupedResources } from "./resource-groups.js";
import { hubHtml } from "./hub-page.js";
import { openPartnerForm } from "./partner-form.js";
import { cardIcon, studentIcon } from "./student-resources.js";
import { cardsOf, resolveLink, textOf } from "./site-content.js";
import { shuffleSignature, signatureHtml } from "./signature-events.js";
import { searchSettings, siteName } from "./search-settings.js";
import { namedEvent } from "./event-calendar.js";
import { bindCalendar, calendarHtml, openViewer } from "./calendar-view.js";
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
  // Buttons that open something here. In the editor a click selects the button instead.
  if (!options.preview) for (const root of document.querySelectorAll("header, main, footer")) root.onclick = (event) => {
    const button = event.target.closest?.("button[data-open]");
    if (button) openAction(button);
  };

  async function openAction(button) {
    const pair = (value) => esc(value?.[+(lang === "zh")]);
    const card = cardsOf(data, "popups")[["wechat", "wechat-official", "rednote"].indexOf(button.dataset.open)];
    const image = card?.image ? `<img src="${esc(card.image)}" alt="${pair(card.alt)}">` : "";
    // The account name after a colon stands out and is easy to copy.
    const words = card && pair(card.body).replace(/([:：]\s*)(\S+)$/, "$1<strong>$2</strong>");
    switch (button.dataset.open) {
      case "check-in": {
        const { showNewStudentPreview } = await import("./new-student-preview.js");
        if (!document.querySelector(".check-in-preview")) showNewStudentPreview(lang);
        break;
      }
      case "partner-form": openPartner(button, data, lang); break;
      case "wechat": openSocialCard(pair(card.title), `<figure>${image}<figcaption>${words}</figcaption></figure>`); break;
      case "wechat-official": openSocialCard(pair(card.title), `${words ? `<p>${words}</p>` : ""}${image}`); break;
      case "rednote": {
        // Enlarging shows the code's place on the original card.
        const original = card.image === "/ufcsa-rednotes.jpg";
        openSocialCard(pair(card.title), `<figure class="rednotes-card">
            <div class="rednotes-image">${image}</div><figcaption>${words}</figcaption>
          </figure>
          <div class="rednotes-actions">
            ${original ? `<button type="button" class="rednotes-zoom">${t("Enlarge QR code", "放大二维码")}</button>` : ""}
            <a href="${esc(rednoteUrl(data))}" target="_blank" rel="noopener noreferrer">
              ${t("Open profile", "打开主页")} <span class="arrow" aria-hidden="true">→</span>
            </a>
          </div>`);
      }
    }
  }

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

const openPartner = (button, data, lang) => openPartnerForm(button, { lang, title: data.partners.title[+(lang === "zh")],
  body: data.partners.body[+(lang === "zh")], email: data.sponsors?.email || data.email, data });

export function siteMarkup(data, { lang, page, missing, admin, images = {}, selected, post, posts, preview }) {
  data = withoutGatorConnect(data);
  const zh = lang === "zh";
  const t = (en, cn) => zh ? cn : en;
  const tr = (pair) => esc(pair?.[+zh]);
  const home = pageUrl(lang);
  const words = (key) => tr(textOf(data, key));
  const cards = (key) => cardsOf(data, key);
  // What the editor opens when this is clicked in the preview.
  const item = (list, i) => `data-builder-item="${esc(list)}-${i}"`;
  // A link, a button that opens a pop-up, or plain content when there is nowhere to go.
  function linkTag(link, subject, attrs, inner, plain = "div") {
    const to = resolveLink(link, { lang, data, subject: subject?.[+zh] });
    if (!to) return `<${plain} ${attrs}>${inner}</${plain}>`;
    if (to.open) return `<button type="button" ${attrs} aria-haspopup="dialog" data-open="${to.open}">${inner}</button>`;
    return `<a ${attrs} href="${esc(to.href)}"${to.external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${inner}</a>`;
  }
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
  const footer = `<div class="wrap footer-grid" id="contact" data-builder-section="footer">
    <a data-builder-item="footer-texts" class="footer-brand" href="${home}">
      <img src="/csa.svg" width="54" height="54" alt="">
      <span><strong>UFCSA</strong>${words("footerName")}<br>${words("footerSchool")}</span>
    </a>
    <section><h2 data-builder-item="footer-texts">${words("footerExplore")}</h2><div class="footer-links">${menu.map((entry) =>
      `<a href="${pageUrl(lang, entry)}">${tr(entry.title)}</a>`).join("")}</div></section>
    <section><h2 data-builder-item="footer-texts">${words("footerConnect")}</h2>
      <a href="mailto:${esc(data.email)}">${esc(data.email)}</a>
      ${cards("social").map((account, i) => {
        const to = resolveLink(account.link, { lang, data });
        const arrow = to?.external ? ' <span class="arrow" aria-hidden="true">→</span>' : "";
        const label = to?.external ? ` aria-label="${esc(t(`UFCSA on ${account.title[0]} (opens in a new tab)`, `UFCSA 的 ${account.title[1]}（在新标签页打开）`))}"` : "";
        return linkTag(account.link, account.title, `class="${to?.open ? "social-link" : "footer-instagram"}" ${item("social", i)}${label}`, `${cardIcon(account.icon)} ${tr(account.title)}${arrow}`);
      }).join("")}
    </section>
    <div class="footer-base"><span data-builder-item="footer-texts">© ${new Date().getFullYear()} UFCSA · ${words("footerPlace")}</span>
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
  // A photo chosen under Page settings goes behind the page's title.
  const banner = page?.banner ? photo(page.banner, true) : "";
  if (page) heading = `<div class="page-heading${banner && " has-photo"}" data-builder-page>${banner}<div class="wrap"><h1>${tr(page.title)}</h1></div></div>`;
  if (["sponsor", "about"].includes(page?.slug) && builtIn && !builtIn.hidden) heading = "";
  // On the Events page, Signature Events stand below the calendar, above Dream Events.
  const inCalendar = page?.calendar && builtIn && !builtIn.hidden ? builtinBlock(builtIn) : "";
  const events = page?.calendar ? calendarHtml(page.calendar, lang, images, undefined, false, inCalendar) : "";
  // The Events page opens with its pictures. Its name stays for screen readers and search engines.
  if (events) heading = `<h1 class="only-read">${tr(page.title)}</h1>${events}`;
  if (page?.slug === "resources") {
    const guide = cards("resourceBanner")[0];
    // Phones show the short name, so what screen readers say includes it.
    const label = ({ title, action }) => {
      const [name, short] = [tr(title), tr(action)];
      return name.toLowerCase().includes(short.toLowerCase()) ? name : `${name} (${short})`;
    };
    heading = `<section class="wrap first-week-entry" data-builder-section="campus">
    <div class="campus-banner${banner && " has-photo"}" ${item("resourceBanner", 0)}>${banner}
      <div data-builder-page><h1>${tr(page.title)}</h1></div>
      <h2>${tr(guide.title)}</h2>
      ${tr(guide.body) ? `<p>${tr(guide.body)}</p>` : ""}
      ${tr(guide.action) && guide.link ? linkTag(guide.link, guide.title, "", `${studentIcon("book")}${tr(guide.action)} <span aria-hidden="true">→</span>`) : ""}
    </div>
    ${cards("campusLinks").length ? `<div class="campus-links">${cards("campusLinks").map((place, i) => linkTag(place.link, place.title,
      `${item("campusLinks", i)} aria-label="${label(place)}"`, `${cardIcon(place.icon)}<span>${tr(place.title)}</span><span>${tr(place.action) || tr(place.title)}</span>`)).join("")}</div>` : ""}
  </section>`;
  }
  if (page?.slug === "contact") heading += `<section class="wrap contact-links" data-builder-section="footer">
    <a href="mailto:${esc(data.email)}">${esc(data.email)} ↗</a>
    <a href="${esc(data.instagram)}">Instagram ↗</a>
    <a href="${esc(rednoteUrl(data))}">${t("RedNote", "小红书")} ↗</a></section>`;
  if (page?.slug === "forum") heading = hubHtml(lang, tr(page.title), banner, data);
  const slides = [data.hero, ...(visible.has("events") ? signature.slice(0, 2) : [])];
  // Older saved layouts use the directory slot on Home and Resources.
  // Keep the two sections' visibility and data independent.
  const main = heading + blocks.filter(block => {
    if (!block || events && inCalendar && block === builtIn) return false;
    if (!page && block.id === "directory") return !sponsors.hidden;
    return !block.hidden || (!page && block.id === "events");
  }).map((block) => block.type === "builtin" ? builtinBlock(block) : contentBlock(block)).join("");

  return { header, footer, main, bind };

  function bind(main) {
    bindCalendar(main, calendar, lang, images);
    mountPostFeed(main, lang);
    animateStats(main);
    const about = main.querySelector(".about");
    if (about) bindAbout(about, data, { lang, tr, esc, photo, images });
    const showcase = main.querySelector(".sponsor-page, .partner-showcase");
    if (showcase) bindPartners(showcase);
    main.querySelectorAll("button[data-event]").forEach((button) => {
      button.onclick = () => detail(eventLists.get(button.dataset.collection)[Number(button.dataset.event)]);
    });
    // The calendar redraws around this section, so its clicks are heard from the page.
    const showPicture = shuffleSignature(main);
    // Pop-up buttons such as the QR codes are heard there too (showSite).
    const openPopup = preview ? null : main.onclick;
    main.onclick = (event) => {
      openPopup?.(event);
      const dot = event.target.closest("[data-sig-dot]");
      if (dot) return showPicture(dot);
      const button = event.target.closest("[data-signature]");
      if (!button) return;
      const chosen = cards("signature")[button.dataset.signature], name = chosen.title[+zh];
      openViewer(main, signaturePictures(chosen).map((picture) => ({ src: images[picture.image] || picture.image, alt: picture.alt?.[+zh] || name, caption: picture.alt?.[+zh] ? `${name} · ${picture.alt[+zh]}` : name })),
        Number(button.dataset.picture), name, lang);
    };
    for (const link of main.querySelectorAll('.resource-action[href^="#"]')) {
      link.onclick = () => { document.getElementById(link.hash.slice(1)).open = true; };
    }
    for (const inquiry of main.querySelectorAll("[data-partner-form]")) inquiry.onclick = () => openPartner(inquiry, data, lang);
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

  // `list` holds every event, shown or not, so the editor opens the right one.
  function imageCards(collection, items, list) {
    eventLists.set(collection, items);
    return `<div class="cards">${items.map((event, i) => `<button data-collection="${esc(collection)}" data-event="${i}" ${item("events", list.indexOf(event))}>${photo(event)}<small>${tr(event.date)}</small><strong>${tr(event.title)} <span class="arrow" aria-hidden="true">→</span></strong></button>`).join("") || words("signatureEmpty")}</div>`;
  }

  function signaturePictures(event) {
    return [event, ...event.photos || []].filter((picture) => picture.image && photo(picture));
  }

  function builtinBlock(block) {
    const id = block.id;
    const marker = `data-builder-section="${id}"`;
    if (id === "hero") return `<section id="top" ${marker}>${hero(0)}</section>`;
    if (!page && id === "events") {
      const feed = postFeedHtml(lang, posts, textOf(data, "postsTitle")[+zh]);
      return calendarHtml(calendar, lang, images, undefined, true, feed) || feed;
    }
    if (id === "about") return aboutHtml(data, { lang, marker, heading: tr(page?.title), tr, esc, photo, images,
      contact: visible.has("join") ? pageUrl(lang, { slug: "contact" }) : "mailto:" + esc(data.email) });
    if (id === "events") return `<section class="wrap block" id="events" ${marker}>
      <div class="label" data-builder-item="events-texts">${words("signatureLabel")}</div>
      <div class="row"><h2>${block.title ? tr(block.title) : t("Signature Events", "特色活动")}</h2><a href="${page ? esc(data.instagram) : pageUrl(lang, { slug: "events" })}"${page ? ' target="_blank" rel="noopener noreferrer"' : ""} data-builder-item="events-texts">${words("signatureLink")} <span class="arrow" aria-hidden="true">→</span></a></div>${cards("signature").length
        ? signatureHtml(cards("signature"), { tr, esc, photo, item, pictures: signaturePictures, t }) : `<p>${words("signatureEmpty")}</p>`}</section>`;
    if (id === "directory") return page ? directory(block, marker) : sponsorSection(marker);
    if (id === "involve") return involveSection(block, marker);
    if (!page && id === "join") return socialSection(data.join, marker);
    const content = data[id];
    const link = "mailto:" + esc(data.email) + "?subject=" + encodeURIComponent(content.title[+zh]);
    const stats = id === "partners" ? `<dl class="wrap partner-stats">${partnerStats.map(({ value, text }, i) => {
      const count = block.counts?.[i] ?? value;
      return `<div><dt data-builder-item="partners-texts">${words(text)}</dt><dd><span data-count="${count}">${count}</span>${words(text + "Unit")}+</dd></div>`;
    }).join("")}</dl>` : "";
    if (id === "partners" && page?.slug === "sponsor") return sponsorPage(content, marker, stats);
    // On Home the title and introduction are in the pop-up.
    if (id === "partners") return `<section id="partners" class="home-partners" aria-label="${tr(content.title)}" ${marker}>${stats}
      <button type="button" class="btn" aria-haspopup="dialog" data-partner-form data-builder-item="form">${tr(content.title)} <span aria-hidden="true">→</span></button></section>`;
    return `<section id="${id}" ${marker}><div class="wrap block split">${photo(content)}<div><h2>${tr(content.title)}</h2><p>${tr(content.body)}</p>
      <a class="btn" href="${link}">${words("contactEmail")} <span class="arrow" aria-hidden="true">→</span></a></div></div>${stats}</section>`;
  }

  function socialSection(section, marker) {
    return `<section id="join" ${marker}><div class="wrap block home-social">
      <h2>${tr(section.title)}</h2>
      <ul data-boxes="${cards("social").length}">${cards("social").map((account, i) => `<li>${linkTag(account.link, account.title, item("social", i),
        `<span class="social-icon" aria-hidden="true">${cardIcon(account.icon)}</span>
      <strong>${tr(account.title)}</strong>${tr(account.body) ? `<small>${tr(account.body)}</small>` : ""}`)}</li>`).join("")}</ul></div></section>`;
  }

  function involveSection(block, marker) {
    return `<section id="involve" ${marker}><div class="wrap block home-involve">
      <h2>${tr(block.title || homeSections.involve)}</h2>
      <div class="involve-cards" data-boxes="${cards("involve").length}">${cards("involve").map((box, i) => linkTag(box.link, box.title, `class="involve-card" ${item("involve", i)}`,
        `${cardIcon(box.icon)}<h3>${tr(box.title)}</h3>${tr(box.body) ? `<p>${tr(box.body)}</p>` : ""}${tr(box.action) && box.link ? `<span>${tr(box.action)} <span aria-hidden="true">→</span></span>` : ""}`)).join("")}</div>
    </div></section>`;
  }

  function sponsorPage(cover, marker, stats) {
    const contact = `<button type="button" class="btn partner-contact" aria-haspopup="dialog" data-partner-form>${tr(sponsors.action)} <span aria-hidden="true">↗</span></button>`;
    return `<section id="partners" class="sponsor-page" ${marker}>
      <div class="sponsor-hero${cover.image ? "" : " sponsor-portrait"}">
        ${photo(cover.image ? cover : { image: "/partner-cover.jpg" }, true)}
        <div class="wrap"><div class="sponsor-kicker">${words("sponsorLabel")} · ${tr(page.title)}</div>
        <h1>${tr(cover.title)}</h1><p>${tr(cover.body)}</p>${contact}</div>
      </div>
      ${stats}
      ${sponsorSection("")}
      <div class="sponsor-ways"><div class="wrap">
        <h2 data-builder-item="sponsor-texts">${words("sponsorWaysTitle")}</h2>
        <div class="sponsor-options">${cards("sponsorWays").map((way, i) => `<article ${item("sponsorWays", i)}>
          ${cardIcon(way.icon)}
          <h3>${tr(way.title)}</h3>${tr(way.body) ? `<p>${tr(way.body)}</p>` : ""}</article>`).join("")}</div>
        <div class="sponsor-invite"><p>${tr(sponsors.contact)}</p>
          <a class="btn" href="mailto:${esc(sponsors.email || data.email)}?subject=UFCSA%20Partnership">${words("sponsorEmail")} ↗</a>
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
      ${annual ? `<div class="platinum-logos annual-logos">${annual}</div>` : `<p>${words("annualEmpty")}</p>`}
      ` : ""}
      ${!page || more ? `
      <h2>${tr(sponsors.moreTitle)}</h2>
      ${more ? `<div class="partner-window"><div class="partner-track"><div class="partner-logos">${more}</div></div></div>`
        : `<p>${words("moreEmpty")}</p>`}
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
    const order = Object.keys(data.directory);
    // Entries without a link of their own send an email.
    const entry = ([id, resource]) => `<details id="${esc(id)}" ${item("directory", order.indexOf(id))}><summary>${tr(resource.title)}</summary>${photo(resource)}<p>${tr(resource.body)}</p>
      ${linkTag(resource.link || "email", resource.title, "", `${words(resource.link && resource.link !== "email" ? "directoryVisit" : "directoryAsk")} →`)}</details>`;
    const entries = `<div class="resource-groups">${groupedResources(data.directory, cards("resourceGroups")).map((group) => {
      const featured = group.entries.find(([id]) => id === group.featured);
      const [target, first] = featured || group.entries[0];
      const inner = `${featured ? tr(group.action) || tr(first.title) : tr(first.title)} <span aria-hidden="true">→</span>`;
      return `<section class="resource-group" aria-labelledby="resource-group-${group.id}" ${item("resourceGroups", group.index)}>
        <h3 id="resource-group-${group.id}">${tr(group.title)}</h3><p>${tr(group.description)}</p>
        ${first.link ? linkTag(first.link, first.title, 'class="resource-action"', inner) : `<a class="resource-action" href="#${esc(target)}">${inner}</a>`}
        <div class="entries">${group.entries.map(entry).join("")}</div>
      </section>`;
    }).join("")}</div>`;
    const heading = t("Find what you need", "查找所需资源");
    return `<section class="wrap directory" id="programs" ${marker}>
      <div class="row"><h2>${block.title ? tr(block.title) : heading}</h2>
      <input type="search" id="search" aria-label="${t("Search directory", "搜索目录")}" placeholder="${words("directorySearch")}"></div>
      <p ${Object.keys(data.directory).length ? "hidden" : ""} id="empty">${words("directoryEmpty")}</p>
      ${entries}</section>`;
  }

  function contentBlock(block) {
    const body = tr(block.body) ? `<p>${tr(block.body)}</p>` : "";
    const heading = `<h2>${tr(block.title)}</h2>${body}`;
    let content;
    switch (block.type) {
      case "story": {
        const link = resolveLink(block.link, { lang, data }) ? linkTag(block.link, block.title, 'class="btn"', `${tr(block.linkLabel) || t("Learn more", "了解更多")} →`) : "";
        const image = photo(block);
        content = image ? `<div class="split">${image}<div>${heading}${link}</div></div>` : `${heading}${link}`;
        break;
      }
      case "events":
        content = heading + imageCards(block.id, block.items.filter(namedEvent), block.items);
        break;
      case "gallery":
        content = `${heading}<div class="content-gallery">${block.items.map((picture, i) => picture.image ?
          `<figure ${item("gallery", i)}>${photo(picture)}${tr(picture.caption) ? `<figcaption>${tr(picture.caption)}</figcaption>` : ""}</figure>` : "").join("")}</div>`;
        break;
      case "resources":
        content = `${heading}<div class="content-resources">${block.items.map((resource, i) => {
          const text = `<strong>${tr(resource.title)}</strong>${tr(resource.body) ? `<span>${tr(resource.body)}</span>` : ""}`;
          const arrow = resolveLink(resource.link, { lang, data }) ? '<b aria-hidden="true">↗</b>' : "";
          return linkTag(resource.link, resource.title, item("resources", i), text + arrow);
        }).join("")}</div>`;
        break;
    }
    return `<section id="${esc(block.id)}" class="wrap block content-block" data-builder-section="${esc(block.id)}">${content || ""}</section>`;
  }

  function detail(event) {
    const dialog = $("dialog");
    dialog.innerHTML = `<button aria-label="${t("Close", "关闭")}">×</button>${photo(event)}<article><small>${tr(event.date)}</small><h2>${tr(event.title)}</h2><p>${tr(event.body)}</p>${validHttps(event.link) ? `<a class="btn" href="${esc(event.link)}">${words("eventButton")} <span class="arrow" aria-hidden="true">→</span></a>` : ""}</article>`;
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
    const shown = slides[slide];
    const actions = cards("heroButtons").map((action, i) => linkTag(action.link, action.title,
      `class="btn${i ? " outline" : ""}" ${item("heroButtons", i)}`, tr(action.title) + (i ? "" : " →"), "span")).join("");
    const lead = slide ? `<div class="label">${tr(shown.date)}</div>`
      : cards("heroGuide").map((guide, i) => linkTag(guide.link, guide.title, `${item("heroGuide", i)} class="guide-shortcut"`,
        `${cardIcon(guide.icon)}${tr(guide.title)} <span aria-hidden="true">→</span>`)).join("");
    return `${photo(shown, true) || photo(data.hero, true)}<div class="wrap intro">${lead}
      <h1>${heroTitle(tr(shown.title))}</h1><p>${tr(shown.body)}</p><div class="actions">${slide ? `<button class="btn" id="more">${words("heroDetails")} →</button>` : actions}</div></div>
      ${slides.length > 1 ? `<div class="wrap controls">${slides.map((_, i) => `<button aria-label="${t("Slide", "幻灯片")} ${i + 1}" class="${i === slide ? "on" : ""}"></button>`).join("")}<button aria-label="${t("Previous", "上一张")}">←</button><button aria-label="${t("Next", "下一张")}">→</button></div>` : ""}`;
  }

  function bindHero(slide) {
    const root = $('#top[data-builder-section="hero"]');
    if (!root) return;
    if (slide) $("#more").onclick = () => detail(slides[slide]);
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
