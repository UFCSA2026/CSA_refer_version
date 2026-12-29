import { eventTime, groupEvents, schedule, validTime } from "./event-calendar.js";
import { eventText } from "./event-actions.js";
import { styleFrame, styleSeal, styleOf } from "./event-styles.js";

// The Events page: a month calendar on the left and the upcoming events on the right.
const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const formats = (options) => ["en-US", "zh-CN"].map((locale) => new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options }));
const monthTitle = formats({ year: "numeric", month: "long" }), shortMonth = formats({ month: "short" });
const fullDay = formats({ year: "numeric", month: "long", day: "numeric", weekday: "long" });
const weekday = formats({ weekday: "short" }), longWeekday = formats({ weekday: "long" });
// The Chinese calendar from 29 January 2025 to 2050, one number a year: the last four bits are the leap month (0: none),
// bit 16 says it has 30 days, and bits 15 to 4 say which of months 1 to 12 have 30 days instead of 29.
// Browsers' own Chinese calendars are a day off in places, such as the New Year of 2027.
const lunarYears = [0xa6e6, 0xa4e0, 0xd260, 0xea65, 0xd530, 0x5aa0, 0x76a3, 0x96d0, 0x4afb, 0x4ad0, 0xa4d0, 0x1d0b6, 0xd250, 0xd520, 0xdd45, 0xb5a0, 0x56d0, 0x55b2, 0x49b0, 0xa577, 0xa4b0, 0xaa50, 0x1b255, 0x6d20, 0xada0, 0x14b63];
const lunarStart = Date.UTC(2025, 0, 29);
function lunarDate(time) {
  let left = Math.round((time - lunarStart) / 864e5);
  if (left < 0) return null;
  for (const year of lunarYears) for (let month = 1; month <= 12; month++) for (const leap of (year & 15) === month ? [false, true] : [false]) {
    const length = 29 + (leap ? year >> 16 & 1 : year >> 16 - month & 1);
    if (left < length) return { month, day: left + 1, leap };
    left -= length;
  }
  return null;
}
const festivals = { "1/1": ["Lunar New Year", "春节"], "1/15": ["Lantern Festival", "元宵节"], "5/5": ["Dragon Boat", "端午节"], "7/7": ["Qixi", "七夕"], "8/15": ["Mid-Autumn", "中秋节"], "9/9": ["Double Ninth", "重阳节"] };
const digits = "一二三四五六七八九十", monthNames = ["正", ..."二三四五六七八九十", "冬", "腊"];
export function lunarDay(time) {
  const date = lunarDate(time), next = lunarDate(time + dayMs);
  if (!date) return {};
  const { month, day, leap } = date;
  const festival = !leap && festivals[month + "/" + day] || next?.month === 1 && next.day === 1 && ["New Year's Eve", "除夕"];
  if (festival) return { festival };
  return { name: day === 1 ? (leap ? "闰" : "") + monthNames[month - 1] + "月"
    : day === 10 ? "初十" : day === 20 ? "二十" : day === 30 ? "三十" : ["初", "十", "廿"][Math.floor(day / 10)] + digits[day % 10 - 1] };
}
const seasonOf = (month) => ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "winter"][month - 1];
const dayMs = 864e5;
const isoDay = (time) => new Date(time).toISOString().slice(0, 10);
const chipsPerDay = 3;

// "6:30pm" in English and "18:30" in Chinese, to fit beside a title.
function shortTime(item, zh) {
  const { start } = schedule(item);
  if (!validTime(start)) return "";
  if (zh) return start;
  const [hour, minute] = start.split(":").map(Number);
  return (hour % 12 || 12) + (minute ? ":" + String(minute).padStart(2, "0") : "") + (hour < 12 ? "am" : "pm");
}

// This month if it has events, otherwise the month of the next one.
export function firstMonth(calendar, now) {
  const { today, upcoming, past } = groupEvents(calendar.items, now);
  const month = today.slice(0, 7);
  return [...upcoming, ...past].some((item) => item.day.startsWith(month)) || !upcoming.length ? month : upcoming[0].day.slice(0, 7);
}

