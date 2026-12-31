import { api } from "./members.js";
import { optimizeImage } from "./photo-upload.js";
import { bindCoverCrop, zoomCoverCrop } from "./crop-gestures.js";
import { confirmDeletion, pickPhoto, resolvePhoto } from "./media-library.js";
import { aboutLimits, aboutPageFor, aboutParts, newAboutPage } from "./organization-page.js";
import { annualTitle, handbookLimit, partnerBackground, partnerList, partnerTypes, homeBlocks, sponsorDefaults, partnerStats, newSponsors, newPartner, partnerLimit, socialName, upgradeSponsors, blockId, bundledPhotos, homeSections, layoutFor, mediaId, mediaReferences, newItem, newSection, pageUrl, previewChannel, sectionTemplates, siteSizeLimit, sharedSection, rednoteUrl } from "./layout.js";
import { partnerProblem, problemAt, valid } from "./schema.js";
import { describeProblem } from "./schema-message.js";
import { canonicalPath, homeName, searchDescriptionLimit, searchSettings, searchTitleLimit } from "./search-settings.js";
import { resourceGroup, resourceGroups } from "./resource-groups.js";
import { addNewCards, cardDefaults, cardLists, cardsOf, linkActions, siteOnlyActions, siteTexts, textOf, validLink } from "./site-content.js";
import { signatureAnchor } from "./signature-events.js";
import { cardIcon, socialIconNames } from "./student-resources.js";
import { stalls } from "./hub-places.js";
import { eventStyles, styleFor, styleSeal } from "./event-styles.js";
import { calendarDefaults, dreamLimit, dreamList, eventPictures, eventRef, eventTerm, fillCrop, galleryCropStyle, pictureCrop, wholeCrop, galleryEvents, galleryLimit, eventTime, groupEvents, namedEvent, validDay, validTime, validInterval, schedule } from "./event-calendar.js";

const node = (tag, className = "", content) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.append(content);
  return element;
};

function button(label, action, className = "") {
  const element = node("button", className, label);
  element.type = "button";
  element.onclick = action;
  return element;
}

function move(items, from, to) {
  items.splice(to, 0, items.splice(from, 1)[0]);
}

const itemNames = { sponsor: "partner", events: "event", calendar: "event", dream: "dream event", gallery: "photo", resources: "resource", directory: "entry" };
const icons = { story: "¶", events: "◇", gallery: "▧", resources: "↗", builtin: "▤" };

