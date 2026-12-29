import { calendarDefaults, dreamList, eventPictures, galleryCropStyle, galleryEvents, galleryLimit, groupEvents, pictureCrop, schedule, eventTime, validInterval } from "./event-calendar.js";
import { bundledPhotos, mediaId } from "./layout.js";
import { calendarExport, calendarRange, eventLink, eventMap, eventText } from "./event-actions.js";
import { bindPlanner, plannerHtml } from "./event-planner.js";
import { bindDreams, dreamsHtml } from "./dream-events.js";
import { bindLanterns, lanternsHtml, sceneHtml } from "./event-lanterns.js";

const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const https = (value) => /^https:\/\//i.test(value);

function photosFor(photos, images) {
  return photos.filter(({ image }) =>
    bundledPhotos.includes(image) || mediaId(image) || /^\/media\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(image) || https(image)
  ).map((photo) => ({ ...photo, src: images[photo.image] || photo.image }));
}
const dateFormats = ["en-US", "zh-CN"].map(locale => new Intl.DateTimeFormat(locale, {
  timeZone: "UTC", year: "numeric", month: "short", day: "numeric", weekday: "short",
}));

function albumWheel(albums) {
  // Repeat short album lists around the wheel so neighboring covers stay on the visible arc.
  const slots = albums.length > 1 ? galleryLimit : 1;
  const step = 360 / slots;
  const thumb = Math.min(16, 400 / slots);
  const point = (radius, angle) => {
    const radians = angle * Math.PI / 180;
    return [200 + radius * Math.cos(radians), 200 + radius * Math.sin(radians)].join(" ");
  };
  const segments = Array.from({ length: slots }, (_, index) => {
    const album = albums[index % albums.length];
    const angle = index * step;
    const span = Math.min(step, 359.99);
    const start = angle - span / 2;
    const end = angle + span / 2;
    const arc = span > 180 ? 1 : 0;
    const path = `M ${point(200, start)} A 200 200 0 ${arc} 1 ${point(200, end)}
      L ${point(152, end)} A 152 152 0 ${arc} 0 ${point(152, start)} Z`;
    const [x, y] = point(176, angle).split(" ").map(Number);
    const visible = Math.cos(angle * Math.PI / 180) >= 0;
    return `<g class="event-album-segment${index === 0 ? " is-selected" : ""}" data-album-index="${index}"
      role="button" aria-label="${album.title}" aria-pressed="${index === 0}" tabindex="${visible ? 0 : -1}" ${visible ? "" : 'aria-hidden="true"'}>
      <path d="${path}"/>
      <circle cx="${x}" cy="${y}" r="${thumb + 2}"/>
      <g transform="translate(${x} ${y})"><g class="event-album-thumbnail"><circle class="event-album-backdrop" r="${thumb}"/>
        <g clip-path="url(#event-album-circle)"><image x="${-thumb}" y="${-thumb}" width="${thumb * 2}" height="${thumb * 2}" data-src="${album.cover}" data-crop="${esc(JSON.stringify(album.coverCrop ?? null))}"/></g>
      </g></g>
    </g>`;
  }).join("");
  // The pictures are SVG images: Safari draws HTML inside a turning SVG in the wrong place.
  return `<svg class="event-album-wheel" viewBox="0 0 400 400" role="group">
    <clipPath id="event-album-circle"><circle r="${thumb}"/></clipPath>
    <g class="event-album-ring">${segments}</g>
  </svg>`;
}

// The gallery's events with their posters and photos, for the Events page.
const lanternEvents = (calendar, images, now) => galleryEvents(calendar, now).map(item => {
  const { poster, photos } = eventPictures(item);
  return { item, pictures: photosFor([poster, ...photos.filter(photo => photo.image !== poster?.image)].filter(photo => photo?.image), images) };
}).filter(({ pictures }) => pictures.length);

