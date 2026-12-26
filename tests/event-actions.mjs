import assert from "node:assert/strict";
import { calendarExport, calendarRange, eventLink, eventMap } from "../public/event-actions.js";
import { calendarHtml } from "../public/calendar-view.js";
import { defaultCalendar, schedule } from "../public/event-calendar.js";

const now = new Date("2026-12-25T12:34:56.789Z");
const winter = defaultCalendar().items[0];
const summer = { ...winter, day: "2027-07-10" };
const range = patch => calendarRange({ ...winter, ...patch });
const unfold = ics => ics.replaceAll("\r\n ", "");
const uid = ics => unfold(ics).match(/^UID:(.+)$/m)[1];

assert.deepEqual(range({}), { start: "20270129T233000Z", end: "20270130T033000Z", dateOnly: false });
assert.deepEqual(range(summer), { start: "20270710T223000Z", end: "20270711T023000Z", dateOnly: false });
assert.deepEqual(range({ day: "2027-03-14", start: "01:30", end: "03:30" }),
  { start: "20270314T063000Z", end: "20270314T073000Z", dateOnly: false });
assert.deepEqual(range({ day: "2027-11-07", start: "00:30", end: "02:30" }),
  { start: "20271107T043000Z", end: "20271107T073000Z", dateOnly: false });
for (const patch of [
  { day: "2027-02-29" }, { start: "24:00" }, { end: "12:61" }, { end: "18:30" },
  { end: "01:00" }, { start: "" }, { start: "02:10", day: "2027-03-14" },
  { start: "01:10", day: "2027-11-07" }, { start: "00:30", end: "01:50", day: "2027-11-07" },
]) assert.equal(range(patch), null, JSON.stringify(patch));

const old = { ...winter, start: undefined, end: undefined, details: ["6:30–10:30 PM ET · Reitz Union, Room 2335", "18:30–22:30 · Reitz Union 2335 室"] };
assert.deepEqual(calendarRange(schedule(old)), range({}));
const zh = calendarExport(old, "zh", now);
const en = calendarExport(winter, "en", now);
assert.equal(uid(zh.ics), uid(en.ics));
assert.match(unfold(zh.ics), /LOCATION:Reitz Union 2335 室 · 655 Reitz Union Dr\\, Gainesville/);
assert.match(en.ics, /DTSTAMP:20261225T123456Z\r\nDTSTART:20270129T233000Z\r\nDTEND:20270130T033000Z/);
assert.ok(en.ics.endsWith("END:VEVENT\r\nEND:VCALENDAR\r\n"));
const url = new URL(zh.google);
assert.equal(url.origin + url.pathname, "https://calendar.google.com/calendar/r/eventedit");
for (const [key, value] of Object.entries({
  action: "TEMPLATE", text: winter.title[1], dates: "20270129T233000Z/20270130T033000Z",
  stz: "America/New_York", etz: "America/New_York",
})) assert.equal(url.searchParams.get(key), value);
assert.ok(url.searchParams.get("details").includes(winter.link));

const startOnly = calendarExport({ ...winter, end: "" }, "en", now);
assert.equal(startOnly.google, "");
assert.doesNotMatch(startOnly.ics, /DTEND/);
const dayOnly = calendarExport({ ...winter, day: "2028-02-29", start: undefined, end: undefined }, "en", now);
assert.match(dayOnly.ics, /DTSTART;VALUE=DATE:20280229\r\nDTEND;VALUE=DATE:20280301/);
assert.equal(new URL(dayOnly.google).searchParams.get("dates"), "20280229/20280301");
assert.equal(range({ day: "2027-12-31", start: "", end: "" }).end, "20280101");
assert.equal(calendarExport({ ...winter, end: "03:00" }, "zh", now), null);

const keyed = { ...summer, eventKey: "df12cf21-5a35-4e35-8289-15118ef77588",
  title: ["A, B; C\\D\r\nATTENDEE:unexpected", "中文活动🏫".repeat(22)],
  deadline: ["", "周五 16:00"], body: ["Line 1\nLine 2", "只占一行\r\nEND:VEVENT"],
  linkLabel: ["RSVP", "报名"], link: "https://example.org/rsvp?group=1&room=2",
};
const chinese = calendarExport(keyed, "zh", now).ics;
const english = calendarExport(keyed, "en", now).ics;
assert.equal(uid(chinese), keyed.eventKey + "@ufcsa.org");
assert.equal(uid(english), uid(chinese));
assert.ok(unfold(chinese).includes("SUMMARY:" + keyed.title[1]));
assert.ok(unfold(english).includes("SUMMARY:A\\, B\\; C\\\\D\\nATTENDEE:unexpected"));
assert.match(unfold(english), /Registration closes: 周五 16:00/);
assert.equal((unfold(chinese).match(/^END:VEVENT$/gm) || []).length, 1);
for (const file of [chinese, english, zh.ics, en.ics]) {
  assert.doesNotMatch(file, /(?<!\r)\n|\r(?!\n)|\uFFFD/);
  for (const line of file.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75);
}

for (const invalid of ["", "-", "N/A", "Zoom", "TBA", "Online only", "待定", "线上活动", "Room 320", "Watch at https://example.org"])
  assert.equal(eventMap([invalid, ""]), "");
assert.equal(new URL(eventMap(["Library West & Plaza", ""])).searchParams.get("query"), "Library West & Plaza");
assert.equal(new URL(eventMap(winter.details)).searchParams.get("query"), "655 Reitz Union Dr, Gainesville, FL 32611");
for (const bad of ["http://example.org", "javascript:alert(1)", "https://x@y.org", "https://example.org/\nX:1", "https://"])
  assert.equal(eventLink(bad), "");

for (const lang of ["zh", "en"]) for (const home of [true, false]) {
  const html = calendarHtml({ items: [keyed, { ...winter, hidden: true }, winter], showGallery: false }, lang, {}, now, home);
  assert.deepEqual([...html.matchAll(/data-calendar-index="(\d+)"/g)].map(m => m[1]), ["2", "0"]);
  assert.ok(html.includes(keyed.linkLabel[+(lang === "zh")]));
  assert.equal((html.match(/registration-deadline/g) || []).length, 1);
  assert.match(html, /room=2/);
  assert.doesNotMatch(html, /calendar\.google\.com/);
}
const unknown = calendarHtml({ items: [{ ...winter, details: ["Virtual", "线上"], link: "", end: "01:00" }] }, "zh", {}, now);
assert.doesNotMatch(unknown, /event-map|calendar-link|registration-deadline|data-calendar-index/);
console.log("Event dates, DST boundaries, links, maps, UTF-8 calendar files and sorted bilingual cards passed.");