export async function mountBuilder(root, { site, token, lang, signOut, access, eventsOnly = false, partnersOnly = false }) {
  // The dashboard's Events and Partners tabs show one editor, with no preview.
  const focused = eventsOnly || partnersOnly;
  const auth = { Authorization: "Bearer " + token };
  const storageKey = "ufcsa-editor-draft:" + token.slice(0, token.lastIndexOf("."));
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch {}
  let cloud;
  try {
    const res = await fetch("/api/draft", { headers: auth });
    if (res.ok) cloud = await res.json();
  } catch {}
  let revision = cloud?.revision ?? null;
  let syncing = Promise.resolve();
  const local = saved?.version === site.version && saved.data;
  const restored = local || (cloud?.version === site.version && cloud.data);
  let draft = structuredClone(restored || site.data);
  draft.layout = layoutFor(draft);
  let version = site.version;
  // Redraws the Upcoming and Gallery lists in the calendar panel after any change.
  let refreshCalendarLists = null;
  // Which partners the Partners list shows: all, annual, more or hidden.
  let partnerFilter = "all";
  // The box clicked in the preview, such as clubs-2: its fields open.
  let openItem, shownSlide = 0;
  // Boxes in the inspector that still have the wording they come with. A change saves them with the site.
  const originals = [];
  let pageId = eventsOnly ? draft.layout.pages.find(page => page.slug === "events").id : "";
  let selected = eventsOnly ? "calendar" : partnersOnly ? "partners" : "page";
  let dirty = Boolean(local);
  let dead = false;
  let publishing = false;
  let pendingUploads = 0;
  let eventEditorOpen = false;
  let frameRequest;
  let frameFocus = "top";
  let draftTimer;
  const images = {};
  const photoControls = new WeakMap();
  const photoNames = new Map();
  const studio = node("div", "builder");
  studio.dataset.pane = focused ? "inspector" : "preview";
  studio.classList.toggle("builder-events-only", focused);
  studio.classList.toggle("builder-partners-only", partnersOnly);
  studio.innerHTML = `
    <div class="builder-bar">
      <div class="builder-brand"><img src="/csa.svg" alt=""><div><strong>UFCSA</strong><span>Website editor</span></div></div>
      <div class="builder-actions">
        <span class="builder-status" role="status"></span>
        <button type="button" data-history>Backups · 备份</button>
        <a href="/admin/dashboard">Dashboard</a>
        <a class="builder-live" target="_blank" rel="noopener" href="/en">View live ↗</a>
        <button type="button" data-signout>Sign out</button>
        <button type="button" class="builder-primary" data-publish>Publish site</button>
      </div>
    </div>
    <div class="builder-panels" aria-label="Editor panels">
      <button type="button" data-panel="structure">Pages</button>
      <button type="button" data-panel="preview">Preview</button>
      <button type="button" data-panel="inspector">Edit</button>
    </div>
    <div class="builder-workspace">
      <aside class="builder-outline" aria-label="Pages and sections"></aside>
      <section class="builder-canvas" aria-label="Site preview">
        <div class="builder-preview-bar">
          <div class="builder-location"><strong>Preview</strong><span></span></div>
          <div class="builder-preview-controls">
            <div class="builder-toggle" role="group" aria-label="Preview language">
              <button type="button" data-lang="en">EN</button><button type="button" data-lang="zh" lang="zh-Hans">中文</button>
            </div>
            <div class="builder-toggle" role="group" aria-label="Preview device">
              <button type="button" data-device="desktop">Desktop</button><button type="button" data-device="mobile">Mobile</button>
            </div>
          </div>
        </div>
        <div class="builder-stage" data-device="desktop"><iframe title="Site preview"></iframe></div>
      </section>
      <aside class="builder-inspector" aria-label="Content settings"></aside>
    </div>
    <dialog class="builder-templates" aria-labelledby="builder-template-title">
      <div class="builder-dialog-head"><h2 id="builder-template-title">Add a section</h2><button type="button" aria-label="Close section templates">×</button></div>
      <div class="builder-template-list"></div>
    </dialog>`;
  root.replaceChildren(studio);

  const find = (selector) => studio.querySelector(selector);
  const outline = find(".builder-outline");
  const inspector = find(".builder-inspector");
  const frame = find("iframe");
  // Opening or typing in a banner slide's fields shows that slide in the preview.
  for (const type of ["focusin", "toggle"]) inspector.addEventListener(type, () => { if (heroSlide() !== shownSlide) queueFrame(); }, true);
  const stage = find(".builder-stage");
  const status = find(".builder-status");
  const publishButton = find("[data-publish]");
  const templates = find(".builder-templates");
  const page = () => draft.layout.pages.find((item) => item.id === pageId);
  const eventCalendar = () => draft.layout.pages.find(item => item.slug === "events").calendar;
  const blocks = () => page()?.sections || draft.layout.home;
  const shared = () => draft.layout.home.find((item) => item.id === sharedSection(page()?.slug));
  const aboutPart = (id) => shared()?.id === "about" && Object.hasOwn(aboutParts, id) ? id : "";
  // Parts of a page that aren't sections of their own, and the first-week guide, which is a page of its own.
  const onGuide = () => pageId === "guide";
  const extraPart = () => ({ resources: ["campus", ["Resource board", "资源黑板"]], forum: ["hub", ["Campus & places", "校园与地点"]] })[page()?.slug];
  const address = () => onGuide() ? "/first-week?lang=" + lang : pageUrl(lang, page());
  const block = () => selected === shared()?.id || aboutPart(selected) ? shared() : blocks().find((entry) => entry.id === selected);
  const liveImages = mediaReferences(site.data);
  const t = (en, zh) => lang === "zh" ? zh : en;
  const title = (pair) => pair?.[0] || pair?.[1] || "Untitled";

  if (focused) {
    const header = node("div", "builder-events-heading");
    header.append(node("h2", "", partnersOnly ? t("Partners", "合作伙伴") : t("Events", "活动")));
    find(".builder-bar").prepend(header);
    find("[data-history]").textContent = t("Backups", "备份");
    publishButton.textContent = t("Publish site", "发布网站");
  }

  setStatus(restored ? "Draft restored" : cloud ? "An older cloud draft is available in Backups." : saved ? "A newer version is live. Your older draft is still saved on this device." : "Live version");
  find("[data-signout]").onclick = signOut;
  if (!access.publish) {
    publishButton.disabled = true;
    publishButton.title = lang === "zh" ? "无发布权限" : "Publishing permission required";
  }
  publishButton.onclick = publish;
  const historyButton = find("[data-history]");
  historyButton.onclick = async () => {
    if (publishing || pendingUploads) return setStatus("Wait for uploads or publishing to finish.", true);
    const { historyDialog } = await import("./editor-history.js");
    await syncing;
    historyDialog(studio, auth, access.admins, (data) => {
      draft = structuredClone(data);
      draft.layout = layoutFor(draft);
      pageId = eventsOnly ? draft.layout.pages.find(page => page.slug === "events").id : "";
      selected = eventsOnly ? "calendar" : partnersOnly ? "partners" : "page";
      if (!focused) loadFrame();
      refresh("top","preview");
      loadPhotos();
      changed();
    });
  };
  templates.querySelector(".builder-dialog-head button").onclick = () => templates.close();
  for (const [type, template] of Object.entries(sectionTemplates)) {
    const option = button("", () => {
      const entry = newSection(type);
      blocks().push(entry);
      selected = entry.id;
      templates.close();
      refresh("section", "inspector");
      changed();
    }, "builder-template");
    const icon = node("span", "builder-icon", icons[type]);
    icon.setAttribute("aria-hidden", "true");
    const info = node("span");
    info.append(node("strong", "", template.name[0]), node("small", "", template.hint[0]));
    option.append(icon, info);
    find(".builder-template-list").append(option);
  }

  for (const control of studio.querySelectorAll("[data-panel]"))
    control.onclick = () => choosePane(control.dataset.panel);
  for (const control of studio.querySelectorAll("[data-lang]"))
    control.onclick = () => setLanguage(control.dataset.lang);
  for (const control of studio.querySelectorAll("button[data-device]"))
    control.onclick = () => { stage.dataset.device = control.dataset.device; resizePreview(); updatePreviewBar(); };

  const stageSize = new ResizeObserver(resizePreview);
  if (!focused) stageSize.observe(stage);
  const observerEvents = new AbortController();
  window.addEventListener("message", receiveFrame, { signal: observerEvents.signal });
  window.addEventListener("pagehide", saveDraft, { signal: observerEvents.signal });
  if (!focused) loadFrame();
  refresh("top");
  loadPhotos();
  function loadPhotos() {
    for (const id of mediaReferences(draft)) {
      if (liveImages.has(id)) continue;
      fetch("/api/media/" + id, { headers: auth }).then((response) => response.ok ? response.blob() : null).then((image) => {
        if (!image || dead) return;
        const path = "/media/" + id;
        images[path] = URL.createObjectURL(image);
        for (const preview of inspector.querySelectorAll("[data-photo]")) {
          if (preview.dataset.photo === path) preview.src = images[path];
        }
        queueFrame();
      }).catch(() => {});
    }
  }

  return () => {
    saveDraft();
    dead = true;
    clearTimeout(draftTimer);
    cancelAnimationFrame(frameRequest);
    stageSize.disconnect();
    observerEvents.abort();
    for (const image of Object.values(images)) URL.revokeObjectURL(image);
  };

  function setStatus(message, error = false) {
    status.textContent = message;
    status.dataset.error = String(error);
  }

  function choosePane(pane) {
    studio.dataset.pane = pane;
    for (const choice of studio.querySelectorAll("[data-panel]")) choice.setAttribute("aria-pressed", choice.dataset.panel === pane);
  }

  function setLanguage(next) {
    lang = next;
    if (selected === "page") drawInspector();
    updatePreviewBar();
    queueFrame();
  }

  function loadFrame() {
    const kind = onGuide() ? "guide" : "site";
    if (frame.dataset.kind === kind) return;
    frame.dataset.kind = kind;
    frame.src = onGuide() ? address() + "&builder-preview=1" : pageUrl(lang) + "?builder-preview=1";
  }

  function updatePreviewBar() {
    find(".builder-location span").textContent = address();
    find(".builder-live").href = address();
    const preview = inspector.querySelector(".search-preview");
    if (preview) {
      const meta = searchSettings(draft, page(), lang);
      inspector.querySelector(".search-tab strong").textContent = meta.browserTitle;
      preview.querySelector("small").textContent = meta.websiteName + " · ufcsa.org" + canonicalPath(lang, page());
      preview.hidden = !meta.indexed;
      inspector.querySelector(".search-excluded").hidden = meta.indexed;
      preview.querySelector("strong").textContent = meta.title;
      preview.querySelector("p").textContent = meta.description;
    }
    for (const choice of studio.querySelectorAll("[data-lang]")) choice.setAttribute("aria-pressed", choice.dataset.lang === lang);
    for (const choice of studio.querySelectorAll("button[data-device]")) choice.setAttribute("aria-pressed", choice.dataset.device === stage.dataset.device);
  }

  function resizePreview() {
    const width = stage.clientWidth - 24;
    const height = stage.clientHeight - 24;
    if (width < 1 || height < 1) return;
    const desired = stage.dataset.device === "mobile" ? 390 : Math.max(width, 1240);
    const scale = Math.min(1, width / desired);
    frame.style.width = desired + "px";
    frame.style.height = height / scale + "px";
    frame.style.zoom = scale;
  }

  function receiveFrame(event) {
    const message = event.data;
    if (event.origin !== location.origin || event.source !== frame.contentWindow || message?.channel !== previewChannel) return;
    if (message.type === "ready") queueFrame("top");
    if (message.type === "language") {
      setLanguage(lang === "en" ? "zh" : "en");
    }
    const isCalendar = message.id === "calendar" && page()?.calendar;
    if (message.type === "select" && (isCalendar || message.id === "page" || ["footer", onGuide() ? "guide" : extraPart()?.[0]].includes(message.id) || blocks().some((entry) => message.id === entry.id) || shared()?.id === message.id || aboutPart(message.id)) && (selected !== message.id || message.item)) {
      selected = message.id;
      openItem = message.item;
      // An event opens its pop-up in the preview. Redrawing the page would close it.
      if (message.dialog) { drawOutline(); drawInspector(); updatePreviewBar(); }
      else refresh();
      openItem = undefined;
    }
  }

  // The banner slide being edited: the one with the cursor, else an open one, else the first.
  function heroSlide() {
    if (selected !== "hero") return 0;
    const rows = [...inspector.querySelectorAll('[data-cards="heroSlides"] .builder-item')], active = document.activeElement;
    const at = rows.findIndex((row) => row.contains(active));
    if (at >= 0) return rows[at].open ? at + 1 : 0;
    return inspector.contains(active) && active.matches("input, textarea") ? 0 : rows.findIndex((row) => row.open) + 1;
  }

  function queueFrame(focus) {
    if (focused) return;
    if (focus) frameFocus = focus;
    cancelAnimationFrame(frameRequest);
    frameRequest = requestAnimationFrame(() => {
      frame.contentWindow?.postMessage({
        channel: previewChannel, type: "render", data: draft, pageId, lang, images, selected, focus: frameFocus, slide: shownSlide = heroSlide(),
      }, location.origin);
      frameFocus = undefined;
    });
  }

  function changed() {
    refreshCalendarLists?.();
    if (eventEditorOpen) return;
    for (const { key, items, before, saved } of originals) if (!draft.cards?.[key] && JSON.stringify(items) !== before) {
      (draft.cards ??= {})[key] = items;
      saved();
    }
    dirty = true;
    setStatus("Saving draft…");
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      saveDraft();
      if (!valid(draft)) return setStatus(t("Not backed up to the cloud yet. ", "尚未备份到云端。") + describeProblem(draft, problemAt(draft), lang), true);
      const snapshot = structuredClone(draft);
      const base = version;
      syncing = syncing.then(async () => {
        if (publishing || base !== version) return;
        try {
          const response = await fetch("/api/draft", {
            method: "PUT", headers: { ...auth, "Content-Type": "application/json" },
            body: JSON.stringify({ version: base, data: snapshot, revision }),
          });
          if (response.status === 409) return setStatus("Cloud draft or live site changed. Check Backups before reloading.", true);
          if (!response.ok) throw Error();
          revision = (await response.json()).revision;
          if (!publishing && version === base && JSON.stringify(snapshot) === JSON.stringify(draft)) {
            setStatus("Draft saved to cloud · 草稿已备份");
            try { localStorage.removeItem(storageKey); } catch {}
            dirty = false;
          }
        } catch {
          if (!publishing) setStatus("Cloud save failed. Keep this tab open and retry.", true);
        }
      });
    }, 800);
    queueFrame();
  }

  function saveDraft() {
    if (!dirty) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version, data: draft }));
      if (!publishing) setStatus("Draft saved on this device");
    } catch {
      if (!publishing) setStatus("Couldn’t save draft on this device.", true);
    }
  }

  async function publish() {
    if(!access.publish)return;
    clearTimeout(draftTimer);
    saveDraft();
    const error = publishError();
    if (error) return setStatus(error, true);
    const data = JSON.stringify({ version, data: draft });
    if (new Blob([data]).size > siteSizeLimit) return setStatus("This update is too large. Shorten some text and try again.", true);
    publishing = true;
    publishButton.disabled = true;
    inspector.inert = true;
    outline.inert = true;
    find("[data-signout]").disabled = true;
    setStatus("Publishing…");
    try {
      await syncing;
      const response = await fetch("/api/site", {
        method: "PUT", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ version, data: draft, revision }),
      });
      if (response.status === 409) return setStatus("Cloud draft or live site changed. Check Backups and reload before publishing.", true);
      if (response.status === 401 || response.status === 403) return setStatus("Sign in again to publish your draft.", true);
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        if (result?.error === "invalid" && result.problem)
          return setStatus(t("The website refused this update. ", "网站拒绝了此次更新。") + describeProblem(draft, result.problem, lang), true);
        return setStatus(result?.error === "image-unavailable" ? "A draft photo is unavailable. Upload it again or remove it." : "Couldn’t publish this update. Try again.", true);
      }
      const published = await response.json();
      version = published.version;
      draft = structuredClone(published.data);
      draft.layout = layoutFor(draft);
      drawOutline();
      drawInspector();
      revision = null;
      dirty = false;
      try { localStorage.removeItem(storageKey); } catch {}
      try { localStorage.setItem("ufcsa-published-version", String(version)); } catch {}
      setStatus("Published to the website");
    } catch {
      setStatus("Couldn’t reach the website. Your draft is saved on this device.", true);
    } finally {
      publishing = false;
      publishButton.disabled = false;
      find("[data-signout]").disabled = false;
      inspector.inert = false;
      outline.inert = false;
    }
  }

  function publishError() {
    const pages = draft.layout.pages;
    const calendar = eventCalendar();
    if (!validInterval(calendar.seconds ?? calendarDefaults.seconds))
      return "Set the event slide interval to a whole number from 2 to 60 seconds.";
    const events = calendar.items;
    const named = (item) => "“" + (item.title?.[lang === "zh" ? 1 : 0] || item.title?.[0] || item.title?.[1] || t("Untitled event", "未命名活动")) + "”";
    const undated = events.find((item) => !validDay(item.day));
    if (undated) return t(`Choose a date for ${named(undated)} in Events → Event calendar.`, `请在“活动 → 活动日历”中为${named(undated)}选择日期。`);
    const untimed = events.find((item) => item.start !== undefined && !validTime(item.start));
    if (untimed) return t(`Choose a Gainesville start time for ${named(untimed)} in Events → Event calendar.`, `请为${named(untimed)}选择盖恩斯维尔开始时间。`);
    const emptyPhoto = events.find((item) => item.photos.some((photo) => !photo.image));
    if (emptyPhoto) return t(`${named(emptyPhoto)} has an empty photo. Add a picture or remove it in Events → Event calendar.`, `${named(emptyPhoto)}有空白图片，请在“活动 → 活动日历”中添加或删除。`);
    const noAddress = pages.find((item) => !item.slug);
    if (noAddress) return t(`Give the page “${noAddress.title?.[0] || "Untitled"}” a web address.`, `请为页面“${noAddress.title?.[1] || noAddress.title?.[0] || "未命名"}”设置网址。`);
    const repeated = pages.find((item, index) => pages.findIndex((other) => other.slug === item.slug) !== index);
    if (repeated) return t(`Two pages use the web address “/${repeated.slug}”. Give each page a different one.`, `有两个页面使用了网址“/${repeated.slug}”，请分别修改。`);
    const gallery = [...draft.layout.home, ...pages.flatMap((item) => item.sections)].find((entry) =>
      entry.type === "gallery" && entry.items.some((item) => !item.image));
    if (gallery) return t(`The photo gallery “${gallery.title?.[0] || "Untitled"}” has an empty photo. Add a picture or remove it.`, `照片集“${gallery.title?.[1] || gallery.title?.[0] || "未命名"}”有空白图片，请添加或删除。`);
    if (!valid(draft)) return t("Can't publish yet. ", "暂时无法发布。") + describeProblem(draft, problemAt(draft), lang);
    return "";
  }

  function refresh(focus, pane = studio.dataset.pane) {
    if (focused) return drawInspector();
    drawOutline();
    drawInspector();
    choosePane(pane);
    updatePreviewBar();
    queueFrame(focus);
  }

  function drawOutline() {
    outline.replaceChildren();
    const pageList = node("div", "builder-list");
    pageList.append(outlineRow(title(draft.homePage?.title || homeName), "⌂", !pageId, () => selectPage("")));
    for (const entry of draft.layout.pages) {
      pageList.append(outlineRow(title(entry.title), "▱", pageId === entry.id, () => selectPage(entry.id)));
    }
    pageList.append(outlineRow(title(textOf(draft, "guideTitle")), "✓", onGuide(), () => selectPage("guide")));
    if (onGuide()) return outline.append(outlineGroup("Pages", pageList));
    const layerList = node("div", "builder-list");
    if (page()?.calendar) {
      layerList.append(outlineRow("Event calendar", "▤", selected === "calendar", () => {
        selected = "calendar";
        refresh("section", "inspector");
      }, page().calendar.hidden));
    }
    if (extraPart()) layerList.append(outlineRow(title(extraPart()[1]), "▤", selected === extraPart()[0], () => {
      selected = extraPart()[0];
      refresh("section", "inspector");
    }));
    const entries = !pageId ? homeBlocks(blocks()) : shared() && page().slug !== "resources" ? [shared(), ...blocks()] : blocks();
    for (const entry of entries) {
      const name = !pageId && entry.id === "events" ? ["Upcoming events & gallery", "近期活动与相册"] :
        !pageId && entry.id === "directory" ? ["Sponsors & partners", "赞助商与合作伙伴"] : entry.title || (entry.type === "builtin" && ((entry.id !== "about" && draft[entry.id]?.title) || homeSections[entry.id]));
      layerList.append(outlineRow(title(name), icons[entry.type], selected === entry.id, () => {
        selected = entry.id;
        refresh("section", "inspector");
      }, !pageId && entry.id === "events" ? eventCalendar().hidden : !pageId && entry.id === "directory" ? draft.sponsors?.hidden : entry.hidden));
      if (entry === shared() && entry.id === "about") for (const [id, name] of Object.entries(aboutParts))
        layerList.append(outlineRow(title(name), "·", selected === id, () => {
          selected = id;
          refresh("section", "inspector");
        }));
    }
    layerList.append(outlineRow("Footer & links", "↗", selected === "footer", () => {
      selected = "footer";
      refresh("footer", "inspector");
    }));
    const addSection = button("+ Add section", () => templates.showModal(), "builder-add");
    addSection.disabled = blocks().length >= (pageId ? 24 : 32);
    outline.append(
      outlineGroup("Pages", pageList),
      outlineGroup(pageId ? "Page sections" : "Home sections", layerList, addSection),
    );
  }

  function outlineGroup(label, list, add) {
    const group = node("div", "builder-group");
    group.append(node("h2", "", label), list);
    if (add) group.append(add);
    return group;
  }

  function outlineRow(label, glyph, current, action, hidden) {
    const row = button("", action, "builder-row");
    row.setAttribute("aria-pressed", String(current));
    const icon = node("span", "builder-icon", glyph);
    icon.setAttribute("aria-hidden", "true");
    row.append(icon, node("span", "builder-row-title", label));
    if (hidden) row.append(node("small", "", "Hidden"));
    return row;
  }

  function selectPage(id) {
    pageId = id;
    selected = onGuide() ? "guide" : "page";
    loadFrame();
    refresh("top", "inspector");
  }

  function drawInspector() {
    const entry = block();
    inspector.replaceChildren();
    originals.length = 0;
    if (partnersOnly) return partnersManager(inspector);
    if (selected === "calendar" && page()?.calendar) {
      if (!eventsOnly) heading("Event calendar", "Home & Events");
      calendarEditor(inspector);
      return;
    }
    if (selected === "page") {
      const active = page() || (draft.homePage ??= { title: [...homeName] });
      heading(title(active.title), "Page settings");
      const index = lang === "zh" ? 1 : 0;
      const settings = node("div", "builder-seo");
      const languages = node("div", "search-languages");
      for (const [key, label] of [["en", "English"], ["zh", "中文"]]) {
        const choice = button(label, () => setLanguage(key));
        choice.setAttribute("aria-pressed", key === lang);
        languages.append(choice);
      }
      const localized = (key, label, limit, multiline = false) => {
        const item = key === "title" ? active : active.search;
        const prop = key === "searchTitle" ? "title" : key;
        const control = field(label, item[prop]?.[index], (value) => {
          item[prop] ??= ["", ""];
          item[prop][index] = value;
          if (item === active) {
            inspector.querySelector("h2").textContent = title(active.title);
            drawOutline();
          }
          updatePreviewBar();
        }, { multiline, maxLength: limit });
        const input = control.querySelector("input,textarea");
        input.name = key;
        input.lang = lang;
        return control;
      };
      const tab = node("div", "search-tab");
      const icon = node("img");
      icon.src = "/csa.svg";
      icon.alt = "";
      tab.append(icon, node("strong"));
      settings.append(languages, localized("title", "Page name", 80));
      if (!pageId) {
        const brand = field("Site name for all tabs and search", active.siteName, (value) => {
          active.siteName = value;
          updatePreviewBar();
        }, { maxLength: 70, placeholder: "UFCSA" });
        brand.querySelector("input").name = "siteName";
        settings.append(brand);
      }
      const slug = page()?.slug;
      const cover = !pageId ? draft.hero : slug === "about" ? (draft.aboutPage = aboutPageFor(draft)) : (active.banner ??= {});
      const background = node("section", "builder-search");
      background.append(node("h3", "", t("Top background", "页首背景")), node("p", "search-help",
        !pageId ? t("The photo at the top of the home page, for both languages.", "首页顶部的照片，中英文页面共用。")
          : slug === "resources" ? t("A photo on the closed board, for both languages. Without one, the board has a chalk drawing.", "黑板关闭时板面上的照片，中英文页面共用。未选择时显示粉笔画。")
          : slug === "forum" ? t("Replaces the sky and distant hills behind the campus, for both languages. Without one, the painted sky follows the time of day.", "替换校园画面后方的天空与远山，中英文页面共用。未选择时，天空随时间变化。")
          : slug === "about" ? t("The branch at the top shows the public pictures in the media library’s Board folder, in the folder’s order. This photo shows only while that folder is empty.", "页首的花枝会按顺序循环展示媒体库“理事会”文件夹中的公开照片。仅当该文件夹为空时，才显示这里的照片。")
          : t("The photo behind the title, for both languages. Without one, the title has a plain light blue background.", "标题背后的照片，中英文页面共用。未选择时，标题背景为浅蓝色。")),
      slug === "about" ? "" : node("p", "search-help", t("Wide photos of at least 1600 px work best. The top and bottom are cropped.", "建议使用宽度至少 1600 像素的横向照片，上下边缘会被裁切。")),
      photoField(cover));
      // The Events page opens with the event pictures and Partners with its poster, so neither has a photo here.
      if (slug !== "events" && slug !== "sponsor") settings.append(background);
      settings.append(node("small", "search-label", "Browser tab"), tab);
      const search = node("section", "builder-search");
      active.search ??= {};
      const preview = node("div", "search-preview");
      preview.append(node("small"), node("strong", "search-headline"), node("p"));
      const sharing = node("details", "search-sharing");
      sharing.append(node("summary", "", "Link preview image"),
        node("p", "search-help", "Both languages use this photo when sharing a link. Leave it blank to use the home banner."),
        photoField(active.search));
      search.append(
        node("h3", "", "Search appearance"),
        preview,
        node("p", "search-excluded", "Both languages are excluded from the sitemap. The page remains public."),
        localized("searchTitle", "Search title", searchTitleLimit),
        localized("description", "Search description", searchDescriptionLimit, true),
        toggle("Allow indexing in both languages", active.search.indexed !== false, (checked) => {
          active.search.indexed = checked;
          updatePreviewBar();
          changed();
        }),
        node("p", "search-help", "Leave fields blank to use the defaults. Search engines may choose different wording."),
      );
      settings.append(search, sharing);
      inspector.append(settings);
      return;
    }
    if (selected === "footer") {
      heading("Footer & links", "Site settings");
      inspector.append(...["email", "instagram", "rednote"].map((key, index) =>
        field(["Contact email", "Instagram URL", "RedNote (小红书) URL"][index], key === "rednote" ? rednoteUrl(draft) : draft[key], (value) => { draft[key] = value; }, { type: index ? "url" : "email" })));
      siteFields(inspector, "footer");
      return;
    }
    if (selected === "guide" || selected === extraPart()?.[0]) {
      heading(title(selected === "guide" ? textOf(draft, "guideTitle") : extraPart()[1]), selected === "guide" ? t("Page", "页面") : t("Page section", "页面版块"));
      siteFields(inspector, selected, true);
      return;
    }
    if (!entry) return;
    const homeEvents = !pageId && entry.id === "events";
    const sponsorSection = !pageId && entry.id === "directory";
    heading(aboutPart(selected) ? title(aboutParts[selected]) : sponsorSection ? "Sponsors & partners" : homeEvents ? "Upcoming events & gallery" : entry.type === "builtin" ? homeSections[entry.id][0] : sectionTemplates[entry.type].name[0], pageId ? "Page section" : "Home section");
    const list = blocks();
    const shown = pageId ? list : homeBlocks(list).filter((block) => block.id !== "join");
    const index = shown.indexOf(entry);
    if (entry === shared()) {
      if (!["about", "directory"].includes(entry.id)) inspector.append(node("p", "", "Changes here also update the homepage."));
    }
    else if (!pageId && entry.id === "join") inspector.append(node("p", "search-help", t(
      "This section always follows the Partner with us button on the home page.", "首页中，此版块固定显示在“合作与赞助”按钮下方。")));
    else inspector.append(orderActions(index, shown.length, (destination) => {
      move(list, list.indexOf(entry), list.indexOf(shown[destination]));
      refresh("section");
      changed();
    }, entry.type === "builtin" ? undefined : () => {
      if (!confirm("Delete this section from the draft?")) return;
      const neighbor = shown[index + 1] || shown[index - 1];
      list.splice(list.indexOf(entry), 1);
      selected = neighbor?.id || "page";
      refresh(selected === "page" ? "top" : "section");
      changed();
    }));
    if (sponsorSection) {
      sponsorEditor(draft.sponsors ??= newSponsors());
      return;
    }
    if (homeEvents) {
      calendarEditor(inspector);
      return;
    }
    if (!aboutPart(selected)) inspector.append(toggle("Show this section on the website", !entry.hidden, (value) => {
      entry.hidden = !value;
      drawOutline();
      changed();
    }));
    const content = node("div", "builder-fields");
    inspector.append(content);
    if (entry.type === "builtin") {
      if (entry.id === "about") aboutEditor(content, draft.aboutPage = aboutPageFor(draft));
      else if (entry.id === "involve") {
        content.append(bilingual(entry, "title", "Section title", false, homeSections.involve));
      } else if (entry.id === "events" || entry.id === "directory") {
        const defaults = entry.id === "events" ? homeSections.events : ["Find what you need", "查找所需资源"];
        content.append(bilingual(entry, "title", "Section title", false, defaults));
        if (entry.id === "directory") siteFields(content, "directory");
        if (entry.id === "directory") content.append(collection(draft.directory, "directory", 80));
      } else {
        const feature = draft[entry.id];
        if (!pageId && entry.id === "partners") content.append(node("p", "search-help",
          "The title is the button under the statistics. It opens a message form that shows this title and description, as does the button on the Partners page. Messages go to the partnership email under Sponsors & partners, or the site email."));
        if (!pageId && entry.id === "join") content.append(node("p", "search-help",
          "The home page shows this title and your social media accounts. The description and photo appear on the Contact page."));
        if (entry.id === "hero") content.append(node("h3", "", t("First slide", "第一张幻灯片")));
        content.append(bilingual(feature, "title", "Title"), bilingual(feature, "body", "Description", true));
        if (entry.id !== "partners") content.append(photoField(feature));
        if (entry.id === "partners") {
          content.append(node("h3", "", "Partner statistics"));
          partnerStats.forEach(({ text, value }, i) => {
            const [label, unit] = [text, text + "Unit"].map((key) => textOf(draft, key)[0]);
            content.append(field(label + (unit === "K" ? " (thousands)" : ""), entry.counts?.[i] ?? value, input => {
              entry.counts ??= partnerStats.map(stat => stat.value);
              entry.counts[i] = Number(input);
            }, { type: "number" }));
          });
          if (page()?.slug === "sponsor") sponsorEditor(draft.sponsors ??= newSponsors());
        }
      }
      if (entry.id !== "directory") siteFields(content, entry.id === "about" ? selected : entry.id);
      return;
    }
    content.append(bilingual(entry, "title", "Section title"), bilingual(entry, "body", "Introduction", true));
    if (entry.type === "story") {
      content.append(photoField(entry), bilingual(entry, "linkLabel", "Button label"), linkField(entry));
    } else {
      content.append(collection(entry.items, entry.type, entry.type === "gallery" ? 40 : 60));
    }
  }

  function heading(label, context) {
    const head = node("div", "builder-inspector-head");
    head.append(node("p", "", context), node("h2", "", label));
    inspector.append(head);
  }

  function field(label, value, update, { multiline, type = "text", maxLength = 4000, normalizeOnBlur, placeholder } = {}) {
    const wrapper = node("label", "builder-field", node("span", "", label));
    const input = node(multiline ? "textarea" : "input");
    if (!multiline) input.type = type;
    input.maxLength = maxLength;
    if (placeholder) input.placeholder = placeholder;
    input.value = value ?? "";
    input.oninput = () => {
      update(input.value);
      changed();
      input.toggleAttribute("aria-invalid", input.type === "url" && input.value !== "" && !/^https:\/\//i.test(input.value));
    };
    if (normalizeOnBlur) input.onblur = () => { input.value = normalizeOnBlur(); };
    wrapper.append(input);
    return wrapper;
  }

  function bilingual(item, key, label, multiline = false, defaults = ["", ""], updated, maxLength) {
    const group = node("fieldset", "builder-language");
    group.append(node("legend", "", label));
    for (const [index, language] of ["English", "中文"].entries()) {
      const control = field(language, (item[key] || defaults)[index], (value) => {
        item[key] ??= [...defaults];
        item[key][index] = value;
        if (key === "title") drawOutline();
        updated?.();
      }, { multiline, maxLength });
      if (index) control.lang = "zh-Hans";
      group.append(control);
    }
    return group;
  }

  function toggle(label, checked, update) {
    const wrapper = node("label", "builder-check");
    const input = node("input");
    input.type = "checkbox";
    input.checked = checked;
    input.onchange = () => update(input.checked);
    wrapper.append(input, node("span", "", label));
    return wrapper;
  }

  function orderActions(index, total, onMove, remove) {
    const actions = node("div", "builder-order");
    const up = button("↑ Move up", () => onMove(index - 1));
    const down = button("↓ Move down", () => onMove(index + 1));
    up.disabled = index === 0;
    down.disabled = index === total - 1;
    actions.append(up, down);
    if (remove) actions.append(button("Remove", remove, "builder-remove"));
    return actions;
  }

  function aboutEditor(container, about, part = aboutPart(selected)) {
    if (!part) container.append(node("h3", "", t("Banner", "页首横幅")), photoField(about), node("p", "search-help", t(
      "Choose a part of the page under Page sections, or click it in the preview, to change its text and photos.", "在页面版块中选择内容，或直接点击预览中的相应部分，即可修改文字和图片。")));
    if (part === "about:story") container.append(bilingual(about, "title", t("Organization name", "组织名称")), bilingual(about, "storyTitle", t("Heading", "标题")),
      list("milestones", t("Milestone", "大事记"), () => ({ year: "", body: ["", ""] }),
        (item, rename) => [field(t("Year", "年份"), item.year, (value) => { item.year = value; rename(); }, { maxLength: 20 }), bilingual(item, "body", t("What happened", "内容"))]),
      bilingual(about, "story", t("Story", "正文"), true), bilingual(about, "quote", t("Closing quote", "结尾引语"), true));
    if (part === "about:board") {
      const people = node("p", "search-help", t("Assign the eight board positions and their photos in ", "八个理事会职位的人选与照片请在此设置："));
      const link = node("a", "", t("Admin dashboard → UFCSA Board", "管理后台 → UFCSA 理事会"));
      link.href = "/admin/dashboard#board";
      people.append(link, t(". Saving there updates this page. Names and photos can also be adjusted here.", "，保存后此页面同步更新。也可在此调整姓名与照片。"));
      container.append(people, bilingual(about, "boardTitle", t("Heading", "标题")),
      list("board", t("Board member", "成员"), () => ({ title: ["New role", "新职位"], name: "", image: "", alt: ["", ""] }),
        (item, rename) => [field(t("Name", "姓名"), item.name, (value) => { item.name = value; rename(); }, { maxLength: 100 }),
          bilingual(item, "title", t("Role", "职位"), false, undefined, rename), photoField(item)]));
    }
    if (part === "about:departments") container.append(bilingual(about, "departmentsTitle", t("Heading", "标题")),
      list("departments", t("Department", "部门"), () => ({ title: ["New department", "新部门"], body: ["", ""] }),
        (item, rename) => [bilingual(item, "title", t("Name", "名称"), false, undefined, rename), bilingual(item, "body", t("Short description", "短介绍"), true),
          bilingual(item, "details", t("Full introduction, behind the Learn more button. A line that starts with “Skills:” is set apart.", "详细介绍，点击“了解更多”后显示（以“Skills:”或“技能：”开头的一行会单独显示）"), true, ["", ""]), photoField(item)]),
      bilingual(about, "joinAction", t("Button text", "按钮文字"), false, newAboutPage().joinAction),
      field(t("Button link. Leave it empty to hide the button.", "按钮链接，留空则不显示按钮"), about.joinLink ?? newAboutPage().joinLink, (value) => { about.joinLink = value.trim(); }, { type: "url", placeholder: "https://" }));
    if (part === "clubs") container.append(withPhoto("clubs", t("Club", "社团"), ["New club", "新社团"]));
    if (part === "about:clubs") container.append(bilingual(about, "clubsTitle", t("Heading", "标题")), bilingual(about, "clubsBody", t("Introduction", "简介"), true),
      withPhoto("clubs", t("Club", "社团"), ["New club", "新社团"]),
      bilingual(about, "clubsAction", t("Button text", "按钮文字"), false, newAboutPage().clubsAction));
    if (part === "about:events") container.append(bilingual(about, "eventsTitle", t("Heading", "标题")), bilingual(about, "eventsBody", t("Introduction", "简介"), true),
      bilingual(about, "majorTitle", t("Signature events heading", "年度大型活动标题")), withPhoto("major", t("Signature event", "大型活动"), ["New event", "新活动"], true),
      bilingual(about, "otherTitle", t("Other events heading", "其他活动标题")), withPhoto("other", t("Other event", "其他活动"), ["New event", "新活动"], true));

    function withPhoto(key, label, title, event) {
      return list(key, label, () => ({ title: [...title], body: ["", ""], image: "", alt: ["", ""] }),
        (item, rename) => [bilingual(item, "title", t("Name", "名称"), false, undefined, rename), bilingual(item, "body", event ? t("Short description", "短介绍") : t("Description", "简介"), true),
          ...(event ? [node("p", "search-help", t("Visitors see the rest after they click the event.", "访客点击活动后会看到以下内容。")),
            bilingual(item, "when", t("Time and place (optional)", "时间地点（可选）")), bilingual(item, "details", t("Details", "详细介绍"), true),
            field(t("Link (optional)", "链接（可选）"), item.link, (value) => { item.link = value.trim(); }, { type: "url", placeholder: "https://" })] : []),
          photoField(item, false, undefined, () => key === "clubs" ? "organizations" : ""), ...(key === "clubs" ? clubExtras(item) : [])]);
    }

    // More pictures and the club's own accounts, for Student Orgs on the Resources page.
    function clubExtras(club) {
      club.photos ??= [];
      club.socials ??= [];
      return [node("h4", "", t("More pictures (Student Orgs)", "更多图片（学生社团）")),
        itemList(club.photos, "photos", t("Picture", "图片"), () => ({ image: "", alt: ["", ""] }), (picture) => [photoField(picture, false, undefined, () => "organizations")], { max: aboutLimits.clubPhotos }),
        node("h4", "", t("Social media (Student Orgs)", "社交媒体（学生社团）")),
        itemList(club.socials, "socials", t("Account", "账号"), () => ({ icon: "instagram", name: "", link: "" }), (account) => [
          iconField(account, socialIconNames),
          field(t("Account name, such as @ufcsa", "账号名称，如 @ufcsa"), account.name, (value) => { account.name = value; }, { maxLength: 80 }),
          field(t("Link (optional)", "链接（可选）"), account.link, (value) => { account.link = value.trim(); }, { type: "url", placeholder: "https://" }),
        ], { max: aboutLimits.clubSocials })];
    }

    function list(key, label, make, controls) {
      return itemList(about[key], key, label, make, controls, { max: aboutLimits[key] });
    }
  }

  // Entries that open to show their fields, and can be moved, removed and added unless their number is fixed.
  function itemList(items, key, label, make, controls, { max, fixed }) {
    const group = node("div", "builder-collection");
    const rows = node("div", "builder-items");
    const add = button("+ " + t("Add " + label.toLowerCase(), "添加" + label), () => {
      items.push(make());
      draw(items.length - 1);
      changed();
    }, "builder-add");
    group.append(rows);
    if (!fixed) group.append(add);
    draw();
    return group;

    function draw(open = -1) {
      add.disabled = items.length >= max;
      rows.replaceChildren(...items.map((item, index) => {
        const details = node("details", "builder-item");
        const name = () => [item.year, item.name, (item.title || item.body || item.alt || [])[+(lang === "zh")]].filter(Boolean).join(" · ") || label;
        const summary = node("summary", "", name());
        const inner = node("div", "builder-item-fields");
        details.append(summary, inner);
        // Fields are built when opened: the page has many photos.
        const fill = () => {
          if (!inner.childElementCount) inner.append(fixed ? "" : orderActions(index, items.length, (to) => {
            move(items, index, to);
            draw(to);
            changed();
          }, () => {
            items.splice(index, 1);
            draw();
            changed();
          }), ...controls(item, () => { summary.textContent = name(); }));
        };
        details.ontoggle = () => { if (details.open) fill(); };
        if (index === open || openItem === key + "-" + index) {
          details.open = true;
          fill();
          requestAnimationFrame(() => summary.scrollIntoView({ block: "start" }));
        }
        return details;
      }));
    }
  }

  // Every box, button and label of a section that comes with the website, ready to edit.
  function siteFields(container, section, open = false) {
    for (const [key, list] of Object.entries(cardLists)) if (list.section.includes(section)) container.append(cardEditor(key, list));
    if (section === "campus") container.append(clubsField(), handbookField());
    const words = Object.entries(siteTexts).filter(([, [where]]) => where === section);
    if (!words.length) return;
    const box = node("details", "builder-calendar-texts");
    box.open = open || ["form", section + "-texts"].includes(openItem);
    box.append(node("summary", "", t("Buttons & labels", "按钮与标签")),
      node("p", "search-help", t("Leave a box empty to use the original wording.", "留空则使用原有文字。")));
    for (const [key, [, label, , , options]] of words) {
      const holder = {};
      box.append(bilingual(holder, key, t(...label), options?.long, textOf(draft, key), () => { (draft.texts ??= {})[key] = holder[key]; }));
    }
    container.append(box);
  }

  // Student Orgs and the About page share one list of clubs.
  function clubsField() {
    const box = node("section", "builder-cards");
    box.append(node("h3", "", t("Student Orgs: clubs", "学生社团：社团列表")), node("p", "search-help", t(
      "The same clubs as on the About page: a change here shows on both. Each one shows its pictures as a deck that shuffles, and its social media. Without accounts of its own, UFCSA’s Instagram and WeChat show. Partners marked as Organizations follow.",
      "与“关于我们”页面的社团相同，在这里修改后两处都会更新。每个社团展示一叠自动切换的图片和社交媒体账号；没有填写账号时，显示学联的 Instagram 和微信。标记为“组织机构”的合作伙伴排在社团之后。")));
    aboutEditor(box, draft.aboutPage = aboutPageFor(draft), "clubs");
    return box;
  }

  // The handbook is a file of its own, kept privately: a new one is live at once, without publishing the site.
  function handbookField() {
    const box = node("section", "builder-cards"), state = node("p", "search-help"), actions = node("div", "builder-order"), input = node("input");
    state.setAttribute("role", "status");
    input.type = "file";
    input.accept = "application/pdf,.pdf";
    input.hidden = true;
    const send = async (options, query = "") => {
      const response = await fetch("/api/handbook" + query, { ...options, headers: { ...auth, ...options?.headers } });
      if (!response.ok) throw new Error(response.status);
      return response.json();
    };
    const choose = button(t("Upload PDF", "上传 PDF"), () => input.click());
    const remove = button(t("Remove", "删除"), async () => {
      if (!await confirmDeletion(t("Remove the student handbook?", "删除学生手册？"), t("Students will no longer be able to read it. This happens right away.", "学生将无法再阅读，立即生效。"), t, t("Remove", "删除"))) return;
      run(() => send({ method: "DELETE" }));
    }, "builder-remove");
    const show = ({ size, uploaded }) => {
      choose.textContent = size ? t("Replace PDF", "更换 PDF") : t("Upload PDF", "上传 PDF");
      remove.hidden = !size;
      state.textContent = size ? t(`Current file: ${(size / 1e6).toFixed(1)} MB, uploaded ${new Date(uploaded).toLocaleDateString("en-US")}`, `当前文件：${(size / 1e6).toFixed(1)} MB，上传于 ${new Date(uploaded).toLocaleDateString("zh-CN")}`)
        : t("No handbook has been uploaded yet.", "尚未上传手册。");
    };
    const run = async (work) => {
      choose.disabled = remove.disabled = true;
      state.textContent = t("Working…", "处理中…");
      try { show(await work()); } catch (error) {
        state.textContent = error.message === "403" ? t("Your account can’t change the handbook. Ask someone who can publish the site.", "你的账号没有权限修改手册，请联系有发布权限的管理员。")
          : error.message === "415" ? t("This file isn’t a PDF.", "这个文件不是 PDF。") : t("Something went wrong. Please try again.", "操作失败，请重试。");
      }
      choose.disabled = remove.disabled = false;
    };
    input.onchange = () => {
      const [file] = input.files;
      input.value = "";
      if (!file) return;
      if (file.size > handbookLimit) state.textContent = t("The PDF must be 30 MB or smaller.", "PDF 不能超过 30 MB。");
      else run(() => send({ method: "POST", headers: { "Content-Type": "application/pdf" }, body: file }));
    };
    remove.hidden = true;
    actions.append(choose, remove, input);
    box.append(node("h3", "", t("Student Handbook: PDF", "学生手册：PDF")), node("p", "search-help", t("Only signed-in students can read and download it. A new file replaces the old one right away.", "只有登录的学生可以阅读和下载。上传新文件后立即替换旧文件。")), state, actions);
    run(() => send({}, "?info"));
    return box;
  }

  function cardEditor(key, { name, note, item, fields, max, fixed, ids }) {
    const box = node("section", "builder-cards");
    box.dataset.cards = key;
    draw();
    return box;

    function draw() {
      const saved = draft.cards?.[key], items = saved ? addNewCards(draft, key, saved) : structuredClone(cardDefaults(draft, key));
      if (saved && items !== saved) draft.cards[key] = items;
      const top = node("div", "builder-cards-head");
      const restore = button(t("Restore original", "恢复默认"), async () => {
        if (!draft.cards?.[key] || !await confirmDeletion(t(`Restore the original ${name[0].toLowerCase()}?`, `恢复默认的${name[1]}？`),
          t("Your changes to them will be removed from the draft.", "草稿中对它们的修改将被清除。"), t, t("Restore", "恢复"))) return;
        delete draft.cards[key];
        for (let i = originals.length; i--;) if (originals[i].key === key) originals.splice(i, 1);
        draw();
        changed();
      }, "builder-restore");
      restore.hidden = !draft.cards?.[key];
      top.append(node("h3", "", t(...name)), restore);
      if (restore.hidden) originals.push({ key, items, before: JSON.stringify(items), saved: () => { restore.hidden = false; } });
      box.replaceChildren(top);
      if (note) box.append(node("p", "search-help", t(...note)));
      box.append(itemList(items, key, t(...item), () => ({
        ...(ids && { id: blockId("task") }), title: ["New " + item[0], "新" + item[1]], ...(fields.icon && { icon: Object.keys(fields.icon)[0] }),
        ...(fields.body && { body: ["", ""] }), ...(fields.action && { action: key === "involve" ? ["Learn more", "了解更多"] : ["", ""] }),
        ...(fields.link && { link: "" }), ...(fields.links && { links: [] }), ...(fields.places && { places: [] }), ...(fields.image && { image: "", alt: ["", ""] }),
        ...(fields.photos && { photos: [] }), ...(fields.points && { points: [] }),
      }), (entry, rename) => [
        bilingual(entry, "title", t(...fields.title), false, undefined, rename),
        fields.icon && iconField(entry, fields.icon),
        fields.body && bilingual(entry, "body", t(...fields.body), true),
        fields.image && photoField(entry),
        fields.photos && node("h4", "", t("More pictures", "更多图片")),
        fields.photos && itemList(entry.photos ??= [], "photos", t("Picture", "图片"), () => ({ image: "", alt: ["", ""] }), (picture) => [photoField(picture)], { max: fields.photos }),
        fields.points && node("h4", "", t("What happens, step by step", "活动流程")),
        fields.points && itemList(entry.points ??= [], "points", t("Part", "环节"), () => ({ title: ["New part", "新环节"], body: ["", ""] }), (point, renamePoint) => [
          bilingual(point, "title", t("Name", "名称"), false, undefined, renamePoint), bilingual(point, "body", t("Description", "介绍"), true),
        ], { max: fields.points }),
        fields.prize && bilingual(entry, "prize", t(...fields.prize)),
        fields.action && bilingual(entry, "action", t(...fields.action)),
        fields.link && linkField(entry, t(...fields.link)),
        fields.places && node("h4", "", t("Places & services", "地点与服务")),
        fields.places && itemList(entry.places, "places", t("Place", "条目"), () => ({ title: ["New place", "新条目"], body: ["", ""], link: "" }), (place, renamePlace) => [
          bilingual(place, "title", t("Name", "名称"), false, undefined, renamePlace), bilingual(place, "body", t("Description", "介绍"), true), linkField(place),
        ], { max: fields.places }),
        fields.links && node("h4", "", t("Links", "链接")),
        fields.links && itemList(entry.links, "links", t("Link", "链接"), () => ({ title: ["New link", "新链接"], link: "" }), (link, renameLink) => [
          bilingual(link, "title", t("Link text", "链接文字"), false, undefined, renameLink), linkField(link),
        ], { max: fields.links }),
      ].filter(Boolean), { max, fixed }));
    }
  }

  function iconField(item, icons) {
    const group = node("fieldset", "builder-icons");
    group.append(node("legend", "", t("Icon", "图标")));
    for (const [name, label] of Object.entries(icons)) {
      const choice = button("", () => {
        item.icon = name;
        for (const other of group.querySelectorAll("button")) other.setAttribute("aria-pressed", String(other === choice));
        changed();
      });
      choice.innerHTML = cardIcon(name);
      choice.title = t(...label);
      choice.setAttribute("aria-label", t(...label));
      choice.setAttribute("aria-pressed", String(item.icon === name));
      group.append(choice);
    }
    return group;
  }

  // Where a link goes: a page or part of this website, something to open, or an address.
  function linkField(item, label = t("Link", "链接")) {
    const group = node("div", "builder-link");
    const wrapper = node("label", "builder-field", node("span", "", label));
    const select = node("select");
    const choices = (name, options) => {
      const list = node("optgroup");
      list.label = name;
      for (const [value, text] of options) list.append(new Option(text, value));
      select.append(list);
    };
    select.append(new Option(t("No link", "无链接"), ""));
    choices(t("Pages", "页面"), [["/", t(...homeName)], ...draft.layout.pages.map((entry) => ["/" + entry.slug, t(...entry.title)]),
      ["/first-week", t(...textOf(draft, "guideTitle"))]]);
    choices(t("On this website", "本网站功能"), Object.entries(linkActions).filter(([key]) => !onGuide() || !siteOnlyActions.includes(key)).map(([key, text]) => [key, t(...text)]));
    choices(t("Student Hub", "学生中心"), cardsOf(draft, "hubPlaces").map((place, i) => ["/forum?stall=" + stalls[i][0], t(...place.title)]));
    choices(t("Resources", "资源条目"), cardsOf(draft, "resourceBoard").map(({ id, title }) => ["/resources#" + id, t(...title)]));
    choices(t("Signature Events", "特色活动"), cardsOf(draft, "signature").map((entry) => ["/events#" + signatureAnchor(entry), t(...entry.title)]));
    const custom = { https: ["Web address", "https://"], mailto: ["Email address", "name@example.com"], tel: ["Phone number", "352-555-0100"] };
    choices(t("Somewhere else", "其他"), [["https", t("Web address", "网页地址")], ["mailto", t("Another email address", "其他邮箱")], ["tel", t("Phone number", "电话号码")]]);
    const listed = (value) => [...select.options].some((option) => option.value === value);
    const link = item.link || "";
    const type = /^(mailto|tel):/i.exec(link)?.[1].toLowerCase();
    // A page address that is no longer in the lists stays as it was.
    if (link.startsWith("/") && !listed(link)) select.append(new Option(link, link));
    select.value = type || (listed(link) ? link : "https");
    const input = node("input");
    input.setAttribute("aria-label", label);
    input.maxLength = 2000;
    input.value = Object.hasOwn(custom, select.value) ? link.replace(/^(mailto|tel):/i, "") : "";
    const problem = node("small", "builder-link-problem");
    problem.setAttribute("role", "status");
    const show = () => {
      input.hidden = !Object.hasOwn(custom, select.value);
      if (!input.hidden) {
        input.type = { https: "url", mailto: "email", tel: "tel" }[select.value];
        input.placeholder = custom[select.value][1];
      }
      const wrong = Boolean(input.value) && !validLink(item.link);
      input.toggleAttribute("aria-invalid", wrong);
      problem.textContent = !input.hidden && wrong ? { https: t("Use a full address that starts with https://", "请输入以 https:// 开头的完整网址"),
        mailto: t("Check this email address", "请检查邮箱地址"), tel: t("Use digits only, such as 352-555-0100", "请只输入号码，例如 352-555-0100") }[select.value] : "";
    };
    const typed = () => {
      let value = input.value.trim();
      // Someone may paste an address without its beginning.
      if (select.value === "https" && /^(?:[\w-]+\.)+[a-z]{2,}(?:[/?#]|$)/i.test(value)) value = "https://" + value;
      if (select.value === "tel") value = value.replace(/\s+/g, "-");
      item.link = value && select.value !== "https" ? select.value + ":" + value : value;
      show();
      changed();
    };
    input.oninput = typed;
    select.onchange = () => {
      if (Object.hasOwn(custom, select.value)) {
        input.value = "";
        item.link = "";
        show();
        input.focus();
      } else {
        item.link = select.value;
        show();
      }
      changed();
    };
    show();
    wrapper.append(select);
    group.append(wrapper, input, problem);
    return group;
  }

  function sponsorEditor() {
    partnersManager(inspector, true);
  }

  // Partners: one list. Each partner can show in Annual Partners (fixed), More Partners
  // (scrolling), both, or neither (kept, but hidden from the website).
  function partnersManager(container, inEditor = false) {
    const settings = upgradeSponsors(draft.sponsors ??= newSponsors());
    const list = settings.partners;
    const box = node("div", "builder-partners");
    const toolbar = node("div", "builder-partners-toolbar");
    const summary = node("p", "builder-partners-summary");
    const add = button(t("+ Add partner", "+ 添加合作伙伴"), () => openPartner(-1), "builder-add builder-partners-add");
    toolbar.append(summary, add);
    const filters = node("div", "builder-partner-filters");
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", t("Show", "显示"));
    const grid = node("ul", "builder-partner-list");
    const nameOf = (item) => item.title[lang === "zh" ? 1 : 0] || item.title[0] || item.title[1] || t("Untitled partner", "未命名合作伙伴");
    const source = (path) => images[path] || (/^(?:https:\/\/|\/(?!\/))/i.test(path || "") ? path : "");
    const groups = {
      all: [t("All", "全部"), () => true],
      annual: [tr(annualTitle(settings)), (item) => item.annual],
      more: [tr(settings.moreTitle || sponsorDefaults.moreTitle), (item) => item.more],
      hidden: [t("Not displayed", "未显示"), (item) => !item.annual && !item.more],
      ...Object.fromEntries(partnerTypes.map(([key, label]) => [key, [tr(label), (item) => (item.types || []).includes(key)]])),
    };
    const typeName = (key) => tr(partnerTypes.find(([type]) => type === key)[1]);
    function tr(pair) { return pair[lang === "zh" ? 1 : 0] || pair[0]; }

    function draw() {
      const count = (key) => list.filter(groups[key][1]).length;
      summary.replaceChildren(
        node("strong", "", t(`${list.length} partner${list.length === 1 ? "" : "s"}`, `${list.length} 个合作伙伴`)),
        node("span", "", t(` · ${count("annual")} annual · ${count("more")} scrolling · ${count("hidden")} not displayed`,
          ` · 年度 ${count("annual")} · 滚动 ${count("more")} · 未显示 ${count("hidden")}`)),
      );
      add.disabled = list.length >= partnerLimit;
      filters.replaceChildren(...Object.entries(groups).map(([key, [label]]) => {
        const chip = button(`${label} (${count(key)})`, () => { partnerFilter = key; draw(); }, "builder-partner-filter");
        chip.setAttribute("aria-pressed", String(partnerFilter === key));
        if (key === partnerTypes[0][0]) chip.classList.add("is-first-type");
        return chip;
      }));
      grid.replaceChildren();
      const shown = list.map((item, index) => ({ item, index })).filter(({ item }) => groups[partnerFilter][1](item));
      if (!shown.length) {
        const empty = node("li", "builder-partner-empty");
        empty.append(node("strong", "", list.length ? t("No partners here", "这里没有合作伙伴") : t("No partners yet", "还没有合作伙伴")),
          node("span", "", t("Use + Add partner to add one.", "点击“+ 添加合作伙伴”添加。")));
        grid.append(empty);
      }
      for (const { item, index } of shown) {
        const card = node("li", "builder-partner-card" + (!item.annual && !item.more ? " is-hidden" : ""));
        card.dataset.partnerIndex = index;
        const logo = node("button", "builder-partner-logo" + (partnerBackground(item) === "black" ? " is-dark" : ""));
        logo.type = "button";
        logo.onclick = () => openPartner(index);
        logo.setAttribute("aria-label", t("Edit ", "编辑") + nameOf(item));
        const src = source(item.image);
        if (src) {
          const img = node("img");
          img.alt = "";
          img.src = src;
          logo.append(img);
        } else logo.append(node("span", "", t("No logo", "无标志")));
        const info = node("div", "builder-partner-info");
        info.append(node("strong", "", nameOf(item)));
        const links = [item.link && host(item.link), item.social && socialName(item.social)[lang === "zh" ? 1 : 0]].filter(Boolean);
        info.append(node("small", "", links.length ? links.join(" · ") : t("No links", "无链接")));
        if (item.types?.length) {
          const types = node("span", "builder-partner-types");
          for (const key of partnerTypes.map(([type]) => type).filter((type) => item.types.includes(type)))
            types.append(node("span", "builder-partner-type", typeName(key)));
          info.append(types);
        }
        const places = node("div", "builder-partner-places");
        for (const [key, label] of [["annual", tr(annualTitle(settings))], ["more", tr(settings.moreTitle || sponsorDefaults.moreTitle)]]) {
          const check = toggle(label, item[key], (value) => {
            item[key] = value;
            changed();
            draw();
          });
          check.classList.add("builder-partner-place");
          places.append(check);
        }
        if (!item.annual && !item.more) places.append(node("span", "builder-event-tag builder-partner-tag", t("Not displayed", "未显示")));
        // A partner that would stop the site publishing says what to fix, on its card.
        const issue = partnerProblem(item);
        if (issue) {
          card.classList.add("is-invalid");
          const text = describeProblem({ sponsors: { partners: [item] } }, { ...issue, path: ["sponsors", "partners", 0, ...issue.path] }, lang);
          const fix = button(t("Fix: ", "需修改：") + text.slice(text.indexOf(": ") + 2), () => openPartner(index), "builder-partner-problem");
          info.append(fix);
        }
        const tools = node("div", "builder-partner-tools");
        const step = (by) => {
          const target = index + by;
          if (target < 0 || target >= list.length) return;
          move(list, index, target);
          changed();
          draw();
        };
        const up = button("↑", () => step(-1));
        up.disabled = index === 0;
        up.setAttribute("aria-label", t("Move earlier", "前移"));
        const down = button("↓", () => step(1));
        down.disabled = index === list.length - 1;
        down.setAttribute("aria-label", t("Move later", "后移"));
        const edit = button(t("Edit", "编辑"), () => openPartner(index));
        const remove = button(t("Delete", "删除"), async () => {
          if (!await confirmDeletion(t(`Delete “${nameOf(item)}”?`, `删除“${nameOf(item)}”？`),
            t("The partner is removed from the website draft. Publish to update the website.", "合作伙伴将从网站草稿中删除。发布后网站更新。"), t)) return;
          list.splice(list.indexOf(item), 1);
          changed();
          draw();
        }, "builder-remove");
        tools.append(up, down, edit, remove);
        card.append(logo, info, places, tools);
        grid.append(card);
      }
    }
    function host(url) {
      try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
    }

    // Asks for everything about a partner; nothing changes in the draft until Save.
    function openPartner(index) {
      const isNew = index < 0;
      const editing = isNew ? newPartner() : structuredClone(list[index]);
      const dialog = node("dialog", "builder-event-dialog builder-partner-dialog");
      const heading = isNew ? t("Add partner", "添加合作伙伴") : t("Edit partner", "编辑合作伙伴");
      dialog.setAttribute("aria-label", heading);
      const top = node("header", "builder-event-dialog-header");
      top.append(node("h2", "", heading));
      if (!isNew) top.append(node("p", "", nameOf(editing)));
      const body = node("div", "builder-event-dialog-body builder-partner-fields");
      const section = (label, ...children) => {
        const part = node("section", "builder-event-section");
        part.append(node("h3", "", label), ...children);
        return part;
      };
      const linkField = (key, label, placeholder, hint) => {
        const control = field(label, editing[key], (value) => { editing[key] = value.trim(); hint?.(); }, { type: "url", placeholder });
        return control;
      };
      const socialHint = node("small", "builder-partner-hint");
      const updateSocial = () => {
        socialHint.textContent = /^https:\/\//i.test(editing.social)
          ? t("Shown as: ", "显示为：") + socialName(editing.social)[lang === "zh" ? 1 : 0] : t("Instagram, RedNote, WeChat, LinkedIn and others", "Instagram、小红书、微信、LinkedIn 等");
      };
      updateSocial();
      const places = node("div", "builder-partner-choices");
      for (const [key, label, note] of [
        ["annual", tr(annualTitle(settings)), t("Fixed row, with the partner's name", "固定展示，并显示名称")],
        ["more", tr(settings.moreTitle || sponsorDefaults.moreTitle), t("Scrolling row of logos", "滚动展示标志")],
      ]) {
        const choice = toggle(label, editing[key], (value) => { editing[key] = value; });
        choice.classList.add("builder-partner-choice");
        choice.append(node("small", "", note));
        places.append(choice);
      }
      // Partner type: any, several or none of Sponsors, Organizations and Local Partners.
      const kinds = node("div", "builder-partner-choices builder-partner-kinds");
      for (const [key, label, note] of partnerTypes) {
        const choice = toggle(tr(label), (editing.types || []).includes(key), (value) => {
          const chosen = new Set(editing.types || []);
          if (value) chosen.add(key);
          else chosen.delete(key);
          editing.types = partnerTypes.map(([type]) => type).filter((type) => chosen.has(type));
        });
        choice.classList.add("builder-partner-choice");
        choice.append(node("small", "", tr(note)));
        kinds.append(choice);
      }
      // White or black box behind the logo, everywhere it shows.
      editing.background = partnerBackground(editing);
      const shade = node("div", "builder-partner-shades");
      shade.setAttribute("role", "radiogroup");
      shade.setAttribute("aria-label", t("Box background", "背景颜色"));
      // Uploaded logos are filed by partner type.
      const logoField = photoField(editing, false, undefined, () =>
        editing.types?.includes("organization") && !editing.types.includes("sponsor") ? "organizations" : "sponsors");
      const paint = () => {
        logoField.classList.toggle("is-dark", editing.background === "black");
        for (const option of shade.children) option.setAttribute("aria-checked", String(option.dataset.shade === editing.background));
      };
      for (const [value, label] of [["white", t("White", "白色")], ["black", t("Black", "黑色")]]) {
        const option = button("", () => { editing.background = value; paint(); }, "builder-partner-shade");
        option.setAttribute("role", "radio");
        option.dataset.shade = value;
        option.append(node("span", "builder-partner-swatch is-" + value), node("span", "", label));
        shade.append(option);
      }
      paint();
      const description = bilingual(editing, "body", t("Description (shown in the pop-up)", "简介（显示在弹窗中）"), true);
      for (const area of description.querySelectorAll("textarea")) area.rows = 7;
      const plain = (key, label, placeholder, max) =>
        field(label, editing[key], (value) => { editing[key] = value; }, { placeholder, maxLength: max });
      body.append(
        section(t("Logo", "标志"), logoField,
          node("p", "builder-partner-label", t("Box background", "背景颜色")), shade),
        section(t("Partner", "合作伙伴"),
          bilingual(editing, "title", t("Name", "名称")),
          description,
          node("p", "search-help", t("Start a new line for each paragraph. Long text scrolls in the pop-up.", "每段另起一行。较长的内容可在弹窗中滚动查看。"))),
        section(t("Links (optional)", "链接（可选）"),
          linkField("link", t("Website", "网站"), "https://www.example.com"),
          linkField("social", t("Social media", "社交媒体"), "https://www.instagram.com/…", updateSocial),
          socialHint),
        section(t("Contact & address (optional)", "联系方式与地址（可选）"),
          plain("contact", t("Contact (email, phone or a name)", "联系方式（邮箱、电话或联系人）"), "hello@example.com · (352) 555-0123", 200),
          plain("address", t("Address", "地址"), "1234 W University Ave, Gainesville, FL 32601", 300),
          node("p", "search-help", t("Email and phone become links. The address opens in Google Maps.", "邮箱和电话会变成链接，地址可在 Google 地图中打开。"))),
        section(t("Partner type", "合作伙伴类型"), kinds,
          node("p", "search-help", t("Tick any that apply. Types sort the list here; the home page is unchanged.", "可多选。类型用于此处的分类筛选，首页展示不变。"))),
        section(t("Show on the website", "在网站上显示"), places,
          node("p", "search-help", t("Leave both unchecked to keep the partner here without showing it.", "两项都不勾选：保留在此，但不在网站上显示。"))),
      );
      const footer = node("div", "builder-event-dialog-footer");
      const message = node("span", "builder-event-dialog-status");
      message.setAttribute("role", "status");
      const fixLink = (value) => value && !/^[a-z]+:\/\//i.test(value) ? "https://" + value : value;
      function problem() {
        editing.contact = (editing.contact || "").trim();
        editing.address = (editing.address || "").trim();
        editing.link = fixLink(editing.link);
        editing.social = fixLink(editing.social);
        const [en, zh] = editing.title.map((part) => part.trim());
        if (!en && !zh) return t("Enter the partner's name.", "请输入合作伙伴名称。");
        editing.title = [en || zh, zh || en];
        for (const key of ["link", "social"]) {
          try {
            if (editing[key] && new URL(editing[key]).protocol !== "https:") throw 0;
          } catch {
            return t("Links must be full web addresses starting with https://", "链接须为以 https:// 开头的完整网址。");
          }
        }
        return "";
      }
      function close(result) {
        if (pendingUploads) return (message.textContent = t("Wait for the upload to finish.", "请等待上传完成。"));
        if (result === "save") {
          const error = problem();
          if (error) return (message.textContent = error);
        }
        dialog.close(result);
      }
      footer.append(
        node("span", "builder-event-save-note", t("Changes save to the website draft.", "更改将保存到网站草稿。")),
        message,
        button(t("Cancel", "取消"), () => close("cancel"), "builder-event-cancel"),
        button(isNew ? t("Add partner", "添加") : t("Save", "保存"), () => close("save"), "builder-primary"),
      );
      eventEditorOpen = true;
      body.addEventListener("input", () => { message.textContent = ""; });
      body.addEventListener("change", () => { message.textContent = ""; });
      dialog.append(top, body, footer);
      container.append(dialog);
      dialog.addEventListener("cancel", (event) => {
        event.preventDefault();
        close("cancel");
      });
      dialog.addEventListener("close", () => {
        eventEditorOpen = false;
        if (dialog.returnValue === "save") {
          if (isNew) {
            list.push(editing);
            if (partnerFilter !== "all" && !groups[partnerFilter][1](editing)) partnerFilter = "all";
          } else list[index] = editing;
          changed();
        }
        dialog.remove();
        draw();
        const card = grid.querySelector(`[data-partner-index="${isNew ? list.length - 1 : index}"] .builder-partner-tools button:nth-child(3)`);
        (card || add).focus({ preventScroll: true });
      }, { once: true });
      dialog.showModal();
      body.querySelector("input:not([type=file])")?.focus();
    }

    // Headings, the contact button and the Partners page text are edited in the website
    // editor only; the dashboard tab just manages the partners.
    const more = node("div", "builder-partner-settings");
    if (inEditor) more.append(
      node("h3", "", t("Headings & partnership contact", "标题与合作联系")),
      toggle(t("Show partners on Home", "在首页显示合作伙伴"), !settings.hidden, (show) => {
        settings.hidden = !show;
        if (!focused) drawOutline();
        changed();
      }),
      bilingual(settings, "platinumTitle", t("Annual Partners heading", "年度合作伙伴标题"), false, annualTitle(settings), draw),
      bilingual(settings, "moreTitle", t("More Partners heading", "更多合作伙伴标题"), false, sponsorDefaults.moreTitle, draw),
      bilingual(settings, "action", t("Partners page button text", "合作伙伴页按钮文字"), false, sponsorDefaults.action),
      bilingual(settings, "contact", t("Contact message", "联系说明"), true, sponsorDefaults.contact),
      field(t("Contact email (defaults to site email)", "联系邮箱（默认使用网站邮箱）"), settings.email, (value) => { settings.email = value.trim(); },
        { type: "email", placeholder: draft.email }),
    );
    const intro = node("p", "search-help", inEditor
      ? t("Home and Partners share these partners. Tick where each one shows.", "首页和合作伙伴页共用这些合作伙伴。勾选每个伙伴的展示位置。")
      : t("Tick where each partner shows. Headings and other text are in Edit website. Publish site applies all changes in the shared website draft.",
        "勾选每个合作伙伴的展示位置。标题等文字请在“编辑网站”中修改。发布网站会应用共享草稿中的所有更改。"));
    box.append(intro, toolbar, filters, grid);
    if (inEditor) {
      if (page()?.slug === "sponsor") siteFields(more, "sponsor");
      siteFields(more, "partnerRows");
      box.append(more);
    }
    container.append(box);
    draw();
  }

  // The part of an event's picture that shows in the gallery circle (entry.coverCrop).
  // The whole picture stays in view, faded outside the circle, so any part of it can be chosen.
  function wheelCrop(entry) {
    const crop = node("fieldset", "builder-gallery-crop");
    const stage = node("div", "builder-gallery-crop-stage");
    const circle = node("div", "builder-gallery-crop-circle");
    const preview = node("img");
    preview.alt = t("Gallery circle preview", "相册圆形预览");
    preview.draggable = false;
    circle.append(preview);
    stage.append(circle);
    stage.tabIndex = 0;
    stage.setAttribute("role", "img");
    stage.setAttribute("aria-label", t("Drag to choose what shows in the circle. Scroll or pinch to zoom. Arrow keys move; plus and minus zoom.", "拖动选择圆圈内显示的部分，滚轮或双指捏合缩放。方向键移动，加减键缩放。"));
    const controls = node("div", "builder-gallery-crop-controls");
    const percent = node("output");
    // Known once the picture has loaded.
    let ratio, position, picture;
    const draw = () => {
      preview.style.cssText = galleryCropStyle(position);
      // 100% fills the circle.
      percent.textContent = ratio ? Number((position.zoom / fillCrop(ratio).zoom * 100).toPrecision(3)) + "%" : "";
    };
    const change = (value) => {
      if (!ratio) return;
      position = value;
      entry.coverCrop = { ...value };
      draw();
      changed();
    };
    const gesture = () => [50, 50, position.zoom * 100, position.x * 100, position.y * 100];
    const apply = ([, , zoom, x, y]) => change({ zoom: zoom / 100, x: x / 100, y: y / 100 });
    preview.onload = () => {
      ratio = preview.naturalWidth / preview.naturalHeight || 1;
      position = pictureCrop(entry.coverCrop, ratio);
      draw();
    };
    controls.append(node("p", "", t("Drag the picture to choose what shows in the circle. Scroll or pinch to zoom.", "拖动图片，选择圆圈内显示的部分。滚动鼠标滚轮或双指捏合可缩放。")));
    const actions = node("div", "builder-gallery-crop-actions");
    const zoom = (factor) => ratio && apply(zoomCoverCrop(gesture(), factor));
    const smaller = button("−", () => zoom(1 / 1.15));
    const larger = button("+", () => zoom(1.15));
    smaller.setAttribute("aria-label", t("Zoom out", "缩小"));
    larger.setAttribute("aria-label", t("Zoom in", "放大"));
    actions.append(smaller, percent, larger,
      button(t("Whole picture", "显示整张图片"), () => change(wholeCrop(ratio || 1))),
      button(t("Fill the circle", "填满圆圈"), () => change(fillCrop(ratio || 1))));
    controls.append(actions);
    bindCoverCrop(stage, () => position ? gesture() : [50, 50, 100, 0, 0], apply, circle);
    crop.append(node("legend", "", t("Gallery circle crop", "相册圆形裁剪")), stage, controls);
    const show = (source) => {
      crop.hidden = !source;
      // A crop belongs to one picture. Another picture starts by filling the circle.
      const current = wheelPicture(entry)?.image || "";
      if (picture !== undefined && picture !== current) delete entry.coverCrop;
      picture = current;
      ratio = position = undefined;
      if (source) preview.src = source;
      else preview.removeAttribute("src");
      draw();
    };
    return { crop, show };
  }

  // The picture an event shows on the wheel: its own wheel picture, else the poster, else its first photo.
  function wheelPicture(entry) {
    const { poster, photos } = eventPictures(entry);
    return [entry.wheelPhoto, poster, ...(photos || [])].find((item) => item?.image);
  }
  function wheelSource(entry) {
    const photo = wheelPicture(entry);
    return photo ? images[photo.image] || photo.image : "";
  }

  function eventFolderPicker(entry) {
    const label = t("Link Event Folder", "关联活动文件夹");
    const field = node("label", "builder-field builder-event-folder", node("span", "", t(label + ":", label + "：")));
    const select = node("select");
    select.setAttribute("aria-label", label);
    field.append(select, node("span", "builder-event-note", t("Published images in this folder appear in the event gallery.", "此文件夹中已公开的图片会显示在活动相册中。")));
    select.disabled = true;
    const addOption = (value, name, disabled = false) => {
      const option = node("option", "", name);
      option.value = value;
      option.disabled = disabled;
      select.append(option);
    };
    addOption("", t("Loading event folders…", "正在加载活动文件夹…"));
    api("library").then(({ folders }) => {
      const eventFolders = folders.filter(folder => folder.category === "events" && !folder.isCategory);
      eventFolders.sort((a, b) => (b.day || "").localeCompare(a.day || "") || a.name.localeCompare(b.name));
      const selectedFolder = entry.mediaFolder || eventFolders.find(folder => folder.id === entry.eventKey)?.id || "";
      const linked = new Set(eventCalendar().items.map(event => event.mediaFolder || event.eventKey).filter(Boolean));
      for (const folder of eventFolders) {
        const used = linked.has(folder.id) && folder.id !== selectedFolder;
        const date = folder.day ? " · " + folder.day : "";
        const suffix = used ? t(" (linked)", "（已关联）") : "";
        addOption(folder.id, folder.name + date + suffix, used);
      }
      select.value = eventFolders.some(folder => folder.id === selectedFolder) ? selectedFolder : "";
      select.options[0].textContent = t("Use automatically created folder", "使用自动创建的文件夹");
      select.disabled = false;
    }).catch(() => { select.options[0].textContent = t("Could not load folders. Reopen this event to retry.", "无法加载文件夹，请重新打开此活动重试。"); });
    select.onchange = () => {
      if (select.value) {
        entry.mediaFolder = select.value;
        entry.folderOnly = true;
      } else {
        delete entry.mediaFolder;
        delete entry.folderOnly;
      }
      changed();
    };
    return field;
  }

  // The look of an event: every design as it appears, or one picked from the title.
  function stylePicker(entry) {
    const t = (en, zh) => lang === "zh" ? zh : en;
    const group = node("fieldset", "builder-event-styles");
    const grid = node("div");
    const draw = () => {
      grid.replaceChildren();
      for (const key of ["", ...Object.keys(eventStyles)]) {
        const look = key || styleFor(entry.title);
        const choice = button("", () => {
          if (key) entry.style = key;
          else delete entry.style;
          draw();
          grid.children[key ? Object.keys(eventStyles).indexOf(key) + 1 : 0].focus();
          changed();
        });
        const sample = node("span", "ev");
        sample.innerHTML = styleSeal(look);
        const { paper, ink, edge } = eventStyles[look];
        for (const [name, value] of Object.entries({ paper, ink, edge })) sample.style.setProperty("--" + name, value);
        choice.append(sample, node("small", "", key ? t(...eventStyles[key].name) : t("Automatic", "自动")));
        choice.setAttribute("aria-pressed", String((entry.style || "") === key));
        grid.append(choice);
      }
    };
    draw();
    group.append(node("legend", "", t("Event design", "活动样式")),
      node("p", "search-help", t("The icon, colours and frame on the calendar. Automatic chooses from the title.", "日历上的图标、颜色和边框。“自动”会根据标题选择。")), grid);
    return group;
  }

  function calendarEditor(container) {
    const calendar = eventCalendar();
    if (eventsOnly) {
      container.append(collection(calendar.items, "calendar", 60));
      return;
    }
    const settings = { ...calendarDefaults, ...calendar };
    const option = (key, label) => toggle(label, settings[key], value => {
      calendar[key] = value;
      changed();
    });
    const interval = field("Seconds per slide (2–60)", settings.seconds, value => {
      calendar.seconds = Number(value);
    }, { type: "number" });
    const input = interval.querySelector("input");
    input.min = 2;
    input.max = 60;
    const section = (title, open = false) => {
      const box = node("details", "builder-item builder-calendar-part");
      box.open = open;
      const fields = node("div", "builder-item-fields");
      box.append(node("summary", "", title), fields);
      return [box, fields];
    };
    const [display, controls] = section("Display & timing");
    controls.append(option("compact", "Compact layout"), option("autoplay", "Play slides automatically"), interval);

    // Upcoming events: every upcoming event, each with its own switch for the website.
    const [upcomingBox, upcomingFields] = section("Upcoming events", true);
    const upcomingList = node("ul", "builder-upcoming-list");
    const texts = (...fields) => {
      const box = node("details", "builder-calendar-texts");
      box.append(node("summary", "", "Headings & messages"), ...fields);
      return box;
    };
    upcomingFields.append(
      option("showUpcoming", "Show upcoming events"),
      node("h4", "builder-calendar-subhead", "Upcoming events on the website"),
      upcomingList,
      texts(
        bilingual(calendar, "calendarTitle", "Calendar heading (Events page)", false, calendarDefaults.calendarTitle),
        bilingual(calendar, "upcomingTitle", "Upcoming heading", false, calendarDefaults.upcomingTitle),
        bilingual(calendar, "upcomingEmpty", "No upcoming events message", false, calendarDefaults.upcomingEmpty),
      ),
    );

    // Gallery: an ordered list of up to 10 events, chosen from all events.
    const [galleryBox, galleryFields] = section("Gallery", true);
    const chosenHead = node("h4", "builder-calendar-subhead");
    const chosenList = node("ol", "builder-gallery-chosen");
    const poolList = node("ul", "builder-gallery-pool");
    galleryFields.append(
      option("showGallery", "Show gallery"),
      chosenHead,
      node("p", "search-help", `Drag events here, or use + Add. Drag to reorder: the first one shows first. Up to ${galleryLimit}.`),
      chosenList,
      node("h4", "builder-calendar-subhead", "All events"),
      poolList,
      texts(
        bilingual(calendar, "galleryTitle", "Gallery heading (Home)", false, calendarDefaults.galleryTitle),
        bilingual(calendar, "galleryEmpty", "Empty gallery message", false, calendarDefaults.galleryEmpty),
      ),
    );
    if (!pageId) siteFields(galleryFields, "posts");

    const [dreamBox, dreamFields] = section("Dream Events (Events page)");
    calendar.dreams = dreamList(calendar.dreams);
    dreamFields.append(
      option("showDreams", "Show Dream Events"),
      node("p", "search-help", "Signed-in members vote each idea up or down. The page ranks them live, one per line, by votes up less votes down. Votes stay with an idea when you edit it."),
      texts(
        bilingual(calendar, "dreamTitle", "Dream Events heading", false, calendarDefaults.dreamTitle),
        bilingual(calendar, "dreamIntro", "Dream Events introduction", true, calendarDefaults.dreamIntro),
      ),
      collection(calendar.dreams, "dream", dreamLimit),
    );

    const eventLabel = (item) => {
      const info = schedule(item);
      const label = node("span", "builder-calendar-event");
      label.append(node("strong", "", (item.title[0] || item.title[1] || "Untitled").trim()));
      const meta = [item.day || "No date", validTime(info.start) ? info.start : ""].filter(Boolean).join(" · ");
      label.append(node("small", "", meta));
      return label;
    };
    const chip = (text, kind = "") => node("span", "builder-calendar-chip " + kind, text);
    const now = () => new Date();
    const isUpcoming = (item) => groupEvents([item], now(), true).upcoming.length > 0;
    const hasPictures = (item) => Boolean(item.mediaFolder || eventPictures(item).poster?.image || item.photos?.some(photo => photo.image));

    function drawUpcoming() {
      upcomingList.replaceChildren();
      const { upcoming } = groupEvents(calendar.items, now(), true);
      if (!upcoming.length) upcomingList.append(node("li", "builder-calendar-empty", "No upcoming events. Add one under Dated events below."));
      for (const item of upcoming) {
        const row = node("li", "builder-calendar-row");
        const named = namedEvent(item);
        const show = toggle("Show on website", named && !item.hidden, (value) => {
          item.hidden = !value;
          drawOutline();
          changed();
        });
        show.querySelector("input").disabled = !named;
        row.append(eventLabel(item), named ? show : chip("Rename it to show", "muted"));
        upcomingList.append(row);
      }
    }

    // The saved list, or (before anyone has edited it) what the site shows today.
    const currentRefs = () => Array.isArray(calendar.gallery)
      ? calendar.gallery.filter((ref) => calendar.items.some((item) => eventRef(item) === ref))
      : galleryEvents(calendar).map((item) => eventRef(item) || item);
    const findRef = (ref) => typeof ref === "string" ? calendar.items.find((item) => eventRef(item) === ref) : ref;
    // Gives an event a lasting id. Reusing its folder id keeps its media folder linked.
    const ensureRef = (item) => eventRef(item) || (item.eventKey = item.mediaFolder || crypto.randomUUID());
    function setGallery(items) {
      calendar.gallery = [...new Set(items.map(ensureRef))].slice(0, galleryLimit);
      changed();
      drawGallery();
    }
    // Each gallery event can have its own wheel picture and crop. Panels are kept between
    // redraws so crops and uploads keep working while the list refreshes.
    const pictureEditors = new Map();
    const openEditors = new Set();
    function fillThumb(thumb, item) {
      const source = wheelSource(item);
      let img = thumb.querySelector("img");
      if (!source) return img?.remove();
      if (!img) {
        img = node("img");
        img.alt = "";
        img.onerror = () => img.remove();
        thumb.append(img);
      }
      if (img.getAttribute("src") !== source) img.src = source;
      img.style.cssText = galleryCropStyle(item.coverCrop);
    }
    function pictureEditor(item) {
      if (pictureEditors.has(item)) return pictureEditors.get(item);
      const panel = node("div", "builder-wheel-editor");
      item.wheelPhoto ??= { image: "", alt: ["", ""], caption: ["", ""] };
      const { crop, show } = wheelCrop(item);
      const refresh = () => show(wheelSource(item));
      const picker = photoField(item.wheelPhoto, true, () => refresh());
      panel.append(
        node("p", "search-help", "Picture on the wheel. Leave it empty to use the event's poster."),
        picker, crop,
      );
      refresh();
      // Changes here only update the row's thumbnail: redrawing the list would interrupt a drag.
      const syncThumb = () => setTimeout(() => {
        const thumb = panel.closest(".builder-calendar-row")?.querySelector(".builder-wheel-thumb");
        if (thumb) fillThumb(thumb, item);
      });
      for (const type of ["change", "pointermove", "wheel", "keydown", "click"]) panel.addEventListener(type, syncThumb, { passive: true });
      pictureEditors.set(item, panel);
      return panel;
    }
    let dragging = null;
    function dropIndex(event) {
      const rows = [...chosenList.querySelectorAll(".builder-calendar-row")];
      const after = rows.findIndex((row) => event.clientY < row.getBoundingClientRect().top + row.offsetHeight / 2);
      return after === -1 ? rows.length : after;
    }
    function drawGallery() {
      const chosen = currentRefs().map(findRef).filter(Boolean);
      chosenHead.textContent = `In the gallery (${chosen.length} / ${galleryLimit})`;
      chosenList.replaceChildren();
      poolList.replaceChildren();
      if (!chosen.length) chosenList.append(node("li", "builder-calendar-empty", "No events in the gallery yet."));
      chosen.forEach((item, index) => {
        const row = node("li", "builder-calendar-row is-draggable");
        row.draggable = true;
        row.ondragstart = (event) => {
          dragging = { item, from: index };
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", item.title[0] || "event");
          row.classList.add("is-dragging");
        };
        row.ondragend = () => row.classList.remove("is-dragging");
        const handle = node("span", "builder-drag-handle", "⠿");
        handle.setAttribute("aria-hidden", "true");
        const tools = node("span", "builder-calendar-tools");
        const step = (by) => () => {
          const next = [...chosen];
          next.splice(index + by, 0, next.splice(index, 1)[0]);
          setGallery(next);
        };
        const up = button("↑", step(-1));
        up.disabled = index === 0;
        up.setAttribute("aria-label", "Move up");
        const down = button("↓", step(1));
        down.disabled = index === chosen.length - 1;
        down.setAttribute("aria-label", "Move down");
        const remove = button("✕", () => setGallery(chosen.filter((other) => other !== item)));
        remove.setAttribute("aria-label", "Remove from gallery");
        tools.append(up, down, remove);
        const label = eventLabel(item);
        label.prepend(node("span", "builder-gallery-number", String(index + 1)));
        const thumb = node("span", "builder-wheel-thumb");
        fillThumb(thumb, item);
        const open = openEditors.has(item);
        const edit = button(open ? "Done" : "Edit picture", () => {
          if (openEditors.has(item)) openEditors.delete(item);
          else openEditors.add(item);
          drawGallery();
        }, "builder-calendar-add builder-wheel-edit");
        edit.setAttribute("aria-expanded", String(open));
        tools.prepend(edit);
        row.append(handle, thumb, label);
        if (!hasPictures(item)) row.append(chip("No photos yet", "warning"));
        if (isUpcoming(item)) row.append(chip("Upcoming"));
        row.append(tools);
        if (open) {
          row.draggable = false;
          row.classList.remove("is-draggable");
          row.append(pictureEditor(item));
        }
        chosenList.append(row);
      });
      const full = chosen.length >= galleryLimit;
      const pool = [...calendar.items].filter((item) => namedEvent(item) && validDay(item.day))
        .sort((a, b) => (b.day + (b.start || "")).localeCompare(a.day + (a.start || "")));
      for (const item of pool) {
        const inGallery = chosen.includes(item);
        const row = node("li", "builder-calendar-row" + (inGallery ? " is-chosen" : " is-draggable"));
        row.draggable = !inGallery && !full;
        row.ondragstart = (event) => {
          dragging = { item, from: -1 };
          event.dataTransfer.effectAllowed = "copy";
          event.dataTransfer.setData("text/plain", item.title[0] || "event");
        };
        row.append(eventLabel(item));
        if (isUpcoming(item)) row.append(chip("Upcoming"));
        if (inGallery) row.append(chip("In gallery", "done"));
        else {
          const add = button("+ Add", () => setGallery([...chosen, item]), "builder-calendar-add");
          add.disabled = full;
          if (full) add.title = `The gallery holds up to ${galleryLimit} events`;
          row.append(add);
        }
        poolList.append(row);
      }
      if (!pool.length) poolList.append(node("li", "builder-calendar-empty", "Name an event under Dated events to add it here."));
    }
    chosenList.ondragover = (event) => {
      if (!dragging || (dragging.from === -1 && currentRefs().length >= galleryLimit)) return;
      event.preventDefault();
      chosenList.classList.add("is-drop-target");
    };
    chosenList.ondragleave = () => chosenList.classList.remove("is-drop-target");
    chosenList.ondrop = (event) => {
      event.preventDefault();
      chosenList.classList.remove("is-drop-target");
      if (!dragging) return;
      const chosen = currentRefs().map(findRef).filter(Boolean);
      let at = dropIndex(event);
      if (dragging.from !== -1) {
        chosen.splice(dragging.from, 1);
        if (at > dragging.from) at--;
      }
      chosen.splice(at, 0, dragging.item);
      dragging = null;
      setGallery(chosen);
    };
    // Dragging an event back to All events takes it out of the gallery.
    poolList.ondragover = (event) => {
      if (dragging?.from >= 0) event.preventDefault();
    };
    poolList.ondrop = (event) => {
      event.preventDefault();
      if (dragging?.from >= 0) setGallery(currentRefs().map(findRef).filter((item) => item && item !== dragging.item));
      dragging = null;
    };
    refreshCalendarLists = () => {
      if (!upcomingBox.isConnected) return (refreshCalendarLists = null);
      // Don't move the picture editor while someone is using it.
      if ([...pictureEditors.values()].some((panel) => panel.contains(document.activeElement))) return;
      drawUpcoming();
      drawGallery();
    };
    drawUpcoming();
    drawGallery();

    container.append(
      toggle("Show calendar on Home and Events", !calendar.hidden, show => {
        calendar.hidden = !show;
        drawOutline();
        changed();
      }),
      upcomingBox,
      galleryBox,
      dreamBox,
      display,
      node("p", "search-help", "Publish once to update Home and Events. Posters appear on event cards. Edit dates, posters and photos under Dated events."),
      collection(calendar.items, "calendar", 60),
    );
  }

  function collection(items, type, max, label, eventPhotos = false) {
    const group = node("div", "builder-collection");
    const name = itemNames[type];
    const list = node("div", "builder-items");
    const directory = type === "directory";
    const grouped = eventsOnly && type === "calendar";
    const add = button(grouped ? t("+ Add event", "+ 添加活动") : "+ Add " + name, () => {
      if (grouped) return draw(items.length, newItem(type));
      if (directory) items[blockId("entry")] = { title: ["New entry", "新项目"], body: ["", ""], link: "" };
      else items.push(newItem(type));
      draw(keys().length - 1);
      list.querySelector("details[open] input")?.focus();
      changed();
    }, "builder-add");
    if (!grouped) group.append(node("h3", "", label || { events: "Event cards", calendar: "Dated events", dream: "Ideas to vote on", gallery: "Photos", resources: "Resource links", directory: "Directory entries" }[type]));
    if (!grouped && (type === "calendar" || type === "events"))
      group.append(node("p", "search-help", "Rename New event / 新活动 to show it on the website."));
    if (grouped) {
      const toolbar = node("div", "builder-events-toolbar");
      toolbar.append(node("p", "", t("Publish site applies all changes in the shared website draft.", "发布网站会应用共享草稿中的所有更改。")), add);
      group.append(toolbar, list);
    }
    else group.append(list, add);
    draw();
    return group;

    function keys() {
      return Object.keys(items);
    }

    function draw(open = -1, newEvent) {
      list.replaceChildren();
      let entries = keys().map((key, index) => ({ key, entry: items[key], index }));
      const sections = new Map();
      if (grouped) {
        const { upcoming, past } = groupEvents(items, new Date(), true);
        const undated = items.filter(event => !validDay(event.day));
        if (newEvent) undated.push(newEvent);
        entries = [];
        for (const [groupKey, heading, events] of [
          ["upcoming", t("Upcoming Events", "即将举行的活动"), upcoming],
          ["past", t("Past Events", "往期活动"), past],
          ["undated", t("Undated Events", "未标注日期的活动"), undated],
        ]) {
          if (groupKey === "undated" && !events.length) continue;
          const section = node("section", "builder-event-list");
          const header = node("div", "builder-event-list-heading");
          header.append(node("h3", "", heading), node("span", "", t(
            events.length + (events.length === 1 ? " event" : " events"),
            events.length + " 场活动",
          )));
          section.append(header);
          if (!events.length) section.append(node("p", "builder-event-empty", t("No events.", "暂无活动。")));
          list.append(section);
          sections.set(groupKey, { section, terms: new Map() });
          for (const entry of events) entries.push({ entry, index: entry === newEvent ? items.length : items.indexOf(entry), groupKey });
        }
      }
      add.disabled = Object.keys(items).length >= max;
      for (const { key, entry, index, groupKey } of entries) {
        const details = grouped ? null : node("details", "builder-item");
        if (details) details.open = index === open || (!grouped && openItem === type + "-" + index);
        if (details?.open && open < 0) requestAnimationFrame(() => details.scrollIntoView({ block: "start" }));
        const summary = node("summary", "", itemTitle());
        const actions = orderActions(index, entries.length, (destination) => {
          if (directory) {
            const all = Object.entries(items);
            const ids = Object.keys(items);
            move(all, ids.indexOf(key), ids.indexOf(entries[destination].key));
            for (const id of Object.keys(items)) delete items[id];
            for (const [id, value] of all) items[id] = value;
          } else {
            move(items, index, destination);
          }
          draw(destination);
          changed();
        }, async () => {
          if (type === "calendar" && !await confirmDeletion(
            t(`Delete “${title(entry.title)}”?`, `删除“${title(entry.title)}”？`),
            t("The event will be removed from the website when you publish.", "发布后，该活动将从网站移除。"),
            t,
          )) return;
          if (directory) delete items[key];
          else items.splice(index, 1);
          draw();
          changed();
        });
        function buildFields(entry) {
          const contents = node("div", "builder-item-fields");
          if (!grouped) contents.append(actions);
          if (type === "gallery") {
            contents.append(photoField(entry, eventPhotos), bilingual(entry, "caption", "Caption", true, undefined, rename));
          } else {
            const titleField = bilingual(entry, "title", type === "sponsor" ? "Partner name" : "Title", false, undefined, rename);
            const details = grouped ? node("section", "builder-event-section") : contents;
            if (grouped) details.append(node("h3", "", t("Event details", "活动详情")));
            details.append(titleField);
            if (type === "calendar") {
              Object.assign(entry, schedule(entry));
              if (entry.poster === undefined) {
                const { poster, photos } = eventPictures(entry);
                entry.poster = poster || newItem("gallery");
                entry.photos = photos;
              }
              details.append(stylePicker(entry));
              const poster = node("fieldset", "builder-event-poster");
              const { crop, show } = wheelCrop(entry);
              const posterField = photoField(entry.poster, grouped, source => {
                show(entry.wheelPhoto?.image ? wheelSource(entry) : source);
              }, () => "event-posters");
              poster.append(node("legend", "", t("Poster", "活动海报")), posterField, crop);
              if (grouped) {
                const media = node("section", "builder-event-section builder-event-media");
                media.append(poster, eventFolderPicker(entry));
                contents.append(media, details);
              } else contents.prepend(poster, eventFolderPicker(entry));
              details.append(toggle("Show this event", !entry.hidden, show => {
                entry.hidden = !show;
                rename();
                changed();
              }));
              const timing = grouped ? node("div", "builder-event-timing") : details;
              timing.append(
                field("Event date (Gainesville)", entry.day, (day) => { entry.day = day; rename(); }, { type: "date" }),
                field("Start time (Gainesville)", entry.start, value => { entry.start = value; rename(); }, { type: "time" }),
                field("End time (optional)", entry.end, value => { entry.end = value; }, { type: "time" }),
              );
              if (grouped) details.append(timing);
              details.append(bilingual(entry, "details", "Location"));
            }
            details.append(bilingual(entry, "body", "Description", true));
            if (directory) {
              const label = node("label", "builder-field", node("span", "", "Resource group"));
              const select = node("select");
              for (const [key, group] of Object.entries(resourceGroups)) select.add(new Option(group.title[0], key));
              select.value = resourceGroup(key, entry);
              select.onchange = () => {
                entry.group = select.value;
                changed();
              };
              label.append(select);
              contents.append(label);
            }
            if (type === "events") contents.append(bilingual(entry, "date", "When & where"));
            if (type === "dream") contents.append(stylePicker(entry), node("p", "search-help", "A picture is optional. It replaces the drawing on the card."));
            if (type !== "resources" && type !== "calendar") contents.append(photoField(entry));
            if (type === "dream") return contents;
            const registration = grouped ? node("details", "builder-item builder-event-optional") : contents;
            const links = grouped ? node("div", "builder-event-registration") : registration;
            links.append(["directory", "resources"].includes(type) ? linkField(entry) : urlField(entry));
            if (type === "calendar") links.append(
              bilingual(entry, "linkLabel", "Link text (optional)"),
              bilingual(entry, "deadline", "Registration deadline (optional)"),
            );
            if (grouped) {
              registration.append(node("summary", "", t("Registration and links", "报名与链接")), links);
              contents.append(registration);
            }
            if (type === "calendar") contents.append(
              collection(entry.photos, "gallery", 40, t("Gallery photos", "相册照片"), grouped),
            );
          }
          return contents;
        }
        if (grouped) {
          const { section, terms } = sections.get(groupKey);
          const term = eventTerm(entry.day, t);
          if (!terms.has(term)) {
            const termSection = node("section", "builder-event-term");
            if (term) termSection.append(node("h4", "", term));
            section.append(termSection);
            terms.set(term, termSection);
          }
          const row = node("div", "builder-event-row" + (groupKey === "past" ? " is-past" : ""));
          row.dataset.eventIndex = index;
          const metadata = node("div", "builder-event-row-meta");
          if (validDay(entry.day)) {
            const date = node("time", "builder-event-date");
            date.dateTime = entry.day;
            const parts = new Intl.DateTimeFormat(t("en-US", "zh-CN"), {
              timeZone: "UTC", month: "short",
            }).format(new Date(entry.day + "T12:00:00Z"));
            date.append(node("span", "", parts), node("strong", "", entry.day.slice(-2)));
            date.setAttribute("aria-label", entry.day);
            metadata.append(date);
          }
          const info = node("div", "builder-event-row-info");
          info.append(node("strong", "", entry.title[lang === "zh" ? 1 : 0] || title(entry.title)));
          const details = [eventTime(entry, lang === "zh"), schedule(entry).details[lang === "zh" ? 1 : 0]].filter(Boolean);
          if (details.length) info.append(node("span", "", details.join(" · ")));
          if (!namedEvent(entry)) info.append(node("small", "builder-event-tag", t("Rename to show", "改名后显示")));
          else if (entry.hidden) info.append(node("small", "builder-event-tag", t("Hidden on website", "网站上已隐藏")));
          if (!namedEvent(entry) || entry.hidden) row.classList.add("is-hidden");
          metadata.append(info);
          row.append(metadata);
          const controls = node("div", "builder-event-row-actions");
          const edit = button(t("Edit", "编辑"), openEditor);
          const remove = actions.querySelector(".builder-remove");
          remove.textContent = t("Delete", "删除");
          controls.append(edit, remove);
          row.append(controls);
          terms.get(term).append(row);
          if (index === open) openEditor();

          function openEditor() {
            const dialog = node("dialog", "builder-event-dialog");
            const heading = t("Edit event", "编辑活动");
            dialog.setAttribute("aria-label", heading);
            const top = node("header", "builder-event-dialog-header");
            top.append(node("h2", "", heading));
            if (namedEvent(entry)) top.append(node("p", "", title(entry.title)));
            const editing = structuredClone(entry);
            const footer = node("div", "builder-event-dialog-footer");
            const message = node("span", "builder-event-dialog-status");
            message.setAttribute("role", "status");
            function closeEditor(result) {
              if (pendingUploads) {
                message.textContent = t("Wait for the upload to finish.", "请等待上传完成。");
                return;
              }
              dialog.close(result);
            }
            footer.append(
              node("span", "builder-event-save-note", t("Changes save to the website draft.", "更改将保存到网站草稿。")),
              message,
              button(t("Cancel", "取消"), () => closeEditor("cancel"), "builder-event-cancel"),
              button(t("Save", "保存"), () => closeEditor("save"), "builder-primary"),
            );
            eventEditorOpen = true;
            const body = buildFields(editing);
            body.classList.add("builder-event-dialog-body");
            dialog.append(top, body, footer);
            inspector.append(dialog);
            dialog.addEventListener("cancel", event => {
              event.preventDefault();
              closeEditor("cancel");
            });
            dialog.addEventListener("close", () => {
              eventEditorOpen = false;
              if (dialog.returnValue === "save") {
                items[index] = editing;
                changed();
              }
              dialog.remove();
              draw();
              const trigger = list.querySelector(`[data-event-index="${index}"] .builder-event-row-actions button`) || add;
              trigger.focus({ preventScroll: true });
            }, { once: true });
            dialog.showModal();
          }
        } else {
          details.append(summary, buildFields(entry));
          list.append(details);
        }

        function itemTitle() {
          if (type === "events" || type === "calendar") {
            const label = [entry.day, entry.start, title(entry.title)].filter(Boolean).join(" · ");
            return !entry.hidden && namedEvent(entry) ? label : label + " (not shown)";
          }
          return type === "gallery" && !entry.caption?.some(Boolean) ? "Photo " + (index + 1) : title(entry.title || entry.caption);
        }
        function rename() { summary.textContent = itemTitle(); }
      }
    }
  }

  function urlField(item) {
    return field("Link URL (optional)", item.link, (value) => { item.link = value.trim(); }, { type: "url" });
  }

  // `shelf` names the media library category that uploads are filed under.
  function photoField(item, compact = false, previewChanged, shelf = () => "") {
    const group = node("div", "builder-photo");
    const preview = node("img", "builder-photo-preview");
    preview.alt = "";
    const upload = node("input");
    upload.type = "file";
    upload.accept = "image/jpeg,image/png,image/webp,image/avif";
    const label = node("label", "builder-upload", node("span", "", "Upload photo"));
    const note = node("span", "builder-upload-note");
    note.setAttribute("role", "status");
    const remove = button("Remove photo", () => applyPhoto(""), "builder-remove");
    label.append(upload);
    if (!access.upload) {
      upload.disabled = true;
      label.setAttribute("aria-disabled","true");
      label.title = lang === "zh" ? "无上传权限" : "Upload permission required";
    }
    const t = (en, zh) => (lang === "zh" ? zh : en);
    const choose = button(
      t("Choose from media library", "从媒体库选择"),
      () => {
        pickPhoto(access, t, selectLibraryPhoto);
      },
      "builder-add",
    );
    const address = node("input");
    address.type = "text";
    address.placeholder = "https://ufcsa.org/media/…";
    address.value = item.image || "";
    const urlLabel = node("label", "builder-field", node("span", "", t("Image URL", "图片网址")));
    urlLabel.append(address);
    let changeId = 0;
    const id = mediaId(item.image);
    if (id) {
      if (!photoNames.has(id))
        photoNames.set(
          id,
          resolvePhoto(id).catch(() => null),
        );
      photoNames.get(id).then((photo) => {
        if (photo && !changeId && address !== document.activeElement)
          address.value = location.origin + photo.url;
      });
    }
    address.oninput = async () => {
      const value = address.value.trim();
      const current = ++changeId;
      note.textContent = "";
      const name = localPhotoName(value);
      if (name) {
        note.textContent = t("Checking media…", "正在检查图片…");
        pendingUploads++;
        publishButton.disabled = true;
        try {
          const photo = await resolvePhoto(name);
          if (changeId === current) await selectLibraryPhoto(photo, current);
        } catch {
          if (changeId === current)
            note.textContent = t(
              "No matching photo. The previous image is unchanged.",
              "未找到此图片，已保留之前的图片。",
            );
        } finally {
          pendingUploads--;
          publishButton.disabled = !access.publish || pendingUploads > 0;
        }
      } else if (!value || bundledPhotos.includes(value) || /^https:\/\//i.test(value)) {
        applyPhoto(value, value);
      } else note.textContent = t("Enter a media URL or HTTPS link.", "请输入媒体网址或 HTTPS 链接。");
    };
    function localPhotoName(value) {
      try {
        const url = new URL(value, location.origin);
        if (url.origin === location.origin || url.origin === "https://ufcsa.org")
          return /^\/media\/([a-z0-9-]+(?:\/[a-z0-9-]+)*)$/.exec(url.pathname)?.[1];
      } catch {}
    }
    async function selectLibraryPhoto(photo, current = ++changeId) {
      photoNames.set(photo.id, Promise.resolve(photo));
      if (!photo.published && !images[photo.path]) {
        const res = await fetch("/api/media/" + photo.id, { headers: auth });
        if (!res.ok) throw Error(t("Photo unavailable", "图片不可用"));
        const blob = await res.blob();
        if (current !== changeId || dead) return;
        images[photo.path] = URL.createObjectURL(blob);
      }
      applyPhoto(photo.path, location.origin + photo.url);
      if (!photo.published) note.textContent = t("Private until published.", "发布前仅限后台查看。");
    }
    if (compact) {
      group.classList.add("builder-photo-compact");
      const controls = node("div", "builder-photo-controls");
      const actions = node("div", "builder-photo-actions");
      actions.append(choose, remove);
      controls.append(actions, label, urlLabel, note);
      group.append(preview, controls);
    } else {
      group.append(preview, choose, urlLabel, label, remove, note,
        bilingual(item, "alt", "Image description (optional)"));
    }
    syncPhoto();
    upload.onchange = async () => {
      const file = upload.files[0];
      if (!file) return;
      upload.disabled = true;
      pendingUploads++;
      publishButton.disabled = true;
      note.textContent = "Uploading…";
      try {
        const converted = await optimizeImage(file, { t });
        const response = await fetch("/api/media?folder=" + shelf(), {
          method: "POST",
          headers: { ...auth, "Content-Type": converted.type },
          body: converted,
        });
        if (response.status === 401 || response.status === 403)
          throw new Error("Sign in again to upload a photo.");
        if (!response.ok) throw new Error("Upload failed. Try a smaller photo.");
        const { path } = await response.json();
        if (dead) return;
        images[path] = URL.createObjectURL(converted);
        applyPhoto(path);
        photoControls.get(item)?.();
        note.textContent = "Photo added to draft.";
      } catch (error) {
        note.textContent = error.message;
        if (!group.isConnected && !dead) setStatus(error.message, true);
      } finally {
        upload.disabled = false;
        upload.value = "";
        pendingUploads--;
        publishButton.disabled = !access.publish || pendingUploads > 0;
      }
    };
    photoControls.set(item, syncPhoto);
    return group;

    function applyPhoto(path, display = path) {
      changeId++;
      note.textContent = "";
      address.value = display;
      item.image = path;
      syncPhoto();
      changed();
    }
    function syncPhoto() {
      const path = item.image;
      const source = images[path] || (/^(?:https:\/\/|\/(?!\/))/i.test(path || "") ? path : "");
      preview.dataset.photo = path || "";
      preview.hidden = !source;
      if (source) preview.src = source;
      else preview.removeAttribute("src");
      remove.hidden = !source;
      previewChanged?.(source);
    }
  }
}
