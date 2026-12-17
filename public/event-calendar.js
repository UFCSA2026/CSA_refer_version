export const newEventTitle = ["New event", "新活动"];
export const orientationPoster = "/orientation-2026.jpg";
export const csaEventsUrl = "https://gatorconnect.ufl.edu/organization/csa/events";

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
        details: ["6:30–10:30 PM ET · Reitz Union, Room 2335", "美东时间 18:30–22:30 · Reitz Union 2335 室"],
        body: ["Play board games and meet other Gators on Friday night.", "周五晚上来和大家玩桌游，认识几个新朋友。"],
        link: "https://gatorconnect.ufl.edu/event/12854634",
        photos: [],
      },
      {
        // UF listed two different time ranges for October 9. Only the date and venue agree.
        day: "2026-10-09",
        title: ["Board Game Night", "桌游之夜"],
        details: ["Reitz Union", "Reitz Union"],
        body: ["The fall game night brought students together over board games and cards.", "秋季桌游夜，大家围坐在一起玩桌游、打牌。"],
        link: "https://gatorconnect.ufl.edu/event/12781792",
        photos: [],
      },
      {
        day: "2026-09-17",
        title: ["A Cappella Auditions", "阿卡贝拉招新"],
        details: ["5–8 PM ET · Reitz Union, Room G315", "美东时间 17:00–20:00 · Reitz Union G315 室"],
        body: ["CSA’s Chinese a cappella group held auditions for new singers.", "学生会的中文无伴奏合唱团举行了新成员试音。"],
        link: "https://gatorconnect.ufl.edu/event/12764082",
        photos: [],
      },
      {
        day: "2026-08-30",
        title: ["Fall Orientation", "开学迎新会"],
        details: ["Reitz Union, Rion Ballroom", "Reitz Union · Rion Ballroom"],
        body: ["The club fair featured a stamp raffle and performances by student dance and music groups.", "迎新会上有社团摊位、集章抽奖，还有学生舞团、乐队和民乐社的演出。"],
        link: "https://gatorconnect.ufl.edu/event/12659789",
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

// Dates are Gainesville calendar days, independent of the visitor's time zone.
const ufDay = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
});

export function groupEvents(items, now = new Date()) {
  const parts = Object.fromEntries(ufDay.formatToParts(now).map(({ type, value }) => [type, value]));
  const today = [parts.year, parts.month, parts.day].join("-");
  const upcoming = [], past = [];
  for (const item of items) {
    if (!validDay(item.day) || !namedEvent(item)) continue;
    (item.day < today ? past : upcoming).push(item);
  }
  upcoming.sort((a, b) => a.day.localeCompare(b.day));
  past.sort((a, b) => b.day.localeCompare(a.day));
  return { today, upcoming, past };
}