// The pieces of one event, for Home's cards and the Events page.
function eventParts(calendar, item, lang, images) {
  const zh = lang === "zh", tr = pair => esc(pair[+zh]);
  const title = tr(item.title);
  const itemIndex = calendar.items.indexOf(item);
  const photos = photosFor([eventPictures(item).poster].filter(Boolean), images);
  const src = esc(photos[0]?.src || "/campus.jpg");
  const image = `<img loading="lazy" decoding="async" src="${src}" alt="${photos.length ? tr(photos[0].alt) || title : ""}">`;
  const poster = photos.length ? `<a class="calendar-cover" data-photo-index="${itemIndex}" href="${src}" aria-label="${zh ? "查看海报" : "View poster"} · ${title}">${image}<span aria-hidden="true">⤢</span></a>`
    : `<div class="calendar-cover fallback">${image}<strong>UFCSA</strong></div>`;
  const url = eventLink(item.link);
  const label = zh ? "活动详情" : "Event details";
  const link = url ? `<a class="calendar-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(eventText(item.linkLabel, zh)) || label} ↗</a>` : "";
  const info = schedule(item);
  const time = eventTime(info, zh);
  const when = item.day + (time ? "T" + info.start : "");
  const map = eventMap(info.details);
  const venue = esc(eventText(info.details, zh)) || (zh ? "未公布" : "Not listed");
  const directions = map ? ` <a class="event-map" href="${esc(map)}" target="_blank" rel="noopener noreferrer">${zh ? "查看地图" : "View map"} ↗</a>` : "";
  const deadline = eventText(item.deadline, zh);
  const range = calendarRange(info);
  const add = range ? `<button type="button" class="event-save" aria-haspopup="dialog" data-calendar-index="${itemIndex}">
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
      <rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M12 13v5m-2.5-2.5h5"/>
    </svg>${range.dateOnly ? (zh ? "保存日期" : "Save the date") : (zh ? "加入日历" : "Add to calendar")}</button>` : "";
  return {
    title, poster,
    body: tr(item.body) ? `<p>${tr(item.body)}</p>` : "",
    facts: `<dl>
          <dt>${zh ? "日期" : "Date"}</dt><dd><time datetime="${when}">${dateFormats[+zh].format(new Date(item.day))}</time></dd>
          <dt>${zh ? "时间" : "Time"}</dt><dd>${time || (zh ? "未公布" : "Not listed")}</dd>
          <dt>${zh ? "地点" : "Location"}</dt><dd>${venue}${directions}</dd>
        </dl>`,
    deadline: deadline ? `<p class="registration-deadline"><strong>${zh ? "报名截止 " : "Registration closes "}</strong>${esc(deadline)}</p>` : "",
    actions: add || link ? `<div class="event-actions">${add}${link}</div>` : "",
  };
}

