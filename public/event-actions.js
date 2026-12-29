import { schedule, ufLocalMinute, ufTimeZone, validDay, validTime } from "./event-calendar.js";
import { gatorConnect, mapLink } from "./layout.js";

const reitzAddress = "655 Reitz Union Dr, Gainesville, FL 32611";
const reitz = /\bReitz(?:\s+Union\b|(?=\s*(?:$|[,·#\d]|room\b)))/i;
const noVenue = /\b(?:tba|tbd|tbc|online|virtual|zoom|webinar|remote|google meet|livestream|pending|to be (?:announced|confirmed|determined))\b|线上|在线|待定|待公布|另行通知|未公布|待通知|https?:\/\//i;
export const eventText = (pair, zh) => pair?.[+zh]?.trim() || pair?.[+!zh]?.trim() || "";

export function eventMap(details) {
  const place = eventText(details, false);
  if (!place || noVenue.test(place) || /^(?:room\s*)?[a-z]?\d+\s*室?$/i.test(place)) return "";
  if (!/[\p{L}]/u.test(place) || /^(?:N\/A|unknown|not listed|详见通知)$/i.test(place)) return "";
  return mapLink(reitz.test(place) ? reitzAddress : place);
}

export function eventLink(value) {
  if (!/^https:\/\/[^\s\\]+$/i.test(value) || gatorConnect(value)) return "";
  try {
    const url = new URL(value);
    return url.username || url.password ? "" : url.href;
  } catch { return ""; }
}

const stamp = date => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
const dayMs = 86400000;

// The CMS stores Gainesville wall time. Try the offsets on either side of the
// date, then round-trip. A DST gap has zero matches and a repeated hour has two.
function utcMinute(day, time) {
  const local = day + "T" + time;
  const wall = Date.parse(local + "Z");
  const candidates = new Set();
  for (const sample of [wall - dayMs, wall + dayMs]) {
    const offset = Date.parse(ufLocalMinute(sample) + "Z") - sample;
    const instant = wall - offset;
    if (ufLocalMinute(instant) === local) candidates.add(instant);
  }
  if (candidates.size === 1) return stamp(new Date([...candidates][0]));
}

export function calendarRange(info) {
  const { day, start, end } = info;
  if (!validDay(day)) return null;
  if (!start && !end) {
    const next = new Date(Date.parse(day + "T00:00Z") + dayMs);
    return { start: day.replaceAll("-", ""), end: stamp(next).slice(0, 8), dateOnly: true };
  }
  // There is no end-date field. Do not guess whether a reversed range is overnight.
  if (!validTime(start) || (end && (!validTime(end) || end <= start))) return null;
  const from = utcMinute(day, start);
  const to = end ? utcMinute(day, end) : "";
  return from && (!end || to) ? { start: from, end: to, dateOnly: false } : null;
}

const escapeText = text => text.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, "")
  .replace(/[\\;,]/g, "\\$&").replace(/\r\n?|\n/g, "\\n");

// RFC 5545 section 3.1 counts UTF-8 bytes, including the continuation space.
function fold(line) {
  const encoder = new TextEncoder();
  let output = "", bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) {
      output += "\r\n ";
      bytes = 1;
    }
    output += char;
    bytes += size;
  }
  return output;
}

export function calendarExport(item, lang, now = new Date()) {
  const info = schedule(item);
  const range = calendarRange(info);
  if (!range) return null;
  const { start, end, dateOnly } = range;
  const zh = lang === "zh";
  const title = eventText(item.title, zh);
  const venue = eventText(info.details, zh);
  const location = reitz.test(venue) && !noVenue.test(venue) && !venue.includes("655") ? venue + " · " + reitzAddress : venue;
  const link = eventLink(item.link);
  const deadline = eventText(item.deadline, zh);
  const description = [
    eventText(item.body, zh),
    deadline && (zh ? "报名截止：" : "Registration closes: ") + deadline,
    link,
  ].filter(Boolean).join("\n");
  // Use the same UID for either language, including older events without a key.
  const uid = item.eventKey || [start, item.title[0], info.details[0]].map(encodeURIComponent).join("-");
  const type = dateOnly ? ";VALUE=DATE" : "";
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//UFCSA//Events//EN", "BEGIN:VEVENT",
    "UID:" + escapeText(uid) + "@ufcsa.org", "DTSTAMP:" + stamp(now),
    "DTSTART" + type + ":" + start, end && "DTEND" + type + ":" + end,
    "SUMMARY:" + escapeText(title),
    location && "LOCATION:" + escapeText(location),
    description && "DESCRIPTION:" + escapeText(description),
    link && "URL:" + link, "END:VEVENT", "END:VCALENDAR",
  ];
  const ics = lines.filter(Boolean).map(fold).join("\r\n") + "\r\n";
  // A Google template requires a range. A start-only VEVENT is valid on its own.
  const params = new URLSearchParams({
    action: "TEMPLATE", text: title, dates: start + "/" + end, location, details: description,
  });
  if (!dateOnly) {
    params.set("stz", ufTimeZone);
    params.set("etz", ufTimeZone);
  }
  const google = end ? "https://calendar.google.com/calendar/r/eventedit?" + params : "";
  return { ics, google, dateOnly, title, venue };
}