function eventsByDay(calendar, now) {
  const { upcoming, past } = groupEvents(calendar.items, now), days = new Map();
  for (const item of [...past].reverse().concat(upcoming)) {
    if (!days.has(item.day)) days.set(item.day, []);
    days.get(item.day).push({ item, past: past.includes(item) });
  }
  return days;
}

// Each kind of event has its own icon, colours and frame.
const chip = (calendar, { item, past }, zh, alone) => {
  const time = shortTime(item, zh), key = styleOf(item);
  return `<button type="button" class="planner-event ev ev-print${alone ? " is-alone" : ""}${past ? " is-past" : ""}" ${styleFrame(key)} aria-haspopup="dialog" data-event-index="${calendar.items.indexOf(item)}">${styleSeal(key)}<span>${time ? `<i>${time}</i> ` : ""}<b>${esc(eventText(item.title, zh))}</b></span></button>`;
};

export function monthHtml(calendar, lang, month, now) {
  const zh = lang === "zh", { today } = groupEvents([], now), days = eventsByDay(calendar, now);
  const first = Date.parse(month + "-01T00:00Z"), offset = new Date(first).getUTCDay();
  const [year, number] = month.split("-").map(Number), length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const weeks = Math.ceil((offset + length) / 7), start = first - offset * dayMs;
  const lunar = (time) => {
    const { festival, name } = lunarDay(time);
    return festival ? `<small class="is-festival">${festival[+zh]}</small>` : zh && name ? `<small aria-hidden="true">${name}</small>` : "";
  };
  const cell = (time) => {
    const day = isoDay(time), list = days.get(day) || [], date = Number(day.slice(8));
    const shown = list.length > chipsPerDay ? list.slice(0, chipsPerDay - 1) : list;
    const classes = [!day.startsWith(month) && "is-outside", day === today && "is-today", list.length && "has-events"].filter(Boolean).join(" ");
    return `<td${classes ? ` class="${classes}"` : ""} data-day="${day}"${day === today ? ' aria-current="date"' : ""}><div>
      <span class="planner-date">${date === 1 ? `<i>${shortMonth[+zh].format(time)} </i>` : ""}<em>${date}</em>${lunar(time)}</span>
      ${shown.map((entry) => chip(calendar, entry, zh, list.length === 1)).join("")}
      ${list.length > shown.length ? `<button type="button" class="planner-more" aria-haspopup="dialog">${zh ? `还有 ${list.length - shown.length} 场` : `+${list.length - shown.length} more`}</button>` : ""}
    </div></td>`;
  };
  const row = (count, make) => Array.from({ length: count }, (_, i) => make(i)).join("");
  return `<div class="planner-bar" data-season="${seasonOf(number)}">
      <button type="button" class="planner-today" data-month="today">${zh ? "今天" : "Today"}</button>
      <button type="button" data-month="-1" aria-label="${zh ? "上个月" : "Previous month"}">‹</button>
      <button type="button" data-month="1" aria-label="${zh ? "下个月" : "Next month"}">›</button>
      <strong id="planner-month" aria-live="polite">${monthTitle[+zh].format(first)}</strong>
    </div>
    <table aria-labelledby="planner-month" data-weeks="${weeks}"><thead><tr>${row(7, (i) => {
      const time = start + i * dayMs;
      return `<th scope="col" abbr="${longWeekday[+zh].format(time)}">${weekday[+zh].format(time)}</th>`;
    })}</tr></thead>
    <tbody>${row(weeks, (week) => `<tr>${row(7, (i) => cell(start + (week * 7 + i) * dayMs))}</tr>`)}</tbody></table>`;
}