// `afterUpcoming` goes below the upcoming events: Posts on Home and Signature Events on the Events page.
export function calendarHtml(calendar, lang, images = {}, now, home = false, afterUpcoming = "") {
  if (!calendar || calendar.hidden) return "";
  const zh = lang === "zh";
  const tr = pair => esc(pair[+zh]);
  const { upcoming, past } = groupEvents(calendar.items, now);
  const settings = { ...calendarDefaults, ...calendar, dreams: dreamList(calendar.dreams) };
  const showDreams = !home && settings.showDreams && settings.dreams.length > 0;
  if (!settings.showUpcoming && !settings.showGallery && !showDreams) return "";
  if (!home && !upcoming.length && !past.length && !calendar.upcomingEmpty && !calendar.galleryEmpty && !calendar.dreams?.length) return "";

  const parts = item => eventParts(calendar, item, lang, images);
  function card(item, index) {
    const { title, poster, body, facts, deadline, actions } = parts(item);
    const slot = ` data-slot="${index ? "off" : "0"}"${index ? " inert" : ""}`;
    return `<article class="event-item"${slot}>${poster}<div class="calendar-info">
      <div class="event-facts">
        <h3>${title}</h3>${body}
        ${facts}
        ${deadline}
      </div>
      ${actions}</div></article>`;
  }

  const controls = (count, gallery = false) => count > 1 ? `<div class="${gallery ? "gallery-controls" : "event-controls"}">
    <button type="button" data-step="-1" aria-label="${gallery ? (zh ? "上一张" : "Previous photo") : (zh ? "上一场" : "Previous event")}">←</button>
    <span>1 / ${count}</span>
    <button type="button" data-step="1" aria-label="${gallery ? (zh ? "下一张" : "Next photo") : (zh ? "下一场" : "Next event")}">→</button>
    ${gallery ? `<button type="button" data-play>${zh ? "暂停" : "Pause"}</button>` : ""}
  </div>` : "";
  const marker = home ? 'id="events" data-builder-section="events"' : 'data-builder-section="calendar"';
  // Home slides through the events. The Events page has a month calendar with a list beside it.
  const events = () => home ? `<section class="calendar-upcoming" aria-labelledby="next-events">
      <div class="wrap event-heading"><h2 id="next-events">${tr(settings.upcomingTitle)}</h2></div>
      ${upcoming.length ? `<div class="event-stage">${upcoming.map(card).join("")}</div>`
        : `<p class="wrap">${tr(settings.upcomingEmpty)}</p>`}
      ${controls(upcoming.length)}
    </section>` : plannerHtml(calendar, settings, lang, parts, upcoming, now);
  const albums = (home && settings.showGallery ? galleryEvents(calendar, now) : []).flatMap(item => {
    const { poster, photos } = eventPictures(item);
    const pictures = photosFor(photos.filter(photo => photo.image !== poster?.image), images);
    // The wheel picture: the event's own wheel picture, else its poster, else its first photo.
    const cover = photosFor([item.wheelPhoto, poster].filter((photo) => photo?.image), images)[0] || pictures[0];
    return cover ? [{ title: tr(item.title), cover: esc(cover.src), crop: galleryCropStyle(item.coverCrop), coverCrop: item.coverCrop, pictures }] : [];
  });
  // Without a saved gallery list, the newest past event that has photos shows first.
  const firstWithPhotos = Array.isArray(calendar.gallery) ? 0 : albums.findIndex(album => album.pictures.length);
  if (firstWithPhotos > 0) albums.push(...albums.splice(0, firstWithPhotos));
  const cover = album => `<img src="${album.cover}" alt="" loading="lazy" decoding="async" style="${album.crop}">`;
  const panels = albums.map((album, index) => `<div class="event-album" aria-label="${album.title}" ${index ? "hidden" : ""}>
    <div class="event-album-photos">${album.pictures.map((photo, i) => {
      const alt = tr(photo.alt) || tr(photo.caption) || album.title;
      const src = esc(photo.src);
      return `<a class="calendar-cover${i ? "" : " is-current"}" href="${src}" aria-label="${zh ? "查看图片" : "View photo"} · ${alt}" ${i ? "hidden" : ""}>
        <img loading="lazy" decoding="async" src="${src}" alt="${alt}">
      </a>`;
    }).join("") || `<p class="event-album-empty">${zh ? "此活动暂未发布照片。" : "No photos have been published for this event yet."}</p>`}</div><div class="event-album-caption"><h3>${album.title}</h3></div>
  </div>`).join("");
  // Home has the wheel; the Events page hangs its pictures under lanterns.
  const gallery = !home ? () => lanternsHtml(lanternEvents(calendar, images, now), lang, tr(settings.lanternTitle))
    : () => `<section class="event-gallery"><h2>${tr(settings.galleryTitle)}</h2>
    ${albums.length ? `<div class="event-gallery-layout">
      <div class="event-gallery-cover">${albums.map((album, i) =>
        `<div class="event-album-cover" ${i ? "hidden" : ""}>${cover(album)}</div>`).join("")}
        ${albumWheel(albums)}
      </div>
      <div class="event-gallery-panels">${panels}</div>
    </div>` : `<p>${tr(settings.galleryEmpty)}</p>`}
  </section>`;
  const idea = (dream) => photosFor([dream].filter(({ image }) => image), images).map(({ src, alt }) => `<img loading="lazy" decoding="async" src="${esc(src)}" alt="${esc(eventText(alt, zh))}">`)[0];
  return `<div class="event-calendar" ${marker}${settings.compact ? " data-compact" : ""}${home ? "" : " data-scene"}>
    ${home ? "" : sceneHtml + (settings.showGallery ? gallery() : "")}
    ${settings.showUpcoming ? events() : ""}
    ${afterUpcoming}
    ${home && settings.showGallery ? gallery() : ""}
    ${showDreams ? dreamsHtml(settings.dreams, lang, tr(settings.dreamTitle), tr(settings.dreamIntro), idea) : ""}
  </div>`;
}

