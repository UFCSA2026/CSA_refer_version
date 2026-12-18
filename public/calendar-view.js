import { groupEvents } from "./event-calendar.js";
import { bundledPhotos, mediaId } from "./layout.js";

const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const https = (value) => /^https:\/\//i.test(value);
const monthName = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

function photosFor(item, images) {
  return item.photos.filter(({ image }) =>
    bundledPhotos.includes(image) || mediaId(image) || https(image)
  ).map((photo) => ({ ...photo, src: images[photo.image] || photo.image }));
}

// Used by the Worker, the public page and the editor's preview.
export function calendarHtml(calendar, lang, images = {}, now, home = false) {
  if (!calendar || calendar.hidden) return "";
  const zh = lang === "zh";
  const tr = (pair) => esc(pair[+zh]);
  const { today, upcoming, past } = groupEvents(calendar.items, now);
  if (!home && !upcoming.length && !past.length) return "";

  function row(item) {
    const [year, month, day] = item.day.split("-");
    const label = zh ? Number(month) + "月" : monthName.format(new Date(item.day));
    const title = tr(item.title);
    const details = tr(item.details);
    const body = tr(item.body);
    const photos = photosFor(item, images);
    const linkLabel = /^https:\/\/gatorconnect\.ufl\.edu\//i.test(item.link)
      ? "GatorConnect" : zh ? "活动详情" : "Event details";
    const link = https(item.link) ? `<a class="calendar-link" href="${esc(item.link)}" aria-label="${linkLabel} · ${title} · ${item.day}" target="_blank" rel="noopener noreferrer">${linkLabel} <span aria-hidden="true">↗</span></a>` : "";
    const photoLabel = zh ? "查看图片" : "View photos";
    const preview = photos.length ? `<a class="calendar-cover" data-photo-index="${calendar.items.indexOf(item)}" href="${esc(photos[0].src)}" aria-label="${photoLabel} · ${title} (${photos.length})">
      <img loading="lazy" decoding="async" src="${esc(photos[0].src)}" alt="${tr(photos[0].alt)}">
      <span aria-hidden="true">${photos.length > 1 ? (zh ? photos.length + " 张" : photos.length + " photos") : "⤢"}</span></a>` : "";
    return `<li class="calendar-row">
      <time datetime="${item.day}"><span>${label}</span><b>${Number(day)}${zh ? "日" : ""}</b><span>${year}</span></time>
      <div class="calendar-info">
        <h3>${title}</h3>
        ${details ? `<div class="calendar-details">${details}</div>` : ""}
        ${body ? `<p>${body}</p>` : ""}
        ${link}
      </div>${preview}
    </li>`;
  }

  const next = upcoming[0]?.day === today
    ? (zh ? "今天及近期活动" : "Today &amp; upcoming") : (zh ? "近期活动" : "Upcoming");
  function group(items, title, className, empty) {
    if (!home && !items.length) return "";
    const rows = home ? items.slice(0, 3) : items;
    const list = rows.length ? `<ol>${rows.map(row).join("")}</ol>` : `<p>${empty}</p>`;
    return `<section class="${className}"><h2>${title}</h2>${list}</section>`;
  }
  const marker = home ? 'id="events" data-builder-section="events"' : 'data-builder-section="calendar"';
  return `<div class="wrap event-calendar" ${marker}>
    ${group(upcoming, home ? (zh ? "近期活动" : "Upcoming Events") : next, "calendar-upcoming",
      zh ? "暂无近期活动，敬请期待。" : "Check back soon for new events.")}
    ${group(past, zh ? "往期活动" : home ? "Past Events" : "Past events", "calendar-past",
      zh ? "暂无往期活动。" : "No past events yet.")}
    ${home ? `<a class="all-events" href="/${zh ? "zh" : "en"}/events">${zh ? "查看全部活动" : "View all events"} →</a>` : ""}
  </div>`;
}

export function bindPhotos(root, calendar, lang, images) {
  const zh = lang === "zh";
  for (const cover of root.querySelectorAll(".calendar-cover")) {
    cover.onclick = (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const item = calendar.items[Number(cover.dataset.photoIndex)];
      const photos = photosFor(item, images);
      const dialog = document.createElement("dialog");
      dialog.className = "calendar-viewer";
      dialog.setAttribute("aria-label", item.title[+zh]);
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
      let index = 0;
      function display(step) {
        index = (index + step + photos.length) % photos.length;
        const photo = photos[index];
        image.src = photo.src;
        image.alt = photo.alt[+zh] || item.title[+zh];
        caption.textContent = photo.caption[+zh] || item.title[+zh];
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
    };
  }
}
