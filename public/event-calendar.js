export const calendarDefaults = {
  calendarTitle: ["UFCSA Calendar", "学联日历"],
  upcomingTitle: ["Upcoming Events", "近期活动"],
  galleryTitle: ["Gallery", "活动相册"],
  lanternTitle: ["Under the Lanterns", "灯下时光"],
  upcomingEmpty: ["Check back soon for new events.", "暂无近期活动，敬请期待。"],
  dreamTitle: ["Dream Events", "梦想活动"],
  dreamIntro: ["What should UFCSA host next? Vote the ideas up or down.", "学联下一场办什么？给你想要的活动投票吧。"],
  // Ideas to vote on until the board saves its own list.
  dreams: [
    { key: "valentines-matchmaking", title: ["Valentine's Day / Matchmaking Event", "情人节专场 / 非诚勿扰"], body: ["", ""], style: "valentine" },
    { key: "photo-contest", title: ["Campus Photography Contest", "校园摄影大赛"], body: ["", ""], style: "photo" },
    { key: "gator-games", title: ["Gator Games / Interactive Games", "团建趣味游戏活动"], body: ["", ""], style: "boardgame" },
    { key: "beach-day", title: ["Beach Day", "沙滩活动"], body: ["", ""], style: "beach" },
    { key: "halloween", title: ["Halloween Event", "万圣节主题活动"], body: ["", ""], style: "halloween" },
    { key: "arts-crafts", title: ["Arts & Crafts Workshop", "艺术创作活动"], body: ["", ""], style: "art" },
    { key: "fun-sports", title: ["Fun Sports Socials", "趣味运动会"], body: ["", ""], style: "sports" },
    { key: "food-fest", title: ["Food Fest", "美食节"], body: ["", ""], style: "dumpling" },
  ],
  galleryEmpty: ["Event photos will appear here.", "暂无活动照片。"],
  showUpcoming: true, showGallery: true, showDreams: true, autoplay: true, compact: true, seconds: 5,
};

export const validInterval = value => Number.isInteger(value) && value >= 2 && value <= 60;

export const newEventTitle = ["New event", "新活动"];
export const orientationPoster = "/orientation-2026.jpg";

// A draft keeps its original position in the editor. Public views skip untouched titles.
export function namedEvent(item) {
  return item.title.some((part, i) => part.trim() && part.trim() !== newEventTitle[i]);
}

// For sites published before the Events page had a calendar. Once saved, the
// editor's list (including an empty one) takes precedence over these listings.
export function defaultCalendar() {
  return {
    hidden: false,
    items: [
      {
        day: "2027-01-29",
        title: ["Board Game Night", "桌游之夜"],
        start: "18:30", end: "22:30",
        details: ["Reitz Union, Room 2335", "Reitz Union 2335 室"],
        body: ["Play board games and meet other Gators on Friday night.", "周五晚上来和大家玩桌游，认识几个新朋友。"],
        link: "",
        photos: [{ image: "/board-games.svg", alt: ["", ""], caption: ["", ""] }],
      },
      {
        day: "2026-10-09",
        title: ["Board Game Night", "桌游之夜"],
        start: "18:00", end: "23:00",
        details: ["Reitz Union, Rooms 2335 & 2340", "Reitz Union 2335 和 2340 室"],
        body: ["The fall game night brought students together over board games and cards.", "秋季桌游夜，大家围坐在一起玩桌游、打牌。"],
        link: "",
        photos: [{ image: "/board-games.svg", alt: ["", ""], caption: ["", ""] }],
      },
      {
        day: "2026-09-17",
        title: ["A Cappella Auditions", "阿卡贝拉招新"],
        start: "17:00", end: "20:00",
        details: ["Reitz Union, Room G315", "Reitz Union G315 室"],
        body: ["CSA’s Chinese a cappella group held auditions for new singers.", "学生会的中文无伴奏合唱团举行了新成员试音。"],
        link: "",
        photos: [{ image: "/a-cappella.svg", alt: ["", ""], caption: ["", ""] }],
      },
      {
        day: "2026-08-30",
        title: ["Fall Orientation", "开学迎新会"],
        start: "16:00", end: "19:00",
        details: ["Reitz Union, Rion Ballroom", "Reitz Union · Rion Ballroom"],
        body: ["The club fair featured a stamp raffle and performances by student dance and music groups.", "迎新会上有社团摊位、集章抽奖，还有学生舞团、乐队和民乐社的演出。"],
        link: "",
        photos: [{
          image: orientationPoster,
          alt: ["UFCSA welcome poster with a Gator in an orange UF hoodie beside Century Tower", "迎新会海报上，穿橙色 UF 卫衣的小鳄鱼站在世纪塔旁"],
          caption: ["Fall orientation poster · UFCSA", "佛大中国学生会开学迎新会海报"],
        }],
      },
    ],
  };
}