function carousel(root, zh, calendar) {
  const stage = root.querySelector(".event-stage");
  const controls = root.querySelector(".event-controls");
  if (!controls) return () => {};
  const originals = [...stage.children];
  const total = originals.length;
  // Complete cycles give the transition a spare slide beyond each visible neighbor.
  while (stage.children.length < 5) stage.append(...originals.map(node => node.cloneNode(true)));
  const slides = [...stage.children];
  const seconds = validInterval(calendar.seconds) ? calendar.seconds : calendarDefaults.seconds;
  const paused = calendar.autoplay === false || matchMedia("(prefers-reduced-motion: reduce)").matches;
  let index = 0, timer, pointer;
  let suppressClick = false;
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  function arm() {
    clearTimeout(timer);
    if (paused || pointer || document.hidden || stage.matches(":focus-within")) return;
    timer = setTimeout(() => {
      if (!stage.isConnected) return;
      if (stage.matches(":focus-within")) return;
      if (document.querySelector("dialog[open]")) arm();
      else move(1);
    }, seconds * 1000);
  }
  const sideButtons = slides.map(slide => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "event-side-select";
    const title = slide.querySelector("h3").textContent;
    button.setAttribute("aria-label", (zh ? "显示活动：" : "Show event: ") + title);
    button.addEventListener("click", event => {
      const step = Number(slide.dataset.slot);
      if (Math.abs(step) !== 1) return;
      if (event.detail === 0) controls.querySelector(`[data-step="${step}"]`).focus({ preventScroll: true });
      else button.blur();
      move(step);
    }, options);
    slide.append(button);
    return button;
  });
  function move(step) {
    index = (index + step + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      let slot = (i - index + slides.length) % slides.length;
      if (slot > slides.length / 2) slot -= slides.length;
      slide.dataset.slot = Math.abs(slot) <= 2 ? String(slot) : "off";
      slide.inert = Math.abs(slot) > 1;
      const button = sideButtons[i];
      button.hidden = Math.abs(slot) !== 1;
      for (const child of slide.children) {
        if (child === button) continue;
        child.inert = slot !== 0;
        if (slot === 0) child.removeAttribute("aria-hidden");
        else child.setAttribute("aria-hidden", "true");
      }
    });
    controls.querySelector("span").textContent = (index % total + 1) + " / " + total;
    arm();
  }
  for (const button of controls.querySelectorAll("[data-step]")) button.onclick = () => move(Number(button.dataset.step));
  stage.classList.add("event-draggable");
  stage.addEventListener("dragstart", event => event.preventDefault(), options);
  stage.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || pointer) return;
    suppressClick = false;
    if (event.target.closest(".event-actions, .event-map")) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
    arm();
  }, options);
  stage.addEventListener("pointermove", event => {
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    if (!pointer.dragging) {
      if (Math.abs(dx) < 9 || Math.abs(dx) <= Math.abs(event.clientY - pointer.y)) return;
      pointer.dragging = true;
      stage.classList.add("is-dragging");
      stage.setPointerCapture(event.pointerId);
      if (stage.contains(document.activeElement)) document.activeElement.blur();
    }
    const limit = stage.clientWidth * .4;
    stage.style.setProperty("--drag-x", Math.max(-limit, Math.min(dx, limit)) + "px");
  }, options);
  function release(event) {
    if (event.type === "lostpointercapture" && event.target !== stage) return;
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    const dragged = pointer.dragging;
    pointer = null;
    stage.classList.remove("is-dragging");
    stage.style.removeProperty("--drag-x");
    suppressClick = dragged;
    if (event.type === "pointerup" && dragged && Math.abs(dx) > 40) move(dx < 0 ? 1 : -1);
    else arm();
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    stage.addEventListener(type, release, options);
  stage.addEventListener("pointerleave", event => {
    if (!pointer?.dragging && !stage.hasPointerCapture(event.pointerId)) release(event);
  }, options);
  stage.addEventListener("click", event => {
    if (!suppressClick || event.detail === 0) return;
    suppressClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, { ...options, capture: true });
  stage.addEventListener("focusin", arm, options);
  stage.addEventListener("focusout", () => queueMicrotask(arm), options);
  document.addEventListener("visibilitychange", arm);
  move(0);
  return () => {
    clearTimeout(timer);
    listeners.abort();
    for (const button of sideButtons) button.remove();
    document.removeEventListener("visibilitychange", arm);
  };
}

function bindEventGallery(root, zh, calendar) {
  const gallery = root.querySelector(".event-gallery-layout");
  if (!gallery) return () => {};
  const hero = root.closest("main")?.querySelector('#top[data-builder-section="hero"]');
  let heroSize;
  if (hero) {
    const matchHero = () => {
      const height = hero.getBoundingClientRect().height;
      if (height > 0) gallery.style.setProperty("--screen-height", height + "px");
    };
    matchHero();
    heroSize = new ResizeObserver(matchHero);
    heroSize.observe(hero);
  }
  const albums = [...gallery.querySelectorAll(".event-album")];
  const covers = [...gallery.querySelectorAll(".event-album-cover")];
  const ring = gallery.querySelector(".event-album-ring");
  const segments = [...ring.children];
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const delay = (validInterval(calendar.seconds) ? calendar.seconds : calendarDefaults.seconds) * 1000;
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  let event = 0, slot = 0, rotation = 0, photo = 0, timer;
  let paused = calendar.autoplay === false || motion.matches;

  function schedulePhoto() {
    clearTimeout(timer);
    const count = albums[event].querySelectorAll(".event-album-photos a").length;
    if (paused || motion.matches || document.hidden || count < 2) return;
    timer = setTimeout(() => {
      if (!gallery.isConnected) return;
      if (gallery.querySelector(".event-album:not([hidden]) .event-album-photos :focus") ||
          document.querySelector("dialog[open]")) schedulePhoto();
      else showPhoto(photo + 1);
    }, delay);
  }

  // Photos cross-fade: the next one is decoded first so it never fades in blank,
  // and the one after it is preloaded.
  let fadeToken = 0;
  function showPhoto(next) {
    const album = albums[event];
    const frames = [...album.querySelectorAll(".event-album-photos a")];
    photo = frames.length ? (next + frames.length) % frames.length : 0;
    const target = frames[photo];
    const token = ++fadeToken;
    const reveal = () => {
      if (token !== fadeToken || !target) return;
      for (const frame of frames) {
        if (frame === target) continue;
        if (frame.classList.contains("is-current") && !album.hidden && !motion.matches) {
          frame.classList.remove("is-current");
          frame.classList.add("is-leaving");
          const done = () => {
            frame.classList.remove("is-leaving");
            if (!frame.classList.contains("is-current")) frame.hidden = true;
          };
          frame.addEventListener("transitionend", done, { once: true });
          setTimeout(done, 1200);
        } else if (!frame.classList.contains("is-leaving")) {
          frame.classList.remove("is-current");
          frame.hidden = true;
        }
      }
      target.classList.remove("is-leaving");
      target.hidden = false;
      void target.offsetWidth;
      target.classList.add("is-current");
      const following = frames[(photo + 1) % frames.length]?.querySelector("img");
      if (following) following.loading = "eager";
    };
    const img = target?.querySelector("img");
    if (img && !img.complete) {
      img.loading = "eager";
      target.hidden = false;
      Promise.race([img.decode().catch(() => {}), new Promise((resolve) => setTimeout(resolve, 2500))]).then(reveal);
    } else reveal();
    const count = album.querySelector(".gallery-controls > span");
    if (count) count.textContent = (photo + 1) + " / " + frames.length;
    const play = album.querySelector("[data-play]");
    if (play) play.textContent = paused || motion.matches ? (zh ? "播放" : "Play") : (zh ? "暂停" : "Pause");
    schedulePhoto();
  }

  function selectAlbum(step) {
    slot = (slot + step + segments.length) % segments.length;
    event = slot % albums.length;
    albums.forEach((album, index) => { album.hidden = covers[index].hidden = index !== event; });
    rotation -= step * 360 / segments.length;
    ring.style.setProperty("--album-angle", rotation + "deg");
    segments.forEach((segment, index) => {
      const selected = index === slot;
      const angle = (index - slot) * 2 * Math.PI / segments.length;
      const visible = Math.cos(angle) >= 0 || selected;
      segment.classList.toggle("is-selected", selected);
      segment.setAttribute("aria-pressed", String(selected));
      segment.setAttribute("tabindex", visible ? "0" : "-1");
      if (visible) segment.removeAttribute("aria-hidden");
      else segment.setAttribute("aria-hidden", "true");
    });
    showPhoto(0);
  }

  function selectSegment(segment) {
    let step = Number(segment.dataset.albumIndex) - slot;
    if (step > segments.length / 2) step -= segments.length;
    if (step < -segments.length / 2) step += segments.length;
    if (step) selectAlbum(step);
  }

  const wheel = ring.ownerSVGElement;
  // SVG images can't load lazily by themselves, so the wheel's pictures start when it comes near the screen.
  // A saved crop is measured from the whole picture, which needs its width and height.
  const near = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    near.disconnect();
    for (const picture of wheel.querySelectorAll("image[data-src]")) {
      const { src, crop } = picture.dataset, file = new Image();
      file.onload = () => {
        const { zoom, x, y } = pictureCrop(JSON.parse(crop), file.naturalWidth / file.naturalHeight || 1), side = picture.width.baseVal.value;
        picture.setAttribute("transform", `translate(${x * side} ${y * side}) scale(${zoom})`);
        picture.setAttribute("href", src);
      };
      file.src = src;
    }
  }, { rootMargin: "800px" });
  near.observe(wheel);
  let drag;
  let ignorePointerClick = false;
  const sectorAngle = 360 / segments.length;
  const angleAt = (event, center) =>
    Math.atan2(event.clientY - center.y, event.clientX - center.x) * 180 / Math.PI;

  wheel.addEventListener("pointerdown", e => {
    if (albums.length < 2 || !e.isPrimary || e.button !== 0 ||
        !e.target.closest("[data-album-index]")) return;
    const box = wheel.getBoundingClientRect();
    const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    drag = { id: e.pointerId, center, last: angleAt(e, center), angle: 0, moved: false };
    ignorePointerClick = false;
  }, options);
  wheel.addEventListener("pointermove", e => {
    if (drag?.id !== e.pointerId) return;
    const angle = angleAt(e, drag.center);
    drag.angle += (angle - drag.last + 540) % 360 - 180;
    drag.last = angle;
    if (!drag.moved && Math.abs(drag.angle) >= 4) {
      drag.moved = true;
      wheel.setPointerCapture(e.pointerId);
      wheel.classList.add("is-spinning");
    }
    if (drag.moved) ring.style.setProperty("--album-angle", rotation + drag.angle + "deg");
  }, options);
  function finishDrag(e) {
    if (drag?.id !== e.pointerId || (e.type === "lostpointercapture" && e.target !== wheel)) return;
    const { moved, angle } = drag;
    drag = undefined;
    if (!moved) return;
    ignorePointerClick = true;
    wheel.classList.remove("is-spinning");
    const step = e.type === "pointerup" && Math.abs(angle) >= 12
      ? -Math.sign(angle) * Math.max(1, Math.round(Math.abs(angle) / sectorAngle))
      : 0;
    if (step) selectAlbum(step);
    else ring.style.setProperty("--album-angle", rotation + "deg");
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    wheel.addEventListener(type, finishDrag, options);
  wheel.addEventListener("pointerleave", e => {
    if (!drag?.moved && !wheel.hasPointerCapture(e.pointerId)) finishDrag(e);
  }, options);

  ring.addEventListener("keydown", e => {
    const segment = e.target.closest("[data-album-index]");
    if (!segment || !["Enter", " "].includes(e.key)) return;
    e.preventDefault();
    selectSegment(segment);
  }, options);

  gallery.addEventListener("click", e => {
    const segment = e.target.closest("[data-album-index]");
    if (segment) {
      if (ignorePointerClick && e.detail !== 0) return;
      selectSegment(segment);
      return;
    }
    const button = e.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-step")) showPhoto(photo + Number(button.dataset.step));
    else if (button.hasAttribute("data-play")) {
      paused = !paused;
      showPhoto(photo);
    }
  }, options);
  document.addEventListener("visibilitychange", schedulePhoto, options);
  motion.addEventListener("change", () => showPhoto(photo), options);
  showPhoto(0);
  return () => {
    clearTimeout(timer);
    heroSize?.disconnect();
    near.disconnect();
    listeners.abort();
  };
}