// `parts` gives the pieces of an event that Home's cards use too.
export function plannerHtml(calendar, settings, lang, parts, upcoming, now) {
  const zh = lang === "zh", tr = (pair) => esc(pair[+zh]);
  return `<section class="wrap event-planner" aria-label="${tr(settings.calendarTitle)}">
    <div class="planner-side"><h2>${tr(settings.calendarTitle)}</h2>
      <div class="planner-month">${monthHtml(calendar, lang, firstMonth(calendar, now), now)}</div></div>
    <div class="planner-side planner-agenda"><h2 id="next-events">${tr(settings.upcomingTitle)}</h2>
      ${upcoming.length ? `<ol class="planner-list" tabindex="0" aria-labelledby="next-events">${upcoming.map((item) => {
        const { title, facts, deadline, actions } = parts(item), time = Date.parse(item.day);
        const key = styleOf(item);
        return `<li class="ev ev-print ev-card" ${styleFrame(key)}><span class="planner-badge" aria-hidden="true"><b>${shortMonth[+zh].format(time)}</b><strong>${Number(item.day.slice(8))}</strong></span>
          <div><h3><button type="button" aria-haspopup="dialog" data-event-index="${calendar.items.indexOf(item)}">${title}</button></h3>
          ${facts}${deadline}${actions}</div>${styleSeal(key)}</li>`;
      }).join("")}</ol>` : `<p class="planner-empty">${tr(settings.upcomingEmpty)}</p>`}
    </div></section>`;
}

// `month` is the month to show again after the page has been redrawn. Returns how to read it.
export function bindPlanner(root, calendar, lang, { month, parts, ready }) {
  const box = root.querySelector(".planner-month");
  if (!box) return () => month;
  const zh = lang === "zh";
  month ||= firstMonth(calendar, new Date());
  const draw = () => { box.innerHTML = monthHtml(calendar, lang, month, new Date()); };
  draw();

  function popUp(name, html) {
    const back = document.activeElement, dialog = document.createElement("dialog");
    dialog.className = "planner-dialog";
    dialog.setAttribute("aria-label", name);
    dialog.innerHTML = `<button type="button" class="planner-close" aria-label="${zh ? "关闭" : "Close"}">×</button>${html}`;
    dialog.querySelector(".planner-close").onclick = () => dialog.close();
    dialog.onclick = (event) => { if (event.target === dialog) dialog.close(); };
    dialog.onclose = () => {
      dialog.remove();
      if (back?.isConnected) back.focus({ preventScroll: true });
    };
    document.body.append(dialog);
    dialog.showModal();
    return dialog;
  }
  function showEvent(index) {
    const item = calendar.items[index], { title, poster, body, facts, deadline, actions } = parts(item);
    const dialog = popUp(eventText(item.title, zh), `<h2 class="ev ev-print ev-card planner-banner" ${styleFrame(styleOf(item))}>${styleSeal(styleOf(item))}<span>${title}</span></h2><div class="planner-details">${poster}<div>${body}${facts}${deadline}${actions}</div></div>`);
    ready(dialog);
  }
  function showDay(day) {
    const list = eventsByDay(calendar, new Date()).get(day) || [];
    if (list.length === 1) return showEvent(calendar.items.indexOf(list[0].item));
    if (!list.length) return;
    const name = fullDay[+zh].format(Date.parse(day));
    const dialog = popUp(name, `<h2>${name}</h2><div class="planner-day-list">${list.map(({ item, past }) => `<button type="button" class="ev ev-print${past ? " is-past" : ""}" ${styleFrame(styleOf(item))} data-event-index="${calendar.items.indexOf(item)}">${styleSeal(styleOf(item))}<b>${esc(eventText(item.title, zh))}</b><span>${eventTime(item, zh)}</span></button>`).join("")}</div>`);
    dialog.addEventListener("click", (event) => {
      const button = event.target.closest("[data-event-index]");
      if (!button) return;
      dialog.close();
      showEvent(Number(button.dataset.eventIndex));
    });
  }
  root.querySelector(".event-planner").onclick = (event) => {
    const step = event.target.closest("[data-month]")?.dataset.month;
    if (step) {
      month = step === "today" ? groupEvents([], new Date()).today.slice(0, 7) : isoDay(Date.UTC(+month.slice(0, 4), +month.slice(5) - 1 + Number(step), 1)).slice(0, 7);
      draw();
      return box.querySelector(`[data-month="${step}"]`).focus({ preventScroll: true });
    }
    const button = event.target.closest("[data-event-index]");
    if (button) return showEvent(Number(button.dataset.eventIndex));
    // On phones the whole day opens its events.
    const day = event.target.closest("td.has-events");
    if (day) showDay(day.dataset.day);
  };
  return () => month;
}