export function validDay(day) {
  if (typeof day !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(day);
}

export const validTime = value => typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

// Older calendars stored a time range and venue together in one bilingual field.
export function schedule(item) {
  if (item.start !== undefined) return item;
  const match = /^(\d{1,2})(?::(\d\d))?\s*(AM|PM)?(?:[–-](\d{1,2})(?::(\d\d))?\s*(AM|PM)?)?\s*(?:ET)?\s*·/i.exec(item.details[0]);
  if (!match) return item;
  const clock = (hours, minutes, period) => {
    const hour = period ? Number(hours) % 12 + (/pm/i.test(period) ? 12 : 0) : Number(hours);
    return String(hour).padStart(2, "0") + ":" + (minutes || "00");
  };
  return { ...item, start: clock(match[1], match[2], match[3] || match[6]),
    end: match[4] ? clock(match[4], match[5], match[6]) : "",
    details: item.details.map(value => value.replace(/^[^·]*·\s*/, "")) };
}

export function eventTime(item, zh) {
  const { start, end } = schedule(item);
  if (!validTime(start)) return "";
  function format(time) {
    if (zh) return time;
    const [h, m] = time.split(":");
    return (Number(h) % 12 || 12) + ":" + m + (Number(h) < 12 ? " AM" : " PM");
  }
  return (zh ? "美东时间 " : "") + format(start) + (validTime(end) ? "–" + format(end) : "") + (zh ? "" : " ET");
}

export const ufTimeZone = "America/New_York";
const ufClock = new Intl.DateTimeFormat("en-US", {
  timeZone: ufTimeZone, year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function ufLocalMinute(instant) {
  const parts = Object.fromEntries(ufClock.formatToParts(instant).map(({ type, value }) => [type, value]));
  return [parts.year, parts.month, parts.day].join("-") + "T" + parts.hour + ":" + parts.minute;
}

// The gallery holds up to this many events; the wheel always has this many segments.
export const galleryLimit = 10;
export const dreamLimit = 24;
// The first starting ideas were replaced. A site saved with them shows the current ones instead, and keeps the board's own ideas.
const retiredDreams = new Set(["springs-float", "hotpot-night", "campus-ktv", "night-market", "murder-mystery", "lawn-movie", "hanfu-day", "hoops-cup"]);
export function dreamList(saved) {
  if (!saved) return structuredClone(calendarDefaults.dreams);
  // Food Fest took the place of Gator Sport Day.
  if (saved.some(({ key }) => key === "gator-sport-day")) {
    const fest = calendarDefaults.dreams.find(({ key }) => key === "food-fest");
    saved = saved.filter(({ key }) => key !== fest.key).map((dream) => dream.key === "gator-sport-day" ? structuredClone(fest) : dream);
  }
  if (!saved.some(({ key }) => retiredDreams.has(key))) return saved;
  const own = saved.filter(({ key }) => !retiredDreams.has(key)), kept = new Set(own.map(({ key }) => key));
  return [...structuredClone(calendarDefaults.dreams).filter(({ key }) => !kept.has(key)), ...own].slice(0, dreamLimit);
}
// A stable id for an event, used by the gallery list.
export const eventRef = (item) => item.eventKey || item.mediaFolder || "";

// Events in the gallery, in wheel order. An admin's saved list (calendar.gallery) decides;
// without one, the newest past events are used, as before the list existed.
export function galleryEvents(calendar, now = new Date()) {
  const items = calendar.items || [];
  if (Array.isArray(calendar.gallery)) {
    return calendar.gallery
      .map((ref) => items.find((item) => eventRef(item) === ref))
      .filter((item) => item && validDay(item.day) && namedEvent(item))
      .slice(0, galleryLimit);
  }
  return groupEvents(items, now).past.slice(0, galleryLimit);
}

export function groupEvents(items, now = new Date(), includeDrafts = false) {
  const current = ufLocalMinute(now);
  const today = current.slice(0, 10);
  const upcoming = [], past = [], keys = new Map();
  for (const item of items) {
    if (!validDay(item.day) || (!includeDrafts && (item.hidden || !namedEvent(item)))) continue;
    const { start } = schedule(item);
    // Legacy date-only events stay upcoming through the day.
    const key = item.day + "T" + (validTime(start) ? start : "24:00");
    keys.set(item, key);
    (key <= current ? past : upcoming).push(item);
  }
  upcoming.sort((a, b) => keys.get(a).localeCompare(keys.get(b)));
  past.sort((a, b) => keys.get(b).localeCompare(keys.get(a)));
  return { today, upcoming, past };
}


// Older events stored the poster as the first image.
export function eventPictures(item) {
  return item.poster !== undefined
    ? { poster: item.poster, photos: item.photos }
    : { poster: item.photos[0], photos: item.photos.slice(1) };
}

export function eventTerm(day, t) {
  if (!validDay(day)) return "";
  const year = day.slice(0, 4);
  const month = Number(day.slice(5, 7));
  if (month <= 6) return t(`Spring ${year} (Jan–June)`, `${year} 年春季（1–6 月）`);
  if (month === 7) return t(`Summer ${year} (July)`, `${year} 年夏季（7 月）`);
  return t(`Fall ${year} (Aug–Dec)`, `${year} 年秋季（8–12 月）`);
}

// The part of a picture in the gallery circle, measured from the whole picture: { zoom, x, y }.
// At zoom 1 the whole picture fits the circle's square; x and y move it, as parts of the circle's width.
// Older sites saved [x%, y%, zoom%, move x%, move y%] of the picture's middle square.
const olderCrop = (value) => Array.isArray(value) && [3, 5].includes(value.length) && value.every((part, index) =>
  Number.isFinite(part) && (index === 2 ? part > 0 && Number.isFinite(1 / part) :
    index > 2 || (part >= 0 && part <= 100)));
export const validCoverCrop = (value) => olderCrop(value) || (Boolean(value) && typeof value === "object" && !Array.isArray(value) &&
  Object.keys(value).sort().join() === "x,y,zoom" && Object.values(value).every(Number.isFinite) && value.zoom > 0 && Number.isFinite(1 / value.zoom));

export function galleryCropStyle(crop) {
  const value = validCoverCrop(crop) ? crop : [50, 50, 100];
  if (!Array.isArray(value)) return `object-fit:contain;scale:${value.zoom};translate:${value.x * 100}% ${value.y * 100}%`;
  const [x, y, zoom, offsetX, offsetY] = value;
  return `object-position:${x}% ${y}%;transform-origin:${x}% ${y}%;scale:${zoom / 100}` +
    (value.length === 5 ? `;translate:${offsetX}% ${offsetY}%` : "");
}

// `ratio` is the picture's width divided by its height.
const fitted = (ratio) => [Math.min(1, ratio), Math.min(1, 1 / ratio)];
export const fillCrop = (ratio) => ({ zoom: Math.max(ratio, 1 / ratio), x: 0, y: 0 });
// The whole picture, corners included, inside the circle.
export const wholeCrop = (ratio) => ({ zoom: 1 / Math.hypot(...fitted(ratio)), x: 0, y: 0 });
// The same view as an older crop, or the picture filling the circle when nothing is saved.
export function pictureCrop(crop, ratio) {
  if (!validCoverCrop(crop)) return fillCrop(ratio);
  if (!Array.isArray(crop)) return { ...crop };
  const [originX, originY, zoom, offsetX = 0, offsetY = 0] = crop.map((part) => part / 100);
  const fill = fillCrop(ratio).zoom;
  const center = (origin, side, offset) => {
    const size = side * fill;
    return origin + zoom * ((1 - size) * origin + size / 2 - origin) + offset - .5;
  };
  const [width, height] = fitted(ratio);
  return { zoom: zoom * fill, x: center(originX, width, offsetX), y: center(originY, height, offsetY) };
}