function openCalendar(button, item, lang) {
  const data = calendarExport(item, lang);
  if (!data) return;
  const zh = lang === "zh";
  const t = (en, cn) => zh ? cn : en;
  const date = dateFormats[+zh].format(new Date(item.day));
  const time = eventTime(item, zh);
  const note = data.dateOnly
    ? t("Time pending. This saves an all-day reminder.", "时间待定，将保存为全天提醒。")
    : !data.google ? t("No end time was listed. The file includes the start time only.", "未公布结束时间，文件只记录开始时间。") : "";
  const dialog = document.createElement("dialog");
  dialog.className = "event-options";
  dialog.setAttribute("aria-labelledby", "event-options-title");
  dialog.innerHTML = `
    <div class="event-options-head">
      <strong>${t("Add to calendar", "加入日历")}</strong>
      <button type="button" aria-label="${t("Close", "关闭")}" autofocus>×</button>
    </div>
    <h2 id="event-options-title">${esc(data.title)}</h2>
    <p>${esc([date, time, data.venue].filter(Boolean).join("\n"))}</p>
    ${note ? `<p>${note}</p>` : ""}
    ${data.google ? `<a href="${esc(data.google)}" target="_blank" rel="noopener noreferrer">${t("Google Calendar", "Google 日历")} <span aria-hidden="true">↗</span></a>` : ""}
    <a download="UFCSA-${item.day}.ics">${t("Download .ics", "下载 .ics")} <span>Apple Calendar / Outlook</span></a>
    <p class="event-options-note">${t("Saving a copy doesn’t register you. Check the event listing for changes.", "加入日历不会自动报名。活动如有变动，请以最新通知为准。")}</p>`;
  const file = URL.createObjectURL(new Blob([data.ics], { type: "text/calendar;charset=utf-8" }));
  dialog.querySelector("a[download]").href = file;
  dialog.querySelector("button").onclick = () => dialog.close();
  dialog.onclose = () => {
    URL.revokeObjectURL(file);
    dialog.remove();
    if (button.isConnected) button.focus({ preventScroll: true });
  };
  document.body.append(dialog);
  dialog.showModal();
}

let dispose;
export function bindCalendar(root, calendar, lang, images) {
  dispose?.();
  let container = root.querySelector(".event-calendar");
  if (!calendar || !container) return;
  const home = container.id === "events";
  let stop, timer, key, shownMonth = () => undefined;
  const parts = item => eventParts(calendar, item, lang, images);
  function bindExports(root) {
    for (const button of root.querySelectorAll("[data-calendar-index]")) {
      const item = calendar.items[Number(button.dataset.calendarIndex)];
      button.onclick = () => openCalendar(button, item, lang);
    }
  }
  function sync() {
    clearTimeout(timer);
    const now = new Date();
    const { today, upcoming } = groupEvents(calendar.items, now);
    const current = upcoming.map(item => calendar.items.indexOf(item)).join(",") + (home ? "" : " " + today);
    if (key !== current) {
      stop?.();
      if (key !== undefined || container.querySelectorAll(".event-stage article, .planner-list li").length !== (calendar.showUpcoming === false ? 0 : upcoming.length)) {
        // Keep what sits below the upcoming events: Posts on Home and Signature Events on the Events page.
        const middle = [...container.children].filter((child) => child.matches(home ? ".post-feed" : "[data-builder-section='events']"));
        container.outerHTML = calendarHtml(calendar, lang, images, now, home);
        container = root.querySelector(".event-calendar");
        const upcomingList = (home ? [".calendar-upcoming"] : [".event-planner", ".lantern-walk", ".lantern-sky"]).map((name) => container.querySelector(name)).find(Boolean);
        if (upcomingList) upcomingList.after(...middle);
        else container.prepend(...middle);
      }
      key = current;
      const stopEvents = carousel(container, lang === "zh", calendar);
      // Attach after the carousel clones slides. Each clone keeps the original CMS index.
      bindExports(container);
      shownMonth = bindPlanner(container, calendar, lang, { month: shownMonth(), parts, ready(dialog) {
        bindExports(dialog);
        bindPhotos(dialog, calendar, lang, images);
      } });
      const stopGallery = bindEventGallery(container, lang === "zh", calendar);
      const walk = home ? [] : lanternEvents(calendar, images, now);
      const stopLanterns = bindLanterns(container, (event, picture) => {
        const { item, pictures } = walk[event], pick = pair => eventText(pair, lang === "zh"), name = pick(item.title);
        openViewer(container, pictures.map(({ src, alt, caption }) => ({ src, alt: pick(alt) || pick(caption) || name, caption: [name, pick(caption)].filter(Boolean).join(" · ") })), picture, name, lang);
      });
      stop = () => { stopEvents(); stopGallery(); stopLanterns(); stopDreams(); };
      const stopDreams = bindDreams(container, lang);
      bindPhotos(container, calendar, lang, images);
    }
    timer = setTimeout(sync, 60000 - Date.now() % 60000 + 20);
  }
  sync();
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pageshow", sync);
  dispose = () => {
    clearTimeout(timer);
    stop?.();
    document.removeEventListener("visibilitychange", sync);
    window.removeEventListener("pageshow", sync);
    dispose = undefined;
  };
}
// A pop-up that steps through pictures: [{ src, alt, caption }]. Without captions the line is left out.
export function openViewer(root, photos, start, name, lang) {
  const zh = lang === "zh";
  const dialog = document.createElement("dialog");
  dialog.className = "calendar-viewer";
  dialog.setAttribute("aria-label", name);
  dialog.innerHTML = `<button type="button" aria-label="${zh ? "关闭" : "Close"}">×</button>
    <figure><img alt=""><figcaption aria-live="polite"></figcaption></figure>
    ${photos.length > 1 ? `<div>
      <button type="button" aria-label="${zh ? "上一张" : "Previous photo"}">←</button>
      <span></span>
      <button type="button" aria-label="${zh ? "下一张" : "Next photo"}">→</button>
    </div>` : ""}`;
  const [close, previous, next] = dialog.querySelectorAll("button");
  const image = dialog.querySelector("img");
  const caption = dialog.querySelector("figcaption");
  let index = start;
  function display(step) {
    index = (index + step + photos.length) % photos.length;
    const photo = photos[index];
    image.src = photo.src;
    image.alt = photo.alt;
    caption.textContent = photo.caption || "";
    caption.hidden = !photo.caption;
    if (next) dialog.querySelector("span").textContent = (index + 1) + " / " + photos.length;
  }
  if (next) {
    previous.onclick = () => display(-1);
    next.onclick = () => display(1);
    dialog.onkeydown = ({ key }) => {
      if (key === "ArrowLeft") display(-1);
      if (key === "ArrowRight") display(1);
    };
  }
  close.onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  display(0);
  root.append(dialog);
  dialog.showModal();
}
export function bindPhotos(root, calendar, lang, images) {
  const zh = lang === "zh";
  for (const cover of root.querySelectorAll("a.calendar-cover")) {
    const album = cover.closest(".event-album");
    const gallery = album ? [...album.querySelectorAll(".event-album-photos img")] : [];
    cover.onclick = (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const item = album ? null : calendar.items[Number(cover.dataset.photoIndex)];
      const photos = album ? gallery.map(({ src, alt }) => ({ src, alt }))
        : item ? photosFor([eventPictures(item).poster].filter(Boolean), images).map(photo => ({
          src: photo.src, alt: photo.alt[+zh] || item.title[+zh], caption: photo.caption[+zh] || item.title[+zh] })) : [];
      if (!photos.length) return;
      event.preventDefault();
      openViewer(root, photos, album ? gallery.indexOf(cover.querySelector("img")) : 0,
        album ? album.getAttribute("aria-label") : item.title[+zh], lang);
    };
  }
}
